import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { inputCls, bigBtn } from './ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const run = async (fn) => {
    setBusy(true); setMsg('')
    const { error } = await fn()
    setBusy(false)
    if (error) setMsg(error.message)
    return !error
  }
  const send = async () => {
    if (await run(() => supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } }))) setSent(true)
  }
  const verify = () => run(() => supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' }))
  const google = () => run(() => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }))

  return (
    <div className="h-dvh flex items-center justify-center bg-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm space-y-4">
        <h1 className="text-3xl font-bold text-emerald-700">🛒 Poor POS</h1>
        {!sent ? (
          <>
            <input type="email" inputMode="email" autoComplete="email" placeholder="อีเมลของคุณ" value={email}
              onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            <button onClick={send} disabled={busy || !email.includes('@')} className={bigBtn}>ส่งรหัสเข้าอีเมล</button>
            <div className="text-center text-stone-400">หรือ</div>
            <button onClick={google} disabled={busy}
              className="w-full h-16 rounded-2xl border-2 border-stone-300 text-xl font-bold active:scale-95">เข้าสู่ระบบด้วย Google</button>
          </>
        ) : (
          <>
            <p className="text-stone-600">ส่งรหัส 6 หลักไปที่ {email} แล้ว</p>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="รหัส 6 หลัก" value={code}
              onChange={(e) => setCode(e.target.value)} className={inputCls + ' text-center text-3xl tracking-widest'} />
            <button onClick={verify} disabled={busy || code.trim().length < 6} className={bigBtn}>ยืนยันรหัส</button>
            <button onClick={() => { setSent(false); setCode('') }} className="w-full h-12 text-stone-500">เปลี่ยนอีเมล</button>
          </>
        )}
        {msg && <p className="text-rose-600">{msg}</p>}
      </div>
    </div>
  )
}
