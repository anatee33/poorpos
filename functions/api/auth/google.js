import { setCookie } from '../../_lib/util.js'

// เริ่มล็อกอิน: พาไปหน้า Google พร้อม state กัน CSRF
// ถ้ามี ?reauth=1 จะบังคับให้ Google ถามรหัสผ่านใหม่ (ใช้ตอนรีเซ็ต PIN) และฝัง .r ท้าย state
export async function onRequestGet({ request, env }) {
  if (!env.GOOGLE_CLIENT_ID) return new Response('ยังไม่ได้ตั้ง GOOGLE_CLIENT_ID', { status: 500 })
  const u = new URL(request.url)
  const origin = u.origin
  const reauth = u.searchParams.get('reauth') === '1'
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('') + (reauth ? '.r' : '')
  const g = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  g.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: origin + '/api/auth/callback',
    response_type: 'code', scope: 'openid email', state, prompt: reauth ? 'login select_account' : 'select_account',
  }).toString()
  return new Response(null, { status: 302, headers: { location: g.toString(), 'set-cookie': setCookie('pp_state', state, 600) } })
}