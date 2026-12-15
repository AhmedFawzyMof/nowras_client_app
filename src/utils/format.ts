const dateFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const dateShort = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' })

export function formatDateAr(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''))
  return Number.isNaN(d.getTime()) ? iso : dateFmt.format(d)
}
export function formatDateShort(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''))
  return Number.isNaN(d.getTime()) ? iso : dateShort.format(d)
}

/** "2026-11-29" shifted by N days (for mock data relative to today). */
export function offsetDate(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}
export function todayIso(): string {
  return offsetDate(0)
}

/** Minutes since midnight + delta → "08:30 ص" Arabic am/pm. */
export function addMinutesToTime(hhmm: string, deltaMin: number): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm)
  if (!m) return hhmm
  let total = (Number(m[1]) * 60 + Number(m[2]) + deltaMin) % (24 * 60)
  if (total < 0) total += 24 * 60
  const h24 = Math.floor(total / 60)
  const period = h24 < 12 ? 'ص' : 'م'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${String(h12).padStart(2, '0')}:${String(total % 60).padStart(2, '0')} ${period}`
}

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!m) return `${h} ساعات`
  if (!h) return `${m} دقيقة`
  return `${h} ساعات و${m} د`
}

export function formatPrice(n: number): string {
  return `${Math.round(n).toLocaleString('en-US')} ج.م`
}

export function countdownLabel(targetIso: string): string {
  const diff = new Date(targetIso).getTime() - Date.now()
  if (diff <= 0) return 'الآن'
  const s = Math.floor(diff / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${pad(h)}:${pad(m)}:${pad(sec)}`
}
