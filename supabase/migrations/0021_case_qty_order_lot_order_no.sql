-- 代表 2026-12-02
-- ・発注単位が「ケース」の商品に、何個入りか（入数）を記録する。発注書にも「24個入」と出す
-- ・発注数量を自動で入れるときの「まとめ数」：在庫が発注ライン以下、かつ まとめ数以下になったら、まとめ数を入れる
--   （発注ライン・設定在庫数・まとめ数・在庫は「個（バラ）」で数える。ケースの商品は入数で割ってケースに切り上げる）
-- ・発注番号のルール：PO-店舗コード-年月(YYMM)-取引先コード-その月その取引先への何回目（例 PO-A-2612-15-01）

alter table public.items
  add column case_qty integer check (case_qty is null or case_qty > 0),    -- 入数（1ケース何個か）。空ならバラ
  add column order_lot integer check (order_lot is null or order_lot > 0); -- まとめ数（個）。空なら「設定在庫数 − 在庫」を入れる

alter table public.order_lines
  add column case_qty integer;   -- 作った時点の入数（発注書に出す）

-- 発注番号の連番（店舗・月・取引先ごと）。関数の中だけで使う
create table public.order_counters_monthly (
  store_id uuid not null references public.stores (id) on delete cascade,
  month date not null,
  supplier_id uuid not null references public.suppliers (id) on delete cascade,
  n int not null,
  primary key (store_id, month, supplier_id)
);
alter table public.order_counters_monthly enable row level security;
revoke all on public.order_counters_monthly from anon, authenticated;
grant select, insert, update, delete on public.order_counters_monthly to service_role;

create or replace function public.create_orders(
  p_store_id uuid, p_due_date date, p_remarks text, p_lines jsonb, p_delivery jsonb
) returns uuid[]
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_store public.stores;
  v_sup public.suppliers;
  v_dest_store public.stores;
  v_place public.delivery_places;
  v_type text := coalesce(nullif(p_delivery ->> 'type', ''), 'store');
  v_time text := left(coalesce(p_delivery ->> 'time', ''), 40);
  v_dest jsonb;
  v_round text;
  v_day date := (now() at time zone 'Asia/Tokyo')::date;
  v_month date := date_trunc('month', (now() at time zone 'Asia/Tokyo'))::date;
  v_n int;
  v_id uuid;
  v_ids uuid[] := '{}';
  v_sub int;
  v_tax int;
  v_detail jsonb;
  v_want int;
  v_got int;
  v_lines jsonb;
