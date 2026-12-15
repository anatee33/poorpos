import { json, readSession } from '../_lib/util.js'

const TZ = 7 * 3600e3 // เวลาไทย UTC+7
const DAY = 864e5
const KEEP_DAYS = 35
const MAX_ROWS = 12000

// ครอบข้อความด้วย "..." และกันตัวแรกที่ Excel อาจตีเป็นสูตร
const cell = (v) => {
  let s = String(v == null ? '' : v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return '"' + s.replace(/"/g, '""') + '"'
}
const baht = (satang) => (satang / 100).toFixed(2)
const when = (ms) => new Date(ms + TZ).toISOString().replace('T', ' ').slice(0, 19)

// ดาวน์โหลดบิลของร้านตัวเองย้อนหลัง 35 วันเป็นไฟล์ CSV
export async function onRequestGet({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ error: 'unauthorized' }, 401)
  const store = await env.DB.prepare('SELECT id FROM stores WHERE owner_id = ?1').bind(uid).first()
  if (!store) return json({ error: 'no_store' }, 404)

  const now = Date.now()
  // เริ่มที่เที่ยงคืนเวลาไทย เพื่อให้เลขบิลของแต่ละวันนับครบและคงที่
  const since = Math.floor((now + TZ) / DAY) * DAY - TZ - KEEP_DAYS * DAY
  try {
    const { results } = await env.DB.prepare(
      `SELECT id, created_at, items, total, discount, pay, voided_at
       FROM sales2
       WHERE store_id = ?1 AND created_at >= ?2
       ORDER BY created_at
       LIMIT ?3`
    ).bind(store.id, since, MAX_ROWS).all()

    const lines = [['วันที่เวลา', 'เลขบิล', 'รายการ', 'ยอดสุทธิ(บาท)', 'ส่วนลด(บาท)', 'วิธีจ่าย', 'สถานะ'].map(cell).join(',')]
    const seq = {}
    for (const b of results) {
      const t = when(b.created_at)
      const d = t.slice(0, 10).replace(/-/g, '')
      seq[d] = (seq[d] || 0) + 1
      const no = d + '-' + String(seq[d]).padStart(3, '0')
      let names = ''
      try {
        names = JSON.parse(b.items).map((x) => x.n + ' x' + x.q).join(', ')
      } catch {}
      lines.push(
        [
          t,
          no,
          names,
          baht(b.total),
          baht(b.discount || 0),
          b.pay === 1 ? 'QR' : 'เงินสด',
          b.voided_at ? 'ยกเลิก' : 'ปกติ',
        ]
          .map(cell)
          .join(',')
      )
    }

    const day = when(now).slice(0, 10)
    return new Response('\uFEFF' + lines.join('\r\n') + '\r\n', {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="poor-pos-bills-' + day + '.csv"',
        'cache-control': 'no-store',
      },
    })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}