import { bigBtn } from './ui'
import { loginWithGoogle } from '../lib/api'

export default function Login() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-6 bg-amber-50 p-4">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold text-emerald-700">🛒 Poor POS</h1>
        <p className="text-2xl font-bold text-stone-800">POS ไม่ต้องติดตั้ง</p>
        <p className="text-lg text-stone-500">ระบบขายของง่ายๆ ที่ไม่ธรรมดา</p>
      </div>
      <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-sm">
        <button onClick={loginWithGoogle} className={bigBtn}>
          เข้าสู่ระบบด้วย Google
        </button>
      </div>
    </div>
  )
}