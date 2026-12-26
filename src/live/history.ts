import { historyURL, samples, type Sample } from './series.ts'
export const ranges = ['30s', '5m', '1h', '24h', '7d', '30d', '1y', 'All'] as const
export type Range = (typeof ranges)[number]
export type { Sample } from './series.ts'
const days: Partial<Record<Range, number>> = { '1h': 1 / 24, '24h': 1, '7d': 7, '30d': 30, '1y': 365 }
export const dateOf = (at: number) => new Date(at).toISOString().slice(0, 10)
export const dateTime = (at: number, day: boolean) =>
  dateOf(at) + (day ? '' : ' · ' + new Date(at).toISOString().slice(11, 16) + ' UTC')
export const money = (usd: number) =>
  usd.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: usd < 0.01 ? 6 : 2,
  })
export function nearest(rows: Sample[], at: number) {
  let lo = 0,
    hi = rows.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (rows[mid].at < at) lo = mid + 1
    else hi = mid
  }
  return lo > 0 && at - rows[lo - 1].at < rows[lo].at - at ? lo - 1 : lo
}
export class History {
  range: Range = '30s'
  confirmed = false
  rows: Sample[] = []
  full: Sample[] = []
  selected = 0
  peak = 0
  total = 0
  error = false
  private request?: AbortController
  get active() {
    return this.range !== '30s' && this.range !== '5m'
  }
  get duration() {
    return this.range === '5m' ? 300000 : 30000
  }
  get point() {
    return this.rows[this.selected]
  }
  get last() {
    return this.rows[this.rows.length - 1]
  }
  private display(rows: Sample[], at: number) {
    this.rows = rows
    this.selected = nearest(rows, at)
    this.peak = this.total = 0
    for (const p of rows) {
      this.total += p.count
      this.peak = Math.max(this.peak, p.count)
    }
  }
  goTo(at: number) {
    if (!this.rows.length) return
    if (at < this.rows[0].at || at > this.last.at) this.display(this.full, at)
    else this.selected = nearest(this.rows, at)
  }
  zoom(factor: number) {
    if (!this.rows.length) return
    const n = Math.min(this.full.length, Math.max(7, Math.round(this.rows.length * factor)))
    const anchor = this.point.at
    const left = nearest(this.full, anchor) - Math.round((this.selected * (n - 1)) / (this.rows.length - 1))
    const first = Math.max(0, Math.min(this.full.length - n, left))
    this.display(this.full.slice(first, first + n), anchor)
  }
  seek(fraction: number) {
    if (this.rows.length)
      this.selected = nearest(this.rows, this.rows[0].at + fraction * (this.last.at - this.rows[0].at))
  }
  stop() {
    this.request?.abort()
  }
  async load(range: Range, confirmed = range === 'All') {
    this.stop()
    this.range = range
    this.confirmed = confirmed
    this.full = this.rows = []
    this.error = false
    this.total = this.peak = this.selected = 0
    if (!this.active) return
    const req = (this.request = new AbortController())
    const key = confirmed
      ? 'confirmed'
      : range === '1h'
        ? '2h'
        : range === '7d'
          ? '1w'
          : range === '30d'
            ? '1m'
            : range.toLowerCase()
    try {
      const hosted = import.meta.env.MODE === 'pages'
      const r = await fetch(hosted ? historyURL(key) : '/api/history/' + key, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.any([req.signal, AbortSignal.timeout(18500)]),
      })
      if (!r.ok) throw Error()
      const data = await r.json()
      const points: Sample[] = hosted ? samples(data, confirmed, Date.now()) : data
      if (req.signal.aborted) return
      const n = days[range]
      const rows = n ? points.filter((p) => p.at > points.at(-1)!.at - 86400000 * n) : points
      if (rows.length < 2) throw Error()
      this.full = rows
      this.display(rows, rows.at(-1)!.at)
    } catch {
      if (!req.signal.aborted) this.error = true
    }
  }
}
