import { useEffect, useState } from 'react'
import { getMe } from './lib/api'
import Login from './screens/Login'
import Setup from './screens/Setup'
import Shop from './screens/Shop'

const Center = ({ children }) => (
  <div className="h-dvh flex flex-col gap-4 items-center justify-center text-xl text-stone-500 bg-amber-50">{children}</div>
)

export default function App() {
  const [me, setMe] = useState(undefined) // undefined = กำลังโหลด
  const [failed, setFailed] = useState(false)

  const load = async () => {
    setFailed(false)
    try {
      const data = await getMe()
      try {
        if (data.store) localStorage.setItem('pp_store', JSON.stringify(data.store))
        else localStorage.removeItem('pp_store')
      } catch {}
      setMe(data)
    } catch {
      // ออฟไลน์: ใช้ข้อมูลร้านที่เคยโหลดไว้
      const c = localStorage.getItem('pp_store')
      if (c) {
        try { return setMe({ user: { email: '' }, store: JSON.parse(c) }) } catch {}
      }
      setFailed(true)
    }
  }

  useEffect(() => { load() }, [])

  if (failed) return <Center>โหลดข้อมูลร้านไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่<button onClick={load} className="h-14 px-8 rounded-2xl bg-emerald-600 text-white text-xl font-bold">ลองใหม่</button></Center>
  if (me === undefined) return <Center>กำลังโหลด…</Center>
  if (!me.user) return <Login />
  if (!me.store) return <Setup onDone={load} />
  return <Shop store={me.store} reload={load} />
}
