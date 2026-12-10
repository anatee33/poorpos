import { useState } from 'react'
import { setPin as sendPin } from '../lib/api'
import { inputCls, bigBtn } from './ui'
import RecoveryCode from './RecoveryCode'

const MSG = {
  bad_pin_format: 'PIN ต้องเป็นตัวเลข 4-6 หลัก',
  bad_recovery_code: 'รหัสกู้คืนไม่ถูกต้อง ตรวจแล้วลองใหม่',
  locked: 'ใส่รหัสผิดหลายครั้ง ถูกล็อกชั่วคราว 5 นาที แล้วลองใหม่',
  no_recovery: 'ร้านนี้ยังไม่มีรหัสกู้คืน จึงรีเซ็ต PIN ด้วยตัวเองไม่ได้ ติดต่อ contact.poorpos@gmail.com',
  no_store: 'ไม่พบร้านของบัญชีนี้',
  no_staff: 'ไม่พบ PIN เจ้าของร้าน',
}

// หน้าตั้ง PIN เจ้าของใหม่ (ลืม PIN): ต้องล็อกอิน Google อยู่ และใส่รหัสกู้คืนของร้านให้ถูก
export default function ResetPin({ onDone }) {
  const [code, setCode] = useState('')
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [expired, setExpired] = useState(false)
  const [newCode, setNewCode] = useState('') // รหัสกู้คืนใหม่หลังรีเซ็ตสำเร็จ (รหัสเก่าใช้ไม่ได้แล้ว)

  const submit = async () => {
    setBusy(true); setMsg('')
    try {
      const d = await sendPin({ mode: 'reset', pin, recovery_code: code })
      if (d && d.recovery_code) setNewCode(d.recovery_code)
      else onDone(true)
    } catch (e) {
      if (e.message === 'unauthorized') setExpired(true)
      else setMsg(MSG[e.message] || 'ตั้ง PIN ไม่สำเร็จ ลองใหม่อีกครั้ง')
    } finally { setBusy(false) }
  }

  const same = pin.length >= 4 && pin === pin2
  const codeOk = code.replace(/[^A-Z0-9]/g, '').length >= 12

  if (newCode) {
    return <RecoveryCode code={newCode} onDone={() => onDone(true)} title="ตั้ง PIN ใหม่แล้ว จดรหัสกู้คืนใหม่" />
  }

  return (
    <div className="h-dvh overflow-y-auto flex items-center justify-center bg-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-emerald-700">ลืม PIN เจ้าของร้าน</h1>
        {expired ? (
          <>
            <p className="text-rose-600">หมดเวลาเข้าสู่ระบบ กรุณาล็อกอินด้วย Google อีกครั้ง</p>
            <a href="/api/auth/google" className={bigBtn + ' flex items-center justify-center'}>ล็อกอินด้วย Google</a>
          </>
        ) : (
          <>
            <p className="text-stone-600">ใส่รหัสกู้คืนที่จดไว้ตอนสร้างร้าน แล้วตั้ง PIN ใหม่</p>
            <input className={inputCls + ' text-center tracking-widest'} maxLength={14} autoCapitalize="characters"
              autoComplete="off" placeholder="XXXX-XXXX-XXXX" value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))} />
            <input className={inputCls} type="password" inputMode="numeric" maxLength={6}
              placeholder="PIN ใหม่ 4-6 หลัก" value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            <input className={inputCls} type="password" inputMode="numeric" maxLength={6}
              placeholder="พิมพ์ PIN ใหม่อีกครั้ง" value={pin2}
              onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} />
            {pin2.length > 0 && !same && <p className="text-rose-600">PIN สองช่องยังไม่ตรงกัน</p>}
            <button onClick={submit} disabled={busy || !same || !codeOk} className={bigBtn}>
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