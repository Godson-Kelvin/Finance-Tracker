const pad = (n) => String(n).padStart(2, '0')
export const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
export const parseD = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const startOfWeek = (d) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}
export const fmtDate = (s) =>
  parseD(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const PERIODS = { day: 'Days', week: 'Weeks', month: 'Months', year: 'Years' }
export const RANGE_LABEL = {
  day: 'Last 7 days',
  week: 'Last 8 weeks',
  month: 'Last 12 months',
  year: 'Last 5 years',
}

export function keyFor(p, s) {
  if (p === 'day') return s
  if (p === 'week') return ymd(startOfWeek(parseD(s)))
  if (p === 'month') return s.slice(0, 7)
  return s.slice(0, 4)
}

export function buckets(p, t) {
  const out = []
  if (p === 'day')
    for (let i = 6; i >= 0; i--) {
      const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - i)
      out.push({
        key: ymd(d),
        label: d.toLocaleDateString('en-GB', { weekday: 'short' }),
        long: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }),
      })
    }
  if (p === 'week')
    for (let i = 7; i >= 0; i--) {
      const s = startOfWeek(t)
      s.setDate(s.getDate() - 7 * i)
      out.push({
        key: ymd(s),
        label: s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        long: 'Week of ' + s.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      })
    }
  if (p === 'month')
    for (let i = 11; i >= 0; i--) {
      const d = new Date(t.getFullYear(), t.getMonth() - i, 1)
      out.push({
        key: d.getFullYear() + '-' + pad(d.getMonth() + 1),
        label: d.toLocaleDateString('en-GB', { month: 'short' }),
        long: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
      })
    }
  if (p === 'year')
    for (let i = 4; i >= 0; i--) {
      const y = String(t.getFullYear() - i)
      out.push({ key: y, label: y, long: y })
    }
  return out
}

export const CURRENCIES = ['GH₵', '$', '€', '£', '₦']
export const money = (n, c) =>
  c + ' ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const compact = (n) => (n >= 1000 ? Math.round(n / 100) / 10 + 'k' : String(Math.round(n * 100) / 100))
export function niceMax(m) {
  if (m <= 0) return 100
  const p = Math.pow(10, Math.floor(Math.log10(m)))
  const n = m / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}
