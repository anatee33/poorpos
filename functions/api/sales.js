import { json, readSession } from '../_lib/util.js'
import { rollup, thaiDay } from '../_lib/rollup.js'

const DAILY_LIMIT = 320
const LATE_DAYS = 30
const TZ = 7 * 3600e3
const DAY = 864e5

// บันทึกบิลขาย (ส่งซ้ำได้ ไม่ซ้ำในฐานข้อมูล เพราะใช้ id จากเครื่องลูกข่าย)
export async function onRequestPost({ request, env, waitUntil }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  const store = await env.DB.prepare('SELECT id, expires_at, last_rollup_day FROM stores WHERE owner_id = ?1').bind(uid).first()
  if (!store) return json({ error: 'no_store' }, 404)
  if (store.expires_at <= Date.now()) return json({ error: 'expired' }, 403)

  let b
  try { b = await request.json() } catch { return json({ error: 'bad_json' }, 400) }

  const id = String(b.id || '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'bad_id' }, 400)

  const pay = b.pay
  if (pay !== 0 && pay !== 1) return json({ error: 'bad_pay' }, 400)

  if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > 100) return json({ error: 'bad_items' }, 400)
  const items = []
  let sum = 0
  for (const x of b.items) {
    if (!x || !Number.isInteger(x.i) || !Number.isInteger(x.p) || x.p < 0 || x.p > 100000000 || !Number.isInteger(x.q) || x.q < 1 || x.q > 9999) {
      return json({ error: 'bad_items' }, 400)
    }
    items.push({ i: x.i, n: String(x.n || '').slice(0, 80), p: x.p, q: x.q })
    sum += x.p * x.q
  }
  const itemsJson = JSON.stringify(items)
  if (itemsJson.length > 16000) return json({ error: 'bad_items' }, 400)

  const discount = b.discount == null ? 0 : b.discount
  if (!Number.isInteger(discount) || discount < 0 || discount > sum) return json({ error: 'bad_discount' }, 400)
  const total = b.total
  if (!Number.isInteger(total) || total < 0 || total !== sum - discount || total > 10000000000) return json({ error: 'bad_total' }, 400)
  const received = pay === 1 ? total : b.received
  if (!Number.isInteger(received) || received < total || received > 10000000000) return json({ error: 'bad_received' }, 400)

  // เวลาขาย: ใช้เวลาจากเครื่องได้ถ้าสมเหตุสมผล (บิลที่ค้างตอนออฟไลน์) ไม่งั้นใช้เวลาเซิร์ฟเวอร์
  const now = Date.now()
  let at = b.created_at
  if (!Number.isInteger(at) || at < now - LATE_DAYS * DAY || at > now + 10 * 60 * 1000) at = now

  // ช่วงเวลาของวันไทยที่บิลนี้อยู่ (ใช้นับเพดานต่อวัน)
  const dayStart = Math.floor((at + TZ) / DAY) * DAY - TZ
  const dayEnd = dayStart + DAY

  try {
    const r = await env.DB.prepare(
      'INSERT OR IGNORE INTO sales2 (store_id, created_at, id, items, total, received, pay, discount) ' +
      'SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?11 ' +
      'WHERE (SELECT COUNT(*) FROM sales2 WHERE store_id = ?1 AND created_at >= ?8 AND created_at < ?9) < ?10'
      ).bind(store.id, at, id, itemsJson, total, received, pay, dayStart, dayEnd, DAILY_LIMIT, discount).run()
    if (r.meta.changes > 0) {
      if (store.last_rollup_day !== thaiDay(now)) {
        const job = rollup(env, store.id, now).catch((e) => console.error(e))
        if (waitUntil) waitUntil(job)
      }
      return json({ ok: true, duplicate: false }, 201)
    }

    const dup = await env.DB.prepare(
      'SELECT 1 AS x FROM sales2 WHERE store_id = ?1 AND created_at = ?2 AND id = ?3'
    ).bind(store.id, at, id).first()
    if (dup) return json({ ok: true, duplicate: true }, 200)
    return json({ error: 'daily_limit' }, 429)
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}