// ตัวช่วยกลางของ API: JSON, cookie, session ที่ลงลายเซ็น (HMAC), แฮช PIN (PBKDF2)
const enc = new TextEncoder()
export const b64u = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const unb64u = (s) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })

export function getCookie(request, name) {
  const m = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(name + '='))
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null
}
export const setCookie = (name, value, maxAge) =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`

const hmacKey = (secret, usage) =>
  crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, usage)

// reauth = true: ล็อกอินรอบนี้ผ่านการบังคับถามรหัสผ่าน Google ประทับเวลาไว้ในฟิลด์ r
export async function signSession(secret, uid, days = 30, reauth = false) {
  const payload = { u: uid, e: Date.now() + days * 864e5 }
  if (reauth) payload.r = Date.now()
  const body = b64u(enc.encode(JSON.stringify(payload)))
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret, ['sign']), enc.encode(body))
  return body + '.' + b64u(sig)
}

// คืนข้อมูลใน session ถ้าลายเซ็นถูกต้องและยังไม่หมดอายุ ไม่งั้น null
async function parseSession(request, env) {
  const v = getCookie(request, 'pp_session')
  if (!v || !env.SESSION_SECRET) return null
  const [body, sig] = v.split('.')
  if (!body || !sig) return null
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(env.SESSION_SECRET, ['verify']), unb64u(sig), enc.encode(body))
    if (!ok) return null
    const p = JSON.parse(new TextDecoder().decode(unb64u(body)))
    return p.e > Date.now() ? p : null
  } catch { return null }
}

// คืน user id ถ้า session ถูกต้องและยังไม่หมดอายุ ไม่งั้น null
export async function readSession(request, env) {
  const p = await parseSession(request, env)
  return p ? p.u : null
}

// คืน user id เฉพาะ session ที่เพิ่งล็อกอินแบบบังคับถามรหัสผ่านภายใน maxMs (ค่าเริ่มต้น 10 นาที)
export async function readFreshSession(request, env, maxMs = 10 * 60 * 1000) {
  const p = await parseSession(request, env)
  if (!p || !Number.isFinite(p.r) || p.r < Date.now() - maxMs || p.r > Date.now() + 60000) return null
  return p.u
}

const ITER = 100000 // เพดานของ PBKDF2 บน Workers
const pbkdf2 = async (pin, salt, iter) =>
  crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
    await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']), 256)

export async function hashPin(pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return `pbkdf2$${ITER}$${b64u(salt)}$${b64u(await pbkdf2(pin, salt, ITER))}`
}
export async function verifyPin(pin, stored) {
  const [, it, s, h] = String(stored).split('$')
  const got = b64u(await pbkdf2(pin, unb64u(s), Number(it)))
  let diff = got.length ^ h.length
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ (h.charCodeAt(i) || 0)
  return diff === 0
}