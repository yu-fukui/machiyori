import { useState } from 'react'
import { useApp } from '../lib/app'
import Icon from '../components/Icon'

/** 使い方（画面の右上の「使い方」から開く）。スタッフ向けはみんな、管理者向けは管理者だけが見られる。
 *  同じ中身を Google ドライブにもマニュアルとして置いている。画面を変えたら、ここも直すこと
 *  写真入りの PDF は public/manuals/（作り方は scripts/manual/README.md）。画面を変えたら PDF も作り直すこと */
interface Section { title: string; steps: string[]; notes?: string[] }

const STAFF: Section[] = [
  {
    title: 'ログインする',
    steps: [
      '管理者から受け取った ID とパスワードを入れて「ログイン」を押します。',
      'パスワードを忘れたときは、管理者に新しいパスワードを決めてもらいます（メールでのお知らせはありません）。',
    ],
  },
  {
    title: '毎週の発注の流れ',
    steps: [
      'Airレジから在庫の CSV を書き出します。',
      '「発注」画面のいちばん上の「在庫 CSV を読み込む」を押して、その CSV を選びます。在庫が保存され、日時が出ます。',
      '「在庫 CSV から発注数単位を自動で入れる」がオンだと、在庫が発注ライン以下になった商品に、発注数単位の数量が自動で入ります。数は直せます。',
      '行の色：在庫が発注ラインを下回った商品は赤、発注ラインの 120% 未満は黄色です。「在庫が発注ラインより少ないものだけ」で絞り込めます。',
      '足りない商品は、数量の欄に数を入れます（−・＋でも変えられます）。',
      '右の「発注かご」に、取引先ごとにまとまります。取引先ごとに「希望納期」を入れられます（はじめは次の金曜）。',
      '「発注書を作成」を押すと、取引先ごとに1枚ずつ発注書ができます。',
    ],
    notes: [
      '在庫データが古いとき（何日も前）や、ないときは、画面の上が赤くなります。発注の前に新しい在庫 CSV を読み込んでください。',
      'ケースで頼む商品は、在庫（個）を入数で割って、ケースに切り上げて入ります。',
    ],
  },
  {
    title: '発注書を送る',
    steps: [
      'FAX の取引先：「全部の発注書を印刷」（または1枚ずつ「印刷」）で印刷し、FAX 機で送ります。送り終わったら「全部送れた」を押すと、送信済みとして記録されます。',
      '1枚だけ手で送ったときは、その発注書の「手で送った」を押します。',
      'メールの取引先：「メールで送る」（複数なら「メールでまとめて送る」）を押すと、発注書の PDF を付けて取引先にメールが届きます。',
      '「PDFを保存」を押すと、パソコンに PDF が保存されます。',
    ],
    notes: [
      'どのボタンを押しても、発注書の PDF は Google ドライブの決められたフォルダにも自動で保存されます。',
      '送る前に「希望納期を変える」「備考を書く」で、1枚ずつ直せます。',
    ],
  },
  {
    title: '発注をやめる・あとで送る',
    steps: [
      '送らずに「← 発注画面へ」を押すと、「下書きとして保存する」か「保存しない」かをたずねます。',
      '「下書きとして保存する」：履歴に「下書き」で残ります。あとで「履歴」から開いて送れます。',
      '「保存しない」：発注書は消え、入れた数量は発注かごに戻ります。',
      '送ったあとに発注をやめるときは、その発注書の「取り消す」を押します。「取消」の印が付いた PDF が、別のファイルとして保存されます（取り消す前の PDF も残ります）。取引先には、別に取消の連絡をしてください。',
    ],
  },
  {
    title: '履歴・月の一覧',
    steps: [
      '「履歴」：これまでの発注書の一覧です。店舗・取引先・状態・月で絞り込めます。行を押すと発注書が開きます。',
      '「月の一覧」：取引先ごとに、その月の発注の合計が出ます。届いた請求書の金額を入れると差額が出ます。合っていたら「済」にチェックを入れます。',
    ],
  },
]

