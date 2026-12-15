import { json, readSession } from '../_lib/util.js'

const MAX_CATS = 12

// หาร้านของคนที่ล็อกอิน พร้อมรายการหมวดปัจจุบัน
async function getStore(request, env) {
  const uid = await readSession(request, env)
  if (!uid) return null
  const s = await env.DB.prepare('SELECT id, categories FROM stores WHERE owner_id = ?1').bind(uid).first()
  if (!s) return null
  let cats = []
  try { cats = JSON.parse(s.categories) } catch {}
  if (!Array.isArray(cats)) cats = []
  return { id: s.id, cats }
}

const cleanName = (v) => String(v ?? '').trim()
const badName = (n) => n.length < 1 || n.length > 30

async function save(env, id, cats) {
  await env.DB.prepare('UPDATE stores SET categories = ?1 WHERE id = ?2').bind(JSON.stringify(cats), id).run()
}

// เพิ่มหมวด ส่ง { name }
export async function onRequestPost({ request, env }) {
  const s = await getStore(request, env)
  if (!s) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const name = cleanName(b.name)
  if (badName(name)) return json({ error: 'bad_name' }, 400)
  if (s.cats.includes(name)) return json({ error: 'duplicate' }, 409)
  if (s.cats.length >= MAX_CATS) return json({ error: 'too_many' }, 400)
  try {
    const cats = [...s.cats, name]
    await save(env, s.id, cats)
    return json({ categories: cats }, 201)
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}

// เปลี่ยนชื่อหมวด ส่ง { from, to } สินค้าในหมวดนั้นย้ายตามให้
export async function onRequestPatch({ request, env }) {
  const s = await getStore(request, env)
  if (!s) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const from = cleanName(b.from)
  const to = cleanName(b.to)
  if (!s.cats.includes(from)) return json({ error: 'not_found' }, 404)
  if (badName(to)) return json({ error: 'bad_name' }, 400)
  if (to === from) return json({ categories: s.cats })
  if (s.cats.includes(to)) return json({ error: 'duplicate' }, 409)
  try {
    const cats = s.cats.map((c) => (c === from ? to : c))
    await env.DB.batch([
      env.DB.prepare('UPDATE stores SET categories = ?1 WHERE id = ?2').bind(JSON.stringify(cats), s.id),
      env.DB.prepare('UPDATE products SET category = ?1 WHERE store_id = ?2 AND category = ?3').bind(to, s.id, from),
    ])
    return json({ categories: cats })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}

// ลบหมวด เรียกแบบ DELETE /api/categories?name=ชื่อหมวด ลบได้เฉพาะหมวดที่ไม่มีสินค้า และต้องเหลืออย่างน้อย 1 หมวด
export async function onRequestDelete({ request, env }) {
  const s = await getStore(request, env)
  if (!s) return json({ error: 'unauthorized' }, 401)
  const name = cleanName(new URL(request.url).searchParams.get('name'))
  if (!s.cats.includes(name)) return json({ error: 'not_found' }, 404)
  if (s.cats.length <= 1) return json({ error: 'last_category' }, 400)
  try {
    const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM products WHERE store_id = ?1 AND category = ?2').bind(s.id, name).first()
    if (row && row.n > 0) return json({ error: 'category_not_empty' }, 409)
    const cats = s.cats.filter((c) => c !== name)
    await save(env, s.id, cats)
    return json({ categories: cats })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}
// จัดลำดับหมวดใหม่ ส่ง { order: [ชื่อหมวด...] } ต้องมีชื่อครบเท่าเดิม ไม่เพิ่ม ไม่ลด
export async function onRequestPut({ request, env }) {
  const s = await getStore(request, env)
  if (!s) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const order = Array.isArray(b.order) ? b.order.map(cleanName) : []
  const same = order.length === s.cats.length && new Set(order).size === order.length && order.every((c) => s.cats.includes(c))
  if (!same) return json({ error: 'bad_order' }, 400)
  try {
    await save(env, s.id, order)
    return json({ categories: order })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}