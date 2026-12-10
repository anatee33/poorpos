import { hashPin, verifyPin } from './util.js'

// รหัสกู้คืนเจ้าของร้าน: 12 ตัวอักษร รูปแบบ XXXX-XXXX-XXXX ตัดตัวที่สับสนง่ายออก (0 O 1 I)
// เก็บในฐานข้อมูลเฉพาะแบบแฮช (PBKDF2 เดียวกับ PIN) ดูรหัสจริงย้อนหลังไม่ได้
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 32 ตัวพอดี ใช้ x & 31 แล้วไม่เอนเอียง

export function newRecoveryCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  const s = [...bytes].map((x) => ALPHABET[x & 31]).join('')
  return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8, 12)
}

// ตัวพิมพ์เล็ก ช่องว่าง และขีด ไม่มีผล
export const normalizeCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
export const validCodeFormat = (c) => /^[A-HJ-NP-Z2-9]{12}$/.test(normalizeCode(c))

export const hashRecovery = (code) => hashPin(normalizeCode(code))
export const verifyRecovery = (code, stored) => verifyPin(normalizeCode(code), stored)