const ADMIN: Section[] = [
  {
    title: 'スタッフのアカウントを作る',
    steps: [
      '「スタッフ」画面で、ID（半角の英小文字・数字）、名前、パスワード（8文字以上）、権限（スタッフ／管理者）を入れて「アカウントを作る」を押します。',
      'ID とパスワードを本人に伝えます（メールでは届きません）。',
      'パスワードを忘れた人は、「パスワードを決め直す」で新しいパスワードを決めます。',
    ],
  },
  {
    title: '商品を登録する',
    steps: [
      '「商品」画面の「商品を追加」で1つずつ登録するか、「CSV 読み込み」でまとめて登録します。CSV の形は「ひな形」でダウンロードできます。',
      '品番（Airレジ）は Airレジの商品ID です。在庫 CSV と結びつけるのに使います。',
      '発注ライン：在庫がこの数を下回ると、発注画面の行が赤くなります。',
      '発注数単位（個）：在庫が発注ライン以下、かつ この数以下になったら、この数が自動で入ります。空なら自動で入りません。',
      '入数（1ケース何個）：単位がケースのときに入れます。発注書に「24個入」と出ます。',
      '使わなくなった商品は、一覧の「使う」を切り替えます。理由は備考に残ります（過去の発注書はそのまま）。',
    ],
    notes: [
      'CSV で読み込むと、品番が同じ商品は上書きされます。上書きしたくないときは「登録ずみのコードは上書きしない」にチェックを入れます。',
      '取引先を先に登録してから、商品を読み込んでください（商品は取引先コードで結びつきます）。',
    ],
  },
  {
    title: '取引先を登録する',
    steps: [
      '「取引先」画面で登録します。送り方（FAX／メール）、納品（配達／集荷）、区分（買取／委託）を選べます。',
      '「発注しない」にした取引先（生産者さんなど）の商品は、発注画面に出ません。',
    ],
  },
  {
    title: '設定',
    steps: [
      '発注書に載せる会社名・住所・電話・ご担当者・支払条件を入れます。',
      'Google ドライブの保存先フォルダの URL を入れます。',
      '消費税の端数（切り捨て・四捨五入・切り上げ）を選べます。',
    ],
  },
  {
    title: '売上・経費（管理者だけ）',
    steps: [
      '「売上・経費」画面で、月の「入力」を押して、その月の売上・仕入れ（発注書以外の分）・経費を入れます。',
      '仕入れは、発注書の合計に、手で入れた金額を足したものです。粗利・利益・利益率が自動で出ます。',
      '経費の項目は、画面の下の「経費の項目」で足したり、使わなくしたりできます。',
      '「CSV 書き出し」で、1年分を表計算ソフトに出せます。',
    ],
  },
]

export default function HelpPage() {
  const { isAdmin } = useApp()
  const [tab, setTab] = useState<'staff' | 'admin'>('staff')
  const sections = tab === 'admin' && isAdmin ? ADMIN : STAFF
  return (
    <div className="help">
      <div className="page-title">
        <h1>使い方</h1>
        <p>小売店発注管理の使い方です。分からないことは、管理者に聞いてください。</p>
      </div>
      <div className="help-pdf">
        <a className="btn small" href="/manuals/staff-manual.pdf" download="小売店発注管理_スタッフ向け使い方.pdf"><Icon name="download" />スタッフ向けの PDF をダウンロード</a>
        {isAdmin && <a className="btn small" href="/manuals/admin-manual.pdf" download="小売店発注管理_管理者向け使い方.pdf"><Icon name="download" />管理者向けの PDF をダウンロード</a>}
        <span>画面の写真に赤い枠で説明を付けた、印刷できる版です。</span>
      </div>
      {isAdmin && (
        <div className="seg help-tabs" role="tablist" aria-label="マニュアル">
          <button role="tab" aria-selected={tab === 'staff'} className={tab === 'staff' ? 'on' : undefined} onClick={() => setTab('staff')}>スタッフ向け</button>
          <button role="tab" aria-selected={tab === 'admin'} className={tab === 'admin' ? 'on' : undefined} onClick={() => setTab('admin')}>管理者向け</button>
        </div>
      )}
      <nav className="help-toc" aria-label="目次">
        {sections.map((s, i) => <a key={s.title} href={`#help-${tab}-${i}`} onClick={e => { e.preventDefault(); document.getElementById(`help-${tab}-${i}`)?.scrollIntoView({ behavior: 'smooth' }) }}>{i + 1}. {s.title}</a>)}
      </nav>
      {sections.map((s, i) => (
        <section className="panel help-section" key={s.title} id={`help-${tab}-${i}`}>
          <h2>{i + 1}. {s.title}</h2>
          <ol>{s.steps.map(t => <li key={t}>{t}</li>)}</ol>
          {s.notes && <div className="note">{s.notes.map(t => <p key={t}>{t}</p>)}</div>}
        </section>
      ))}
    </div>
  )
}
