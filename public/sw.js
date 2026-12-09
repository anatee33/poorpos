// service worker แบบเรียบง่าย: ลองเน็ตก่อน ถ้าไม่มีเน็ตใช้ของที่เคยโหลดไว้ (เฉพาะไฟล์ของเว็บเราเอง)
// ข้อมูลที่ต้องสดเสมอ (ยอดขาย ไฟล์ดาวน์โหลดบิล) ไม่เก็บแคช: ถ้าไม่มีเน็ตให้ขึ้นว่าโหลดไม่สำเร็จ ดีกว่าโชว์ยอดเก่า
const C = 'poorpos-v2'
const NO_CACHE = ['/api/summary', '/api/export']
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())
))
self.addEventListener('fetch', (e) => {
  const r = e.request
  const u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin || NO_CACHE.includes(u.pathname)) return
  e.respondWith(
    fetch(r).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(C).then((c) => c.put(r, copy)) }
      return res
    }).catch(() => caches.match(r).then((m) => m || (r.mode === 'navigate' ? caches.match('/') : Response.error())))
  )
})