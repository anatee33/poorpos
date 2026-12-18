import { json, readSession, verifyPin } from '../_lib/util.js'

// ลบร้านของตัวเองถาวร ต้องใส่ PIN เจ้าของ + พิมพ์ชื่อร้านยืนยัน ใส่ PIN ผิดครบ 5 ครั้งจะล็อก 5 นาที
// ลบข้อมูลร้านทั้งหมด และลบแถวผู้ใช้ (อีเมล) ด้วย ตามนโยบายความเป็นส่วนตัว
const MAX_FAILS = 5
const LOCK_MS = 5 * 60 * 1000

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
      'SELECT id, pin_hash, pin_fails, pin_locked_until FROM staff WHERE store_id = ?1 AND role = 1 AND active = 1 ORDER BY id LIMIT 1'
    ).bind(store.id).first()
    if (!owner) return json({ error: 'no_staff' }, 404)

    const now = Date.now()
    if (owner.pin_locked_until && owner.pin_locked_until > now) return json({ error: 'locked' }, 429)

    // จองสิทธิ์ลอง PIN 1 ครั้งแบบอะตอมมิก (ถ้าล็อกอยู่จะไม่ได้แถวกลับมา) กันการยิงเดาพร้อมกันหลายครั้ง
    const take = await env.DB.prepare(
      'UPDATE staff SET pin_fails = COALESCE(pin_fails, 0) + 1 WHERE id = ?1 AND (pin_locked_until IS NULL OR pin_locked_until <= ?2) RETURNING pin_fails'
    ).bind(owner.id, now).first()
    if (!take) return json({ error: 'locked' }, 429)
    if (take.pin_fails > MAX_FAILS) {
      await env.DB.prepare('UPDATE staff SET pin_fails = 0, pin_locked_until = ?1 WHERE id = ?2')
        .bind(now + LOCK_MS, owner.id).run()
      return json({ error: 'locked' }, 429)
    }

    const good = await verifyPin(pin, owner.pin_hash)
    if (!good) {
      if (take.pin_fails >= MAX_FAILS) {
        await env.DB.prepare('UPDATE staff SET pin_fails = 0, pin_locked_until = ?1 WHERE id = ?2')
          .bind(now + LOCK_MS, owner.id).run()
        return json({ error: 'locked' }, 429)
      }
      return json({ error: 'bad_pin' }, 403)
    }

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