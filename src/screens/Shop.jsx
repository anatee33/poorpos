import { useCallback, useEffect, useState } from 'react'
import { getProducts, logout, postSale } from '../lib/api'
import { sumQty } from '../lib/money'
import Sell from './Sell'
import Products from './Products'
import Summary from './Summary'
import { Modal } from './ui'
import { queue, isNet } from '../lib/queue'

const KEY = 'pp_products'

export default function Shop({ store, reload }) {
  const [tab, setTab] = useState('sell')
  const [cart, setCart] = useState([])
  const [toast, setToast] = useState('')
  const [pending, setPending] = useState(0)
  const [ask, setAsk] = useState('')
  const [products, setProducts] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
  })
  const expired = new Date(store.expires_at) < new Date()
  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 2500) }

  // โหลดสินค้าจากเซิร์ฟเวอร์ (ถ้าเน็ตหลุดจะใช้ของที่เก็บไว้ในเครื่อง)
  useEffect(() => {
    getProducts().then((list) => setProducts(list)).catch(() => {})
  }, [])

  const countPending = useCallback(async () => {
    try { setPending((await queue.all()).length) } catch {}
  }, [])

  // ส่งบิลที่ค้างในเครื่องขึ้นเซิร์ฟเวอร์ (ส่งซ้ำได้ เซิร์ฟเวอร์ไม่บันทึกซ้ำ)
  const flush = useCallback(async () => {
    let dropped = 0
    try {
      for (const row of await queue.all()) {
        try {
          await postSale(row)
        } catch (e) {
          if (isNet(e)) break
          if (e.message === 'daily_limit' || /^bad_/.test(e.message)) {
            await queue.remove(row.id)
            dropped++
          }
          continue
        }
        await queue.remove(row.id)
      }
    } catch {}
    if (dropped > 0) say('มี ' + dropped + ' บิลไม่ถูกบันทึก (เกินเพดานของวันนั้น หรือข้อมูลบิลไม่ถูกต้อง)')
    countPending()
  }, [countPending])

  useEffect(() => {
    flush()
    window.addEventListener('online', flush)
    const t = setInterval(flush, 60000)
    return () => { window.removeEventListener('online', flush); clearInterval(t) }
  }, [flush])

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(products)) } catch {} }, [products])

  const signOut = async () => {
    try { await logout() } catch {}
    try { localStorage.removeItem(KEY) } catch {}
    window.location.reload()
  }

  const onLogo = () => {
    if (cart.length === 0) window.location.reload()
    else setAsk('refresh')
  }
  const confirmAsk = () => {
    if (ask === 'logout') signOut()
    else window.location.reload()
  }

  const tabs = [['sell', '🛍️', 'ขายของ'], ['products', '📦', 'สินค้า'], ['summary', '📊', 'ยอดวันนี้']]
  return (
    <div className="h-dvh [@media(min-width:768px)_and_(min-height:600px)]:fixed [@media(min-width:768px)_and_(min-height:600px)]:inset-0 [@media(min-width:768px)_and_(min-height:600px)]:h-auto flex flex-col bg-amber-50 text-stone-800 select-none">
      <header className="bg-emerald-600 text-white px-4 py-3 [@media(max-height:500px)]:py-1 flex justify-between items-center shadow">
        <h1 className="text-2xl [@media(max-height:500px)]:text-lg font-bold truncate flex items-center gap-2">
          <button onClick={onLogo} aria-label="รีเฟรช" className="shrink-0 active:scale-90 transition-transform"><img src="/logo.svg" alt="" className="h-9 w-9 [@media(max-height:500px)]:h-7 [@media(max-height:500px)]:w-7 rounded-full bg-white p-1" /></button>
          <span className="truncate">{store.name}</span>
        </h1>
        {pending > 0 && <span className="bg-amber-300 text-stone-800 text-sm font-bold rounded-full px-3 py-1 shrink-0">⏳ รอส่ง {pending}</span>}
        <button onClick={() => setAsk('logout')} className="text-emerald-50 underline">ออก</button>
      </header>
      {expired && <div className="bg-rose-600 text-white text-center py-2">แพ็กเกจหมดอายุ ดูข้อมูลได้อย่างเดียว</div>}
      <main className="flex-1 overflow-hidden">
        {tab === 'sell' && <Sell store={store} products={products} setProducts={setProducts} cart={cart} setCart={setCart} expired={expired} say={say} reload={reload} onQueued={countPending} />}
        {tab === 'summary' && <Summary store={store} expired={expired} say={say} reload={reload} />}
        {tab === 'products' && <Products store={store} products={products} setProducts={setProducts} expired={expired} say={say} reload={reload} />}
      </main>
      <nav className="bg-white border-t-2 border-stone-200 grid grid-cols-3 pb-[env(safe-area-inset-bottom)]">
        {tabs.map(([k, icon, label]) => (
          <button key={k} onClick={() => setTab(k)}
            className={'relative h-20 [@media(max-height:500px)]:h-11 flex flex-col [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-2 items-center justify-center text-lg [@media(max-height:500px)]:text-base font-semibold ' + (tab === k ? 'text-emerald-700 bg-emerald-50' : 'text-stone-500')}>
            <span className="text-3xl [@media(max-height:500px)]:text-xl">{icon}</span>{label}
            {k === 'sell' && tab !== 'sell' && cart.length > 0 && (
              <span className="absolute top-2 right-[30%] bg-rose-500 text-white text-sm rounded-full min-w-6 h-6 px-1 flex items-center justify-center">{sumQty(cart)}</span>
            )}
          </button>
        ))}
      </nav>
      {ask && (
        <Modal>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">{ask === 'logout' ? 'ออกจากระบบ?' : 'รีเฟรชหน้าจอ?'}</h2>
            <p className="text-lg text-stone-600">
              {ask === 'logout' ? 'ต้องล็อกอินด้วย Google ใหม่ถึงจะใช้งานต่อได้' : 'มีสินค้าในตะกร้า การรีเฟรชจะล้างตะกร้า'}
            </p>
            {ask === 'logout' && pending > 0 && (
              <div className="bg-amber-50 text-amber-700 rounded-2xl p-4 text-lg">⏳ ยังมี {pending} บิลรอส่ง ควรรอให้ส่งครบก่อนออกจากระบบ</div>
            )}
            <button onClick={confirmAsk} className="w-full h-16 rounded-2xl bg-rose-600 text-white text-2xl font-bold">
              {ask === 'logout' ? 'ออกจากระบบ' : 'รีเฟรชและล้างตะกร้า'}
            </button>
            <button onClick={() => setAsk('')} className="w-full h-14 rounded-2xl bg-stone-100 text-stone-700 text-xl font-bold">ยกเลิก</button>
          </div>
        </Modal>
      )}
      {toast && <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] bg-stone-800 text-white text-lg px-6 py-3 rounded-full shadow-lg">{toast}</div>}
    </div>
  )
}