begin
  if not public.is_staff() then
    raise exception '発注する権限がありません' using errcode = '42501';
  end if;
  select * into v_store from public.stores where id = p_store_id and active;
  if not found then raise exception '店舗が見つかりません'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception '明細がありません';
  end if;

  -- 納品先を決める
  if v_type not in ('store', 'pickup', 'address', 'venue') then raise exception '納品先の種類が正しくありません'; end if;
  if v_store.kind = 'fixed' and v_type in ('address', 'venue') then
    raise exception '店舗からの発注は、店舗への納品か集荷を選んでください';
  end if;
  if v_type = 'store' then
    if v_store.kind = 'fixed' then
      v_dest_store := v_store;
    else
      select * into v_dest_store from public.stores
        where id = nullif(p_delivery ->> 'store_id', '')::uuid and kind = 'fixed' and active;
      if not found then raise exception '納品する店舗を選んでください'; end if;
    end if;
    v_dest := jsonb_build_object('type', 'store', 'name', v_dest_store.name, 'zip', v_dest_store.zip,
      'address', v_dest_store.address, 'tel', v_dest_store.tel, 'note', '');
  elsif v_type = 'venue' then
    v_dest := jsonb_build_object('type', 'venue', 'name', v_store.name, 'zip', v_store.zip,
      'address', v_store.address, 'tel', v_store.tel, 'note', '');
  elsif v_type = 'pickup' then
    v_dest := jsonb_build_object('type', 'pickup', 'name', '集荷', 'zip', '', 'address', '', 'tel', '', 'note', '');
  else
    select * into v_place from public.delivery_places
      where id = nullif(p_delivery ->> 'place_id', '')::uuid and active;
    if not found then raise exception '納品先の住所を選んでください'; end if;
    v_dest := jsonb_build_object('type', 'address', 'name', v_place.name, 'zip', v_place.zip,
      'address', v_place.address, 'tel', v_place.tel, 'note', v_place.note);
  end if;

  select jsonb_agg(jsonb_build_object('item_id', (e.v ->> 'item_id')::uuid, 'qty', (e.v ->> 'qty')::int, 'ord', e.ord))
    into v_lines
  from jsonb_array_elements(p_lines) with ordinality as e(v, ord)
  where coalesce((e.v ->> 'qty')::int, 0) > 0;
  if v_lines is null then raise exception '明細がありません'; end if;
  select count(*), count(i.id) into v_want, v_got
  from jsonb_to_recordset(v_lines) as l(item_id uuid, qty int, ord int)
  left join public.items i on i.id = l.item_id and i.active;
  if v_got <> v_want then raise exception '使えない商品が含まれています。画面を読み込み直してください'; end if;

  select tax_round into v_round from public.settings where id = 1;

  for v_sup in
    select s.* from public.suppliers s
    where s.id in (select i.supplier_id from jsonb_to_recordset(v_lines) as l(item_id uuid, qty int, ord int)
                   join public.items i on i.id = l.item_id)
    order by s.name
  loop
    -- 発注番号：PO-店舗コード-年月(YYMM)-取引先コード-その月その取引先への何回目（2けた）。例 PO-A-2612-15-01
    insert into public.order_counters_monthly (store_id, month, supplier_id, n) values (p_store_id, v_month, v_sup.id, 1)
      on conflict (store_id, month, supplier_id) do update set n = public.order_counters_monthly.n + 1
      returning n into v_n;

    insert into public.orders (order_no, store_id, supplier_id, created_by, order_date, due_date, remarks,
                               store_snapshot, supplier_snapshot, delivery_type, delivery_time, delivery_snapshot)
    values ('PO-' || upper(v_store.code) || '-' || to_char(v_day, 'YYMM') || '-' || coalesce(nullif(upper(v_sup.code), ''), '0') || '-' || lpad(v_n::text, 2, '0'),
            p_store_id, v_sup.id, auth.uid(), v_day, p_due_date, coalesce(p_remarks, ''),
            to_jsonb(v_store), to_jsonb(v_sup), v_type, v_time, v_dest)
    returning id into v_id;

    insert into public.order_lines (order_id, line_no, item_id, code, name, spec, unit, price, tax_rate, qty, case_qty)
    select v_id, row_number() over (order by l.ord), i.id, i.code, i.name, i.spec, i.unit, i.price, i.tax_rate, l.qty, i.case_qty
    from jsonb_to_recordset(v_lines) as l(item_id uuid, qty int, ord int)
    join public.items i on i.id = l.item_id
    where i.supplier_id = v_sup.id;

    select coalesce(jsonb_agg(jsonb_build_object('rate', t.tax_rate, 'base', t.base, 'tax', t.tax) order by t.tax_rate), '[]'),
           coalesce(sum(t.base), 0), coalesce(sum(t.tax), 0)
      into v_detail, v_sub, v_tax
    from (
      select tax_rate, sum(price * qty)::int as base,
             (case v_round
                when 'ceil' then ceil(sum(price * qty) * tax_rate / 100.0)
                when 'round' then round(sum(price * qty) * tax_rate / 100.0)
                else floor(sum(price * qty) * tax_rate / 100.0)
              end)::int as tax
      from public.order_lines where order_id = v_id group by tax_rate
    ) t;

    update public.orders set subtotal = v_sub, tax = v_tax, total = v_sub + v_tax, tax_detail = v_detail
    where id = v_id;
    v_ids := v_ids || v_id;
  end loop;

  return v_ids;
end;
$$;

-- 保存しない：作っただけの発注書を消し、連番を戻す（その月・その取引先の残っている番号のいちばん大きいものに）
create or replace function public.discard_orders(p_ids uuid[]) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r record;
begin
  if not public.is_staff() then raise exception '権限がありません' using errcode = '42501'; end if;
  for r in
    delete from public.orders
     where id = any (p_ids) and saved_at is null and created_by = auth.uid()
    returning store_id, supplier_id, order_date
  loop
    update public.order_counters_monthly c
       set n = coalesce((select max(substring(o.order_no from '-([0-9]+)$')::int) from public.orders o
                          where o.store_id = r.store_id and o.supplier_id = r.supplier_id
                            and o.order_no ~ ('^PO-[^-]+-' || to_char(r.order_date, 'YYMM') || '-')), 0)
     where c.store_id = r.store_id and c.supplier_id = r.supplier_id and c.month = date_trunc('month', r.order_date)::date;
  end loop;
end;
$$;
