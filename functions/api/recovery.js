import { json, readSession, verifyPin } from '../_lib/util.js'
import { hashRecovery, newRecoveryCode } from '../_lib/recovery.js'

// สร้างรหัสกู้คืนใหม่ (รหัสเก่าใช้ไม่ได้ทันที) ต้องล็อกอิน Google + ใส่ PIN เจ้าของร้านปัจจุบัน
// ผิดครบ 5 ครั้งล็อก 5 นาที (ใช้ตัวนับเดียวกับการเปลี่ยน PIN) รหัสจริงโชว์ครั้งเดียว ในฐานข้อมูลเก็บแค่แฮช
const MAX_FAILS = 5
const LOCK_MS = 5 * 60 * 1000

export async function onRequestPost({ request, env }) {
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const pin = String(b.pin || '')
  if (!/^\d{4,6}$/.test(pin)) return json({ error: 'bad_pin_format' }, 400)

  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)

  try {
    const store = await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
    if (!store) return json({ error: 'no_store' }, 404)
    const owner = await env.DB.prepare(
      'SELECT id, pin_hash, pin_fails, pin_locked_until FROM staff WHERE store_id = ?1 AND role = 1 AND active = 1 ORDER BY id LIMIT 1'
    ).bind(store.id).first()
    if (!owner) return json({ error: 'no_staff' }, 404)

    const now = Date.now()
    if (owner.pin_locked_until && owner.pin_locked_until > now) return json({ error: 'locked' }, 429)
    const good = await verifyPin(pin, owner.pin_hash)
    if (!good) {
      const fails = (owner.pin_fails || 0) + 1
      if (fails >= MAX_FAILS) {
        await env.DB.prepare('UPDATE staff SET pin_fails = 0, pin_locked_until = ?1 WHERE id = ?2')
          .bind(now + LOCK_MS, owner.id).run()
        return json({ error: 'locked' }, 429)
      }
      await env.DB.prepare('UPDATE staff SET pin_fails = ?1 WHERE id = ?2').bind(fails, owner.id).run()
      return json({ error: 'bad_pin' }, 403)
    }

    const code = newRecoveryCode()
    const hash = await hashRecovery(code)
    await env.DB.prepare(
      'UPDATE staff SET recovery_hash = ?1, recovery_fails = 0, recovery_locked_until = NULL, pin_fails = 0, pin_locked_until = NULL WHERE id = ?2'
    ).bind(hash, owner.id).run()
    return json({ ok: true, recovery_code: code })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}