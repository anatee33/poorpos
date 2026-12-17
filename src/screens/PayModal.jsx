import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { updateStore } from '../lib/api'
import { getBlessing } from '../lib/blessing'
import { baht, toSatang } from '../lib/money'
import { promptPayPayload } from '../lib/promptpay'
import { Modal, inputCls } from './ui'

export default function PayModal({ store, total, onClose, onConfirm, reload, say }) {
  const [mode, setMode] = useState('cash')
  const [recv, setRecv] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const [blessing, setBlessing] = useState('')
  const [qr, setQr] = useState('')
  const [editId, setEditId] = useState(false)
  const [ppId, setPpId] = useState('')
  const r = toSatang(recv || 0); const sel = (satang) => recv !== '' && Math.round(r) === satang; const stick = { position: 'sticky', bottom: 0, boxShadow: '0 -8px 0 0 #fff, 0 20px 0 0 #fff' }
  const enough = r >= total
  const fitBig = (s) => (s.length <= 6 ? 'text-5xl' : s.length === 7 ? 'text-4xl' : 'text-3xl')
  const fitSm = (s) => (s.length <= 5 ? 'text-3xl' : s.length <= 7 ? 'text-2xl' : s.length <= 8 ? 'text-xl' : 'text-sm')
  const totalStr = String(baht(total))
  const changeStr = recv === '' ? '—' : String(baht(Math.abs(r - total)))
  const notes = [20, 50, 100, 500, 1000].filter((n) => n * 100 > total).slice(0, 3)
  const hasId = !!store.promptpay_id && !editId
  const idOk = /^(\d{10}|\d{13}|\d{15})$/.test(ppId)

  useEffect(() => {
    if (mode !== 'qr' || !hasId) return
    QRCode.toDataURL(promptPayPayload(store.promptpay_id, total), { margin: 1, width: 360 })
      .then(setQr).catch(() => setQr(''))
  }, [mode, hasId, store.promptpay_id, total])

  const finish = async (received, pay) => {
    setBusy(true)
    const ok = await onConfirm(received, pay)
    setBusy(false)
    if (ok) {
      setDone({ change: received - total, pay })
      getBlessing(store.id, total).then(setBlessing)
    }
  }

  const saveId = async () => {
    setBusy(true)
    try {
      await updateStore({ promptpay_id: ppId })
    } catch (e) {
      setBusy(false)
      return say(e.status === 401 ? 'หมดเวลาล็อกอิน กรุณาเข้าสู่ระบบใหม่' : 'บันทึกเลขพร้อมเพย์ไม่สำเร็จ')
    }
    setBusy(false)
    setEditId(false)
    reload()
  }

  if (done) return (
    <Modal>
      <div className="text-center space-y-4 py-4 [@media(max-height:500px)]:space-y-2 [@media(max-height:500px)]:py-0">
        <div className="text-7xl [@media(max-height:500px)]:text-4xl">✅</div>
        <div className="text-3xl [@media(max-height:500px)]:text-2xl font-bold">ขายเรียบร้อย!</div>
        {done.pay === 0 && (
          <div className="bg-amber-100 rounded-2xl p-5 [@media(max-height:500px)]:p-2"><div className="text-xl [@media(max-height:500px)]:text-base text-stone-600">เงินทอน</div><div className="text-6xl [@media(max-height:500px)]:text-4xl font-bold text-amber-700">{baht(done.change)}</div></div>
        )}
        <div className="min-h-[3.5rem] [@media(max-height:500px)]:min-h-0 flex items-center justify-center px-2 text-xl [@media(max-height:500px)]:text-base text-stone-600">{blessing ? '"' + blessing + '"' : ''}</div>
        <button onClick={onClose} className="w-full h-20 [@media(max-height:500px)]:h-14 rounded-2xl bg-emerald-600 text-white text-2xl font-bold">เริ่มบิลใหม่</button>
      </div>
    </Modal>
  )

  const tab = (k, label) => (
    <button onClick={() => setMode(k)} className={'flex-1 h-12 [@media(max-height:500px)]:h-10 rounded-xl text-lg font-bold ' + (mode === k ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-600')}>{label}</button>
  )

  return (
    <Modal>
      <div className="space-y-4 [@media(max-height:500px)]:space-y-0 [@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-[2fr_3fr] [@media(max-height:500px)]:gap-4">
        <div className="space-y-4 [@media(max-height:500px)]:space-y-2">
          <div className="flex justify-between items-center"><h2 className="text-2xl font-bold">รับเงิน</h2><button onClick={onClose} className="h-11 w-11 [@media(max-height:500px)]:h-9 [@media(max-height:500px)]:w-9 rounded-xl bg-stone-100 text-xl">✕</button></div>
          <div className="flex gap-2 [@media(max-height:500px)]:flex-col">
            <div className="flex-[65] min-w-0 [@media(max-height:500px)]:flex-none bg-emerald-50 rounded-2xl p-4 [@media(max-height:500px)]:p-2 text-center"><div className="text-lg [@media(max-height:500px)]:text-base text-stone-600">ต้องจ่าย</div><div className={'whitespace-nowrap font-bold text-emerald-700 [@media(max-height:500px)]:text-4xl ' + fitBig(totalStr)}>{totalStr}</div></div>
            {mode === 'cash' && (
              <div className={'flex-[35] min-w-0 overflow-hidden [@media(max-height:500px)]:flex-none rounded-2xl p-2 text-center flex flex-col justify-center ' + (recv === '' ? 'bg-amber-50' : enough ? 'bg-amber-100' : 'bg-rose-100')}>
                <div className="text-sm text-stone-600">{recv !== '' && !enough ? 'ขาดอีก' : 'เงินทอน'}</div>
                <div className={'whitespace-nowrap font-bold [@media(max-height:500px)]:text-3xl ' + (recv === '' ? 'text-amber-300' : enough ? 'text-amber-700' : 'text-rose-600') + ' ' + fitSm(changeStr)}>{changeStr}</div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 [@media(max-height:500px)]:space-y-2">
          <div className="flex gap-2">{tab('cash', '💵 เงินสด')}{tab('qr', '📱 QR พร้อมเพย์')}</div>

          {mode === 'cash' && (
            <>
              <div className="flex gap-2">
                <button onClick={() => setRecv(String(total / 100))} className={'flex-1 h-14 [@media(max-height:500px)]:h-12 rounded-xl border-2 text-xl font-bold ' + (sel(total) ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-emerald-50 border-emerald-300 text-emerald-700')}>พอดี</button>
                {notes.map((n) => <button key={n} onClick={() => setRecv(String(n))} className={'flex-1 h-14 [@media(max-height:500px)]:h-12 rounded-xl border-2 text-2xl [@media(max-height:500px)]:text-xl font-bold ' + (sel(n * 100) ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-stone-300')}>{n}</button>)}
              </div>
              <input type="number" inputMode="decimal" placeholder="หรือพิมพ์จำนวนเงิน" value={recv} onChange={(e) => { if (e.target.value.length <= 7) setRecv(e.target.value) }}
                className="w-full h-14 [@media(max-height:500px)]:h-12 rounded-xl border-2 border-stone-300 px-4 text-3xl [@media(max-height:500px)]:text-2xl text-center font-bold focus:border-emerald-500 outline-none" />
              <button onClick={() => finish(r, 0)} disabled={!enough || busy} style={stick} className="w-full h-20 [@media(max-height:500px)]:h-14 rounded-2xl bg-emerald-600 text-white text-3xl [@media(max-height:500px)]:text-2xl font-bold disabled:bg-stone-300">✔ ยืนยันการขาย</button>
            </>
          )}

          {mode === 'qr' && !hasId && (
            <div className="space-y-3">
              <p className="text-stone-600 [@media(max-height:500px)]:text-sm">ใส่เลขพร้อมเพย์ของร้าน แนะนำ<b>เบอร์มือถือ 10 หลัก</b> (ใช้เลขบัตรประชาชน/ภาษี 13 หลักได้ แต่เลขจะปรากฏใน QR ที่ลูกค้าสแกน)</p>
              <input inputMode="numeric" maxLength={15} placeholder="เช่น 0812345678" value={ppId} onChange={(e) => setPpId(e.target.value.replace(/\D/g, ''))} className={inputCls + ' text-center text-2xl'} />
              <button onClick={saveId} disabled={!idOk || busy} className="w-full h-16 [@media(max-height:500px)]:h-12 rounded-2xl bg-emerald-600 text-white text-2xl font-bold disabled:bg-stone-300">บันทึกเลขพร้อมเพย์</button>
            </div>
          )}

          {mode === 'qr' && hasId && (
            <div className="space-y-3 [@media(min-height:501px)_and_(max-height:760px)]:space-y-2 [@media(max-height:500px)]:space-y-1 text-center">
              {qr ? <img src={qr} alt="QR พร้อมเพย์" className="mx-auto w-48 h-48 [@media(min-height:501px)_and_(max-height:760px)]:w-40 [@media(min-height:501px)_and_(max-height:760px)]:h-40 [@media(max-height:500px)]:w-36 [@media(max-height:500px)]:h-36" /> : <div className="h-48 [@media(min-height:501px)_and_(max-height:760px)]:h-40 [@media(max-height:500px)]:h-36 flex items-center justify-center text-stone-400">กำลังสร้าง QR…</div>}<button onClick={() => { setPpId(''); setEditId(true) }} className="block mx-auto text-sm text-stone-400 border-b border-stone-300">เปลี่ยนเลขพร้อมเพย์</button>
              <p className="text-red-600 font-bold [@media(max-height:500px)]:text-xs [@media(max-height:500px)]:leading-tight">ตรวจสอบเงินเข้าด้วยตัวเองทุกครั้ง</p>
              <button onClick={() => finish(total, 1)} disabled={busy || !qr} style={stick} className="w-full h-20 [@media(max-height:500px)]:h-14 rounded-2xl bg-emerald-600 text-white text-2xl [@media(max-height:500px)]:text-xl font-bold disabled:bg-stone-300">✔ ได้รับเงินแล้ว ยืนยันการขาย</button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
