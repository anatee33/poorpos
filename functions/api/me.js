import { json, readSession } from '../_lib/util.js'

// ใครล็อกอินอยู่ + ร้านของเขา (ไม่ส่ง id ภายในออกไป)
export async function onRequestGet({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ user: null })
  try {
    const user = await env.DB.prepare('SELECT email FROM users WHERE id = ?1').bind(uid).first()
    if (!user) return json({ user: null })
    const store = await env.DB.prepare(
      'SELECT name, categories, promptpay_id, plan, expires_at FROM stores WHERE owner_id = ?1'
    ).bind(uid).first()
    if (store) {
      // ถ้าข้อมูลหมวดในฐานข้อมูลเสียหาย ให้ใช้รายการว่างแทน หน้าเว็บจะได้ไม่พังทั้งหน้า
      try { store.categories = JSON.parse(store.categories) } catch (e) { console.error(e); store.categories = [] }
      if (!Array.isArray(store.categories)) store.categories = []
    }
    return json({ user, store: store || null })
  } catch (e) {
    console.error(e)
    return json({ error: 'db_error' }, 500)
  }
}