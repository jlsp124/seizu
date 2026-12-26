import { btc, utc, type Transfer } from './transfers.ts'
import { dateOf, type History } from './history.ts'

const colors = ['#81baff', '#6ff3c4', '#ffc47b', '#bdc5d8']
const band = (tx: Transfer) => (tx.rate === undefined ? 3 : tx.rate < 1 ? 0 : tx.rate < 5 ? 1 : 2)
const bound = (n: number) => Math.max(0, Math.min(1, n))
const coin = (n: bigint) => Number(n) / 1e8
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.beginPath()
  g.arc(x, y, r, 0, 2 * Math.PI)
  g.fill()
}
function flare(color: string) {
  const img = document.createElement('canvas')
  img.width = img.height = 128
  const g = img.getContext('2d')!
  const a = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [r, alpha] of [
    [0, 'ff'],
    [0.09, 'ff'],
    [0.14, '99'],
    [0.3, '35'],
    [0.62, '0e'],
    [1, '00'],
  ] as const)
    a.addColorStop(r, color + alpha)
  g.fillStyle = a
  g.fillRect(0, 0, 128, 128)
  g.fillStyle = 'white'
  dot(g, 64, 64, 4)
  return img
}
type Point = { x: number; y: number; tx: Transfer }
const labels = ['10+', '1', '0.1', '0.01', '0.001', '0.0001', '0.00001', '100 sats', '10 sats', '≤1 sat']
export class Constellation {
  private canvas = document.querySelector<HTMLCanvasElement>('#paths')!
  private g = this.canvas.getContext('2d')!
  private w = 0
  private h = 0
  private dpr = 0
  private field: Point[] = []
  private sprites = colors.map(flare)
  private last = 0
  private pickedAt = 0
  private key = ''
  private tour = 0
  private offset = 0
  private width = 1
  focus?: Transfer
  hovered?: Transfer
  get current() {
    return this.hovered ?? this.focus
  }
  reset() {
    this.focus = this.hovered = undefined
    this.field.length = 0
    this.last = this.tour = this.pickedAt = 0
    this.key = ''
  }
  select(x: number, y: number, hit = 13) {
    const rect = this.canvas.getBoundingClientRect()
    let best: Transfer | undefined
    for (const p of this.field) {
      const d = Math.hypot(x - p.x - rect.left, y - p.y - rect.top)
      if (d < hit) {
        best = p.tx
        hit = d
      }
    }
    return best
  }
  seek(h: History, x: number) {
    h.seek(bound((x - this.canvas.getBoundingClientRect().left - this.offset) / this.width))
  }
  private resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight,
      d = Math.min(2, devicePixelRatio)
    if (w === this.w && h === this.h && d === this.dpr) return
    this.w = w
    this.h = h
    this.dpr = d
    this.canvas.width = Math.round(w * d)
    this.canvas.height = Math.round(h * d)
    this.g.setTransform(d, 0, 0, d, 0, 0)
    this.key = ''
  }
  draw(
    t: number,
    now: number,
    rows: Transfer[],
    start: number,
    h: History,
    film: boolean,
    reduced: boolean,
  ) {
    if (t - this.last < (reduced ? 180 : 25)) return
    this.last = t
    this.resize()
    if (this.w < 1 || this.h < 1) return
    const g = this.g
    if (h.active && film && h.rows.length && !reduced) {
      if (!this.tour) this.tour = t
      h.seek(((t - this.tour) / 90000) % 1)
    }
    const key = h.active
      ? h.rows[0]?.at +
        ':' +
        h.range +
        ':' +
        h.confirmed +
        ':' +
        h.selected +
        ':' +
        h.rows.length +
        ':' +
        film
      : ''
    if (key && key === this.key) return
    this.key = key
    g.clearRect(0, 0, this.w, this.h)
    g.font = `${this.w < 580 ? 10 : 11}px Geist,monospace`
    g.textBaseline = 'middle'
    this.field.length = 0
    if (h.active) {
      if (h.rows.length) this.chart(h)
      return
    }
    if (!rows.includes(this.hovered!)) this.hovered = undefined
    if (!rows.includes(this.focus!) || t - this.pickedAt > (film ? 7800 : 5300)) {
      let featured: Transfer | undefined
      for (const tx of rows) {
        if (!tx.value || tx === this.focus || now - tx.received > 10000) continue
        if (!featured || featured.value < tx.value) featured = tx
      }
      this.focus = featured ?? rows.findLast((r) => r.value > 0n) ?? rows.at(-1)
      this.pickedAt = t
    }
    if (film) this.flight(t, now, rows, reduced)
    else this.scatter(now, rows, Math.min(h.duration, Math.max(6000, now - start)), reduced)
  }
  private star(x: number, y: number, size: number, code: number, shine = 1) {
    const g = this.g
    g.globalAlpha = shine
    g.drawImage(this.sprites[code], x - size, y - size, size * 2, size * 2)
    g.globalAlpha = 1
  }
  private grid(values: string[], a: number, b: number, top: number, bottom: number) {
    const g = this.g
    g.lineWidth = 1
    g.textAlign = 'right'
    g.setLineDash([2, 6])
    g.strokeStyle = '#b2d5e838'
    for (let i = 0; i < values.length; i++) {
      if (
        i > 0 &&
        i < values.length - 1 &&
        ((bottom - top) / (values.length - 1) < 12
          ? i % 3
          : (bottom - top) / (values.length - 1) < 19 && (i % 2 || i === values.length - 2))
      )
        continue
      const y = top + ((bottom - top) * i) / (values.length - 1)
      g.fillStyle = '#a5b8c6'
      g.fillText(values[i], a - 14, y)
      g.beginPath()
      g.moveTo(a, y)
      g.lineTo(b, y)
      g.stroke()
    }
    g.setLineDash([])
  }
  private scatter(now: number, rows: Transfer[], span: number, reduced: boolean) {
    const g = this.g,
      phone = this.w < 580
    const a = phone ? 66 : 92,
      b = this.w - (phone ? 14 : 30),
      top = 18,
      bottom = this.h - 36
    this.grid(labels, a, b, top, bottom)
    const n = phone ? 2 : 5
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n
      g.textAlign = 'center'
      g.fillStyle = i === n ? '#9aeed3' : '#a6b9c5'
      const sec = Math.round((span * (1 - i / n)) / 1000)
      g.fillText(i === n ? 'Now' : sec >= 60 && !(sec % 60) ? sec / 60 + 'm' : sec + 's', x, bottom + 25)
    }
    g.strokeStyle = '#87ffe133'
    g.beginPath()
    g.moveTo(b, top - 6)
    g.lineTo(b, bottom + 5)
    g.stroke()
    let pin: Point | undefined
    const density = Math.min(1, Math.sqrt(460 / Math.max(1, rows.length)))
    for (const tx of rows) {
      const age = now - tx.received
      if (age >= span) continue
      const x = b - ((b - a) * age) / span
      const amount = coin(tx.value)
      const level = bound((1 - Math.log10(Math.max(0.00000001, amount))) / 9)
      const y = top + level * (bottom - top)
      const p = { x, y, tx }
      this.field.push(p)
      const pulse = reduced ? 0 : Math.exp(-age / 660)
      const size = (phone ? 9 : 12) + (1 - level) * 24
      this.star(
        x,
        y,
        size * (0.52 + 0.48 * density) * (1 + pulse),
        band(tx),
        tx.value ? 0.62 + 0.38 * density : 0.38,
      )
      if (pulse > 0.14) {
        g.strokeStyle = colors[band(tx)]
        g.globalAlpha = pulse * 0.55
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(b + 8, y)
        g.stroke()
        g.globalAlpha = 1
      }
      if (this.current === tx) pin = p
    }
    if (pin) {
      const { x, y, tx } = pin
      const color = colors[band(tx)]
      g.strokeStyle = color
      g.lineWidth = 1
      g.beginPath()
      g.arc(x, y, 10, 0, Math.PI * 2)
      g.stroke()
      const sign = x > (a + b) * 0.5 ? -1 : 1
      const text = btc(tx.value) + ' BTC'
      g.textAlign = sign > 0 ? 'left' : 'right'
      const width = g.measureText(text).width
      const labelX = x + sign * 19
      g.fillStyle = '#040b12ed'
      g.fillRect(labelX - 5 - (sign < 0 ? width : 0), y - 11, width + 10, 22)
      g.fillStyle = color
      g.fillText(text, labelX, y)
    }
  }
  private chart(h: History) {
    const g = this.g,
      rows = h.rows,
      phone = this.w < 580
    const a = (this.offset = phone ? 60 : 88),
      b = this.w - 15,
      top = 18,
      bottom = this.h - 35
    this.width = b - a
    const first = rows[0].at,
      last = h.last.at
    const max = Math.max(1, h.peak) * 1.04
    const x = (stamp: number) => a + ((stamp - first) / (last - first)) * (b - a)
    const y = (amount: number) => bottom - ((bottom - top) * amount) / max
    const format = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
    this.grid(
      [1, 0.75, 0.5, 0.25, 0].map((n) => format.format(n * max)),
      a,
      b,
      top,
      bottom,
    )
    const n = phone ? 2 : 5
    g.fillStyle = '#adbdc9'
    for (let i = 0; i <= n; i++) {
      const at = first + ((last - first) * i) / n
      g.textAlign = i === n ? 'right' : i === 0 ? 'left' : 'center'
      g.fillText(
        last - first > 31536000000
          ? dateOf(at).slice(0, 4)
          : last - first > 86400000
            ? dateOf(at).slice(5)
            : utc(at).slice(0, 5),
        x(at),
        bottom + 24,
      )
    }
    const color = h.confirmed ? '#93d1ff' : '#89f2c9'
    const line = new Path2D()
    for (const r of rows) line.lineTo(x(r.at), y(r.count))
    g.strokeStyle = color
    g.lineWidth = 1.25
    g.stroke(line)
    line.lineTo(b, bottom)
    line.lineTo(a, bottom)
    line.closePath()
    const fill = g.createLinearGradient(0, top, 0, bottom)
    fill.addColorStop(0, color + '50')
    fill.addColorStop(1, color + '03')
    g.fillStyle = fill
    g.fill(line)
    for (const r of rows)
      this.star(
        x(r.at),
        y(r.count),
        Math.max(3, Math.min(12, (this.width * 4) / rows.length)),
        h.confirmed ? 0 : 1,
        0.7,
      )
    const pos = x(h.point.at)
    g.strokeStyle = '#d4fff3a6'
    g.beginPath()
    g.moveTo(pos, top)
    g.lineTo(pos, bottom)
    g.stroke()
    this.star(pos, y(h.point.count), 49, h.confirmed ? 0 : 1)
  }
  // Time runs left along the limb. Only the highlighted transaction branches,
  // and every branch terminates at an actual destination or a labelled group.
  private flight(t: number, now: number, rows: Transfer[], reduced: boolean) {
    const g = this.g,
      w = this.w,
      h = this.h,
      small = w < 650
    const elapsed = reduced ? 7000 : t - this.pickedAt
    const tx = this.current
    const alpha = bound(elapsed / 850) * bound((7800 - elapsed) / 650)
    const r = Math.max(1, rows.length / 650)
    for (const row of rows) {
      const step = (now - row.received) / 32000
      if (step > 1) continue
      const level = bound((Math.log10(Math.max(0.00001, coin(row.value))) + 5) / 6)
      const x = (1 - step) * w
      const y = h * (0.76 - 0.62 * level + 0.39 * (step - 0.5) ** 2)
      this.star(x, y, (18 + level * 30) / Math.sqrt(r), band(row), tx ? 0.38 : 0.85)
    }
    if (!tx) return
    const x = w * (small ? 0.19 : 0.28),
      y = h * 0.5
    g.textAlign = 'center'
    g.font = `500 ${small ? 11 : 14}px Geist,monospace`
    g.fillStyle = '#fff'
    g.shadowColor = '#000'
    g.shadowBlur = 6
    g.fillText(tx.value ? 'Sent' : 'No new destination', x, y + 40)
    this.star(x, y, 104, band(tx), alpha)
    for (const [i, part] of tx.outputs.entries()) {
      const v = (i + 0.5) / tx.outputs.length - 0.5
      const endX = w * (small ? 0.74 : 0.72) - w * v * v * 0.36,
        endY = y + v * (h - 64)
      const bend = Math.sign(v || -1) * Math.min(90, h * 0.22)
      const pos = (k: number) => [
        x + (endX - x) * k,
        y + (endY - y) * k + bend * Math.sin(Math.PI * k) * 0.55,
      ]
      const progress = bound((elapsed - 250 - i * 190) / 2750)
      const head = 1 - (1 - progress) ** 2
      const grad = g.createLinearGradient(x, y, endX, endY)
      grad.addColorStop(0, '#b3dcff4a')
      grad.addColorStop(head, '#a3ffdc')
      grad.addColorStop(1, '#8eeec860')
      g.globalAlpha = alpha
      g.strokeStyle = grad
      g.lineWidth = 1.4
      g.beginPath()
      for (let j = 0; j <= 80; j++) {
        const [a, b] = pos((j / 80) * head)
        g.lineTo(a, b)
      }
      g.stroke()
      const [u, z] = pos(head)
      this.star(u, z, 42 + 26 * progress, 1, alpha)
      if (progress > 0.68) {
        g.globalAlpha = alpha * bound((progress - 0.68) / 0.32)
        g.fillStyle = '#dbfff5'
        g.fillText(btc(part.amount) + ' BTC', endX, endY + 24)
        g.fillStyle = '#bbd8cd'
        g.fillText(
          part.count > 1 ? part.count + ' destinations' : (part.label ?? 'Destination ' + (i + 1)),
          endX,
          endY + 42,
        )
        g.globalAlpha = 1
      }
    }
    g.shadowBlur = 0
  }
}
