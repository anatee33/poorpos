// ตรวจรหัส (PIN หรือรหัสกู้คืน) แบบจองสิทธิ์ลอง 1 ครั้งอย่างอะตอมมิก กันการยิงเดาพร้อมกันหลายครั้ง
// ผิดครบ MAX_FAILS ครั้งล็อก LOCK_MS ใช้ร่วมกันใน void-sale, delete-store, recovery, pin
// kind 'pin' ใช้ pin_fails / pin_locked_until, kind 'recovery' ใช้ recovery_fails / recovery_locked_until
// check = ฟังก์ชันตรวจรหัสจริง (คืน true/false) ฟังก์ชันนี้คืนค่า 'ok' | 'locked' | 'bad'
// ผู้เรียกต้องล้างตัวนับเองเมื่อสำเร็จ (ตามงานของแต่ละตัว)
const MAX_FAILS = 5
const LOCK_MS = 5 * 60 * 1000
const COLS = {
  pin: ['pin_fails', 'pin_locked_until'],
  recovery: ['recovery_fails', 'recovery_locked_until'],
}

export async function guardAttempt(env, staffId, kind, check) {
  const cols = COLS[kind]
  if (!cols) throw new Error('bad_guard_kind')
  const fails = cols[0]
  const lock = cols[1]
  const now = Date.now()

  const take = await env.DB.prepare(
    'UPDATE staff SET ' + fails + ' = COALESCE(' + fails + ', 0) + 1 WHERE id = ?1 AND (' + lock + ' IS NULL OR ' + lock + ' <= ?2) RETURNING ' + fails + ' AS n'
  ).bind(staffId, now).first()
  if (!take) return 'locked'

  const lockNow = () => env.DB.prepare(
    'UPDATE staff SET ' + fails + ' = 0, ' + lock + ' = ?1 WHERE id = ?2'
  ).bind(now + LOCK_MS, staffId).run()

  if (take.n > MAX_FAILS) {
    await lockNow()
    return 'locked'
  }
  if (!(await check())) {
    if (take.n >= MAX_FAILS) {
      await lockNow()
      return 'locked'
    }
    return 'bad'
  }
  return 'ok'
}