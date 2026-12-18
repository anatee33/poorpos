import { json, readSession } from '../_lib/util.js'

const MONTHS = 12

// ยอดรายเดือน (12 เดือนล่าสุด) รวมยอดรวมรายวันของวันเก่า กับบิลที่ยังไม่ถูกสรุป
// ไม่นับบิลที่ยกเลิก และตัดเดือนตามเวลาไทย (UTC+7)
export async function onRequestGet({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  const store = await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
  if (!store) return json({ error: 'no_store' }, 404)

  // วันแรกของเดือนที่เก่าที่สุดที่แสดง (12 เดือนล่าสุดตามเวลาไทย) ใช้กรองตารางสรุปรายวัน ไม่ต้องอ่านทั้งตาราง
  const t = new Date(Date.now() + 7 * 3600e3)
  const since = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - (MONTHS - 1), 1)).toISOString().slice(0, 10)

  try {
    const { results } = await env.DB.prepare(
      `SELECT m, SUM(bills) AS bills, SUM(total) AS total, SUM(qr_total) AS qr_total
       FROM (
         SELECT substr(day, 1, 7) AS m, bills, total, qr_total
         FROM daily_summaries
         WHERE store_id = ?1 AND day >= ?3
         UNION ALL
         SELECT strftime('%Y-%m', (created_at + 25200000) / 1000, 'unixepoch') AS m,
                1 AS bills, total, CASE WHEN pay = 1 THEN total ELSE 0 END AS qr_total
         FROM sales2
         WHERE store_id = ?1 AND voided_at IS NULL
       )
       GROUP BY m ORDER BY m DESC LIMIT ?2`
    ).bind(store.id, MONTHS, since).all()
    return json({ months: results })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}