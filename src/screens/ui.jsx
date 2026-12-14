export function Modal({ children }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full sm:max-w-md [@media(max-height:500px)]:!max-w-2xl rounded-t-3xl sm:rounded-3xl p-5 [@media(max-height:500px)]:p-3 max-h-[95dvh] overflow-y-auto">{children}</div>
    </div>
  )
}

export function Empty({ icon, text }) {
  return (
    <div className="flex flex-col items-center text-center py-16 text-stone-400">
      <span className="text-6xl mb-3">{icon}</span>
      <span className="text-xl">{text}</span>
    </div>
  )
}

export const inputCls = 'w-full h-14 rounded-xl border-2 border-stone-300 px-4 text-xl focus:border-emerald-500 outline-none'
export const bigBtn = 'w-full h-16 rounded-2xl bg-emerald-600 text-white text-2xl font-bold active:scale-95 disabled:bg-stone-300'
