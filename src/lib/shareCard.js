import { baht } from './money'

const S = 4
const W = 270
const PAD = 26
const INNER = W - PAD * 2
const FONT = '"Prompt", sans-serif'
const CREAM = '#FFFBEC'
const LABEL = 'rgba(255,251,236,0.8)'

const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="100 130 630 630" width="630" height="630">
<defs><mask id="cut" maskUnits="userSpaceOnUse" x="100" y="130" width="630" height="630"><rect x="100" y="130" width="630" height="630" fill="#fff"/><path d="M455 418L653 209" fill="none" stroke="#000" stroke-width="80" stroke-linecap="round"/></mask></defs>
<g fill="none" stroke="#FFFBEC" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"><g mask="url(#cut)"><path d="M140 228H224L294 510H606Q620 510 624 494L671 320H612"/></g><path d="M296 510H282Q262 510 262 559Q262 608 290 608H622"/></g>
<circle cx="330" cy="690" r="42" fill="#FFFBEC"/><circle cx="570" cy="690" r="42" fill="#FFFBEC"/>
<path d="M367 333L455 418L653 209" fill="none" stroke="#fddd5c" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/></svg>`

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
  ctx.fillStyle = 'rgba(255,251,236,' + alpha + ')'
  ctx.fillRect(PAD * S, y * S, INNER * S, S)
}

function plain(ctx, y, text) {
  const size = fitSize(ctx, 400, 10.5, text, INNER)
  setFont(ctx, 400, size)
  ctx.fillStyle = LABEL
  ctx.fillText(text, PAD * S, y * S)
}

function stat(ctx, y, label, value) {
  setFont(ctx, 400, 10.5)
  const lw = textW(ctx, label + ' ')
  setFont(ctx, 600, 12)
  const vw = textW(ctx, value)
  const k = Math.min(1, INNER / (lw + vw))
  setFont(ctx, 400, 10.5 * k)
  ctx.fillStyle = LABEL
  ctx.fillText(label + ' ', PAD * S, y * S)
  setFont(ctx, 600, 12 * k)
  ctx.fillStyle = CREAM
  ctx.fillText(value, (PAD + lw * k) * S, y * S)
}

export async function makeShareCard({ shopName, showShop, total, qr, discount, bills }) {
  const name = showShop ? String(shopName || '').trim() : ''
  const avg = bills ? Math.round(total / bills) : 0
  const now = new Date()
  const weekday = now.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'Asia/Bangkok' })
  const dateText = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' })

  const sample = name + '฿0123456789.,'
  try {
    await Promise.all(['400 12px Prompt', '600 14px Prompt', '800 20px Prompt'].map((f) => document.fonts.load(f, sample)))
  } catch {
    // ใช้ฟอนต์สำรองถ้าโหลดไม่สำเร็จ
  }
  const logo = await loadLogo()

  const rows = [{ label: 'QR sales', value: baht(qr) }]
  if (discount > 0) rows.push({ text: 'Discount ' + baht(discount) + ' (already deducted)' })
  rows.push({ label: 'Bills', value: String(bills) })
  rows.push({ label: 'Avg / bill', value: baht(avg) })

  const labelY = name ? 112 : 90
  const numberY = labelY + 56
  const firstY = numberY + 25
  const lastY = firstY + (rows.length - 1) * 14
  const divY = lastY + 16
  const iconTop = divY + 11
  const footY = divY + 25
  const H = footY + 16

  const canvas = document.createElement('canvas')
  canvas.width = W * S
  canvas.height = H * S
  const ctx = canvas.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 0, H * S)
  g.addColorStop(0, '#1A9A70')
  g.addColorStop(1, '#0D5F46')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W * S, H * S)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  setFont(ctx, 600, 14)
  ctx.fillStyle = CREAM
  ctx.fillText(weekday, PAD * S, 31 * S)
  setFont(ctx, 400, 12)
  ctx.fillStyle = LABEL
  ctx.fillText(dateText, PAD * S, 46 * S)
  divider(ctx, 60, 0.3)

  if (name) {
    const size = Math.max(14, fitSize(ctx, 800, 20, name, INNER))
    setFont(ctx, 800, size)
    let t = name
    if (textW(ctx, t) > INNER) {
      while (t.length > 1 && textW(ctx, t + '…') > INNER) t = t.slice(0, -1)
      t = t + '…'
    }
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(t, PAD * S, 90 * S)
  }

  setFont(ctx, 400, 12)
  ctx.fillStyle = LABEL
  ctx.fillText("Today's sales", PAD * S, labelY * S)

  const big = baht(total)
  setFont(ctx, 800, fitSize(ctx, 800, 50, big, INNER))
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText(big, (PAD - 2) * S, numberY * S)

  rows.forEach((r, i) => {
    const y = firstY + i * 14
    if (r.text) plain(ctx, y, r.text)
    else stat(ctx, y, r.label, r.value)
  })

  divider(ctx, divY, 0.15)
  if (logo) {
    ctx.globalAlpha = 0.6
    ctx.drawImage(logo, PAD * S, iconTop * S, 18 * S, 18 * S)
    ctx.globalAlpha = 1
  }
  setFont(ctx, 400, 12)
  ctx.fillStyle = 'rgba(255,251,236,0.6)'
  ctx.fillText('poorpos.com', (PAD + 24) * S, footY * S)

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