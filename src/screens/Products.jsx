import { useState } from 'react'
import { addProduct, deleteProduct, updateProduct, addCategory, renameCategory, deleteCategory, moveProduct } from '../lib/api'
import { baht, toSatang } from '../lib/money'
import { Empty, Modal, inputCls } from './ui'

const ICONS = [
  '💧','🥤','☕','🍼','🥛','🍺','🍜','🍚','🥚','🍞','🍪','🍫','🍬','🍦','🚿','🛁','🚽','💊','🔋','📦',
  '🧊','🧋','🍵','🧃','🍹','🥐','🍰','🍕','🍔','🍟','🍗','🍎','🍌','🥗','🍱','🧴','🧼','🛒','🎁','⭐',
]

const CAT_ERR = {
  duplicate: 'มีหมวดนี้อยู่แล้ว',
  too_many: 'มีหมวดได้สูงสุด 12 หมวด',
  bad_name: 'ชื่อหมวดต้องยาว 1–30 ตัวอักษร',
  category_not_empty: 'ยังมีสินค้าในหมวดนี้ ย้ายสินค้าออกก่อน',
  last_category: 'ต้องเหลืออย่างน้อย 1 หมวด',
}

export default function Products({ store, products, setProducts, expired, say, reload }) {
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
  const [catName, setCatName] = useState('')
  const [catBusy, setCatBusy] = useState(false)
  const [renaming, setRenaming] = useState(null)
  const [rName, setRName] = useState('')
  const [moving, setMoving] = useState(false)
  const [delAsk, setDelAsk] = useState(null)
  const [hot, setHot] = useState(null)
  const [sort, setSort] = useState(false)
  const cat = store.categories.includes(category) ? category : store.categories[0]; const shown = [...store.categories, ''].flatMap((c) => { const l = products.filter((p) => (c === '' ? !store.categories.includes(p.category) : p.category === c)); return l.map((p, i) => ({ p, i, l })) })
  const editOk = eName.trim() && Number(ePrice) > 0 && !expired
  const valid = name.trim() && Number(price) > 0 && !expired
  const catOk = catName.trim().length > 0 && !expired && !catBusy
  const renameOk = rName.trim().length > 0 && rName.trim() !== renaming && !expired && !catBusy

  const add = async () => {
    setBusy(true)
    try {
      const data = await addProduct({
        name: name.trim(),
        price: Math.round(toSatang(price)),
        category: cat,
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

    const remove = (p) => setDelAsk({ kind: 'product', p })
  const doRemove = async (p) => {
    try {
      await deleteProduct(p.id)
      setProducts((ps) => ps.filter((x) => x.id !== p.id))
    } catch (e) {
      say('ลบไม่สำเร็จ: ' + e.message)
    }
  }

  const move = async (id, dir, nbId) => {
    setMoving(true)
    setHot(id)
    try {
      await moveProduct(id, dir, nbId)
      setProducts((ps) => {
        const a = [...ps]
        const k = a.findIndex((x) => x.id === id)
        const m = a.findIndex((x) => x.id === nbId)
        if (k < 0 || m < 0 || m >= a.length) return ps
        const t = a[k]; a[k] = a[m]; a[m] = t
        return a
      })
      setTimeout(() => document.getElementById('prod-' + id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 150)
    } catch (e) {
      say('ย้ายไม่สำเร็จ: ' + e.message)
    }
    setMoving(false)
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

  const addCat = async () => {
    setCatBusy(true)
    try {
      await addCategory(catName.trim())
      await reload()
      say('✅ เพิ่มหมวด “' + catName.trim() + '” แล้ว')
      setCatName('')
    } catch (e) {
      say(CAT_ERR[e.message] || 'เพิ่มหมวดไม่สำเร็จ: ' + e.message)
    }
    setCatBusy(false)
  }

  const openRename = (c) => { setRenaming(c); setRName(c) }
  const doRename = async () => {
    setCatBusy(true)
    try {
      const to = rName.trim()
      await renameCategory(renaming, to)
      setProducts((ps) => ps.map((x) => (x.category === renaming ? { ...x, category: to } : x)))
      await reload()
      setRenaming(null)
      say('✅ เปลี่ยนชื่อหมวดเป็น “' + to + '” แล้ว')
    } catch (e) {
      say(CAT_ERR[e.message] || 'เปลี่ยนชื่อไม่สำเร็จ: ' + e.message)
    }
    setCatBusy(false)
  }

    const removeCat = (c) => setDelAsk({ kind: 'cat', c })
  const doRemoveCat = async (c) => {
    try {
      await deleteCategory(c)
      await reload()
      say('ลบหมวด “' + c + '” แล้ว')
    } catch (e) {
      say(CAT_ERR[e.message] || 'ลบหมวดไม่สำเร็จ: ' + e.message)
    }
  }

  const confirmDel = async () => {
    const d = delAsk
    setDelAsk(null)
    if (d.kind === 'product') await doRemove(d.p)
    else await doRemoveCat(d.c)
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

      {renaming && (
        <Modal>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">เปลี่ยนชื่อหมวด</h2>
              <button onClick={() => setRenaming(null)} className="h-11 w-11 rounded-xl bg-stone-100 text-xl">✕</button>
            </div>
            <input value={rName} maxLength={30} onChange={(e) => setRName(e.target.value)} className={inputCls} />
            <button onClick={doRename} disabled={!renameOk}
              className="w-full h-16 rounded-2xl bg-emerald-600 text-white text-2xl font-bold disabled:bg-stone-300">บันทึก</button>
          </div>
        </Modal>
      )}

      {delAsk && (
        <Modal>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">{delAsk.kind === 'product' ? 'ลบสินค้า?' : 'ลบหมวด?'}</h2>
            <p className="text-lg text-stone-600">
              {delAsk.kind === 'product' ? 'ลบ “' + delAsk.p.name + '” ออกจากร้านใช่ไหม?' : 'ลบหมวด “' + delAsk.c + '” ใช่ไหม?'}
            </p>
            <button onClick={confirmDel} className="w-full h-16 rounded-2xl bg-rose-600 text-white text-2xl font-bold">ลบ</button>
            <button onClick={() => setDelAsk(null)} className="w-full h-14 rounded-2xl bg-stone-100 text-stone-700 text-xl font-bold">ยกเลิก</button>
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
                className={'h-12 px-5 rounded-full text-lg border-2 ' + (cat === c ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-stone-300')}>{c}</button>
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

        <section className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
          <h2 className="text-2xl font-bold">🗂️ หมวดหมู่ ({store.categories.length}/12)</h2>
          {store.categories.map((c) => {
            const n = products.filter((p) => p.category === c).length
            return (
              <div key={c} className="flex items-center gap-2">
                <div className="flex-1 min-w-0"><div className="text-xl font-medium truncate">{c}</div><div className="text-stone-500 text-sm">{n} รายการ</div></div>
                <button onClick={() => openRename(c)} disabled={expired} className="h-12 px-3 rounded-xl bg-stone-100 text-stone-700 text-lg disabled:opacity-40">✏️ ชื่อ</button>
                <button onClick={() => removeCat(c)} disabled={expired || n > 0 || store.categories.length <= 1} className="h-12 px-4 rounded-xl bg-rose-50 text-rose-600 text-lg disabled:opacity-40">🗑️ ลบ</button>
              </div>
            )
          })}
          <p className="text-sm text-stone-500">ลบได้เฉพาะหมวดที่ไม่มีสินค้า และต้องเหลืออย่างน้อย 1 หมวด</p>
          <div className="flex gap-2">
            <input value={catName} maxLength={30} onChange={(e) => setCatName(e.target.value)} placeholder="ชื่อหมวดใหม่ เช่น ขนม" className={inputCls + ' flex-1 min-w-0'} />
            <button onClick={addCat} disabled={!catOk} className="h-14 px-5 rounded-xl bg-emerald-600 text-white text-lg font-bold disabled:bg-stone-300">➕ เพิ่ม</button>
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-2xl font-bold">📦 สินค้าในร้าน ({products.length})</h2>
            <button onClick={() => { setSort((s) => !s); setHot(null) }} disabled={expired} className={'shrink-0 px-4 h-10 rounded-full text-sm border-2 disabled:opacity-40 ' + (sort ? 'bg-emerald-600 text-white border-emerald-600' : 'border-stone-200 bg-white text-stone-600')}>{sort ? '✅ เสร็จ' : '↕️ เรียง'}</button>
          </div>
          <p className="text-sm text-stone-500 px-1">{sort ? 'แตะการ์ดเพื่อเลือก แล้วกดปุ่มลูกศรเพื่อย้าย ลำดับนี้ใช้แสดงในหน้าขายของด้วย' : 'กด ↕️ เรียง เพื่อจัดลำดับสินค้า'}</p>
          {products.length === 0 && <Empty icon="📦" text="ยังไม่มีสินค้า" />}
          {shown.map(({ p, i, l }) => (
            <div key={p.id} id={'prod-' + p.id} onClick={sort ? () => setHot(p.id) : undefined} className={'rounded-2xl p-3 shadow-sm flex items-center gap-3 border-2 ' + (hot === p.id ? 'bg-emerald-100 border-emerald-600 ring-4 ring-emerald-300' : sort ? 'bg-white border-dashed border-emerald-300' : 'bg-white border-transparent')}>
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <span className="text-4xl">{p.icon}</span>
                <div className="flex-1 min-w-0"><div className="text-xl font-medium leading-tight line-clamp-2 break-words">{p.name}</div><div className="text-stone-500 flex gap-1"><span className="truncate">{p.category}</span><span>·</span><b className="text-emerald-700 shrink-0">{baht(p.price)}</b></div></div>
                              </div>
              <div className="flex gap-2 shrink-0">
                {sort ? (
                  <>
                    <button onClick={() => move(p.id, 'up', l[i - 1]?.id)} disabled={expired || moving || i === 0} className={'h-12 w-12 rounded-xl bg-emerald-600 text-white active:scale-95 ' + (expired || i === 0 ? 'opacity-30' : '')}><svg viewBox="0 0 24 24" className="w-6 h-6 mx-auto" fill="currentColor"><path d="M5 15l7-9 7 9z" /></svg></button>
                    <button onClick={() => move(p.id, 'down', l[i + 1]?.id)} disabled={expired || moving || i === l.length - 1} className={'h-12 w-12 rounded-xl bg-emerald-600 text-white active:scale-95 ' + (expired || i === l.length - 1 ? 'opacity-30' : '')}><svg viewBox="0 0 24 24" className="w-6 h-6 mx-auto" fill="currentColor"><path d="M5 9l7 9 7-9z" /></svg></button>
                  </>
                ) : (
                  <>
                    <button onClick={() => openEdit(p)} disabled={expired} className="h-12 w-12 sm:w-auto sm:px-3 rounded-xl bg-stone-100 text-stone-700 text-lg disabled:opacity-40">✏️<span className="hidden sm:inline"> แก้</span></button>
                    <button onClick={() => remove(p)} disabled={expired} className="h-12 w-12 sm:w-auto sm:px-4 rounded-xl bg-rose-50 text-rose-600 text-lg disabled:opacity-40">🗑️<span className="hidden sm:inline"> ลบ</span></button>                  </>
                )}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}