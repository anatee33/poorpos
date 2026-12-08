import { useState } from 'react'
import { createStore } from '../lib/api'
import { inputCls, bigBtn } from './ui'

const MSG = {
  bad_name: 'ชื่อร้านต้องมี 1-60 ตัวอักษร',
  bad_pin: 'PIN ต้องเป็นตัวเลข 4-6 หลัก',
  already_has_store: 'บัญชีนี้มีร้านแล้ว',
  unauthorized: 'หมดเวลาเข้าสู่ระบบ กรุณาล็อกอินใหม่',
  signup_closed: 'ขณะนี้ปิดรับร้านใหม่ชั่วคราว กรุณาลองใหม่ภายหลัง',
  signup_full: 'ขณะนี้รับร้านใหม่เต็มชั่วคราว กรุณาลองใหม่พรุ่งนี้',
}

export default function Setup({ onDone }) {
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const submit = async () => {
    setBusy(true); setMsg('')
    try {
      await createStore(name.trim(), pin)
      await onDone()
    } catch (e) {
      if (e.message === 'already_has_store') return onDone()
      setMsg(MSG[e.message] || 'สร้างร้านไม่สำเร็จ ลองใหม่อีกครั้ง')
    } finally { setBusy(false) }
  }

  return (
    <div className="h-dvh flex items-center justify-center bg-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-emerald-700">ตั้งค่าร้านใหม่</h1>
        <input className={inputCls} placeholder="ชื่อร้าน" value={name} onChange={(e) => setName(e.target.value)} />
        <input className={inputCls} type="password" inputMode="numeric" maxLength={6}
          placeholder="PIN เจ้าของ 4-6 หลัก" value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
        <button onClick={submit} disabled={busy || !name.trim() || pin.length < 4} className={bigBtn}>
          {busy ? 'กำลังสร้าง…' : 'สร้างร้าน'}
        </button>
        {msg && <p className="text-rose-600">{msg}</p>}
      </div>
    </div>
  )
}