import { useState } from 'react'
import { bigBtn } from './ui'

// หน้าแสดงรหัสกู้คืนเจ้าของร้าน (โชว์ครั้งเดียว) ต้องติ๊กว่าจดแล้วถึงไปต่อได้
export default function RecoveryCode({ code, onDone, title = 'รหัสกู้คืนของร้านคุณ' }) {
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {}
  }

  return (
    <div className="h-dvh overflow-y-auto flex items-center justify-center bg-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-emerald-700">{title}</h1>
        <p className="text-stone-700">
          ถ้าลืม PIN เจ้าของร้าน ต้องใช้รหัสนี้เท่านั้นถึงตั้ง PIN ใหม่ได้ รหัสนี้แสดง <b>ครั้งเดียว</b> หลังจากนี้ดูอีกไม่ได้
        </p>
        <div className="rounded-2xl bg-amber-100 py-5 text-center text-3xl font-bold tracking-widest text-stone-800 select-all">
          {code}
        </div>
        <button onClick={copy} className="w-full h-12 rounded-2xl bg-stone-100 text-stone-700 text-lg font-bold">
          {copied ? 'คัดลอกแล้ว' : 'คัดลอกรหัส'}
        </button>
        <ul className="list-disc pl-5 text-stone-600 space-y-1">
          <li>จดลงกระดาษหรือเก็บไว้ในที่ที่เจ้าของร้านเท่านั้นเข้าถึงได้</li>
          <li>อย่าบอกพนักงาน ใครมีรหัสนี้จะตั้ง PIN เจ้าของใหม่ได้</li>
        </ul>
        <label className="flex items-start gap-3 text-lg text-stone-800">
          <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
          <span>ฉันจดรหัสนี้เก็บไว้แล้ว</span>
        </label>
        <button onClick={onDone} disabled={!saved} className={bigBtn}>ไปต่อ</button>
      </div>
    </div>
  )
}