import { getSummary } from './api'

// คำอวยพรหลังขาย: ปกติสุ่มมงคล ถ้ายอดวันนี้ต่ำหรือสูงผิดปกติจะใช้ประโยคพิเศษ (ระดับละครั้งต่อวัน)

const NORMAL = [
  'ขายดี เงินเข้า',
  'เฮงๆ รวยๆ',
  'ขายคล่อง กำไรงาม',
  'เงินทองไหลมาเทมา',
  'ทำมาค้าขึ้น ร่ำรวยเงินทอง',
  'ขายของได้ กำไรมา',
  'เงินเข้าร้านไม่ขาดมือ',
  'รวยได้อีก รวยได้อีก',
  'ร้านเราจะไปได้ไกล',
  'ขายได้อีกหนึ่งบิลแล้ว เก่งมาก!',
]

const LOW = [
  'คุณทำเต็มที่แล้ว พักใจสักนิดนะ',
  'ความสำเร็จไม่ได้เกิดในวันเดียว คุณเก่งมากแล้ว',
  'พักให้หายเหนื่อย แล้วลุกขึ้นมาลุยกันใหม่',
  'เข้าใจว่าเหนื่อย ฟ้าหลังฝนสวยงามเสมอนะ',
]

const VLOW = [
  'ยอดขายไม่ได้บอกค่าของคุณ แค่ลงแรงเปิดร้านก็เก่งแล้ว',
  'อย่าหยุดเดิน เป้าหมายรอคุณอยู่',
  'อุปสรรคมีไว้ให้ก้าวข้าม อย่ายอมแพ้นะ',
]

const GREAT = [
  'เงินเข้าไม่หยุด ขอให้เป็นแบบนี้ทุกวัน',
  'วันนี้เป็นวันที่ดี',
  'ความพยายามไม่เคยทรยศใคร ภูมิใจในตัวคุณนะ',
  'วันนี้ต้องฉลองหน่อยนะ',
  'คุณควรภูมิใจในตัวเอง เก่งมากแล้วนะ',
]

const WAIT_MS = 5 * 3600 * 1000
const REFRESH_MS = 3600 * 1000
const MIN_DAYS = 3

function bkkDay(ms) {
  return new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10)
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function load(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') } catch (e) { return null }
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch (e) { /* ignore */ }
}

async function fetchCache(today) {
  const s = await getSummary()
  const week = s.week || []
  const bills = (s.bills || []).filter((b) => !b.voided_at)
  const past = week.filter((r) => r.day < today && r.bills > 0).map((r) => r.total)
  const row = week.find((r) => r.day === today)
  const todayTotal = row ? row.total : bills.reduce((a, b) => a + b.total, 0)
  const first = bills.length ? Math.min(...bills.map((b) => b.created_at)) : null
  return { at: Date.now(), day: today, past, todayTotal, first }
}

export async function getBlessing(storeId, saleTotal) {
  try {
    const now = Date.now()
    const today = bkkDay(now)
    const key = 'pp_mood_' + storeId
    let c = load(key)
    if (!c || c.day !== today || now - c.at > REFRESH_MS) {
      c = await fetchCache(today)
    } else {
      c.todayTotal += saleTotal
      if (!c.first) c.first = now
    }
    save(key, c)
    if (!c.past || c.past.length < MIN_DAYS) return pick(NORMAL)
    const avg = c.past.reduce((a, b) => a + b, 0) / c.past.length
    if (!(avg > 0)) return pick(NORMAL)
    const ratio = c.todayTotal / avg
    const shownKey = 'pp_mood_shown_' + storeId
    let shown = load(shownKey)
    if (!shown || shown.day !== today) shown = { day: today, tiers: [] }
    let tier = null
    if (ratio >= 1.5) tier = 'great'
    else if (c.first && now - c.first >= WAIT_MS) {
      if (ratio < 0.15) tier = 'vlow'
      else if (ratio < 0.4) tier = 'low'
    }
    if (!tier || shown.tiers.includes(tier)) return pick(NORMAL)
    shown.tiers.push(tier)
    save(shownKey, shown)
    return pick({ great: GREAT, vlow: VLOW, low: LOW }[tier])
  } catch (e) {
    return pick(NORMAL)
  }
}