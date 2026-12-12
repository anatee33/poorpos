import { loginWithGoogle } from '../lib/api'

const PROS = [
  { i: '🌐', t: 'ไม่ต้องติดตั้ง' },
  { i: '👆', t: 'ขายง่าย ใช้ง่าย คิดเงินทอนอัตโนมัติ' },
  { i: '💵', t: 'มีระบบรับเงินสด และ QR พร้อมเพย์' },
  { i: '📊', t: 'ดูยอดขายรายวันในแอป ย้อนหลัง 7\u00a0วัน' },
  { i: '📱', t: 'ล็อกอินได้หลายเครื่อง ดูยอดขายได้ทุกที่' },
  { i: '🏷️', t: 'เพิ่มสินค้าได้เองทุกชนิด เหมาะกับร้านค้าหลากหลายประเภท' },
  { i: '📥', t: 'ดาวน์โหลดบิลเป็นไฟล์ Excel เก็บไว้เองได้' },
  { i: '🔄', t: 'ต่ออายุด้วยตัวเองเท่านั้น ไม่มีการหักเงินอัตโนมัติ' },
]

const CONS = [
  { i: '🔑', t: 'ล็อกอินได้เฉพาะอีเมล Google เท่านั้น' },
  { i: '🕒', t: 'เก็บรายละเอียดบิล 35\u00a0วัน (ดาวน์โหลดเก็บไว้เองได้)' },
  { i: '🧾', t: 'รองรับสูงสุด 320 บิลต่อวัน' },
  { i: '📦', t: 'ไม่มีระบบสต็อกสินค้า' },
  { i: '🖨️', t: 'ไม่รองรับการเชื่อมต่อเครื่องพิมพ์ใบเสร็จ' },
  { i: '💳', t: 'ต่ออายุผ่าน QR พร้อมเพย์ช่องทางเดียว' },
  { i: '🏦', t: 'ระบบไม่ตรวจสอบการโอนเงินให้ ต้องเช็กในแอปธนาคารเอง' },
]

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
          <div className="mx-auto mt-8 max-w-sm">
            <button onClick={loginWithGoogle} className="w-full rounded-full border-2 border-blue-600 bg-white px-6 py-4 text-xl font-bold text-stone-800 shadow-[0_0_0_6px_rgba(37,99,235,0.2)]">
              เข้าสู่ระบบด้วย Google
            </button>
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
              <p className="mt-3 text-sm font-medium text-stone-700 md:text-base">{p.t}</p>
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
                <p className="text-stone-700">{c.t}</p>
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
        <p className="mt-2">ติดต่อ: <a href="mailto:contact.poorpos@gmail.com" className="underline">contact.poorpos@gmail.com</a></p>
        <p className="mt-2">© 2026 Poor POS</p>
      </footer>
    </div>
  )
}