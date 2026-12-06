import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Login from './screens/Login'
import Setup from './screens/Setup'
import Shop from './screens/Shop'

const Center = ({ children }) => (
  <div className="h-dvh flex flex-col gap-4 items-center justify-center text-xl text-stone-500 bg-amber-50">{children}</div>
)

export default function App() {
  const [session, setSession] = useState(undefined)
  const [store, setStore] = useState(undefined)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const loadStore = async () => {
    setFailed(false)
    const { data, error } = await supabase
      .from('stores')
      .select('id,name,categories,promptpay_id,plan,expires_at')
      .limit(1)
      .maybeSingle()
    if (error) {
      const c = localStorage.getItem('pp_store')   // ออฟไลน์: ใช้ข้อมูลร้านที่เคยโหลดไว้
      if (c) return setStore(JSON.parse(c))
      return setFailed(true)
    }
    if (data) { try { localStorage.setItem('pp_store', JSON.stringify(data)) } catch {} }
    setStore(data)
  }

  useEffect(() => {
    if (session) loadStore()
    else { setStore(undefined); localStorage.removeItem('pp_store') }
  }, [session?.user?.id])

  if (failed) return <Center>โหลดข้อมูลร้านไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่<button onClick={loadStore} className="h-14 px-8 rounded-2xl bg-emerald-600 text-white text-xl font-bold">ลองใหม่</button></Center>
  if (session === undefined || (session && store === undefined)) return <Center>กำลังโหลด…</Center>
  if (!session) return <Login />
  if (!store) return <Setup onDone={loadStore} />
  return <Shop store={store} reload={loadStore} />
}
