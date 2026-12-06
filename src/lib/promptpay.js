// สร้าง payload ของ PromptPay QR (EMVCo) — id = เบอร์มือถือ 10 หลัก / เลขบัตร-ภาษี 13 หลัก / e-wallet 15 หลัก
const f = (id, v) => id + String(v.length).padStart(2, '0') + v

export function crc16(s) {
  let c = 0xffff
  for (let i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff
  }
  return c.toString(16).toUpperCase().padStart(4, '0')
}

export function promptPayPayload(id, satang) {
  const d = String(id).replace(/\D/g, '')
  let acct
  if (d.length === 10) acct = f('01', '0066' + d.slice(1))
  else if (d.length === 13) acct = f('02', d)
  else if (d.length === 15) acct = f('03', d)
  else throw new Error('bad_promptpay_id')
  const body =
    f('00', '01') + f('01', satang ? '12' : '11') +
    f('29', f('00', 'A000000677010111') + acct) +
    f('53', '764') + (satang ? f('54', (satang / 100).toFixed(2)) : '') +
    f('58', 'TH') + '6304'
  return body + crc16(body)
}
