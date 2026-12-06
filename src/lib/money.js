// เงินในระบบเป็น "สตางค์" (integer) เสมอ
export const baht = (s) =>
  '฿' + (s / 100).toLocaleString('th-TH', { minimumFractionDigits: s % 100 ? 2 : 0, maximumFractionDigits: 2 })
export const toSatang = (v) => Math.round(Number(v) * 100)
export const sumTotal = (items) => items.reduce((a, x) => a + x.p * x.q, 0)
export const sumQty = (items) => items.reduce((a, x) => a + x.q, 0)
