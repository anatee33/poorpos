import { json, readSession } from '../_lib/util.js'

// ขยับสินค้าขึ้นหรือลง 1 ตำแหน่ง ส่ง { id, dir: 'up' | 'down' }
export async function onRequestPost({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  const store = await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
  if (!store) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const id = Number(b.id)
  const dir = b.dir
  if (!Number.isInteger(id) || (dir !== 'up' && dir !== 'down')) return json({ error: 'bad_request' }, 400)
  try {
    const { results } = await env.DB.prepare(
      'SELECT id, COALESCE(sort_order, id) AS so FROM products WHERE store_id = ?1 ORDER BY COALESCE(sort_order, id), id'
    ).bind(store.id).all()
    const i = results.findIndex((r) => r.id === id)
    if (i < 0) return json({ error: 'not_found' }, 404)
    const j = dir === 'up' ? i - 1 : i + 1
    if (j < 0 || j >= results.length) return json({ ok: true })
    const a = results[i]
    const c = results[j]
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