import { json, readSession } from '../_lib/util.js'

const BKK = 7 * 3600e3 // เวลาไทย UTC+7

// สรุปยอดขาย: 7 วันล่าสุด, สินค้าขายดีวันนี้, บิลวันนี้ (ไม่นับบิลที่ยกเลิกในยอดรวม)
export async function onRequestGet({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  const store = await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
  if (!store) return json({ error: 'no_store' }, 404)

  const now = Date.now()
  const dayStart = Math.floor((now + BKK) / 864e5) * 864e5 - BKK // 00:00 เวลาไทยของวันนี้
  const weekStart = dayStart - 6 * 864e5

  try {
    const [week, top, bills] = await env.DB.batch([
      env.DB.prepare(
        `SELECT date((created_at + 25200000) / 1000, 'unixepoch') AS day,
                COUNT(*) AS bills,
                SUM(total) AS total,
                SUM(CASE WHEN pay = 1 THEN total ELSE 0 END) AS qr_total,
                SUM(discount) AS discount
         FROM sales2
         WHERE store_id = ?1 AND voided_at IS NULL AND created_at >= ?2
         GROUP BY day ORDER BY day`
      ).bind(store.id, weekStart),
      env.DB.prepare(
        `SELECT json_extract(j.value, '$.n') AS name, SUM(json_extract(j.value, '$.q')) AS qty
         FROM sales2 s, json_each(s.items) j
         WHERE s.store_id = ?1 AND s.voided_at IS NULL AND s.created_at >= ?2
         GROUP BY name ORDER BY qty DESC LIMIT 5`
      ).bind(store.id, dayStart),
      env.DB.prepare(
        `SELECT id, created_at, items, total, discount, pay, voided_at
         FROM sales2
         WHERE store_id = ?1 AND created_at >= ?2
         ORDER BY created_at DESC LIMIT 320`
      ).bind(store.id, dayStart),
    ])
    return json({
      week: week.results,
      top: top.results,
      bills: bills.results.map((b) => ({ ...b, items: JSON.parse(b.items) })),
    })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}