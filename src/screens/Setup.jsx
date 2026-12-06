import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { inputCls, bigBtn } from './ui'

export default function Setup({ onDone }) {
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const create = async () => {
    setBusy(true); setMsg('')
    const { error } = await supabase.rpc('create_store', { p_name: name.trim(), p_owner_pin: pin })
    if (error) { setBusy(false); return setMsg(error.message) }
    onDone()
  }

  return (
    <div className="h-dvh flex items-center justify-center bg-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold">ตั้งค่าร้านของคุณ</h1>
        <label className="block"><span className="text-lg">ชื่อร้าน</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls + ' mt-1'} /></label>
        <label className="block"><span className="text-lg">PIN เจ้าของ (ตัวเลข 4–6 หลัก)</span>
          <input type="password" inputMode="numeric" maxLength={6} value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} className={inputCls + ' mt-1 tracking-widest'} /></label>
        <p className="text-stone-500">ใช้ PIN นี้ยกเลิกบิลและจัดการพนักงาน ทดลองใช้ฟรี 30 วัน</p>
        <button onClick={create} disabled={busy || !name.trim() || pin.length < 4} className={bigBtn}>เริ่มใช้งาน</button>
        {msg && <p className="text-rose-600">{msg}</p>}
      </div>
    </div>
  )
}
