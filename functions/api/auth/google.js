import { setCookie } from '../../_lib/util.js'

// เริ่มล็อกอิน: พาไปหน้า Google พร้อม state กัน CSRF
export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID) return new Response('ยังไม่ได้ตั้ง GOOGLE_CLIENT_ID', { status: 500 })
  const origin = new URL(request.url).origin
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const g = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  g.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: origin + '/api/auth/callback',
    response_type: 'code', scope: 'openid email', state, prompt: 'select_account',
  }).toString()
  return new Response(null, { status: 302, headers: { location: g.toString(), 'set-cookie': setCookie('pp_state', state, 600) } })
}
