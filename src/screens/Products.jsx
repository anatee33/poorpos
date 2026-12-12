import { useState } from 'react'
import { addProduct, deleteProduct, updateProduct } from '../lib/api'
import { baht, toSatang } from '../lib/money'
import { Empty, Modal, inputCls } from './ui'

const ICONS = [
  '💧','🥤','☕','🍼','🥛','🍺','🍜','🍚','🥚','🍞','🍪','🍫','🍬','🍦','🚿','🛁','🚽','💊','🔋','📦',
  '🧊','🧋','🍵','🧃','🍹','🥐','🍰','🍕','🍔','🍟','🍗','🍎','🍌','🥗','🍱','🧴','🧼','🛒','🎁','⭐',
]

export default function Products({ store, products, setProducts, expired, say }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState(store.categories[0])
  const [icon, setIcon] = useState(ICONS[0])
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  const [eName, setEName] = useState('')
  const [ePrice, setEPrice] = useState('')
  const [eIcon, setEIcon] = useState('')
  const [eCat, setECat] = useState('')
  const [eBusy, setEBusy] = useState(false)
  const editOk = eName.trim() && Number(ePrice) > 0 && !expired
  const valid = name.trim() && Number(price) > 0 && !expired

  const add = async () => {
    setBusy(true)
    try {
      const data = await addProduct({
        name: name.trim(),
        price: Math.round(toSatang(price)),
        category,
        icon,
      })
      setProducts((p) => [...p, data])
      say('✅ เพิ่ม “' + data.name + '” แล้ว')
      setName(''); setPrice('')
    } catch (e) {
      say('เพิ่มไม่สำเร็จ: ' + e.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async (p) => {
    if (!window.confirm('ลบ “' + p.name + '” ออกจากร้านใช่ไหม?')) return
    try {
      await deleteProduct(p.id)
      setProducts((ps) => ps.filter((x) => x.id !== p.id))
    } catch (e) {
      say('ลบไม่สำเร็จ: ' + e.message)
    }
  }

  const openEdit = (p) => { setEditing(p); setEName(p.name); setEPrice(String(p.price / 100)); setEIcon(p.icon); setECat(p.category || '') }
  const saveEdit = async () => {
    setEBusy(true)
    try {
      const fields = { name: eName.trim(), price: Math.round(toSatang(ePrice)), icon: eIcon, category: eCat || null }
      await updateProduct(editing.id, fields)
      setProducts((ps) => ps.map((x) => (x.id === editing.id ? { ...x, ...fields } : x)))
      setEditing(null)
      say('✅ แก้ “' + fields.name + '” แล้ว')
    } catch (e) {
      say('แก้ไม่สำเร็จ: ' + e.message)
    }
    setEBusy(false)
  }

  return (
    <div className="h-full overflow-y-auto">
      {editing && (
        <Modal>
          <div className="space-y-4 max-h-[80dvh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">แก้สินค้า</h2>
              <button onClick={() => setEditing(null)} className="h-11 w-11 rounded-xl bg-stone-100 text-xl">✕</button>
            </div>
            <label className="block"><span className="text-lg">ชื่อสินค้า</span>
              <input value={eName} onChange={(e) => setEName(e.target.value)} className={inputCls + ' mt-1'} /></label>
            <label className="block"><span className="text-lg">ราคา (บาท)</span>
              <input type="number" inputMode="decimal" value={ePrice} onChange={(e) => setEPrice(e.target.value)} className={inputCls + ' mt-1'} /></label>
            <div className="flex flex-wrap gap-2">
              {store.categories.map((c) => (
                <button key={c} onClick={() => setECat(c)}
                  className={'h-11 px-4 rounded-full text-lg border-2 ' + (eCat === c ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-stone-300')}>{c}</button>
              ))}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {ICONS.map((ic) => (
                <button key={ic} onClick={() => setEIcon(ic)}
                  className={'h-12 rounded-xl text-2xl border-2 ' + (eIcon === ic ? 'border-emerald-500 bg-emerald-50' : 'border-transparent bg-stone-50')}>{ic}</button>
              ))}
            </div>
            <button onClick={saveEdit} disabled={!editOk || eBusy}
              className="w-full h-16 rounded-2xl bg-emerald-600 text-white text-2xl font-bold disabled:bg-stone-300">บันทึก</button>
          </div>
        </Modal>
      )}

      <div className="max-w-3xl mx-auto p-4 space-y-6">
        <section className="bg-white rounded-3xl p-5 shadow-sm space-y-4">
          <h2 className="text-2xl font-bold">➕ เพิ่มสินค้าใหม่</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block"><span className="text-lg">ชื่อสินค้า</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น น้ำปลา" className={inputCls + ' mt-1'} /></label>
            <label className="block"><span className="text-lg">ราคา (บาท)</span>
              <input type="number" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="เช่น 25" className={inputCls + ' mt-1'} /></label>
          </div>
          <div className="flex flex-wrap gap-2">
            {store.categories.map((c) => (
              <button key={c} onClick={() => setCategory(c)}
                className={'h-12 px-5 rounded-full text-lg border-2 ' + (category === c ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-stone-300')}>{c}</button>
            ))}
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {ICONS.map((ic) => (
              <button key={ic} onClick={() => setIcon(ic)}
                className={'h-14 rounded-xl text-3xl border-2 ' + (icon === ic ? 'border-emerald-500 bg-emerald-50' : 'border-transparent bg-stone-50')}>{ic}</button>
            ))}
          </div>
          <button onClick={add} disabled={!valid || busy} className="w-full h-16 rounded-2xl bg-emerald-600 text-white text-2xl font-bold active:scale-95 disabled:bg-stone-300">
            {valid ? 'เพิ่ม ' + icon + ' ' + name + ' ' + baht(toSatang(price)) : 'กรอกชื่อและราคาก่อนนะ'}
          </button>
        </section>

        <section className="space-y-2">
          <h2 className="text-2xl font-bold px-1">📦 สินค้าในร้าน ({products.length})</h2>
          {products.length === 0 && <Empty icon="📦" text="ยังไม่มีสินค้า" />}
          {products.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl p-3 flex items-center gap-3 shadow-sm">
              <span className="text-4xl">{p.icon}</span>
              <div className="flex-1 min-w-0"><div className="text-xl font-medium truncate">{p.name}</div><div className="text-stone-500">{p.category}</div></div>
              <span className="text-xl font-bold text-emerald-700">{baht(p.price)}</span>
              <button onClick={() => openEdit(p)} disabled={expired} className="h-12 px-3 rounded-xl bg-stone-100 text-stone-700 text-lg disabled:opacity-40">✏️ แก้</button>
              <button onClick={() => remove(p)} disabled={expired} className="h-12 px-4 rounded-xl bg-rose-50 text-rose-600 text-lg disabled:opacity-40">🗑️ ลบ</button>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}