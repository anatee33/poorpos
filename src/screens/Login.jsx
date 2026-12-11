import { bigBtn } from './ui'
import { loginWithGoogle } from '../lib/api'

export default function Login() {
  return (
    <div className="h-dvh flex items-center justify-center bg-amber-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm space-y-4">
        <div>
          <h1 className="text-3xl font-bold text-emerald-700">🛒 Poor POS</h1>
          <p className="mt-3 text-2xl font-bold text-stone-800">POS ไม่ต้องติดตั้ง</p>
          <p className="mt-1 text-lg text-stone-500">ระบบขายของง่ายๆ ที่ไม่ธรรมดา</p>
        </div>
        <button onClick={loginWithGoogle} className={bigBtn}>
          เข้าสู่ระบบด้วย Google
        </button>
      </div>
    </div>
  )
}