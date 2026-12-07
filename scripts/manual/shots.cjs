// マニュアル用のスクリーンショット：見本のデータで画面を出し、ポイントに赤枠と番号を付けて撮る
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, 'dist'), out = path.join(__dirname, 'shots');
const srv = http.createServer((req, res) => { let p = path.join(root, req.url.split('?')[0]); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(root, 'index.html');
  res.setHeader('Content-Type', p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.svg') ? 'image/svg+xml' : p.endsWith('.png') ? 'image/png' : p.endsWith('.ico') ? 'image/x-icon' : 'text/html'); res.end(fs.readFileSync(p)); }).listen(4180);
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const store = { id: 'st1', code: 'A', name: '見本店', kind: 'fixed', zip: '000-0000', address: '見本県見本市中央1-2-3', tel: '000-0000-0000', fax: '', email: '', person: '発注担当', delivery_note: '', active: true, sort: 0, start_date: null, end_date: null };
const sup = (id, code, name, m, extra = {}) => ({ id, code, name, attention: '御中', email: m === 'email' ? 'order@example.com' : '', fax: '000-0000-0002', tel: '000-0000-0001', send_method: m, deal_type: 'buy', note: '', active: true, no_order: false, delivery_method: 'delivery', ...extra });
const suppliers = [sup('s1', '1', '見本食品株式会社', 'fax'), sup('s4', '4', '見本みそ製造所', 'fax'), sup('s15', '15', '見本酒造合資会社', 'fax', { delivery_method: 'pickup' }), sup('s13', '13', '株式会社見本菓子', 'email'), sup('s101', '101', '見本農園（101番）', 'fax', { no_order: true })];
const it = (id, s, code, name, unit, price, sale, rate, ms, lot, cq, extra = {}) => ({ id, supplier_id: s, code, name, spec: '', unit, price, sale_price: sale, tax_rate: rate, barcode: '', min_stock: ms, target_stock: null, order_lot: lot, case_qty: cq, note: '', active: true, ...extra });
const items = [it('i1', 's1', '10105', 'えびせんべい', '個', 400, 500, 8, 10, 12, null), it('i2', 's1', '10510', 'うめドリンク', '個', 83, 130, 8, 10, 24, null),
  it('i3', 's4', '10002', '手づくりみそ', '個', 364, 450, 8, 10, 6, null), it('i4', 's15', '10301', '見本の純米酒 720ml', 'ケース', 18000, 2200, 10, 10, 24, 12),
  it('i5', 's15', '10302', '見本の山廃純米 300ml', '個', 650, 990, 10, 10, null, null), it('i6', 's13', '10200', '焼き菓子の詰め合わせ', '個', 300, 400, 8, 10, 10, null)];
const stock = { i1: 4, i2: 30, i3: 2, i4: 8, i5: 12, i6: 9 };
const mk = (id, no, s, total, status, d, saved = true, lines = []) => ({ id, order_no: no, store_id: 'st1', supplier_id: s.id, order_date: d, due_date: d, remarks: '', created_by: 'u1', orderer: { name: '佐藤', email: '' },
  store_snapshot: store, supplier_snapshot: s, subtotal: Math.round(total / 1.08), tax: total - Math.round(total / 1.08), total, tax_detail: [{ rate: 8, base: Math.round(total / 1.08), tax: total - Math.round(total / 1.08) }], status,
  pdf_path: null, sent_via: status === 'sent' ? 'print' : null, sent_to: null, sent_at: status === 'sent' ? d + 'T09:00:00Z' : null, created_at: d + 'T00:00:00Z', delivery_type: 'store', delivery_time: '',
  delivery_snapshot: { type: 'store', name: store.name, zip: store.zip, address: store.address, tel: store.tel, note: '' }, drive_url: null, drive_saved_at: null, saved_at: saved ? d + 'T00:00:00Z' : null, order_lines: lines });
const L = (n, i, q) => ({ id: 'l' + n + i.id, line_no: n, item_id: i.id, code: i.code, name: i.name, spec: '', unit: i.unit, price: i.price, tax_rate: i.tax_rate, qty: q, case_qty: i.case_qty });
const m = today.slice(0, 7);
const newOrders = [mk('o1', `PO-A-${m.slice(2, 4)}${m.slice(5)}-1-01`, suppliers[0], 5184, 'draft', today, false, [L(1, items[0], 12)]),
  mk('o2', `PO-A-${m.slice(2, 4)}${m.slice(5)}-4-01`, suppliers[1], 2358, 'draft', today, false, [L(1, items[2], 6)]),
  mk('o3', `PO-A-${m.slice(2, 4)}${m.slice(5)}-13-01`, suppliers[3], 3240, 'draft', today, false, [L(1, items[5], 10)])];
const history = [mk('h1', 'PO-A-2611-1-03', suppliers[0], 86400, 'sent', '2026-11-27'), mk('h2', 'PO-A-2611-4-02', suppliers[1], 30800, 'sent', '2026-11-27'), mk('h3', 'PO-A-2611-15-01', suppliers[2], 165000, 'draft', '2026-11-20'),
  mk('h4', 'PO-A-2611-13-01', suppliers[3], 12960, 'cancelled', '2026-11-13'), mk('h5', 'PO-A-2611-1-02', suppliers[0], 54000, 'sent', '2026-11-13')];
const profiles = [{ id: 'u1', email: 'admin@machiyori.invalid', name: '佐藤（管理者）', role: 'admin', default_store_id: 'st1', created_at: '2026-12-01' },
  { id: 'u2', email: 'tanaka@machiyori.invalid', name: '田中', role: 'staff', default_store_id: 'st1', created_at: '2026-12-02' }, { id: 'u3', email: 'suzuki@machiyori.invalid', name: '鈴木', role: 'staff', default_store_id: 'st1', created_at: '2026-12-03' }];
const settings = { id: 1, fax_gateway: '', tax_round: 'floor', reply_to: '', drive_folder_id: '1AbCdEfGhIjKlMnOp', company_name: '株式会社見本商事', company_zip: '000-0000', company_address: '見本県見本市中央1-2-3', company_tel: '000-0000-0000', company_fax: '', company_person: '見本', payment_terms: '月末締翌月末振込' };
const cats = ['人件費', '家賃', '水道光熱費', '送料・運賃', '消耗品', '広告・販促', '手数料（決済・振込）', 'その他'].map((n, i) => ({ id: 'c' + i, name: n, sort: i * 10, active: true }));
const y = today.slice(0, 4);
const sales = [[`${y}-10-01`, 2138689], [`${y}-11-01`, 1960000]].map(([mm, a]) => ({ store_id: 'st1', month: mm, amount: a, note: '' }));
const exps = [[`${y}-10-01`, 'c0', 490952], [`${y}-10-01`, 'c1', 90910], [`${y}-10-01`, 'c2', 6515], [`${y}-11-01`, 'c0', 438956], [`${y}-11-01`, 'c1', 90910]].map(([mm, c, a]) => ({ store_id: 'st1', month: mm, category_id: c, amount: a }));
const purchases = [{ store_id: 'st1', month: `${y}-10-01`, amount: 1457465, note: '' }];
let mode = 'admin';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await p.route('https://test.supabase.co/**', async r => {
    const req = r.request(); const u = new URL(req.url()); const t = u.pathname; const meth = req.method();
    const one = req.headers()['accept']?.includes('vnd.pgrst.object');
    const send = d => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(one && Array.isArray(d) ? (d[0] ?? null) : d) });
    if (meth === 'OPTIONS') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (t.includes('/auth/v1/token')) return send({ access_token: 'x', refresh_token: 'y', token_type: 'bearer', expires_in: 3600, expires_at: 9999999999, user: { id: 'u1', email: 'admin@machiyori.invalid', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '' } });
    if (t.includes('/auth/v1/user')) return send({ id: 'u1', email: 'admin@machiyori.invalid' });
    if (t.endsWith('/profiles')) return send(u.search.includes('id=eq') ? [{ ...profiles[0], role: mode }] : profiles);
    if (t.endsWith('/stores')) return send([store]);
    if (t.endsWith('/suppliers')) return send(suppliers);
    if (t.endsWith('/settings')) return send([settings]);
    if (t.endsWith('/items')) return send(items);
    if (t.endsWith('/stock_imports')) return send([{ file_name: `在庫_${today.replace(/-/g, '')}.csv`, imported_at: new Date().toISOString(), profiles: { name: '佐藤' } }]);
    if (t.endsWith('/stock_levels')) return send(Object.entries(stock).map(([item_id, qty]) => ({ item_id, qty })));
    if (t.endsWith('/expense_categories')) return send(cats);
    if (t.endsWith('/monthly_sales')) return send(meth === 'GET' ? sales : []);
    if (t.endsWith('/monthly_expenses')) return send(meth === 'GET' ? exps : []);
    if (t.endsWith('/monthly_purchases')) return send(meth === 'GET' ? purchases : []);
    if (t.endsWith('/invoice_checks')) return send([{ supplier_id: 's1', month: '2026-11-01', invoice_amount: 140400, checked: true, note: '' }]);
    if (t.endsWith('/item_favorites')) return send([{ item_id: 'i1' }]);
    if (t.includes('/rpc/item_order_stats')) return send([{ item_id: 'i1', times: 12, qty: 60 }, { item_id: 'i3', times: 8, qty: 40 }, { item_id: 'i4', times: 6, qty: 12 }]);
    if (t.includes('/rpc/')) return send(null);
    if (t.endsWith('/orders')) {
      if (meth !== 'GET') return send([]);
      if (u.search.includes('id=in')) return send(newOrders);
      return send(history);
    }
    return send([]);
  });
  const go = async (route, wait) => { await p.goto('http://localhost:4180/#/' + route); if (wait) await p.waitForSelector(wait, { timeout: 8000 }).catch(() => errs.push('wait ' + wait)); await p.waitForTimeout(500); };
  // 赤枠：locator ごとに枠と番号を描く
  const mark = async (marks) => {
    for (const [i, mk] of marks.entries()) {
      const loc = typeof mk.sel === 'string' ? p.locator(mk.sel).first() : mk.sel;
      const bb = await loc.boundingBox().catch(() => null);
      if (!bb) { errs.push('no box ' + mk.sel); continue; }
      const pad = mk.pad ?? 4;
      await p.evaluate(({ bb, pad, n, place }) => {
        const d = document.createElement('div'); d.className = '__mark';
        Object.assign(d.style, { position: 'absolute', left: (bb.x + scrollX - pad) + 'px', top: (bb.y + scrollY - pad) + 'px', width: (bb.width + pad * 2) + 'px', height: (bb.height + pad * 2) + 'px', border: '3px solid #e11d48', borderRadius: '8px', zIndex: 9999, pointerEvents: 'none', boxShadow: '0 0 0 2px rgba(255,255,255,.8)' });
        const s = document.createElement('span'); s.textContent = n;
        Object.assign(s.style, { position: 'absolute', [place === 'right' ? 'right' : 'left']: '-14px', top: '-14px', width: '26px', height: '26px', borderRadius: '50%', background: '#e11d48', color: '#fff', font: '700 15px/26px "Noto Sans CJK JP", "Noto Sans JP", sans-serif', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,.3)' });
        d.appendChild(s); document.body.appendChild(d);
      }, { bb, pad, n: String(i + 1), place: mk.place });
    }
  };
  const clear = () => p.evaluate(() => document.querySelectorAll('.__mark').forEach(e => e.remove()));
  const shot = async (name, marks = [], clip) => { await mark(marks); await p.screenshot({ path: path.join(out, name + '.png'), clip, fullPage: !clip }); await clear(); };
  const top = (h) => ({ x: 0, y: 0, width: 1280, height: h });

  // ---- ログイン ----
  await go('order', 'form.panel'); await p.waitForTimeout(300);
  { const lb = await p.locator('form.panel').boundingBox();
    await shot('login', [{ sel: '#login-id' }, { sel: '#password' }, { sel: 'button:has-text("ログイン")' }], { x: lb.x - 20, y: lb.y - 20, width: lb.width + 40, height: lb.height + 40 }); }
  // ログインする
  await p.fill('#login-id', 'admin'); await p.fill('#password', 'xxxxxxxx'); await p.click('button:has-text("ログイン")'); await p.waitForSelector('text=えびせんべい', { timeout: 8000 }); await p.waitForTimeout(600);
  // ---- 発注 ----
  await shot('order-top', [{ sel: '.action-card' }, { sel: '.switch' }, { sel: 'tr.stock-short >> nth=0', pad: 2 }, { sel: 'aside.cart', pad: 2 }], top(800));
  await p.click('.switch'); await p.waitForTimeout(400);
  await p.evaluate(() => window.scrollTo(0, 0));
  await shot('order-auto', [{ sel: 'tr:has-text("えびせんべい") .qty' }, { sel: 'aside.cart .cart-group >> nth=0' }, { sel: '.cart-due >> nth=0' }], top(800));
  await p.setViewportSize({ width: 1280, height: 1700 }); await p.waitForTimeout(300);
  const cb = p.locator('aside.cart button.btn.primary.wide'); const cbb = await p.locator('aside.cart').boundingBox(); const btb = await cb.boundingBox();
  await shot('order-create', [{ sel: cb }], { x: cbb.x - 16, y: Math.max(cbb.y, btb.y - 300), width: cbb.width + 32, height: btb.y + btb.height + 24 - Math.max(cbb.y, btb.y - 300) });
  await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(200);
  await shot('help-btn', [{ sel: '.help-btn' }], { x: 900, y: 0, width: 380, height: 64 });
  // ---- 発注書 ----
  await go('sheets/o1,o2,o3', 'text=見本食品株式会社');
  await shot('sheets-top', [{ sel: 'button:has-text("全部の発注書を印刷")' }, { sel: 'button:has-text("メールでまとめて送る")' }, { sel: 'button:has-text("← 発注画面へ")' }], top(560));
  await p.evaluate(() => window.scrollTo(0, 0));
  const blk = p.locator('.sheet-actions').first();
  await blk.scrollIntoViewIfNeeded();
  const bb = await blk.boundingBox();
  await shot('sheet-buttons', [{ sel: blk.locator('button:has-text("PDFを保存")') }, { sel: blk.locator('button:has-text("印刷")').first() }, { sel: blk.locator('button:has-text("手で送った")') }, { sel: blk.locator('button:has-text("希望納期を変える")') }, { sel: blk.locator('button:has-text("取り消す")') }], { x: 0, y: Math.max(0, bb.y - 20), width: 1280, height: bb.height + 40 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.click('button:has-text("← 発注画面へ")'); await p.waitForTimeout(300);
  await shot('sheets-leave', [{ sel: 'button:has-text("下書きとして保存する")' }, { sel: 'button:has-text("保存しない")' }], top(420));
  // 発注書の紙
  await p.click('button:has-text("やめる")').catch(() => {});
  const sheet = p.locator('.sheet').first(); await sheet.scrollIntoViewIfNeeded(); const sb = await sheet.boundingBox();
  await p.screenshot({ path: path.join(out, 'sheet-paper.png'), clip: { x: sb.x, y: sb.y, width: sb.width, height: Math.min(sb.height, 760) } });
  // ---- 履歴 ----
  await go('history', 'text=PO-A-2611');
  await shot('history', [{ sel: '.toolbar' }, { sel: 'table.list tbody tr >> nth=0', pad: 2 }], top(520));
  // ---- 月の一覧 ----
  await go('monthly', 'table.monthly');
  await p.fill('input[type=month]', '2026-11'); await p.waitForTimeout(500);
  await shot('monthly', [{ sel: 'input[type=month]' }, { sel: 'input.amount >> nth=0' }, { sel: 'table.monthly tbody tr >> nth=0 >> label.check' }], top(560));
  // ---- 管理者：スタッフ ----
  await go('staff', 'text=tanaka');
  await shot('staff', [{ sel: 'button:has-text("アカウントを作る")' }, { sel: 'button:has-text("パスワードを決め直す") >> nth=0' }], top(620));
  // ---- 商品 ----
  await go('items', 'text=えびせんべい');
  await shot('items', [{ sel: 'button:has-text("商品を追加")' }, { sel: 'button:has-text("CSV 書き出し")' }, { sel: 'label:has-text("CSV 読み込み")' }, { sel: 'button:has-text("ひな形")' }, { sel: 'td >> .mini-switch >> nth=0' }], top(560));
  await p.click('table.list tbody tr >> nth=0 >> button:has-text("編集")'); await p.waitForTimeout(300);
  const form = p.locator('form.edit-form'); const fb = await form.boundingBox();
  await shot('item-edit', [{ sel: form.locator('.field:has(label:text-is("発注ライン"))') }, { sel: form.locator('.field:has-text("発注数単位")') }, { sel: form.locator('.field:has-text("入数")') }], { x: 0, y: Math.max(0, fb.y - 10), width: 1280, height: Math.min(fb.height + 20, 800) });
  // ---- 取引先 ----
  await go('suppliers', 'text=見本食品株式会社');
  await shot('suppliers', [{ sel: 'button:has-text("取引先を追加")' }, { sel: 'td:has-text("発注しない") >> nth=0', pad: 2 }], top(520));
  // ---- 設定 ----
  await go('settings', 'text=会社名');
  await p.setViewportSize({ width: 1280, height: 1600 }); await p.waitForTimeout(300);
  { const f = await p.locator('.field:has-text("会社名")').first().boundingBox(); const sv = await p.locator('button:has-text("保存") >> nth=-1').boundingBox();
    const pb = { x: f.x - 10, y: f.y - 70, width: f.width + 20, height: sv.y + sv.height + 10 - (f.y - 70) };
    await shot('settings', [{ sel: '.field:has-text("会社名")' }, { sel: '.field:has-text("保存先フォルダ")' }, { sel: 'button:has-text("保存") >> nth=-1' }], { x: Math.max(0, pb.x - 20), y: Math.max(0, pb.y - 20), width: pb.width + 40, height: pb.height + 40 }); }
  await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(200);
  // ---- 売上・経費 ----
  await go('finance', 'text=月ごとの集計');
  await shot('finance', [{ sel: '.kpis' }, { sel: 'tr:has-text("11月") >> button:has-text("入力")' }]);
  await p.click('tr:has-text("11月") >> button:has-text("入力")'); await p.waitForTimeout(300);
  const ed = p.locator('.month-editor'); await ed.scrollIntoViewIfNeeded(); const eb = await ed.boundingBox();
  await shot('finance-edit', [{ sel: ed.locator('#fin-sale') }, { sel: ed.locator('.form-grid >> nth=1') }, { sel: ed.locator('button:has-text("保存する")') }], { x: 0, y: Math.max(0, eb.y - 10), width: 1280, height: Math.min(eb.height + 20, 800) });
  console.log('errors', errs); await b.close(); srv.close();
})();
