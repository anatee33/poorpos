import { useCallback, useEffect, useState } from 'react'
import { getSummary, getMonthly, voidSale, deleteStore, createRecovery, setPin as sendPin, updateStore } from '../lib/api'
import { baht } from '../lib/money'
import { Empty, Modal, inputCls } from './ui'
import RecoveryCode from './RecoveryCode'
import { makeShareCard, shareCard } from '../lib/shareCard'

const bkk = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })

const monthName = (m) => new Date(m + '-01T00:00:00+07:00').toLocaleDateString('th-TH', { month: 'short', year: 'numeric' })

const DAILY_LIMIT = 320
const WARN_AT = 256

const VOID_ERR = {
  bad_pin: 'PIN ไม่ถูกต้อง',
  locked: 'ใส่ PIN ผิดหลายครั้ง ล็อกไว้ 5 นาที',
  already_voided: 'บิลนี้ถูกยกเลิกไปแล้ว',
  not_found: 'ไม่พบบิลนี้',
  no_staff: 'ไม่พบ PIN เจ้าของร้าน',
  unauthorized: 'หมดเวลาล็อกอิน กรุณาเข้าสู่ระบบใหม่',
}

const DEL_ERR = {
  bad_pin: 'PIN ไม่ถูกต้อง',
  bad_confirm: 'ชื่อร้านที่พิมพ์ไม่ตรงกับชื่อร้านจริง',
  locked: 'ใส่ PIN ผิดหลายครั้ง ล็อกไว้ 5 นาที',
  no_store: 'ไม่พบร้านนี้แล้ว',
  no_staff: 'ไม่พบ PIN เจ้าของร้าน',
  unauthorized: 'หมดเวลาล็อกอิน กรุณาเข้าสู่ระบบใหม่',
}

const REC_ERR = {
  bad_pin: 'PIN ไม่ถูกต้อง',
  bad_pin_format: 'PIN ต้องเป็นตัวเลข 4-6 หลัก',
  locked: 'ใส่ PIN ผิดหลายครั้ง ล็อกไว้ 5 นาที',
  no_store: 'ไม่พบร้านนี้แล้ว',
  no_staff: 'ไม่พบ PIN เจ้าของร้าน',
  unauthorized: 'หมดเวลาล็อกอิน กรุณาเข้าสู่ระบบใหม่',
}

const NAME_ERR = {
  bad_name: 'ชื่อร้านต้องยาว 1-60 ตัวอักษร',
  no_store: 'ไม่พบร้านนี้แล้ว',
  unauthorized: 'หมดเวลาล็อกอิน กรุณาเข้าสู่ระบบใหม่',
}

const PIN_ERR = {
  bad_old_pin: 'PIN เดิมไม่ถูกต้อง',
  bad_pin_format: 'PIN ต้องเป็นตัวเลข 4-6 หลัก',
  locked: 'ใส่ PIN ผิดหลายครั้ง ล็อกไว้ 5 นาที',
  no_store: 'ไม่พบร้านนี้แล้ว',
  no_staff: 'ไม่พบ PIN เจ้าของร้าน',
  unauthorized: 'หมดเวลาล็อกอิน กรุณาเข้าสู่ระบบใหม่',
}

