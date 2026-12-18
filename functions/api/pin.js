import { hashPin, json, readSession, verifyPin } from '../_lib/util.js'
import { hashRecovery, newRecoveryCode, validCodeFormat, verifyRecovery } from '../_lib/recovery.js'

// เปลี่ยน/รีเซ็ต PIN เจ้าของร้าน (ต้องล็อกอิน Google อยู่ก่อนทั้งสองโหมด)
// mode change: ต้องใส่ PIN เดิม ผิดครบ 5 ครั้งล็อก 5 นาที
// mode reset (ลืม PIN): ต้องใส่รหัสกู้คืน ผิดครบ 5 ครั้งล็อก 5 นาที สำเร็จแล้วออกรหัสกู้คืนใหม่ให้จดอีกครั้ง
const MAX_FAILS = 5
const LOCK_MS = 5 * 60 * 1000

export async function onRequestPost({ request, env }) {
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const mode = b.mode
  const pin = String(b.pin || '')
  if (mode !== 'reset' && mode !== 'change') return json({ error: 'bad_mode' }, 400)
  if (!/^\d{4,6}$/.test(pin)) return json({ error: 'bad_pin_format' }, 400)

  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)

  try {
    const store = await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
    if (!store) return json({ error: 'no_store' }, 404)
    const owner = await env.DB.prepare(
      'SELECT id, pin_hash, pin_fails, pin_locked_until, recovery_hash, recovery_fails, recovery_locked_until FROM staff WHERE store_id = ?1 AND role = 1 AND active = 1 ORDER BY id LIMIT 1'
    ).bind(store.id).first()
    if (!owner) return json({ error: 'no_staff' }, 404)
    const now = Date.now()

    if (mode === 'change') {
      if (owner.pin_locked_until && owner.pin_locked_until > now) return json({ error: 'locked' }, 429)
      const old = String(b.old_pin || '')
      if (!/^\d{4,6}$/.test(old)) return json({ error: 'bad_old_pin' }, 400)

      // จองสิทธิ์ลอง PIN เดิม 1 ครั้งแบบอะตอมมิก (ถ้าล็อกอยู่จะไม่ได้แถวกลับมา) กันการยิงเดาพร้อมกันหลายครั้ง
      const take = await env.DB.prepare(
        'UPDATE staff SET pin_fails = COALESCE(pin_fails, 0) + 1 WHERE id = ?1 AND (pin_locked_until IS NULL OR pin_locked_until <= ?2) RETURNING pin_fails'
      ).bind(owner.id, now).first()
      if (!take) return json({ error: 'locked' }, 429)
      if (take.pin_fails > MAX_FAILS) {
        await env.DB.prepare('UPDATE staff SET pin_fails = 0, pin_locked_until = ?1 WHERE id = ?2')
          .bind(now + LOCK_MS, owner.id).run()
        return json({ error: 'locked' }, 429)
      }

      const good = await verifyPin(old, owner.pin_hash)
      if (!good) {
        if (take.pin_fails >= MAX_FAILS) {
          await env.DB.prepare('UPDATE staff SET pin_fails = 0, pin_locked_until = ?1 WHERE id = ?2')
            .bind(now + LOCK_MS, owner.id).run()
          return json({ error: 'locked' }, 429)
        }
        return json({ error: 'bad_old_pin' }, 403)
      }
      const newHash = await hashPin(pin)
      await env.DB.prepare('UPDATE staff SET pin_hash = ?1, pin_fails = 0, pin_locked_until = NULL WHERE id = ?2')
        .bind(newHash, owner.id).run()
      return json({ ok: true })
    }

    // mode reset
    if (!owner.recovery_hash) return json({ error: 'no_recovery' }, 409)
    if (owner.recovery_locked_until && owner.recovery_locked_until > now) return json({ error: 'locked' }, 429)
    const code = String(b.recovery_code || '')
    if (!validCodeFormat(code)) return json({ error: 'bad_recovery_code' }, 400)

    // จองสิทธิ์ลองรหัสกู้คืน 1 ครั้งแบบอะตอมมิก (วิธีเดียวกับด้านบน แต่ใช้ตัวนับของรหัสกู้คืน)
    const takeRec = await env.DB.prepare(
      'UPDATE staff SET recovery_fails = COALESCE(recovery_fails, 0) + 1 WHERE id = ?1 AND (recovery_locked_until IS NULL OR recovery_locked_until <= ?2) RETURNING recovery_fails'
    ).bind(owner.id, now).first()
    if (!takeRec) return json({ error: 'locked' }, 429)
    if (takeRec.recovery_fails > MAX_FAILS) {
      await env.DB.prepare('UPDATE staff SET recovery_fails = 0, recovery_locked_until = ?1 WHERE id = ?2')
        .bind(now + LOCK_MS, owner.id).run()
      return json({ error: 'locked' }, 429)
    }

    const good = await verifyRecovery(code, owner.recovery_hash)
    if (!good) {
      if (takeRec.recovery_fails >= MAX_FAILS) {
        await env.DB.prepare('UPDATE staff SET recovery_fails = 0, recovery_locked_until = ?1 WHERE id = ?2')
          .bind(now + LOCK_MS, owner.id).run()
        return json({ error: 'locked' }, 429)
      }
      return json({ error: 'bad_recovery_code' }, 403)
    }
    const newHash = await hashPin(pin)
    const newCode = newRecoveryCode()
    const newRecHash = await hashRecovery(newCode)
    await env.DB.prepare(
      'UPDATE staff SET pin_hash = ?1, pin_fails = 0, pin_locked_until = NULL, recovery_hash = ?2, recovery_fails = 0, recovery_locked_until = NULL WHERE id = ?3'
    ).bind(newHash, newRecHash, owner.id).run()
    return json({ ok: true, recovery_code: newCode })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}