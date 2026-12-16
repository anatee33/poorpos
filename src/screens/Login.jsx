import { loginWithGoogle } from '../lib/api'
import './googleButton.css'

const PROS = [
  { i: '🌐', t: 'เปิดในเบราว์เซอร์ / ไม่ต้องติดตั้ง', s: 'ใช้ได้ทั้งคอม มือถือ/ และแท็บเล็ต' },
  { i: '💵', t: 'คิดเงินทอนอัตโนมัติ', s: 'มีระบบรับเงินสด / และ QR พร้อมเพย์' },
  { i: '📶', t: 'เน็ตหลุดขายต่อได้', s: 'เน็ตกลับมาบิลส่งขึ้นระบบ' },
  { i: '📊', t: 'ระบบสรุปยอดขาย', s: 'รายวันและรายเดือน' },
  { i: '📱', t: 'ใช้ได้หลายเครื่อง/พร้อมกัน', s: 'เช็กยอดขายได้จากทุกที่' },
  { i: '🏷️', t: 'ตั้งเมนู ราคา /และหมวดเองได้', s: 'เหมาะกับร้านทุกประเภท' },
  { i: '📥', t: 'เก็บบิลย้อนหลัง 35\u00a0วัน', s: 'โหลดไว้เปิดใน Excel ได้' },
  { i: '🔄', t: 'ต่ออายุด้วยตัวเองเท่านั้น', s: 'ไม่มีการตัดเงินอัตโนมัติ' },
]

const CONS = [
  { i: '🔑', t: 'สมัครและล็อกอิน / เฉพาะอีเมล Google เท่านั้น' },
  { i: '📋', t: 'รองรับสูงสุด / 320 บิลต่อวัน' },
  { i: '📦', t: 'ไม่มีระบบสต็อกสินค้า' },
  { i: '🖨️', t: 'ไม่รองรับการเชื่อมต่อเครื่องพิมพ์ใบเสร็จ' },
  { i: '🏦', t: 'ไม่มีระบบตรวจสอบการโอนเงิน', s: 'ต้องเช็กในแอปธนาคารเอง' },
  { i: '📄', t: 'ไม่รองรับใบกำกับภาษี' },
  { i: '🕒', t: 'หลัง 35\u00a0วัน / รายละเอียดบิลจะถูกลบ', s: 'คงเหลือยอดรวมรายเดือน' },
  { i: '💳', t: 'ต่ออายุผ่าน QR พร้อมเพย์ / ช่องทางเดียว' },
]
const Ph = ({ text }) => text.split('/').map((x, i) => <span key={i}>{i > 0 && ' '}<span className="inline-block">{x.trim()}</span></span>)


export default function Login() {
  return (
    <div className="min-h-dvh bg-amber-50 text-stone-800">
      <header className="bg-amber-50">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
                    <span className="flex items-center gap-2 text-xl font-bold text-stone-800"><img src="/logo.svg" alt="Poor POS" className="h-9 w-9" />Poor <span className="text-emerald-600">POS</span></span>
          <button onClick={loginWithGoogle} className="rounded-full border-2 border-emerald-700 bg-emerald-200 px-4 py-1.5 font-bold text-emerald-900">เข้าสู่ระบบ</button>
        </div>
      </header>
      <section className="relative overflow-hidden bg-emerald-200 px-4 pb-14 pt-12 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-6 -top-6 h-16 w-16 rotate-12 rounded-2xl bg-blue-600 sm:h-24 sm:w-24" />
          <div className="absolute -bottom-6 -left-6 h-16 w-16 rounded-full bg-blue-600 sm:h-28 sm:w-28" />
          <div className="absolute right-12 top-20 hidden h-10 w-10 rotate-45 bg-yellow-300 sm:block" />
          <div className="absolute bottom-10 left-16 hidden h-8 w-8 rotate-12 rounded-md bg-yellow-300 sm:block" />
          <div className="absolute left-8 top-10 hidden h-0 w-0 border-b-[44px] border-l-[26px] border-r-[26px] border-b-yellow-300 border-l-transparent border-r-transparent sm:block" />
        </div>
        <div className="relative">
          <h1 className="text-5xl font-extrabold text-stone-900 md:text-6xl">Poor <span className="text-emerald-700">POS</span></h1>
          <p className="mt-3 text-2xl font-bold text-stone-800 md:text-3xl">ระบบขายของง่ายๆ ที่ไม่ธรรมดา</p>
          <p className="mt-2 text-xl font-semibold text-emerald-900">ใช้งานง่าย ไม่ต้องติดตั้ง</p>
          <div className="mx-auto mt-6 flex max-w-sm flex-col items-center">
            <div className="mb-2 origin-center scale-[1.4]"><button onClick={loginWithGoogle} className="gsi-material-button">
              <div className="gsi-material-button-state"></div>
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">Sign in with Google</span>
                <span style={{ display: 'none' }}>Sign in with Google</span>
              </div>
            </button></div>
            <p className="mt-2 text-sm text-stone-700">ใช้บัญชี Google เข้าสู่ระบบ</p>
            <p className="mt-4 text-sm text-stone-700">ขณะนี้เปิดให้ใช้เฉพาะผู้ใช้เดิม ยังไม่เปิดรับร้านใหม่</p>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="mb-6 text-center text-2xl font-bold text-stone-800">ข้อดีที่ออกแบบเพื่อคุณ</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {PROS.map((p) => (
            <div key={p.t} className="rounded-3xl border-2 border-emerald-100 bg-white p-4 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-3xl">{p.i}</div>
              <p className="mt-3 text-sm font-medium text-stone-700 md:text-lg"><Ph text={p.t} /></p>
              <p className="mt-1 text-xs text-stone-500 md:text-[15px]"><Ph text={p.s} /></p>
            </div>
          ))}
        </div>
      </section>
      <section className="relative overflow-hidden px-4 py-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block">
          <div className="absolute -left-8 bottom-6 h-24 w-24 rounded-full bg-emerald-200" />
          <div className="absolute -right-6 top-8 h-20 w-20 rotate-12 rounded-2xl bg-yellow-300" />
        </div>
        <div className="relative mx-auto max-w-5xl">
          <h2 className="mb-6 text-center text-2xl font-bold text-stone-800">สิ่งที่คุณควรรู้</h2>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {CONS.map((c) => (
              <div key={c.t} className="flex gap-3 rounded-2xl border-2 border-yellow-200 bg-white p-3">
                <span className="text-2xl">{c.i}</span>
                <div>
                  <p className="text-stone-700"><Ph text={c.t} /></p>
                  {c.s && <p className="text-sm text-stone-500">{c.s}</p>}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-center text-stone-600">รายละเอียดเต็มดู<a href="/terms" className="underline">ข้อกำหนดการใช้งาน</a></p>
        </div>
      </section>
      <footer className="px-4 py-8 text-center text-sm text-stone-500">
        <p>
          <a href="/terms" className="underline">ข้อกำหนดการใช้งาน</a> · <a href="/privacy" className="underline">นโยบายความเป็นส่วนตัว</a>
        </p>
        <p className="mt-2">ติดต่อ / แจ้งปัญหา: <a href="mailto:contact.poorpos@gmail.com" className="underline">contact.poorpos@gmail.com</a></p>
        <p className="mt-2">© 2026 Poor POS</p>
      </footer>
    </div>
  )
}