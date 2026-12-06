import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { baht } from '../lib/money'
import { Modal, Empty, inputCls } from './ui'

const bkk = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })
const ERR = {
  bad_pin: 'PIN ไม่ถูกต้อง',
  locked: 'ใส่ PIN ผิดหลายครั้ง ล็อกไว้ 5 นาที',
  not_found: 'ไม่พบบิล หรือถูกยกเลิกไปแล้ว',
  forbidden: 'ทำรายการไม่ได้ (แพ็กเกจหมดอายุ?)',
  no_staff: 'ไม่พบบัญชีเจ้าของ',
}

export default function Summary({ store, expired, say }) {
  const [week, setWeek] = useState([])
  const [top, setTop] = useState([])
  const [bills, setBills] = useState([])
  const [target, setTarget] = useState(null)
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const today = bkk()

  const load = useCallback(async () => {
    const t = bkk()
    const from = bkk(new Date(Date.now() - 6 * 864e5))
    const [rep, tp, list] = await Promise.all([
      supabase.rpc('report_range', { p_store: store.id, p_from: from, p_to: t }),
      supabase.rpc('top_items', { p_store: store.id, p_from: t, p_to: t, p_limit: 5 }),
      supabase.from('sales').select('id,created_at,items,total,pay,voided_at')
        .eq('store_id', store.id).gte('created_at', t + 'T00:00:00+07:00')
        .order('created_at', { ascending: false }).limit(200),
    ])
    if (rep.error || list.error) return say('โหลดยอดไม่สำเร็จ')
    setWeek(rep.data || []); setTop(tp.data || []); setBills(list.data || [])
  }, [store.id])
  useEffect(() => { load() }, [load])

  const row = week.find((r) => r.day === today) || { bills: 0, total: 0, qr_total: 0 }
  const closeVoid = () => { setTarget(null); setPin(''); setErr('') }

  const doVoid = async () => {
    setBusy(true); setErr('')
    const { data, error } = await supabase.rpc('void_sale', { p_store: store.id, p_sale: target.id, p_owner_pin: pin })
    setBusy(false)
    if (error) return setErr(error.message)
    if (data !== 'ok') return setErr(ERR[data] || data)
    closeVoid(); say('ยกเลิกบิลแล้ว'); load()
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto p-4 space-y-5">
        <div className="flex items-center justify-between px-1">
          <span className="text-lg text-stone-500">
            {new Date().toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          <button onClick={load} className="h-10 px-4 rounded-xl bg-white shadow-sm">🔄 รีเฟรช</button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 bg-emerald-600 text-white rounded-3xl p-6">
            <div className="text-xl opacity-90">💰 ขายได้วันนี้</div>
            <div className="text-6xl font-bold mt-1">{baht(row.total)}</div>
          </div>
          <div className="bg-white rounded-3xl p-5 shadow-sm"><div className="text-lg text-stone-500">🧾 จำนวนบิล</div><div className="text-4xl font-bold">{row.bills} บิล</div></div>
          <div className="bg-white rounded-3xl p-5 shadow-sm"><div className="text-lg text-stone-500">📈 เฉลี่ย/บิล</div><div className="text-4xl font-bold">{baht(row.bills ? Math.round(row.total / row.bills) : 0)}</div></div>
          <div className="bg-white rounded-3xl p-5 shadow-sm"><div className="text-lg text-stone-500">💵 เงินสด</div><div className="text-3xl font-bold">{baht(row.total - row.qr_total)}</div></div>
          <div className="bg-white rounded-3xl p-5 shadow-sm"><div className="text-lg text-stone-500">📱 QR</div><div className="text-3xl font-bold">{baht(row.qr_total)}</div></div>
        </div>

        {top.length > 0 && (
          <section className="bg-white rounded-3xl p-5 shadow-sm">
            <h2 className="text-2xl font-bold mb-3">🔥 ขายดีวันนี้</h2>
            {top.map((t, i) => (
              <div key={t.name} className="flex items-center gap-3 py-2 text-lg">
                <span className="w-6 text-stone-400 font-bold">{i + 1}</span>
                <span className="flex-1 truncate">{t.name}</span>
                <span className="font-bold">{t.qty} ชิ้น</span>
              </div>
            ))}
          </section>
        )}

        <section className="bg-white rounded-3xl p-5 shadow-sm">
          <h2 className="text-2xl font-bold mb-3">📅 7 วันล่าสุด</h2>
          {week.length === 0 && <div className="text-stone-400">ยังไม่มียอดขาย</div>}
          {[...week].reverse().map((r) => (
            <div key={r.day} className="flex justify-between py-2 text-lg border-b border-stone-100 last:border-0">
              <span>{new Date(r.day + 'T00:00:00+07:00').toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <span><span className="text-stone-400 mr-3">{r.bills} บิล</span><b>{baht(r.total)}</b></span>
            </div>
          ))}
        </section>

        <section className="space-y-2">
          <h2 className="text-2xl font-bold px-1">🧾 บิลวันนี้</h2>
          {bills.length === 0 && <Empty icon="😴" text="วันนี้ยังไม่มีการขาย" />}
          {bills.map((b) => (
            <div key={b.id} className={'bg-white rounded-2xl p-4 shadow-sm ' + (b.voided_at ? 'opacity-60' : '')}>
              <div className="flex items-center justify-between">
                <span className="text-lg text-stone-500">
                  🕒 {new Date(b.created_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น. {b.pay === 1 ? '· QR' : ''}
                </span>
                <span className={'text-2xl font-bold ' + (b.voided_at ? 'line-through text-stone-400' : 'text-emerald-700')}>{baht(b.total)}</span>
              </div>
              <div className="text-stone-600 mt-1">{b.items.map((i) => i.n + ' ×' + i.q).join('  ·  ')}</div>
              <div className="flex justify-end mt-2">
                {b.voided_at
                  ? <span className="h-10 px-4 flex items-center text-rose-500">ยกเลิกแล้ว</span>
                  : <button onClick={() => setTarget(b)} disabled={expired} className="h-10 px-4 rounded-xl bg-stone-100 text-stone-500 disabled:opacity-40">ยกเลิกบิล</button>}
              </div>
            </div>
          ))}
        </section>
      </div>

      {target && (
        <Modal>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">ยกเลิกบิล {baht(target.total)}</h2>
            <p className="text-stone-600">ใส่ PIN เจ้าของร้านเพื่อยืนยัน ยอดขายจะถูกหักออก</p>
            <input type="password" inputMode="numeric" maxLength={6} autoFocus placeholder="PIN เจ้าของ" value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} className={inputCls + ' text-center text-3xl tracking-widest'} />
            {err && <p className="text-rose-600">{err}</p>}
            <div className="flex gap-3">
              <button onClick={closeVoid} className="flex-1 h-16 rounded-2xl bg-stone-100 text-xl">ไม่ยกเลิก</button>
              <button onClick={doVoid} disabled={busy || pin.length < 4} className="flex-1 h-16 rounded-2xl bg-rose-600 text-white text-xl font-bold disabled:bg-stone-300">ยืนยัน</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
