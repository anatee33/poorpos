import { json, readSession } from '../_lib/util.js'

// หาร้านของคนที่ล็อกอิน (client ไม่เคยส่ง store_id มาเอง)
async function getStore(request, env) {
  const uid = await readSession(request, env)
  if (!uid) return null
  return await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
}

// ดูรายการสินค้า เรียงตามลำดับที่เจ้าของร้านจัด (ถ้ายังไม่มีลำดับใช้ id)
export async function onRequestGet({ request, env }) {
  const store = await getStore(request, env)
  if (!store) return json({ error: 'unauthorized' }, 401)
  const { results } = await env.DB.prepare(
    'SELECT id, name, price, category, icon FROM products WHERE store_id = ?1 ORDER BY COALESCE(sort_order, id), id'
  ).bind(store.id).all()
  return json({ products: results })
}

// เพิ่มสินค้า (price เป็นสตางค์ จำนวนเต็ม) สินค้าใหม่ไปต่อท้ายสุด
export async function onRequestPost({ request, env }) {
  const store = await getStore(request, env)
  if (!store) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }

  const name = String(b.name || '').trim()
  const price = b.price
  const category = b.category ? String(b.category).trim() : null
  const icon = b.icon ? String(b.icon) : '📦'

  if (name.length < 1 || name.length > 80) return json({ error: 'bad_name' }, 400)
  if (!Number.isInteger(price) || price < 0 || price > 100000000) return json({ error: 'bad_price' }, 400)
  if (category && category.length > 30) return json({ error: 'bad_category' }, 400)
  if ([...icon].length > 8) return json({ error: 'bad_icon' }, 400)

  try {
    const r = await env.DB.prepare(
      'INSERT INTO products (store_id, name, price, category, icon, sort_order) ' +
      'SELECT ?1, ?2, ?3, ?4, ?5, COALESCE(MAX(sort_order), 0) + 1 FROM products WHERE store_id = ?1 HAVING COUNT(*) < ?6'
    ).bind(store.id, name, price, category, icon, Number(env.PRODUCTS_MAX) > 0 ? Number(env.PRODUCTS_MAX) : 300).run()
    return r.meta && r.meta.changes ? json({ product: { id: r.meta.last_row_id, name, price, category, icon } }, 201) : json({ error: 'products_full' }, 409)
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}

// แก้ชื่อ ราคา ไอคอน หมวดของสินค้า เรียกแบบ PATCH /api/products?id=123 (ส่งเฉพาะช่องที่ต้องการแก้)
export async function onRequestPatch({ request, env }) {
  const store = await getStore(request, env)
  if (!store) return json({ error: 'unauthorized' }, 401)
  const id = Number(new URL(request.url).searchParams.get('id'))
  if (!Number.isInteger(id)) return json({ error: 'bad_id' }, 400)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const hasName = b.name !== undefined
  const hasPrice = b.price !== undefined
  const hasIcon = b.icon !== undefined
  const hasCat = b.category !== undefined
  if (!hasName && !hasPrice && !hasIcon && !hasCat) return json({ error: 'nothing_to_update' }, 400)
  const icon = hasIcon ? String(b.icon || '').trim() : null
  if (hasIcon && (icon.length < 1 || [...icon].length > 8)) return json({ error: 'bad_icon' }, 400)
  const category = hasCat && b.category ? String(b.category).trim() : null
  if (hasCat && category && category.length > 30) return json({ error: 'bad_category' }, 400)
  const name = hasName ? String(b.name || '').trim() : null
  if (hasName && (name.length < 1 || name.length > 80)) return json({ error: 'bad_name' }, 400)
  const price = b.price
  if (hasPrice && (!Number.isInteger(price) || price < 0 || price > 100000000)) return json({ error: 'bad_price' }, 400)
  try {
    const sets = []
    const args = []
    if (hasName) { args.push(name); sets.push('name = ?' + args.length) }
    if (hasPrice) { args.push(price); sets.push('price = ?' + args.length) }
    if (hasIcon) { args.push(icon); sets.push('icon = ?' + args.length) }
    if (hasCat) { args.push(category); sets.push('category = ?' + args.length) }
    args.push(id, store.id)
    const r = await env.DB.prepare('UPDATE products SET ' + sets.join(', ') + ' WHERE id = ?' + (args.length - 1) + ' AND store_id = ?' + args.length).bind(...args).run()
    if (!r.meta || !r.meta.changes) return json({ error: 'not_found' }, 404)
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
  return json({ ok: true })
}

// ลบสินค้า เรียกแบบ DELETE /api/products?id=123
export async function onRequestDelete({ request, env }) {
  const store = await getStore(request, env)
  if (!store) return json({ error: 'unauthorized' }, 401)
  const id = Number(new URL(request.url).searchParams.get('id'))
  if (!Number.isInteger(id)) return json({ error: 'bad_id' }, 400)
  // ลบได้เฉพาะสินค้าของร้านตัวเองเท่านั้น
  await env.DB.prepare('DELETE FROM products WHERE id = ?1 AND store_id = ?2').bind(id, store.id).run()
  return json({ ok: true })
}