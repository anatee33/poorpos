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
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
  return json({ ok: true }, 201)
}

// แก้ข้อมูลร้านของตัวเอง ตอนนี้รองรับเฉพาะเลขพร้อมเพย์ (ส่ง null เพื่อลบ)
export async function onRequestPatch({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const pp = b.promptpay_id === null ? null : String(b.promptpay_id ?? '')
  if (pp !== null && !/^(\d{10}|\d{13}|\d{15})$/.test(pp)) return json({ error: 'bad_promptpay_id' }, 400)
  try {
    const r = await env.DB.prepare('UPDATE stores SET promptpay_id = ?1 WHERE owner_id = ?2').bind(pp, uid).run()
    if (!r.meta || !r.meta.changes) return json({ error: 'no_store' }, 404)
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
  return json({ ok: true })
}