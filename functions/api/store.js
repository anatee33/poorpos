import { hashPin, json, readSession } from '../_lib/util.js'

// สร้างร้าน (1 บัญชี = 1 ร้าน) + ตั้ง PIN เจ้าของ ทดลองใช้ฟรี 30 วัน
export async function onRequestPost({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const name = String(b.name || '').trim()
  const pin = String(b.pin || '')
  if (name.length < 1 || name.length > 60) return json({ error: 'bad_name' }, 400)
  if (!/^\d{4,6}$/.test(pin)) return json({ error: 'bad_pin' }, 400)

  const now = Date.now()
  const pinHash = await hashPin(pin)
  try {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO stores (owner_id, name, expires_at, created_at) VALUES (?1, ?2, ?3, ?4)')
        .bind(uid, name, now + 30 * 864e5, now),
      env.DB.prepare("INSERT INTO staff (store_id, name, role, pin_hash) SELECT id, 'เจ้าของ', 1, ?2 FROM stores WHERE owner_id = ?1")
        .bind(uid, pinHash),
    ])
  } catch (e) {
    if (/UNIQUE/i.test(String(e))) return json({ error: 'already_has_store' }, 409)
    return json({ error: 'db_error', detail: String(e.message || e) }, 500) // เอา detail ออกก่อนเปิดขายจริง
  }
  return json({ ok: true }, 201)
}
