import { json, readSession, verifyPin } from '../_lib/util.js'
import { guardAttempt } from '../_lib/pinguard.js'

// ยกเลิกบิลด้วย PIN เจ้าของร้าน ใส่ผิดครบ 5 ครั้งจะล็อก 5 นาที (ตรรกะนับ/ล็อกอยู่ใน pinguard.js)

export async function onRequestPost({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)

  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const id = String(b.id || '')
  const pin = String(b.pin || '')
  const at = b.created_at
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'bad_id' }, 400)
  if (!Number.isInteger(at) || at <= 0) return json({ error: 'bad_created_at' }, 400)
  if (!/^\d{4,6}$/.test(pin)) return json({ error: 'bad_pin' }, 400)

  try {
    const store = await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
    if (!store) return json({ error: 'no_store' }, 404)

    const owner = await env.DB.prepare(
      'SELECT id, pin_hash FROM staff WHERE store_id = ?1 AND role = 1 AND active = 1 ORDER BY id LIMIT 1'
    ).bind(store.id).first()
    if (!owner) return json({ error: 'no_staff' }, 404)

    const guard = await guardAttempt(env, owner.id, 'pin', () => verifyPin(pin, owner.pin_hash))
    if (guard === 'locked') return json({ error: 'locked' }, 429)
    if (guard === 'bad') return json({ error: 'bad_pin' }, 403)

    await env.DB.prepare('UPDATE staff SET pin_fails = 0, pin_locked_until = NULL WHERE id = ?1')
      .bind(owner.id).run()

    const now = Date.now()
    const r = await env.DB.prepare(
      'UPDATE sales2 SET voided_at = ?1 WHERE store_id = ?2 AND created_at = ?3 AND id = ?4 AND voided_at IS NULL'
    ).bind(now, store.id, at, id).run()

    if (!r.meta || !r.meta.changes) {
      const s = await env.DB.prepare('SELECT voided_at FROM sales2 WHERE store_id = ?1 AND created_at = ?2 AND id = ?3')
        .bind(store.id, at, id).first()
      if (!s) return json({ error: 'not_found' }, 404)
      return json({ error: 'already_voided' }, 409)
    }
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}