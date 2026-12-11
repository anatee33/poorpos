import { bigBtn } from './ui'
import { loginWithGoogle } from '../lib/api'

const PROS = [
  'ไม่ต้องติดตั้ง',
  'ขายง่าย ใช้ง่าย คิดเงินทอนอัตโนมัติ',
  'มีระบบรับเงินสด และ QR พร้อมเพย์',
  'ดูยอดขายและสรุปบิลรายวัน ย้อนหลัง 7\u00a0วัน',
  'ล็อกอินได้หลายเครื่อง ดูยอดขายได้ทุกที่',
  'เพิ่มสินค้าได้เองทุกชนิด เหมาะกับร้านค้าหลากหลายประเภท',
  'ดาวน์โหลดบิลเป็นไฟล์ Excel เก็บไว้เองได้',
  'ต่ออายุด้วยตัวเองเท่านั้น ไม่มีการหักเงินอัตโนมัติ',
]

const CONS = [
  'ล็อกอินได้เฉพาะอีเมล Google เท่านั้น',
  'ดูรายละเอียดบิลย้อนหลังได้ 35\u00a0วัน',
  'รองรับสูงสุด 320 บิลต่อวัน',
  'ไม่มีระบบสต็อกสินค้า',
  'ไม่รองรับการเชื่อมต่อเครื่องพิมพ์ใบเสร็จ',
  'ต่ออายุผ่าน QR พร้อมเพย์ช่องทางเดียว',
  'ระบบไม่ตรวจสอบการโอนเงินให้ ต้องเช็กในแอปธนาคารเอง',
]

export default function Login() {
  return (
    <div className="min-h-dvh flex flex-col items-center gap-6 bg-amber-50 px-4 py-10">
      <div className="w-full max-w-sm text-center space-y-2 rounded-3xl bg-emerald-100 px-6 py-6">
        <h1 className="text-5xl font-bold text-emerald-700">🛒 Poor POS</h1>
        <p className="text-2xl font-bold text-stone-800">POS ไม่ต้องติดตั้ง</p>
        <p className="text-lg text-stone-600">ระบบขายของง่ายๆ ที่ไม่ธรรมดา</p>
      </div>
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm">
        <button onClick={loginWithGoogle} className={bigBtn}>
          เข้าสู่ระบบด้วย Google
        </button>
      </div>
      <div className="w-full max-w-3xl grid gap-6 md:grid-cols-2">
        <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 shadow-sm">
          <h2 className="text-xl font-bold text-emerald-800 mb-3">ข้อดี</h2>
          <ul className="space-y-2 text-stone-700">
            {PROS.map((t) => (
              <li key={t} className="flex gap-2"><span className="font-bold text-emerald-600">✓</span><span>{t}</span></li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col bg-stone-100 border border-stone-200 rounded-3xl p-6 shadow-sm">
          <h2 className="text-xl font-bold text-stone-700 mb-3">ข้อจำกัด</h2>
          <ul className="space-y-2 text-stone-700">
            {CONS.map((t) => (
              <li key={t} className="flex gap-2"><span className="text-stone-400">•</span><span>{t}</span></li>
            ))}
          </ul>
          <p className="mt-auto pt-4 text-stone-500">รายละเอียดเต็มดู<a href="/terms" className="underline">ข้อกำหนดการใช้งาน</a></p>
        </div>
      </div>
      <p className="text-sm text-stone-500">
        <a href="/terms" className="underline">ข้อกำหนดการใช้งาน</a> · <a href="/privacy" className="underline">นโยบายความเป็นส่วนตัว</a>
      </p>
    </div>
  )
}