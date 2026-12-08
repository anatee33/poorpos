export const RETENTION_DAYS = 35
const TZ = 7 * 3600e3
const DAY = 864e5

// วันที่แบบ YYYY-MM-DD ตามเวลาไทย
export function thaiDay(ms) {
  return new Date(ms + TZ).toISOString().slice(0, 10)
}

// สรุปบิลเก่าเป็นยอดรายวันแล้วลบบิลเหล่านั้น (ทำพร้อมกันทั้งหมดหรือไม่ทำเลย)
export async function rollup(env, storeId, now) {
  const dayStart = Math.floor((now + TZ) / DAY) * DAY - TZ
  const cutoff = dayStart - RETENTION_DAYS * DAY
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO daily_summaries (store_id, day, bills, total, qr_total)
       SELECT ?1, date((created_at + 25200000) / 1000, 'unixepoch') AS d, COUNT(*), SUM(total), SUM(CASE WHEN pay = 1 THEN total ELSE 0 END)
       FROM sales2 WHERE store_id = ?1 AND created_at < ?2 AND voided_at IS NULL GROUP BY d
       ON CONFLICT(store_id, day) DO UPDATE SET bills = bills + excluded.bills, total = total + excluded.total, qr_total = qr_total + excluded.qr_total`
    ).bind(storeId, cutoff),
    env.DB.prepare('DELETE FROM sales2 WHERE store_id = ?1 AND created_at < ?2').bind(storeId, cutoff),
    env.DB.prepare('UPDATE stores SET last_rollup_day = ?1 WHERE id = ?2').bind(thaiDay(now), storeId),
  ])
}