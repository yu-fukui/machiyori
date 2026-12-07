# 使い方の PDF（写真入り）の作り方

画面の写真を撮り、説明する所に赤い枠と番号を付けて、A4 の PDF にします。
本物のデータベースにはつながず、見本のデータで画面を出します（`shots.cjs` の中の見本）。

文字はすべて Noto（Noto Sans CJK JP）で作ります。作る前に Noto のフォントを入れておいてください（Ubuntu なら `apt-get install fonts-noto-cjk`）。入っていないと別の書体になります。

画面を変えたら、作り直して `public/manuals/` を置きかえてください。

```sh
# 1. 見本用に画面をビルドする（つながらない URL を入れておく）
VITE_SUPABASE_URL=https://test.supabase.co VITE_SUPABASE_ANON_KEY=test npx vite build --outDir scripts/manual/dist
# 2. 写真を撮る（Playwright が必要）→ scripts/manual/shots/
node scripts/manual/shots.cjs
# 3. PDF にする → scripts/manual/staff-manual.pdf・admin-manual.pdf
node scripts/manual/build.cjs
# 4. 置きかえる
cp scripts/manual/staff-manual.pdf scripts/manual/admin-manual.pdf public/manuals/
```

- 説明の文は `build.cjs` の `STAFF`・`ADMIN`、赤枠の場所は `shots.cjs` の `shot(…)` で決めています
- 画面の中の「使い方」ページ（`src/pages/HelpPage.tsx`）の文と食いちがわないようにしてください
