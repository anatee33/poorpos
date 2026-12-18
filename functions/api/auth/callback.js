import { getCookie, setCookie, signSession, unb64u } from '../../_lib/util.js'

const HOME = '/'

async function handle({ request, env }) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const clear = setCookie('pp_state', '', 0)
  const fail = (msg) => new Response(msg, { status: 400, headers: { 'set-cookie': clear, 'content-type': 'text/plain; charset=utf-8' } })

  if (!code || !state || state !== getCookie(request, 'pp_state')) return fail('เข้าสู่ระบบไม่สำเร็จ (state ไม่ตรง) กรุณาลองใหม่')
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.SESSION_SECRET) return fail('ตั้งค่า secret ยังไม่ครบ')

  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: url.origin + '/api/auth/callback', grant_type: 'authorization_code',
    }),
  })
  if (!r.ok) return fail('Google ปฏิเสธการเข้าสู่ระบบ')
  const { id_token } = await r.json()
  // id_token ได้จาก Google โดยตรงผ่าน HTTPS พร้อม client secret จึงไม่ต้องตรวจลายเซ็นซ้ำ แต่ต้องตรวจผู้รับและผู้ออก
  const p = JSON.parse(new TextDecoder().decode(unb64u(id_token.split('.')[1])))
  const okIss = p.iss === 'https://accounts.google.com' || p.iss === 'accounts.google.com'
  if (p.aud !== env.GOOGLE_CLIENT_ID || !okIss || !p.email_verified || !p.sub) return fail('ข้อมูลจาก Google ไม่ถูกต้อง')

  // ตอนปิดรับสมัคร ไม่สร้างแถวผู้ใช้ใหม่ (ไม่เก็บอีเมลของคนที่ยังสมัครไม่ได้) ให้เข้าได้เฉพาะคนที่มีบัญชีอยู่แล้ว
  const open = String(env.SIGNUP_OPEN ?? 'false').toLowerCase()
  if (open !== 'true' && open !== '1') {
    const known = await env.DB.prepare('SELECT 1 AS x FROM users WHERE google_sub = ?1').bind(p.sub).first()
    if (!known) return fail('ขณะนี้ Poor POS ยังไม่เปิดรับสมัครร้านใหม่')
  }

  const row = await env.DB.prepare(
    `INSERT INTO users (google_sub, email, created_at) VALUES (?1, ?2, ?3)
     ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email RETURNING id`
  ).bind(p.sub, p.email, Date.now()).first()

  const h = new Headers({ location: HOME })
  h.append('set-cookie', setCookie('pp_session', await signSession(env.SESSION_SECRET, row.id, 30), 30 * 86400))
  h.append('set-cookie', clear)
  return new Response(null, { status: 302, headers: h })
}

export async function onRequestGet(ctx) {
  try {
    return await handle(ctx)
  } catch (e) {
    console.error(e)
    return new Response('ระบบขัดข้องชั่วคราว กรุณาลองเข้าสู่ระบบใหม่อีกครั้ง', {
      status: 500,
      headers: { 'set-cookie': setCookie('pp_state', '', 0), 'content-type': 'text/plain; charset=utf-8' },
    })
  }
}