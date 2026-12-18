import { baht } from './money'

const S = 4
const W = 270
const PAD = 24
const INNER = W - PAD * 2
const FONT = '"Prompt", sans-serif'
const GREEN = '#0D5F46'
const LABEL = 'rgba(13,95,70,0.7)'
const BG = '#FAFAF7'
const CIRCLE = '#C9E0CC'
const RADIUS = 0

const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="100 130 630 630" width="630" height="630">
<defs><mask id="cut" maskUnits="userSpaceOnUse" x="100" y="130" width="630" height="630"><rect x="100" y="130" width="630" height="630" fill="#fff"/><path d="M455 418L653 209" fill="none" stroke="#000" stroke-width="80" stroke-linecap="round"/></mask></defs>
<g fill="none" stroke="#0D5F46" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"><g mask="url(#cut)"><path d="M140 228H224L294 510H606Q620 510 624 494L671 320H612"/></g><path d="M296 510H282Q262 510 262 559Q262 608 290 608H622"/></g>
<circle cx="330" cy="690" r="42" fill="#0D5F46"/><circle cx="570" cy="690" r="42" fill="#0D5F46"/>
<path d="M367 333L455 418L653 209" fill="none" stroke="#E3AA2C" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/></svg>`

function loadLogo() {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LOGO_SVG)
  })
}

function setFont(ctx, weight, size) {
  ctx.font = weight + ' ' + Math.round(size * S) + 'px ' + FONT
}

function textW(ctx, text) {
  return ctx.measureText(text).width / S
}

function fitSize(ctx, weight, size, text, maxW) {
  setFont(ctx, weight, size)
  const w = textW(ctx, text)
  return w > maxW ? (size * maxW) / w : size
}

function divider(ctx, y, alpha) {
  ctx.fillStyle = 'rgba(13,95,70,' + alpha + ')'
  ctx.fillRect(PAD * S, y * S, INNER * S, S)
}

function roundClip(ctx, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(r, 0)
  ctx.arcTo(w, 0, w, h, r)
  ctx.arcTo(w, h, 0, h, r)
  ctx.arcTo(0, h, 0, 0, r)
  ctx.arcTo(0, 0, w, 0, r)
  ctx.closePath()
  ctx.clip()
}

function stat(ctx, y, label, value, valueX) {
  setFont(ctx, 400, 10.5)
  ctx.fillStyle = LABEL
  ctx.fillText(label, PAD * S, y * S)
  const room = W - PAD - valueX
  const size = fitSize(ctx, 400, 12, value, room)
  setFont(ctx, 400, size)
  ctx.fillStyle = GREEN
  ctx.fillText(value, valueX * S, y * S)
}

export async function makeShareCard({ shopName, showShop, total, qr, discount, bills, month, trophy }) {
  const name = showShop ? String(shopName || '').trim() : ''
  const avg = bills ? Math.round(total / bills) : 0
  const cash = Math.max(0, total - qr)
  const now = new Date()
  const weekday = month ? new Date(month + '-01T00:00:00+07:00').toLocaleDateString('en-US', { month: 'long', timeZone: 'Asia/Bangkok' }) : now.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'Asia/Bangkok' })
  const dateText = month ? month.slice(0, 4) : now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' })

  const sample = name + '฿0123456789.,'
  try {
    await Promise.all(['400 12px Prompt', '600 14px Prompt', '700 20px Prompt'].map((f) => document.fonts.load(f, sample)))
  } catch {
    // ใช้ฟอนต์สำรองถ้าโหลดไม่สำเร็จ
  }
  const logo = await loadLogo()

  const rows = [
    { label: 'Cash sales', value: baht(cash) },
    { label: 'QR sales', value: baht(qr) },
  ]
  if (discount > 0) rows.push({ label: 'Discount', value: baht(discount) + ' (already deducted)' })
  rows.push({ label: 'Bills', value: String(bills) })
  rows.push({ label: 'Avg / bill', value: baht(avg) })

  const labelY = name ? 112 : 90
  const numberY = labelY + 56
  const firstY = numberY + 25
  const lastY = firstY + (rows.length - 1) * 14
  const divY = lastY + 16
  const iconTop = divY + 9
  const footY = divY + 23
  const H = footY + 18

  const canvas = document.createElement('canvas')
  canvas.width = W * S
  canvas.height = H * S
  const ctx = canvas.getContext('2d')
  roundClip(ctx, W * S, H * S, RADIUS * S)

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W * S, H * S)
  ctx.fillStyle = CIRCLE
  ctx.beginPath()
  ctx.arc((W + 32) * S, (H + 54) * S, 112 * S, 0, Math.PI * 2)
  ctx.fill()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  setFont(ctx, 600, 14)
  ctx.fillStyle = GREEN
  ctx.fillText(weekday, PAD * S, 31 * S); if (trophy) ctx.fillText('🏆', (PAD + textW(ctx, weekday) + 6) * S, 31 * S)
  setFont(ctx, 400, 12)
  ctx.fillStyle = LABEL
  ctx.fillText(dateText, PAD * S, 46 * S)
  divider(ctx, 60, 0.35)

  if (name) {
    const size = Math.max(14, fitSize(ctx, 700, 20, name, INNER))
    setFont(ctx, 700, size)
    let t = name
    if (textW(ctx, t) > INNER) {
      while (t.length > 1 && textW(ctx, t + '…') > INNER) t = t.slice(0, -1)
      t = t + '…'
    }
    ctx.fillStyle = GREEN
    ctx.fillText(t, PAD * S, 90 * S)
  }

  setFont(ctx, 400, 12)
  ctx.fillStyle = LABEL
  ctx.fillText(month ? 'Monthly sales' : "Today's sales", PAD * S, labelY * S)

  const big = baht(total)
  setFont(ctx, 700, fitSize(ctx, 700, 50, big, INNER))
  ctx.fillStyle = GREEN
  ctx.fillText(big, (PAD - 2) * S, numberY * S)

  setFont(ctx, 400, 10.5)
  let maxLabel = 0
  rows.forEach((r) => {
    maxLabel = Math.max(maxLabel, textW(ctx, r.label))
  })
  const valueX = PAD + maxLabel + 12

  rows.forEach((r, i) => {
    stat(ctx, firstY + i * 14, r.label, r.value, valueX)
  })

  divider(ctx, divY, 0.3)
  if (logo) {
    ctx.drawImage(logo, PAD * S, iconTop * S, 18 * S, 18 * S)
  }
  ctx.fillStyle = 'rgba(13,95,70,0.4)'
  ctx.fillRect((PAD + 30) * S, iconTop * S, S, 18 * S)
  setFont(ctx, 400, 12)
  ctx.fillStyle = 'rgba(13,95,70,0.75)'
  ctx.fillText('poorpos.com', (PAD + 40) * S, footY * S)

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

export async function shareCard(blob, filename) {
  const file = new File([blob], filename, { type: 'image/png' })
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancel'
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  return 'downloaded'
}
