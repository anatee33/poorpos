// คิวบิลออฟไลน์ใน IndexedDB — บิลที่ส่งขึ้น Supabase ไม่ได้เพราะไม่มีเน็ต
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('poorpos', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('pending', { keyPath: 'id' })
  r.onsuccess = () => res(r.result)
  r.onerror = () => rej(r.error)
})

const tx = async (mode, fn) => {
  const db = await open()
  return new Promise((res, rej) => {
    const t = db.transaction('pending', mode)
    const req = fn(t.objectStore('pending'))
    t.oncomplete = () => res(req.result)
    t.onerror = () => rej(t.error)
  })
}

export const queue = {
  add: (row) => tx('readwrite', (s) => s.put(row)),
  all: () => tx('readonly', (s) => s.getAll()),
  remove: (id) => tx('readwrite', (s) => s.delete(id)),
}

export const isNet = (e) => !navigator.onLine || /fetch|network|load failed/i.test(e?.message || '')
