import { json, readSession } from '../_lib/util.js'

// บันทึกบิลขาย (ส่งซ้ำได้ ไม่ซ้ำในฐานข้อมูล เพราะใช้ id จากเครื่องลูกข่าย)
export async function onRequestPost({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  const store = await env.DB.prepare('SELECT id, expires_at FROM stores WHERE owner_id = ?1').bind(uid).first()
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
    if (!x || !Number.isInteger(x.i) || !Number.isInteger(x.p) || x.p < 0 || !Number.isInteger(x.q) || x.q < 1 || x.q > 9999) {
      return json({ error: 'bad_items' }, 400)
    }
    items.push({ i: x.i, n: String(x.n || '').slice(0, 80), p: x.p, q: x.q })
    sum += x.p * x.q
  }
  const itemsJson = JSON.stringify(items)
  if (itemsJson.length > 16000) return json({ error: 'bad_items' }, 400)

  const total = b.total
  if (!Number.isInteger(total) || total < 0 || total !== sum) return json({ error: 'bad_total' }, 400)
  const received = pay === 1 ? total : b.received
  if (!Number.isInteger(received) || received < total) return json({ error: 'bad_received' }, 400)

  // เวลาขาย: ใช้เวลาจากเครื่องได้ถ้าสมเหตุสมผล (บิลที่ค้างตอนออฟไลน์) ไม่งั้นใช้เวลาเซิร์ฟเวอร์
  const now = Date.now()
  let at = b.created_at
  if (!Number.isInteger(at) || at < now - 90 * 864e5 || at > now + 10 * 60 * 1000) at = now

  try {
    const r = await env.DB.prepare(
      'INSERT OR IGNORE INTO sales (id, store_id, created_at, items, total, received, pay) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
    ).bind(id, store.id, at, itemsJson, total, received, pay).run()
    const added = r.meta.changes > 0
    return json({ ok: true, duplicate: !added }, added ? 201 : 200)
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}