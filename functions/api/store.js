import { hashPin, json, readSession } from '../_lib/util.js'
import { hashRecovery, newRecoveryCode } from '../_lib/recovery.js'

const DAY = 864e5
const TZ = 7 * 3600e3

// อ่านตัวเลขจากตัวแปรสภาพแวดล้อม ถ้าไม่ได้ตั้งหรือไม่ใช่ตัวเลขให้ใช้ค่าเริ่มต้น
const num = (v, d) => {
  const n = Number(v)
  return v !== undefined && v !== '' && Number.isFinite(n) && n >= 0 ? n : d
}

// ตรวจโทเคน Turnstile กับ Cloudflare (ใช้ได้ครั้งเดียว)
async function verifyTurnstile(token, secret, ip) {
  if (!secret || typeof token !== 'string' || token.length < 10 || token.length > 2048) return false
  try {
    const f = new FormData()
    f.append('secret', secret)
    f.append('response', token)
    if (ip) f.append('remoteip', ip)
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f })
    const d = await r.json()
    return d.success === true
  } catch (e) {
    console.error(e)
    return false
  }
}

// สร้างร้าน (1 บัญชี = 1 ร้าน) + ตั้ง PIN เจ้าของ + ออกรหัสกู้คืน (โชว์ครั้งเดียว) ทดลองใช้ฟรี 30 วัน
export async function onRequestPost({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  const open = String(env.SIGNUP_OPEN ?? 'false').toLowerCase()
  if (open !== 'true' && open !== '1') return json({ error: 'signup_closed' }, 403)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const name = String(b.name || '').trim()
  const pin = String(b.pin || '')
  if (name.length < 1 || name.length > 60) return json({ error: 'bad_name' }, 400)
  if (!/^\d{4,6}$/.test(pin)) return json({ error: 'bad_pin' }, 400)
  const okTs = await verifyTurnstile(b.ts, env.TURNSTILE_SECRET, request.headers.get('CF-Connecting-IP'))
  if (!okTs) return json({ error: 'bad_captcha' }, 403)

  const now = Date.now()
  const dayStart = Math.floor((now + TZ) / DAY) * DAY - TZ
  const dailyMax = num(env.SIGNUP_DAILY_MAX, 200)
  const storesMax = num(env.STORES_MAX, 1000)
  const pinHash = await hashPin(pin)
  const recoveryCode = newRecoveryCode()
  const recoveryHash = await hashRecovery(recoveryCode)
  try {
    const res = await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO stores (owner_id, name, expires_at, created_at) ' +
        'SELECT ?1, ?2, ?3, ?4 ' +
        'WHERE (SELECT COUNT(*) FROM stores WHERE created_at >= ?5) < ?6 AND (SELECT COUNT(*) FROM stores) < ?7'
      ).bind(uid, name, now + 30 * DAY, now, dayStart, dailyMax, storesMax),
      env.DB.prepare("INSERT INTO staff (store_id, name, role, pin_hash, recovery_hash) SELECT id, 'เจ้าของ', 1, ?2, ?3 FROM stores WHERE owner_id = ?1 AND NOT EXISTS (SELECT 1 FROM staff WHERE staff.store_id = stores.id)")
        .bind(uid, pinHash, recoveryHash),
    ])
    if (!res[0].meta || !res[0].meta.changes) return json({ error: 'signup_full' }, 429)
  } catch (e) {
    if (/UNIQUE/i.test(String(e))) return json({ error: 'already_has_store' }, 409)
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
  return json({ ok: true, recovery_code: recoveryCode }, 201)
}

// แก้ข้อมูลร้านของตัวเอง รองรับชื่อร้านและเลขพร้อมเพย์ ส่งเฉพาะช่องที่ต้องการแก้ (พร้อมเพย์ส่ง null เพื่อลบ)
export async function onRequestPatch({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }
  const hasName = b.name !== undefined
  const hasPp = b.promptpay_id !== undefined
  if (!hasName && !hasPp) return json({ error: 'nothing_to_update' }, 400)
  const name = hasName ? String(b.name || '').trim() : null
  if (hasName && (name.length < 1 || name.length > 60)) return json({ error: 'bad_name' }, 400)
  const pp = b.promptpay_id === null ? null : String(b.promptpay_id ?? '')
  if (hasPp && pp !== null && !/^(\d{10}|\d{13}|\d{15})$/.test(pp)) return json({ error: 'bad_promptpay_id' }, 400)
  try {
    const sets = []
    const args = []
    if (hasName) { args.push(name); sets.push('name = ?' + args.length) }
    if (hasPp) { args.push(pp); sets.push('promptpay_id = ?' + args.length) }
    args.push(uid)
    const r = await env.DB.prepare('UPDATE stores SET ' + sets.join(', ') + ' WHERE owner_id = ?' + args.length).bind(...args).run()
    if (!r.meta || !r.meta.changes) return json({ error: 'no_store' }, 404)
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
  return json({ ok: true })
}