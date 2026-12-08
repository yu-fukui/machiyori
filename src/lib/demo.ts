/** デモ版（machiyori.pages.dev）はログインなしで見られるようにする（代表 2026-12-08「小売店のデモはログイン無しで見れるように」）。
 *  画面を開くと、見本用のスタッフアカウント「demo」で自動でログインする。
 *  - 「demo」アカウントは管理者が「スタッフ」画面で、権限「スタッフ」・下のパスワードで作る（管理者にはしない）
 *  - このパスワードは公開のデモ用。ほかのアカウントに使わない
 *  - デモのアカウントでは、メール・FAX の送信と Google ドライブへの保存はしない */
export const DEMO_LOGIN_ID = 'demo'
export const DEMO_PASSWORD = 'yulab-demo-2026'
export const DEMO_EMAIL = 'demo@machiyori.invalid'

/** ログアウトしたら、そのタブでは自動ログインしない（ほかの ID で入れるように） */
const SKIP_KEY = 'machiyori-demo-skip'
export const demoSkipped = () => { try { return sessionStorage.getItem(SKIP_KEY) === '1' } catch { return false } }
export const skipDemo = () => { try { sessionStorage.setItem(SKIP_KEY, '1') } catch { /* 保存できなくても続ける */ } }
export const resumeDemo = () => { try { sessionStorage.removeItem(SKIP_KEY) } catch { /* 同上 */ } }

let active = false
export const isDemo = () => active
export const setDemoActive = (v: boolean) => { active = v }
