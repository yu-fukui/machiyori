// マニュアルの PDF を作る：説明と、赤枠つきの図（shots/）を A4 にまとめる
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const shot = n => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'shots', n + '.png')).toString('base64');

const STAFF = {
  title: 'スタッフ向け 使い方', sub: '発注担当の方向けの手順です',
  sections: [
    { h: 'ログインする', img: 'login', side: true, marks: ['ID を入れます（管理者から受け取ったもの）', 'パスワードを入れます', '「ログイン」を押します'],
      note: 'パスワードを忘れたときは、管理者に新しいパスワードを決めてもらってください（メールでのお知らせはありません）。' },
    { h: '在庫を読み込んで、発注数を入れる', img: 'order-top', lead: 'Airレジから在庫の CSV を書き出してから始めます。',
      marks: ['「在庫 CSV を読み込む」を押して、Airレジの在庫 CSV を選びます。上に在庫の日時が出ます', 'オンにすると、在庫が発注ライン以下になった商品に、発注数単位の数量が自動で入ります', '在庫が発注ラインを下回った商品は赤、発注ラインの 120% 未満は黄色です', '右の「発注かご」に、取引先ごとにまとまります'],
      note: '在庫データが古いときや、ないときは、画面の上が赤くなります。発注の前に新しい在庫 CSV を読み込んでください。' },
    { h: '数量を確かめて、発注書を作る', img: 'order-auto',
      marks: ['数量は直せます（−・＋でも変えられます）。足りない商品は自分で数を入れます', '取引先ごとに、商品と金額（税抜）がまとまります', '取引先ごとに「希望納期」を入れられます（はじめは次の金曜）'] },
    { img: 'order-create', marks: ['「発注書を作成」を押すと、取引先ごとに1枚ずつ発注書ができます'], small: true },
    { h: '発注書を送る', img: 'sheets-top',
      marks: ['FAX の取引先：「全部の発注書を印刷」で印刷して、FAX 機で送ります。送り終わったら「全部送れた」を押すと、送信済みとして記録されます', 'メールの取引先：「メールでまとめて送る」で、発注書の PDF を付けて取引先にメールで送ります', '送らずに戻るときは「← 発注画面へ」（次のページ）'],
      note: 'どのボタンを押しても、発注書の PDF は Google ドライブの決められたフォルダにも自動で保存されます。' },
    { h: '1枚ずつの操作', img: 'sheet-buttons',
      marks: ['「PDFを保存」：パソコンに PDF を保存します', '「印刷」：この1枚だけを印刷します', '「手で送った」：電話や手渡しなどで送ったことを記録します', '「希望納期を変える」：この発注書の希望納期を直します（「備考を書く」も同じように直せます）', '「取り消す」：発注をやめます。「取消」の印が付いた PDF が別のファイルとして保存されます（取り消す前の PDF も残ります）'],
      note: '送ったあとに取り消したときは、取引先に別に取消の連絡をしてください。' },
    { h: '発注をやめる・あとで送る', img: 'sheets-leave',
      marks: ['「下書きとして保存する」：履歴に「下書き」で残ります。あとで「履歴」から開いて送れます', '「保存しない」：発注書は消え、入れた数量は発注かごに戻ります'] },
    { h: '発注書の見本', img: 'sheet-paper', lead: '取引先に届く発注書です（A4）。会社名・住所・支払条件は管理者が「設定」で入れます。' },
    { h: '履歴を見る', img: 'history',
      marks: ['店舗・取引先・状態（下書き・送信済み・取消）・月で絞り込めます', '行を押すと、その発注書が開きます。下書きは、ここから開いて送れます'] },
    { h: '月の一覧（請求書チェック）', img: 'monthly',
      marks: ['月を選びます', '届いた請求書の金額（税込）を入れると、発注の合計との差額が出ます', '合っていたら「済」にチェックを入れます'],
      note: '取引先名を押すと、その月の発注書の一覧が出ます。「CSV 書き出し」「印刷」もできます。' },
    { h: '分からないとき', img: 'help-btn', marks: ['画面の右上の「使い方」を押すと、この内容を画面で見られます'], small: true },
  ],
};
const ADMIN = {
  title: '管理者向け 使い方', sub: '商品・取引先・スタッフ・設定・売上と経費の管理',
  sections: [
    { h: 'スタッフのアカウントを作る', img: 'staff',
      marks: ['ID（半角の英小文字・数字）、名前、パスワード（8文字以上）、権限、いつもの店舗を入れて「アカウントを作る」を押します', 'パスワードを忘れた人は「パスワードを決め直す」で新しいパスワードを決めます'],
      note: 'ID とパスワードは本人に直接伝えてください（メールでは届きません）。やめた人は、権限を「使えない」にします。' },
    { h: '商品を登録する', img: 'items',
      marks: ['「商品を追加」で1つずつ登録します', '「CSV 書き出し」で、今の商品を CSV に出せます', '「CSV 読み込み」で、まとめて登録・更新します', '「ひな形」で、CSV の形をダウンロードできます', '使わなくなった商品は「使う」を切り替えます。理由は備考に残ります（過去の発注書はそのまま）'],
      note: 'CSV で読み込むと、品番が同じ商品は上書きされます。上書きしたくないときは「登録ずみのコードは上書きしない」にチェックを入れます。取引先を先に登録してから、商品を読み込んでください。' },
    { h: '自動で入る発注数の決め方', img: 'item-edit',
      marks: ['発注ライン：在庫がこの数を下回ると、発注画面の行が赤くなります', '発注数単位（個）：在庫が発注ライン以下、かつ この数以下になったら、この数が自動で入ります。空なら自動で入りません', '入数（1ケース何個）：単位がケースのときに入れます。在庫（個）を入数で割って、ケースに切り上げて入ります。発注書に「24個入」と出ます'],
      note: '品番（Airレジ）は Airレジの商品ID です。在庫 CSV と結びつけるのに使います。' },
    { h: '取引先を登録する', img: 'suppliers',
      marks: ['「取引先を追加」で登録します。送り方（FAX／メール）、納品（配達／集荷）、区分（買取／委託）を選べます', '「発注しない」にした取引先（生産者さんなど）の商品は、発注画面に出ません'] },
    { h: '設定', img: 'settings', side: true,
      marks: ['発注書に載せる会社名・住所・電話・ご担当者・支払条件を入れます', 'Google ドライブの保存先フォルダの URL を入れます。発注書の PDF がここに月ごとに保存されます', '「保存」を押します'] },
    { h: '売上・経費', img: 'finance',
      marks: ['1年分の売上・仕入れ・粗利・経費・利益が出ます', '月の「入力」を押すと、その月の売上・仕入れ・経費を入れられます'] },
    { img: 'finance-edit',
      marks: ['売上（税込）を入れます', '経費を項目ごとに入れます（かからなかった項目は空のまま）', '「保存する」を押します'],
      note: '仕入れは、発注書の合計に、手で入れた金額（発注書を通さない仕入れ）を足したものです。経費の項目は、画面の下の「経費の項目」で足せます。「CSV 書き出し」で1年分を表計算ソフトに出せます。' },
  ],
};
const circ = n => '①②③④⑤⑥⑦⑧⑨'[n];
function html(doc) {
  const date = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '.');
  let n = 0;
  const body = doc.sections.map(s => {
    if (s.h) n++;
    return `<section class="${s.small ? 'small' : ''} ${s.side ? 'side' : ''}">
      ${s.h ? `<h2><span>${n}</span>${s.h}</h2>` : ''}
      ${s.lead ? `<p class="lead">${s.lead}</p>` : ''}
      <div class="body"><figure><img src="${shot(s.img)}"></figure><div class="text">
      ${s.marks ? `<ol class="marks">${s.marks.map((t, i) => `<li><b>${circ(i)}</b>${t}</li>`).join('')}</ol>` : ''}
      ${s.note ? `<p class="note">${s.note}</p>` : ''}</div></div>
    </section>`
  }).join('')
  return `<!doctype html><html lang="ja"><meta charset="utf-8"><style>
  @page { size: A4; margin: 14mm 14mm 16mm; }
  body { font-family: "Noto Sans CJK JP", "Noto Sans JP", sans-serif; color: #0f172a; font-size: 10.5pt; line-height: 1.65; }
  .cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; break-after: page; }
  .cover .brand { display: flex; align-items: center; gap: 4mm; font-size: 13pt; font-weight: 700; }
  .cover .brand .mark { width: 11mm; height: 11mm; border-radius: 2.5mm; }
  .cover .brand i { width: 11mm; height: 11mm; border-radius: 2.5mm; background: #2563eb; color: #fff; font-style: normal; display: grid; place-items: center; font-size: 15pt; }
  .cover h1 { font-size: 30pt; margin: 10mm 0 3mm; } .cover p { color: #64748b; font-size: 12pt; margin: 0; }
  .cover .toc { margin-top: 14mm; border-top: 1px solid #e2e8f0; padding-top: 6mm; } .cover .toc div { padding: 1mm 0; }
  .cover .meta { margin-top: auto; color: #94a3b8; font-size: 9pt; }
  section { break-inside: avoid; margin-bottom: 9mm; }
  section.small figure img { max-height: 55mm; width: auto; max-width: 100%; }
  section.side .body { display: grid; grid-template-columns: 78mm 1fr; gap: 6mm; align-items: start; }
  section.side figure img { max-height: 225mm; }
  h2 { font-size: 15pt; margin: 0 0 3mm; display: flex; align-items: center; gap: 3mm; border-bottom: 2px solid #2563eb; padding-bottom: 1.5mm; }
  h2 span { background: #2563eb; color: #fff; border-radius: 50%; width: 8mm; height: 8mm; display: grid; place-items: center; font-size: 11pt; flex: none; }
  .lead { margin: 0 0 2mm; }
  figure { margin: 0 0 3mm; } figure img { width: 100%; max-height: 120mm; object-fit: contain; object-position: left top; border: 1px solid #e2e8f0; border-radius: 2mm; }
  ol.marks { list-style: none; padding: 0; margin: 0; display: grid; gap: 1.5mm; }
  ol.marks b { color: #e11d48; font-size: 13pt; margin-right: 1.5mm; }
  .note { background: #f1f5f9; border-left: 3px solid #2563eb; padding: 2mm 3mm; margin: 3mm 0 0; font-size: 9.5pt; color: #334155; }
  </style><body>
  <div class="cover"><div class="brand"><i>小</i>小売店発注管理</div><h1>${doc.title}</h1><p>${doc.sub}</p>
    <div class="toc">${doc.sections.filter(s => s.h).map((s, i) => `<div>${i + 1}. ${s.h}</div>`).join('')}</div>
    <div class="meta">${date} 版　図の中の赤い枠と番号（①②…）が、説明の番号と対応しています。図のデータは見本です。</div></div>
  ${body}</body></html>`
}
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [doc, file] of [[STAFF, 'staff-manual'], [ADMIN, 'admin-manual']]) {
    fs.writeFileSync(path.join(__dirname, file + '.html'), html(doc));
    await p.goto('file://' + path.join(__dirname, file + '.html')); await p.waitForTimeout(300);
    await p.pdf({ path: path.join(__dirname, file + '.pdf'), format: 'A4', printBackground: true, displayHeaderFooter: true,
      headerTemplate: '<span></span>', footerTemplate: `<div style="font-family:'Noto Sans CJK JP','Noto Sans JP',sans-serif;font-size:8px;color:#94a3b8;width:100%;text-align:center">${doc.title}　<span class="pageNumber"></span> / <span class="totalPages"></span></div>`, margin: { top: '14mm', bottom: '16mm', left: '14mm', right: '14mm' } });
    console.log(file, fs.statSync(path.join(__dirname, file + '.pdf')).size);
  }
  await b.close();
})();
