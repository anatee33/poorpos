import { useEffect, useState } from 'react'
import { postSale, moveProduct, reorderCategories } from '../lib/api'
import { baht, sumTotal, sumQty } from '../lib/money'
import { Empty, Modal } from './ui'
import PayModal from './PayModal'
import { queue, isNet } from '../lib/queue'; import ProductIcon from '../lib/ProductIcon'

export default function Sell({ store, products, setProducts, cart, setCart, expired, say, reload, onQueued }) {
  const [cat, setCat] = useState('ทั้งหมด')
  const [sheet, setSheet] = useState(false)
  const [paying, setPaying] = useState(false)
  const [sort, setSort] = useState(false)
  const [moving, setMoving] = useState(false)
  const [clearAsk, setClearAsk] = useState(false)
  const [hot, setHot] = useState(null)
  const [dOpen, setDOpen] = useState(false)
  const [dMode, setDMode] = useState('pct')
  const [dVal, setDVal] = useState('')
  const [big, setBig] = useState(() => { try { return localStorage.getItem('pp_big') === '1' } catch { return false } })
  const toggleBig = () => setBig((b) => { const v = !b; try { localStorage.setItem('pp_big', v ? '1' : '0') } catch {} return v })
  const cats = ['ทั้งหมด', ...store.categories.filter((c) => products.some((p) => p.category === c))]
  const list = cat === 'ทั้งหมด' ? products : products.filter((p) => p.category === cat)
  const gross = sumTotal(cart)
  const dNum = parseFloat(dVal)
  const dRaw = !(dNum > 0) ? 0 : dMode === 'pct' ? Math.round((gross * Math.min(dNum, 100)) / 100) : Math.round(dNum * 100)
  const discount = Math.min(dRaw, gross)
  const total = gross - discount
  const count = sumQty(cart)
  useEffect(() => { if (cart.length === 0) { setDVal(''); setDOpen(false) } }, [cart.length])

  const add = (p) => {
    navigator.vibrate?.(20)
    setCart((c) => c.some((x) => x.i === p.id)
      ? c.map((x) => (x.i === p.id ? { ...x, q: x.q + 1 } : x))
      : [...c, { i: p.id, n: p.name, p: p.price, q: 1, icon: p.icon }])
  }
  const qty = (i, d) => setCart((c) => c.map((x) => (x.i === i ? { ...x, q: x.q + d } : x)).filter((x) => x.q > 0))
  const openPay = () => { setSheet(false); setPaying(true) }

  const move = async (id, dir) => {
    const i = list.findIndex((x) => x.id === id)
    const nb = list[dir === 'up' ? i - 1 : i + 1]
    if (!nb) return
    setHot(id)
    setMoving(true)
    try {
      await moveProduct(id, dir, nb.id)
      setProducts((ps) => {
        const a = [...ps]
        const k = a.findIndex((x) => x.id === id)
        const m = a.findIndex((x) => x.id === nb.id)
        if (k < 0 || m < 0) return ps
        const t = a[k]; a[k] = a[m]; a[m] = t
        return a
              })
      setTimeout(() => document.getElementById('sort-' + id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 150)
    } catch (e) {
      say('ย้ายไม่สำเร็จ: ' + e.message)
    }
    setMoving(false)
  }

  const moveCat = async (c, dir) => {
    const vis = store.categories.filter((x) => products.some((p) => p.category === x))
    const i = vis.indexOf(c)
    const nb = vis[dir === 'left' ? i - 1 : i + 1]
    if (!nb) return
    const order = [...store.categories]
    const a = order.indexOf(c)
    const b = order.indexOf(nb)
    order[a] = nb
    order[b] = c
    setMoving(true)
    try {
      setCat(c)
      await reorderCategories(order)
      await reload()
      setTimeout(() => document.getElementById('cat-' + c)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }), 150)
    } catch (e) {
      say('ย้ายหมวดไม่สำเร็จ: ' + e.message)
    }
    setMoving(false)
  }

  const face = (p) => (
    <>
      <ProductIcon v={p.icon} className={(big ? 'text-6xl py-2 ' : 'text-4xl py-1 ') + 'leading-none'} />
      <span className={(big ? 'text-lg ' : 'text-sm ') + 'font-medium text-center leading-tight line-clamp-2 break-words w-full'}>{p.name}</span>
      <span className={(big ? 'text-2xl ' : 'text-lg ') + 'font-bold text-emerald-700'}>{baht(p.price)}</span>
    </>
  )

  const save = async (received, pay = 0) => {
    const sale = {
      id: crypto.randomUUID(), created_at: Date.now(), total, discount, received: Math.round(received), pay,
      items: cart.map(({ i, n, p, q }) => ({ i, n, p, q })),
    }
    try {
      await postSale(sale)
    } catch (e) {
      if (!isNet(e)) {
        say(e.message === 'daily_limit' ? 'ครบ 320 บิลของวันนี้แล้ว ขายต่อได้ตั้งแต่พรุ่งนี้' : 'บันทึกไม่สำเร็จ: ' + (e.message === 'expired' ? 'แพ็กเกจหมดอายุ' : e.message))
        return false
      }
      try { await queue.add(sale) } catch { say('บันทึกไม่สำเร็จ (เก็บในเครื่องไม่ได้)'); return false }
      onQueued()
      say('📴 ออฟไลน์ เก็บบิลในเครื่องแล้ว จะส่งขึ้นเองเมื่อมีเน็ต')
    }
    setCart([]); return true
  }

  return (
    <div className="h-full flex flex-col">
      <div className="shrink-0 flex flex-col [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:items-center"><div className="flex gap-2 overflow-x-auto [@media(max-height:500px)]:flex-1 [@media(max-height:500px)]:min-w-0 [@media(max-height:500px)]:shrink px-4 pt-3 pb-2 [@media(max-height:500px)]:pt-1 [@media(max-height:500px)]:pb-1 shrink-0">
        {cats.map((c) => sort && c !== 'ทั้งหมด' ? (
          <span key={c} id={'cat-' + c} className={'shrink-0 flex items-center rounded-full border-2 h-12 [@media(max-height:500px)]:h-9 ' + (cat === c ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-stone-200 text-stone-600')}>
            <button onClick={() => moveCat(c, 'left')} disabled={moving || cats.indexOf(c) === 1} className="h-full pl-3 pr-1 disabled:opacity-30"><svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M15 5l-9 7 9 7z" /></svg></button>
            <button onClick={() => setCat(c)} className="px-1 text-lg [@media(max-height:500px)]:text-base font-medium">{c}</button>
            <button onClick={() => moveCat(c, 'right')} disabled={moving || cats.indexOf(c) === cats.length - 1} className="h-full pl-1 pr-3 disabled:opacity-30"><svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor"><path d="M9 5l9 7-9 7z" /></svg></button>
          </span>
        ) : (
          <button key={c} onClick={() => setCat(c)}
            className={'shrink-0 px-5 h-12 [@media(max-height:500px)]:h-9 rounded-full text-lg [@media(max-height:500px)]:text-base font-medium border-2 ' + (cat === c ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-stone-200 text-stone-600')}>{c}</button>
        ))}
      </div>
      <div className="flex items-center justify-end gap-2 px-4 pb-2 [@media(max-height:500px)]:pb-1 shrink-0">
        {sort ? <span className="flex-1 min-w-0 text-sm text-stone-600">เรียงหมวดที่แถบบน · แตะสินค้าแล้วกดลูกศร (เรียงในหมวดนี้)</span> : <span className="flex-1" />}
        {!sort && <button onClick={toggleBig} className="shrink-0 px-3 h-10 [@media(max-height:500px)]:h-8 rounded-full text-sm border-2 border-stone-200 bg-white text-stone-600">{big ? '🔍 ปกติ' : '🔍 เล็ก'}</button>}
        <button onClick={() => { setSort((s) => !s); setHot(null) }} disabled={expired} className={'shrink-0 px-3 h-10 [@media(max-height:500px)]:h-8 rounded-full text-sm border-2 disabled:opacity-40 ' + (sort ? 'bg-emerald-600 text-white border-emerald-600' : 'border-stone-200 bg-white text-stone-600')}>{sort ? '✅ เสร็จ' : '↕️ เรียง'}</button>
      </div>

      </div><div className="flex-1 overflow-y-auto px-4 pt-2 pb-4 [@media(max-height:500px)]:pt-1 [@media(max-height:500px)]:pb-2">
        {list.length === 0 ? <Empty icon="📦" text="ยังไม่มีสินค้า ไปเพิ่มที่เมนู “สินค้า”" /> : (
          <div className={'grid gap-2 ' + (big ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5' : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-7')}>
            {list.map((p, i) => {
              if (sort) {
                return (
                  <div key={p.id} id={'sort-' + p.id} onClick={() => setHot(p.id)} className={'rounded-2xl flex flex-col items-center gap-1 shadow-sm border-2 ' + (hot === p.id ? 'bg-emerald-100 border-emerald-600 ring-4 ring-emerald-300 ' : 'bg-white border-dashed border-emerald-300 ') + (big ? 'p-4' : 'p-2')}>
                    {face(p)}
                    <div className="flex gap-2 mt-auto pt-1 w-full">
                      <button onClick={() => move(p.id, 'up')} disabled={moving || i === 0} className={'flex-1 h-11 rounded-xl bg-emerald-600 text-white active:scale-95 ' + (i === 0 ? 'opacity-30' : '')}><svg viewBox="0 0 24 24" className="w-6 h-6 mx-auto" fill="currentColor"><path d="M15 5l-9 7 9 7z" /></svg></button>
                      <button onClick={() => move(p.id, 'down')} disabled={moving || i === list.length - 1} className={'flex-1 h-11 rounded-xl bg-emerald-600 text-white active:scale-95 ' + (i === list.length - 1 ? 'opacity-30' : '')}><svg viewBox="0 0 24 24" className="w-6 h-6 mx-auto" fill="currentColor"><path d="M9 5l9 7-9 7z" /></svg></button>
                    </div>
                  </div>
                )
              }
              const n = cart.find((x) => x.i === p.id)?.q || 0
              return (
                <button key={p.id} onClick={() => add(p)}
                  className={'relative bg-white rounded-2xl flex flex-col items-center gap-1 shadow-sm border-2 active:scale-95 ' + (big ? 'p-4 ' : 'p-2 ') + (n ? 'border-emerald-500' : 'border-transparent')}>
                  {n > 0 && <span className="absolute top-2 right-2 bg-emerald-600 text-white text-lg font-bold rounded-full min-w-9 h-9 px-2 flex items-center justify-center">{n}</span>}
                  {face(p)}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="bg-white border-t-2 border-stone-200 p-3 [@media(max-height:500px)]:p-1.5 flex gap-3 shrink-0">
        <button onClick={() => setSheet(true)} disabled={!count} className="flex-1 h-16 [@media(max-height:500px)]:h-10 [@media(max-height:500px)]:flex [@media(max-height:500px)]:items-center [@media(max-height:500px)]:justify-between [@media(max-height:500px)]:gap-2 rounded-2xl border-2 border-stone-300 text-left px-4 disabled:opacity-50">
          <div className="text-sm text-stone-500 whitespace-nowrap">🧺 {count} ชิ้น · แตะเพื่อดู</div>
          <div className="text-2xl [@media(max-height:500px)]:text-xl font-bold leading-tight">{baht(total)}</div>
        </button>
        <button onClick={openPay} disabled={!count || expired} className="h-16 [@media(max-height:500px)]:h-10 px-4 shrink-0 whitespace-nowrap rounded-2xl bg-emerald-600 text-white text-2xl [@media(max-height:500px)]:text-xl font-bold active:scale-95 disabled:bg-stone-300">💵 ชำระเงิน</button>
      </div>

      {sheet && (
        <div className="fixed inset-0 z-40 bg-black/40 flex items-end" onClick={() => setSheet(false)}>
          <div className="bg-white w-full max-h-[85dvh] [@media(max-height:500px)]:max-h-[96dvh] [@media(max-height:500px)]:h-[96dvh] [@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-2 [@media(max-height:500px)]:grid-rows-[auto_1fr] rounded-t-3xl flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 [@media(max-height:500px)]:py-1 [@media(max-height:500px)]:col-span-2 border-b-2 border-stone-100">
              <h2 className="text-2xl font-bold">🧺 ตะกร้า</h2>
              <div className="flex gap-2">
              <button onClick={() => setClearAsk(true)} className="h-11 px-4 rounded-xl text-rose-600 bg-rose-50 text-lg">ล้าง</button>
                <button onClick={() => setSheet(false)} className="h-11 w-11 rounded-xl bg-stone-100 text-xl">✕</button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-4 [@media(max-height:500px)]:col-start-1 [@media(max-height:500px)]:row-start-2 [@media(max-height:500px)]:min-h-0">
              {cart.map((x) => (
                <div key={x.i} className="flex items-center gap-3 py-3 border-b border-stone-100">
                  <ProductIcon v={x.icon} className="text-4xl" />
                  <div className="flex-1 min-w-0">
                    <div className="text-lg font-medium truncate">{x.n}</div>
                    <div className="text-stone-500">{baht(x.p)} × {x.q} = <b className="text-stone-800">{baht(x.p * x.q)}</b></div>
                  </div>
                  <button onClick={() => qty(x.i, -1)} className="w-11 h-11 rounded-xl bg-stone-100 text-2xl font-bold">−</button>
                  <span className="w-7 text-center text-xl font-bold">{x.q}</span>
                  <button onClick={() => qty(x.i, 1)} className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 text-2xl font-bold">+</button>
                </div>
              ))}
            </div>
            <div className="p-4 [@media(max-height:500px)]:p-2 border-t-2 border-stone-100 space-y-3 [@media(max-height:500px)]:space-y-2 [@media(max-height:500px)]:col-start-2 [@media(max-height:500px)]:row-start-2 [@media(max-height:500px)]:min-h-0 [@media(max-height:500px)]:overflow-y-auto [@media(max-height:500px)]:border-t-0 [@media(max-height:500px)]:border-l-2">
              {dOpen ? (
                <div className="rounded-2xl bg-stone-50 p-3 space-y-2 [@media(max-height:500px)]:p-2 [@media(max-height:500px)]:space-y-1.5">
                  <div className="flex gap-2">
                    <button onClick={() => { setDMode('pct'); setDVal('') }} className={'flex-1 h-11 [@media(max-height:500px)]:h-9 rounded-xl border-2 text-lg [@media(max-height:500px)]:text-base font-medium ' + (dMode === 'pct' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-stone-200 text-stone-600')}>% เปอร์เซ็นต์</button>
                    <button onClick={() => { setDMode('baht'); setDVal('') }} className={'flex-1 h-11 [@media(max-height:500px)]:h-9 rounded-xl border-2 text-lg [@media(max-height:500px)]:text-base font-medium ' + (dMode === 'baht' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-stone-200 text-stone-600')}>฿ บาท</button>
                  </div>
                  {dMode === 'pct' && (
                    <div className="flex gap-2">
                      {[5, 10, 15, 20].map((n) => (
                        <button key={n} onClick={() => setDVal(String(n))} className="flex-1 h-11 [@media(max-height:500px)]:h-9 rounded-xl bg-white border-2 border-stone-200 text-lg [@media(max-height:500px)]:text-base font-medium">{n}%</button>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2 items-center [@media(max-height:500px)]:col-span-2">
                    <input value={dVal} onChange={(e) => setDVal(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder={dMode === 'pct' ? 'ลดกี่ %' : 'ลดกี่บาท'} className="flex-1 min-w-0 h-12 rounded-xl border-2 border-stone-200 px-3 text-lg" />
                    <button onClick={() => { setDVal(''); setDOpen(false) }} className="h-12 px-3 rounded-xl text-rose-600 bg-rose-50 text-lg">ไม่ลด</button>
                    <button onClick={() => setDOpen(false)} className="h-12 px-3 rounded-xl bg-emerald-600 text-white text-lg">ตกลง</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setDOpen(true)} className="text-emerald-700 underline text-lg">{discount > 0 ? '✎ แก้ส่วนลด' : '+ ส่วนลด'}</button>
              )}
              {discount > 0 && (
                <div className="text-stone-600 space-y-1">
                  <div className="flex justify-between"><span>ยอดก่อนลด</span><span>{baht(gross)}</span></div>
                  <div className="flex justify-between text-rose-600"><span>ส่วนลด{dMode === 'pct' ? ' ' + Math.min(dNum, 100) + '%' : ''}</span><span>−{baht(discount)}</span></div>
                </div>
              )}
              <div className="flex justify-between items-end"><span className="text-xl text-stone-500">รวมทั้งหมด</span><span className="text-4xl [@media(max-height:500px)]:text-2xl font-bold text-emerald-700">{baht(total)}</span></div>
              <button onClick={openPay} disabled={!count || expired} className="w-full h-20 [@media(max-height:500px)]:h-12 rounded-2xl bg-emerald-600 text-white text-3xl [@media(max-height:500px)]:text-2xl font-bold disabled:bg-stone-300">💵 ชำระเงิน</button>
            </div>
          </div>
        </div>
      )}
      {clearAsk && (
        <Modal>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">ล้างตะกร้า?</h2>
            <p className="text-lg text-stone-600">สินค้าในตะกร้าทั้งหมดจะถูกเอาออก</p>
            <button onClick={() => { setCart([]); setSheet(false); setClearAsk(false) }} className="w-full h-16 rounded-2xl bg-rose-600 text-white text-2xl font-bold">ล้างตะกร้า</button>
            <button onClick={() => setClearAsk(false)} className="w-full h-14 rounded-2xl bg-stone-100 text-stone-700 text-xl font-bold">ยกเลิก</button>
          </div>
        </Modal>
      )}

      {paying && <PayModal store={store} total={total} onClose={() => setPaying(false)} onConfirm={save} reload={reload} say={say} />}
    </div>
  )
}