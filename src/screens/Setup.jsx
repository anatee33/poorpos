import { useEffect, useRef, useState } from 'react'
import { createStore, logout } from '../lib/api'
import { inputCls, bigBtn } from './ui'
import RecoveryCode from './RecoveryCode'

// Site key ของ Turnstile (ไม่ลับ ใส่ในหน้าเว็บได้)
const SITE_KEY = '0x4AAAAAAGnD2EjPvQGH9a2D'

const MSG = {
  bad_name: 'ชื่อร้านต้องมี 1-60 ตัวอักษร',
  bad_pin: 'PIN ต้องเป็นตัวเลข 4-6 หลัก',
  already_has_store: 'บัญชีนี้มีร้านแล้ว',
  unauthorized: 'หมดเวลาเข้าสู่ระบบ กรุณาล็อกอินใหม่',
  signup_closed: 'ขณะนี้ปิดรับร้านใหม่ชั่วคราว กรุณาลองใหม่ภายหลัง',
  signup_full: 'ขณะนี้รับร้านใหม่เต็มชั่วคราว กรุณาลองใหม่พรุ่งนี้',
  bad_captcha: 'ยืนยันตัวตนไม่ผ่าน กรุณาลองใหม่อีกครั้ง',
}

export default function Setup({ onDone }) {
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [ts, setTs] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [code, setCode] = useState('') // รหัสกู้คืนที่เพิ่งออก (โชว์ครั้งเดียวก่อนเข้าแอป)
  const boxRef = useRef(null)
  const idRef = useRef(null)

  // โหลดสคริปต์ Turnstile แล้ววาดกล่องยืนยันตัวตน
  useEffect(() => {
    let dead = false
    const mount = () => {
      if (dead || !window.turnstile || !boxRef.current || idRef.current != null) return
      idRef.current = window.turnstile.render(boxRef.current, {
        sitekey: SITE_KEY,
        callback: (t) => setTs(t),
        'expired-callback': () => setTs(''),
        'error-callback': () => setTs(''),
      })
    }
    if (window.turnstile) mount()
    else {
      let s = document.getElementById('cf-ts')
      if (!s) {
        s = document.createElement('script')
        s.id = 'cf-ts'
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        s.async = true
        document.head.appendChild(s)
      }
      s.addEventListener('load', mount)
    }
    return () => {
      dead = true
      if (idRef.current != null && window.turnstile) {
        try { window.turnstile.remove(idRef.current) } catch {}
      }
      idRef.current = null
    }
  }, [])

  const submit = async () => {
    setBusy(true); setMsg('')
    try {
      const d = await createStore(name.trim(), pin, ts)
      // ถ้ามีรหัสกู้คืน ต้องโชว์ก่อน (ยังไม่เรียก onDone เพราะจะพาเข้าแอปทันที)
      if (d && d.recovery_code) setCode(d.recovery_code)
      else await onDone()
    } catch (e) {
      if (e.message === 'already_has_store') return onDone()
      setMsg(MSG[e.message] || 'สร้างร้านไม่สำเร็จ ลองใหม่อีกครั้ง')
      // โทเคนใช้ได้ครั้งเดียว ต้องขอใหม่ทุกครั้งที่ส่งไม่สำเร็จ
      setTs('')
      if (idRef.current != null && window.turnstile) {
        try { window.turnstile.reset(idRef.current) } catch {}
      }
    } finally { setBusy(false) }
  }

  const signOut = async () => {
    try { await logout() } catch {}
    window.location.reload()
  }

  if (code) return <RecoveryCode code={code} onDone={onDone} title="ร้านสร้างเสร็จแล้ว จดรหัสกู้คืนก่อนเริ่มใช้" />

  return (
    <div className="h-dvh flex items-center justify-center bg-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-emerald-700">ตั้งค่าร้านใหม่</h1>
        <input className={inputCls} placeholder="ชื่อร้าน" value={name} onChange={(e) => setName(e.target.value)} />
        <input className={inputCls} type="password" inputMode="numeric" maxLength={6}
          placeholder="PIN เจ้าของ 4-6 หลัก" value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
        <div ref={boxRef} className="flex justify-center" />
        <button onClick={submit} disabled={busy || !name.trim() || pin.length < 4 || !ts} className={bigBtn}>
          {busy ? 'กำลังสร้าง…' : 'สร้างร้าน'}
        </button>
        {msg && <p className="text-rose-600">{msg}</p>}
        <button onClick={signOut} className="w-full text-center text-sm text-stone-500 underline">ออกจากระบบ / ใช้บัญชี Google อื่น</button>
      </div>
    </div>
  )
}