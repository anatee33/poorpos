import { json, readSession, verifyPin } from '../_lib/util.js'
import { guardAttempt } from '../_lib/pinguard.js'

// ลบร้านของตัวเองถาวร ต้องใส่ PIN เจ้าของ + พิมพ์ชื่อร้านยืนยัน ใส่ PIN ผิดครบ 5 ครั้งจะล็อก 5 นาที (ตรรกะนับ/ล็อกอยู่ใน pinguard.js)
// ลบข้อมูลร้านทั้งหมด และลบแถวผู้ใช้ (อีเมล) ด้วย ตามนโยบายความเป็นส่วนตัว

export async function onRequestPost({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)

  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const pin = String(b.pin || '')
  const confirmName = String(b.confirm_name || '').trim()
  if (!/^\d{4,6}$/.test(pin)) return json({ error: 'bad_pin' }, 400)

  try {
    const store = await env.DB.prepare('SELECT id, name FROM stores WHERE owner_id = ?1').bind(uid).first()
    if (!store) return json({ error: 'no_store' }, 404)
    if (confirmName !== String(store.name).trim()) return json({ error: 'bad_confirm' }, 400)

    const owner = await env.DB.prepare(
      'SELECT id, pin_hash FROM staff WHERE store_id = ?1 AND role = 1 AND active = 1 ORDER BY id LIMIT 1'
    ).bind(store.id).first()
    if (!owner) return json({ error: 'no_staff' }, 404)

    const guard = await guardAttempt(env, owner.id, 'pin', () => verifyPin(pin, owner.pin_hash))
    if (guard === 'locked') return json({ error: 'locked' }, 429)
    if (guard === 'bad') return json({ error: 'bad_pin' }, 403)

    const sid = store.id
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sales2 WHERE store_id = ?1').bind(sid),
      env.DB.prepare('DELETE FROM daily_summaries WHERE store_id = ?1').bind(sid),
      env.DB.prepare('DELETE FROM products WHERE store_id = ?1').bind(sid),
      env.DB.prepare('DELETE FROM staff WHERE store_id = ?1').bind(sid),
      env.DB.prepare('DELETE FROM stores WHERE id = ?1').bind(sid),
      env.DB.prepare('DELETE FROM users WHERE id = ?1').bind(uid),
    ])
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}