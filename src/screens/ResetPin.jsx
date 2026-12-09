import { useState } from 'react'
import { setPin as sendPin } from '../lib/api'
import { inputCls, bigBtn } from './ui'

const MSG = {
  bad_pin_format: 'PIN ต้องเป็นตัวเลข 4-6 หลัก',
  unauthorized: 'หมดเวลาเข้าสู่ระบบ กรุณาล็อกอินใหม่',
  no_store: 'ไม่พบร้านของบัญชีนี้',
  no_staff: 'ไม่พบ PIN เจ้าของร้าน',
}

// หน้าตั้ง PIN เจ้าของใหม่ (เปิดหลังล็อกอิน Google แบบบังคับถามรหัสผ่าน ใช้ได้ภายใน 10 นาที)
export default function ResetPin({ onDone }) {
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [expired, setExpired] = useState(false)

  const submit = async () => {
    setBusy(true); setMsg('')
    try {
      await sendPin({ mode: 'reset', pin })
      onDone(true)
    } catch (e) {
      if (e.message === 'need_recent_login') setExpired(true)
      else setMsg(MSG[e.message] || 'ตั้ง PIN ไม่สำเร็จ ลองใหม่อีกครั้ง')
    } finally { setBusy(false) }
  }

  const same = pin.length >= 4 && pin === pin2

  return (
    <div className="h-dvh flex items-center justify-center bg-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-emerald-700">ตั้ง PIN เจ้าของร้านใหม่</h1>
        {expired ? (
          <>
            <p className="text-rose-600">หมดเวลายืนยันตัวตน (เกิน 10 นาที) กรุณายืนยันด้วย Google อีกครั้ง</p>
            <a href="/api/auth/google?reauth=1" className={bigBtn + ' flex items-center justify-center'}>ยืนยันตัวตนด้วย Google</a>
          </>
        ) : (
          <>
            <input className={inputCls} type="password" inputMode="numeric" maxLength={6}
              placeholder="PIN ใหม่ 4-6 หลัก" value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            <input className={inputCls} type="password" inputMode="numeric" maxLength={6}
              placeholder="พิมพ์ PIN ใหม่อีกครั้ง" value={pin2}
              onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} />
            {pin2.length > 0 && !same && <p className="text-rose-600">PIN สองช่องยังไม่ตรงกัน</p>}
            <button onClick={submit} disabled={busy || !same} className={bigBtn}>
              {busy ? 'กำลังบันทึก…' : 'บันทึก PIN ใหม่'}
            </button>
            {msg && <p className="text-rose-600">{msg}</p>}
          </>
        )}
        <button onClick={() => onDone(false)} className="w-full h-12 text-stone-500 underline">ยกเลิก</button>
      </div>
    </div>
  )
}