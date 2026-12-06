import { json, readSession } from '../_lib/util.js'

// ใครล็อกอินอยู่ + ร้านของเขา (ไม่ส่ง id ภายในออกไป)
export async function onRequestGet({ request, env }) {
  const uid = await readSession(request, env)
  if (!uid) return json({ user: null })
  const user = await env.DB.prepare('SELECT email FROM users WHERE id = ?1').bind(uid).first()
  if (!user) return json({ user: null })
  const store = await env.DB.prepare(
    'SELECT name, categories, promptpay_id, plan, expires_at FROM stores WHERE owner_id = ?1'
  ).bind(uid).first()
  if (store) store.categories = JSON.parse(store.categories)
  return json({ user, store: store || null })
}