export default function Summary({ say, store, reload }) {
  const [week, setWeek] = useState([])
  const [top, setTop] = useState([])
  const [bills, setBills] = useState([])
  const [target, setTarget] = useState(null)
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const [delName, setDelName] = useState('')
  const [delPin, setDelPin] = useState('')
  const [delBusy, setDelBusy] = useState(false)
  const [pinOpen, setPinOpen] = useState(false)
  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [pinBusy, setPinBusy] = useState(false)
  const [recOpen, setRecOpen] = useState(false)
  const [recPin, setRecPin] = useState('')
  const [recBusy, setRecBusy] = useState(false)
  const [recCode, setRecCode] = useState('')
  const [nameOpen, setNameOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [nameBusy, setNameBusy] = useState(false)
  const [showShop, setShowShop] = useState(true)
  const [shareBusy, setShareBusy] = useState(false)
  const [preview, setPreview] = useState(null); const [period, setPeriod] = useState('day')
  const [tab, setTab] = useState('week')
  const [months, setMonths] = useState(null)
  const [monthsBusy, setMonthsBusy] = useState(false)
  const refresh = async () => { setLoading(true); await Promise.all([load(), tab === 'month' ? fetchMonths() : null, new Promise((r) => setTimeout(r, 400))]); setLoading(false) }
  const today = bkk()
  const thisMonth = today.slice(0, 7)

  const fetchMonths = async () => {
    setMonthsBusy(true)
    try {
      setMonths(await getMonthly())
    } catch {
      say('โหลดยอดรายเดือนไม่สำเร็จ')
    }
    setMonthsBusy(false)
  }
  const openMonths = () => { setTab('month'); fetchMonths() }

  const load = useCallback(async () => {
    try {
      const d = await getSummary()
      setWeek(d.week || [])
      setTop(d.top || [])
      setBills(d.bills || [])
    } catch {
      say('โหลดยอดไม่สำเร็จ')
    }
  }, [])
  useEffect(() => { load() }, [load])
  const [loading, setLoading] = useState(false)
  const row = week.find((r) => r.day === today) || { bills: 0, total: 0, qr_total: 0, discount: 0 }
  const pinOk = /^\d{4,6}$/.test(pin)
  const delPinOk = /^\d{4,6}$/.test(delPin)
  const changeOk = /^\d{4,6}$/.test(oldPin) && /^\d{4,6}$/.test(newPin)
  const recPinOk = /^\d{4,6}$/.test(recPin)
  const n = bills.length; const bestDay = week.length > 1 ? Math.max(...week.map((r) => r.total)) : -1; const bestMonth = months && months.length > 1 ? Math.max(...months.map((r) => r.total)) : -1

  const closeVoid = () => { setTarget(null); setPin('') }
  const closeDel = () => { setDelOpen(false); setDelName(''); setDelPin('') }
  const closePin = () => { setPinOpen(false); setOldPin(''); setNewPin('') }
  const closeRec = () => { setRecOpen(false); setRecPin('') }

  const doVoid = async () => {
    setBusy(true)
    try {
      await voidSale(target.id, target.created_at, pin)
      closeVoid()
      say('ยกเลิกบิลแล้ว')
      load()
    } catch (e) {
      if (e.message === 'already_voided') { closeVoid(); load() }
      if (e.message === 'bad_pin') setPin('')
      say(VOID_ERR[e.message] || 'ยกเลิกบิลไม่สำเร็จ')
    }
    setBusy(false)
  }

  const doDelete = async () => {
    setDelBusy(true)
    try {
      await deleteStore(delPin, delName.trim())
      say('ลบร้านแล้ว')
      setTimeout(() => window.location.reload(), 800)
      return
    } catch (e) {
      if (e.message === 'bad_pin') setDelPin('')
      say(DEL_ERR[e.message] || 'ลบร้านไม่สำเร็จ')
    }
    setDelBusy(false)
  }

  const doChangePin = async () => {
    setPinBusy(true)
    try {
      await sendPin({ mode: 'change', old_pin: oldPin, pin: newPin })
      closePin()
      say('เปลี่ยน PIN แล้ว')
    } catch (e) {
      if (e.message === 'bad_old_pin') setOldPin('')
      say(PIN_ERR[e.message] || 'เปลี่ยน PIN ไม่สำเร็จ')
    }
    setPinBusy(false)
  }

  const doRecovery = async () => {
    setRecBusy(true)
    try {
      const d = await createRecovery(recPin)
      closeRec()
      setRecCode(d.recovery_code)
    } catch (e) {
      if (e.message === 'bad_pin') setRecPin('')
      say(REC_ERR[e.message] || 'สร้างรหัสกู้คืนไม่สำเร็จ')
    }
    setRecBusy(false)
  }

  const openName = () => { setNewName(store.name); setNameOpen(true) }
  const doRename = async () => {
    setNameBusy(true)
    try {
      await updateStore({ name: newName.trim() })
      setNameOpen(false)
      say('เปลี่ยนชื่อร้านแล้ว')
      reload()
    } catch (e) {
      say(NAME_ERR[e.message] || 'เปลี่ยนชื่อร้านไม่สำเร็จ')
    }
    setNameBusy(false)
  }

  const doShare = async () => {
    setShareBusy(true)
    try {
      setShowShop(true); setPeriod('day')
      const blob = await buildCard(true, 'day')
      setPreview({ blob, url: URL.createObjectURL(blob) })
    } catch {
      say('สร้างรูปไม่สำเร็จ')
    }
    setShareBusy(false)
  }

  const buildCard = async (show, per = period) => { if (per !== 'month') return makeShareCard({ shopName: store.name, showShop: show, total: row.total, qr: row.qr_total, discount: row.discount, bills: row.bills, trophy: row.total > 0 && row.total === bestDay }); const list = await getMonthly(); setMonths(list); const r = list.find((x) => x.m === thisMonth) || { bills: 0, total: 0, qr_total: 0 }; const best = Math.max(...list.map((x) => x.total)); return makeShareCard({ shopName: store.name, showShop: show, total: r.total, qr: r.qr_total, discount: 0, bills: r.bills, month: thisMonth, trophy: list.length > 1 && r.total > 0 && r.total === best }) }

  const toggleShop = async () => {
    const next = !showShop
    setShowShop(next)
    try {
      const blob = await buildCard(next)
      if (preview) URL.revokeObjectURL(preview.url)
      setPreview({ blob, url: URL.createObjectURL(blob) })
    } catch {
      say('สร้างรูปไม่สำเร็จ')
    }
  }

  const switchPeriod = async (per) => { if (per === period) return; try { const blob = await buildCard(showShop, per); setPeriod(per); if (preview) URL.revokeObjectURL(preview.url); setPreview({ blob, url: URL.createObjectURL(blob) }) } catch { say('สร้างรูปไม่สำเร็จ') } }; const closePreview = () => {
    if (preview) URL.revokeObjectURL(preview.url)
    setPreview(null)
  }

  const sendShare = async () => {
    const r = await shareCard(preview.blob, 'poorpos-' + (period === 'month' ? thisMonth : today) + '.png')
    if (r === 'cancel') return
    closePreview()
    if (r === 'downloaded') say('บันทึกรูปแล้ว')
    else say('แชร์รูปแล้ว')
  }

  // โชว์รหัสกู้คืนใหม่เต็มจอ (ครั้งเดียว) ทับหน้านี้จนกว่าจะกดไปต่อ
  if (recCode) {
    return (
      <div className="fixed inset-0 z-50">
        <RecoveryCode code={recCode} onDone={() => setRecCode('')} title="รหัสกู้คืนใหม่ของร้าน (รหัสเก่าใช้ไม่ได้แล้ว)" />
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto p-4 space-y-5">
        <div className="flex items-center justify-between px-1">
          <span className="text-lg text-stone-500">
            {new Date().toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          <button onClick={refresh} disabled={loading} className="h-10 px-4 rounded-xl bg-white shadow-sm active:scale-95 disabled:opacity-60">{loading ? '⏳ กำลังโหลด…' : '🔄 รีเฟรช'}</button>
        </div>

        {n >= WARN_AT && (
          <div className={'rounded-2xl p-4 text-lg ' + (n >= DAILY_LIMIT ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>
            {n >= DAILY_LIMIT ? 'ครบ ' + DAILY_LIMIT + ' บิลของวันนี้แล้ว ขายต่อได้ตั้งแต่พรุ่งนี้' : 'ใกล้ครบเพดานแล้ว วันนี้ขายได้สูงสุด ' + DAILY_LIMIT + ' บิล (ตอนนี้ ' + n + ' บิล)'}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 relative bg-emerald-600 text-white rounded-3xl p-6">
            <button onClick={doShare} disabled={shareBusy || row.bills === 0} className="absolute top-4 right-4 z-10 h-10 px-3 rounded-full bg-white/20 text-sm font-bold active:scale-95 disabled:opacity-40">{shareBusy ? '⏳' : '📤 แชร์'}</button>
            <div className="text-xl opacity-90">💰 ขายได้วันนี้</div>
            <div className="text-6xl font-bold mt-1">{baht(row.total)}</div>
            {row.discount > 0 && <div className="text-lg opacity-90 mt-1">🏷️ ลดไป {baht(row.discount)} (ยอดนี้หักส่วนลดแล้ว)</div>}
          </div>
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="text-lg text-stone-500">📋 จำนวนบิล</div>
            <div className="text-4xl font-bold">{row.bills} บิล</div>
          </div>
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="text-lg text-stone-500">📈 เฉลี่ย/บิล</div>
            <div className="text-4xl font-bold">{baht(row.bills ? Math.round(row.total / row.bills) : 0)}</div>
          </div>
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="text-lg text-stone-500">💵 เงินสด</div>
            <div className="text-3xl font-bold">{baht(row.total - row.qr_total)}</div>
          </div>
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="text-lg text-stone-500">📱 QR</div>
            <div className="text-3xl font-bold">{baht(row.qr_total)}</div>
          </div>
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
          <div className="flex gap-2 mb-3">
            <button onClick={() => setTab('week')} className={'flex-1 h-12 rounded-full text-lg font-bold ' + (tab === 'week' ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-600')}>📅 7 วันล่าสุด</button>
            <button onClick={openMonths} className={'flex-1 h-12 rounded-full text-lg font-bold ' + (tab === 'month' ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-600')}>รายเดือน</button>
          </div>
          {tab === 'month' && monthsBusy && !months && <div className="text-stone-400">กำลังโหลด…</div>}
          {tab === 'month' && months && months.length === 0 && <div className="text-stone-400">ยังไม่มียอดขาย</div>}
          {tab === 'month' && months && months.map((r) => (
            <div key={r.m} className="flex justify-between items-center py-2 text-lg border-b border-stone-100 last:border-0">
              <span>
                {monthName(r.m)}{r.total > 0 && r.total === bestMonth && <span className="ml-2">🏆</span>}
                {r.m === thisMonth && <span className="block text-sm text-stone-400">เดือนนี้ (ยังไม่ครบเดือน)</span>}
              </span>
              <span><span className="text-stone-400 mr-3">{r.bills} บิล</span><b>{baht(r.total)}</b></span>
            </div>
          ))}
          {tab === 'week' && week.length === 0 && <div className="text-stone-400">ยังไม่มียอดขาย</div>}
          {tab === 'week' && [...week].reverse().map((r) => (
            <div key={r.day} className="flex justify-between py-2 text-lg border-b border-stone-100 last:border-0">
              <span>{new Date(r.day + 'T00:00:00+07:00').toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' })}{r.total > 0 && r.total === bestDay && <span className="ml-2">🏆</span>}</span>
              <span><span className="text-stone-400 mr-3">{r.bills} บิล</span><b>{baht(r.total)}</b></span>
            </div>
          ))}
        </section>

        <section className="bg-white rounded-3xl p-5 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">⬇️ บิลย้อนหลัง 35 วัน</h2>
          <p className="text-stone-600 mb-3">รายละเอียดบิล โหลดไว้เปิดใน Excel ได้</p>
          <a href="/api/export" download className="flex items-center justify-center w-full h-14 rounded-2xl bg-emerald-600 text-white text-xl font-bold">ดาวน์โหลดบิล</a>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-2xl font-bold">📋 บิลวันนี้</h2>
            <span className="text-lg text-stone-500">{n}/{DAILY_LIMIT} บิล</span>
          </div>
          {bills.length === 0 && <Empty icon="😴" text="วันนี้ยังไม่มีการขาย" />}
          {bills.map((b) => (
            <div key={b.id} className={'bg-white rounded-2xl p-4 shadow-sm ' + (b.voided_at ? 'opacity-60' : '')}>
              <div className="flex items-center justify-between">
                <span className="text-lg text-stone-500">
                  🕒 {new Date(b.created_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.{b.pay === 1 ? ' · QR' : ''}
                </span>
                <span className={'text-2xl font-bold ' + (b.voided_at ? 'line-through text-stone-400' : 'text-emerald-700')}>{baht(b.total)}</span>
              </div>
              <div className="text-stone-600 mt-1">{b.items.map((i) => i.n + ' ×' + i.q).join(' · ')}</div>
              {b.discount > 0 && <div className="text-rose-600">🏷️ ลด {baht(b.discount)}</div>}
              {b.voided_at ? (
                <div className="flex justify-end mt-2 text-rose-500">ยกเลิกแล้ว</div>
              ) : (
                <div className="flex justify-end mt-2">
                  <button onClick={() => { setTarget(b); setPin('') }} className="h-10 px-4 rounded-xl bg-rose-50 text-rose-600 font-bold">ยกเลิกบิล</button>
                </div>
              )}
            </div>
          ))}
        </section>

        <section className="bg-white rounded-3xl p-5 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">✏️ ชื่อร้าน</h2>
          <p className="text-stone-600 mb-3">ชื่อร้านที่แสดงมุมซ้ายบนของหน้าจอ</p>
          <button onClick={openName} className="w-full h-14 rounded-2xl bg-emerald-600 text-white text-xl font-bold">แก้ชื่อร้าน</button>
        </section>

        <section className="bg-white rounded-3xl p-5 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">🔑 PIN เจ้าของร้าน</h2>
          <p className="text-stone-600 mb-3">PIN ใช้ยืนยันการยกเลิกบิลและลบร้าน</p>
          <button onClick={() => setPinOpen(true)} className="w-full h-14 rounded-2xl bg-emerald-600 text-white text-xl font-bold">เปลี่ยน PIN</button>
          <p className="text-stone-600 mt-4 mb-2">ลืม PIN? ใช้รหัสกู้คืนที่จดไว้ตอนสร้างร้านเพื่อตั้ง PIN ใหม่</p>
          <a href="/?resetpin=1" className="flex items-center justify-center w-full h-14 rounded-2xl bg-stone-100 text-stone-700 text-xl font-bold">ลืม PIN</a>
          <p className="text-stone-600 mt-4 mb-2">ทำรหัสกู้คืนหาย? สร้างรหัสใหม่ได้ด้วย PIN ปัจจุบัน (รหัสเดิมจะใช้ไม่ได้อีก)</p>
          <button onClick={() => setRecOpen(true)} className="w-full h-14 rounded-2xl bg-stone-100 text-stone-700 text-xl font-bold">สร้างรหัสกู้คืนใหม่</button>
        </section>

        <section className="bg-white rounded-3xl p-5 shadow-sm">
          <h2 className="text-2xl font-bold mb-2">⚠️ ลบร้านถาวร</h2>
          <p className="text-stone-600 mb-3">ลบร้านนี้พร้อมข้อมูลทั้งหมด (บิล ยอดสรุป สินค้า PIN) ลบแล้วกู้คืนไม่ได้ แนะนำให้ดาวน์โหลดบิลเก็บไว้ก่อน</p>
          <button onClick={() => setDelOpen(true)} className="w-full h-14 rounded-2xl bg-rose-50 text-rose-600 text-xl font-bold">ลบร้านนี้</button>
        </section>
      </div>

      {target && (
        <Modal>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">ยกเลิกบิล</h2>
              <button onClick={closeVoid} className="h-11 w-11 rounded-xl bg-stone-100 text-xl">✕</button>
            </div>
            <div className="bg-rose-50 rounded-2xl p-4 text-center">
              <div className="text-lg text-stone-600">ยอดบิลที่จะยกเลิก</div>
              <div className="text-4xl font-bold text-rose-600">{baht(target.total)}</div>
            </div>
            <p className="text-stone-600">ใส่ PIN เจ้าของร้าน (4-6 หลัก) เพื่อยืนยัน</p>
            <input type="password" inputMode="numeric" maxLength={6} placeholder="PIN" value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} className={inputCls + ' text-center text-3xl'} />
            <button onClick={doVoid} disabled={!pinOk || busy}
              className="w-full h-16 rounded-2xl bg-rose-600 text-white text-2xl font-bold disabled:bg-stone-300">ยืนยันยกเลิกบิล</button>
          </div>
        </Modal>
      )}

      {pinOpen && (
        <Modal>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">เปลี่ยน PIN</h2>
              <button onClick={closePin} className="h-11 w-11 rounded-xl bg-stone-100 text-xl">✕</button>
            </div>
            <p className="text-stone-600">PIN เดิม</p>
            <input type="password" inputMode="numeric" maxLength={6} placeholder="PIN เดิม" value={oldPin}
              onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))} className={inputCls + ' text-center text-3xl'} />
            <p className="text-stone-600">PIN ใหม่ (ตัวเลข 4-6 หลัก)</p>
            <input type="password" inputMode="numeric" maxLength={6} placeholder="PIN ใหม่" value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} className={inputCls + ' text-center text-3xl'} />
            <button onClick={doChangePin} disabled={!changeOk || pinBusy}
              className="w-full h-16 rounded-2xl bg-emerald-600 text-white text-2xl font-bold disabled:bg-stone-300">บันทึก PIN ใหม่</button>
          </div>
        </Modal>
      )}

      {recOpen && (
        <Modal>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">สร้างรหัสกู้คืนใหม่</h2>
              <button onClick={closeRec} className="h-11 w-11 rounded-xl bg-stone-100 text-xl">✕</button>
            </div>
            <p className="text-stone-600">ใส่ PIN เจ้าของร้านปัจจุบัน (4-6 หลัก) เพื่อยืนยัน รหัสใหม่จะแสดงครั้งเดียว</p>
            <input type="password" inputMode="numeric" maxLength={6} placeholder="PIN" value={recPin}
              onChange={(e) => setRecPin(e.target.value.replace(/\D/g, ''))} className={inputCls + ' text-center text-3xl'} />
            <button onClick={doRecovery} disabled={!recPinOk || recBusy}
              className="w-full h-16 rounded-2xl bg-emerald-600 text-white text-2xl font-bold disabled:bg-stone-300">สร้างรหัสใหม่</button>
          </div>
        </Modal>
      )}

      {nameOpen && (
        <Modal>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">แก้ชื่อร้าน</h2>
              <button onClick={() => setNameOpen(false)} className="h-11 w-11 rounded-xl bg-stone-100 text-xl">✕</button>
            </div>
            <p className="text-stone-600">พิมพ์ชื่อร้านใหม่ (ไม่เกิน 60 ตัวอักษร)</p>
            <input placeholder="ชื่อร้านใหม่" maxLength={60} value={newName} onChange={(e) => setNewName(e.target.value)} className={inputCls} />
            <button onClick={doRename} disabled={!newName.trim() || newName.trim() === store.name || nameBusy}
              className="w-full h-16 rounded-2xl bg-emerald-600 text-white text-2xl font-bold disabled:bg-stone-300">บันทึกชื่อร้าน</button>
          </div>
        </Modal>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 bg-[#04201a]/90 backdrop-blur-md p-4">
          <div className="mx-auto h-full w-full max-w-md landscape:max-w-3xl flex flex-col justify-center gap-4 landscape:grid landscape:grid-cols-[1fr_17rem] landscape:grid-rows-[1fr_auto_auto_1fr] landscape:gap-6">
            <div className="landscape:col-start-2 landscape:row-start-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-2xl landscape:text-xl whitespace-nowrap font-bold text-white">{period === 'month' ? 'การ์ดยอดขายรายเดือน' : 'การ์ดยอดขายรายวัน'}</h2>
                <button onClick={closePreview} className="h-11 w-11 shrink-0 rounded-xl bg-white/15 text-xl text-white">✕</button>
              </div>
              <div className="mt-2 flex gap-2"><button onClick={() => switchPeriod('day')} className={'h-9 px-4 rounded-full text-sm font-bold ' + (period === 'day' ? 'bg-emerald-500 text-white' : 'bg-white/15 text-[#AFC0B7]')}>รายวัน</button><button onClick={() => switchPeriod('month')} className={'h-9 px-4 rounded-full text-sm font-bold ' + (period === 'month' ? 'bg-emerald-500 text-white' : 'bg-white/15 text-[#AFC0B7]')}>รายเดือน</button></div><button onClick={toggleShop} className="mt-2 flex items-center gap-2 text-[13px] text-[#AFC0B7]">
                <span className={'relative inline-block h-5 w-9 rounded-full transition-colors ' + (showShop ? 'bg-emerald-500' : 'bg-white/25')}>
                  <span className={'absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ' + (showShop ? 'left-[18px]' : 'left-0.5')} />
                </span>
                แสดงชื่อร้านบนการ์ด
              </button>
            </div>
            <div className="min-h-0 flex items-center justify-center landscape:col-start-1 landscape:row-start-1 landscape:row-span-4">
              <img src={preview.url} alt="ตัวอย่างการ์ดยอดขาย" className="mx-auto w-[85%] max-h-[60vh] landscape:h-[85%] landscape:max-h-none object-contain" />
            </div>
            <button onClick={sendShare} className="h-16 landscape:h-14 landscape:col-start-2 landscape:row-start-3 rounded-2xl bg-emerald-600 text-white text-2xl landscape:text-xl font-bold">📤 แชร์การ์ดนี้</button>
          </div>
        </div>
      )}

      {delOpen && (
        <Modal>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">ลบร้านถาวร</h2>
              <button onClick={closeDel} className="h-11 w-11 rounded-xl bg-stone-100 text-xl">✕</button>
            </div>
            <div className="bg-rose-50 rounded-2xl p-4 text-rose-700">ข้อมูลร้านทั้งหมดจะหายถาวร กู้คืนไม่ได้</div>
            <p className="text-stone-600">พิมพ์ชื่อร้านให้ตรงทุกตัวอักษร (ชื่อที่เห็นมุมซ้ายบน)</p>
            <input placeholder="ชื่อร้าน" value={delName} onChange={(e) => setDelName(e.target.value)} className={inputCls} />
            <p className="text-stone-600">ใส่ PIN เจ้าของร้าน (4-6 หลัก)</p>
            <input type="password" inputMode="numeric" maxLength={6} placeholder="PIN" value={delPin}
              onChange={(e) => setDelPin(e.target.value.replace(/\D/g, ''))} className={inputCls + ' text-center text-3xl'} />
            <button onClick={doDelete} disabled={!delPinOk || !delName.trim() || delBusy}
              className="w-full h-16 rounded-2xl bg-rose-600 text-white text-2xl font-bold disabled:bg-stone-300">ยืนยันลบร้านถาวร</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
