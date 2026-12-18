import { json, readSession } from '../_lib/util.js'

// สลับตำแหน่งสินค้า ส่ง { id, with } สลับตำแหน่งของสินค้า id กับสินค้า with
// (หน้าเว็บส่งสินค้าที่อยู่ติดกันในรายการที่เห็นมาให้)
export async function onRequestPost({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  const store = await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
  if (!store) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const id = Number(b.id)
  const withId = Number(b.with)
  if (!Number.isInteger(id) || !Number.isInteger(withId)) return json({ error: 'bad_request' }, 400)
  try {
    const { results } = await env.DB.prepare(
      'SELECT id, COALESCE(sort_order, id) AS so FROM products WHERE store_id = ?1 AND id IN (?2, ?3)'
    ).bind(store.id, id, withId).all()
    const a = results.find((r) => r.id === id)
    const c = results.find((r) => r.id === withId)
    if (!a || !c || id === withId) return json({ error: 'not_found' }, 404)
    await env.DB.batch([
      env.DB.prepare('UPDATE products SET sort_order = ?1 WHERE id = ?2 AND store_id = ?3').bind(c.so, a.id, store.id),
      env.DB.prepare('UPDATE products SET sort_order = ?1 WHERE id = ?2 AND store_id = ?3').bind(a.so, c.id, store.id),
    ])
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}