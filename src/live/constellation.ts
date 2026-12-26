import { btc, type Transfer } from './transfers.ts'
import { clamp } from './world.ts'

const ns = 'http://www.w3.org/2000/svg'
const ratio = (tx: Transfer, i: number) => parseInt(tx.id.slice(i * 4, i * 4 + 4), 16) / 65535

// Normalized path lengths let one bright head follow each Bezier smoothly.
// The first leg converges before the outgoing legs. Nothing here encodes geography.
function line(d: string, start: number, duration: number, blue: boolean) {
  const style = `--delay:${start}ms;--duration:${duration}ms`
  return `<g class="beam ${blue ? 'blue' : ''}" style="${style}">
   <path d="${d}" class="thread" pathLength="1"/>
   <path d="${d}" class="mist" pathLength="1"/>
   <path d="${d}" class="trail" pathLength="1"/>
   <path d="${d}" class="tip" pathLength="1"/>
   </g>`
}
function star(x: number, y: number, delay: number, source: boolean, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" class="spark ${source ? 'blue' : ''}" style="--arrival:${delay}ms">
  <circle r="62" fill="url(#${source ? 'ice' : 'mint'})"/>
  <path d="M-35 0 -3 -1 0 -24 2 -1 35 0 2 1 0 24 -2 1Z" fill="currentColor"/>
  <circle class="wave" r="8"/><circle r="4.8" fill="white"/><circle r="8.5" stroke="currentColor" stroke-opacity=".45" stroke-width=".8" fill="none"/></g>`
}

function feature(tx: Transfer, w: number, h: number, noticeBottom: number) {
  const n = tx.outputs.length
  const mobile = w < 700
  const top = Math.max(noticeBottom + 30, Math.min(h * 0.24, 224))
  const sideLabels = w >= 530 && h < 660 && n > 1
  const base = Math.max(top + 64, h * 0.617)
  const center = (top + base) / 2
  const left = w * (0.205 + 0.078 * ratio(tx, 0))
  const right = w * (0.692 + 0.066 * ratio(tx, 1))
  const y0 = center + (base - top) * 0.27 * (ratio(tx, 2) - 0.5)
  const junction = (left + right) * 0.5 - w * 0.04
  const jointY = center + (ratio(tx, 3) - 0.58) * Math.min(h * 0.11, 75)
  const curve = (ratio(tx, 4) - 0.5) * h * 0.19
  let stars = star(left, y0, 0, true)
  let strokes = ''
  const label = (x: number, y: number, text: string, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`
  const sender = tx.sources === 1 ? '1 address' : tx.sources.toLocaleString('en-US') + ' addresses'
  let captions = label(mobile ? Math.max(76, left) : left, y0 + 36, 'From ' + sender)
  if (n > 1) {
    strokes += line(
      `M${left} ${y0} C${left + (junction - left) * 0.4} ${y0 + curve} ${junction - w * 0.115} ${jointY} ${junction} ${jointY}`,
      230,
      1310,
      true,
    )
    stars += `<rect transform="translate(${junction} ${jointY}) rotate(45)" x="-4" y="-4" width="8" height="8" fill="#102224" stroke="#ceede6"/>`
  }
  tx.outputs.forEach((out, i) => {
    const endpoint = right + (n === 1 ? 0 : (ratio(tx, i + 5) - 0.5) * w * 0.092)
    const x = sideLabels ? Math.min(endpoint, w - (mobile ? 200 : 234)) : endpoint
    const spread = Math.min(base - top, Math.max(h * 0.178, (n - 1) * 106))
    const y =
      n === 1 ? center + (ratio(tx, 5) - 0.5) * (base - top) * 0.64 : center + (i / (n - 1) - 0.5) * spread
    const d =
      n === 1
        ? `M${left} ${y0} C${left + w * 0.15} ${y0 + curve} ${x - w * 0.18} ${y + curve * 0.83} ${x} ${y}`
        : `M${junction} ${jointY} C${junction + (x - junction) * 0.47} ${jointY} ${x - (x - junction) * 0.39} ${y} ${x} ${y}`
    const start = n === 1 ? 220 : 1530,
      duration = n === 1 ? 3060 : 1730 + i * 60
    strokes += line(d, start, duration, false)
    stars += star(x, y, start + duration, false, 0.95)
    const detail = btc(out.amount) + ' BTC' + (out.count > 1 ? ' total' : '')
    const below = !sideLabels && (mobile || w - x < Math.max(194, detail.length * 9 + 36) || n === 1)
    const room = detail.length * (mobile ? 3.75 : 4.35) + 8
    captions += label(
      below ? clamp(x, room, w - room) : x + 21,
      below ? y + 33 : y + 5,
      detail,
      below ? 'middle' : 'start',
    )
  })
  return strokes + stars + `<g class="captions">${captions}</g>`
}

// A dimmer, short-lived trace represents a separate observed transaction.
// One stable angle per transaction avoids teleporting when the view changes.
function background(tx: Transfer, w: number, h: number) {
  const x = w * (0.09 + ratio(tx, 9) * 0.82),
    y = h * (0.115 + ratio(tx, 10) * 0.505)
  const scale = Math.min(w, h) * (0.075 + 0.075 * ratio(tx, 11))
  const angle = (ratio(tx, 12) - 0.5) * 2.3,
    dx = Math.cos(angle) * scale,
    dy = Math.sin(angle) * scale
  let markup = star(x - dx, y - dy, 0, true, 0.35)
  const count = Math.min(tx.destinations, 3)
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * scale * 0.48
    const endX = x + dx - offset * Math.sin(angle),
      endY = y + dy + offset * Math.cos(angle)
    markup +=
      line(`M${x - dx} ${y - dy} Q${x - dy * 0.42} ${y + dx * 0.42} ${endX} ${endY}`, 200, 2150, false) +
      star(endX, endY, 2350, false, 0.3)
  }
  return markup
}

export class Constellation {
  private stage = document.getElementById('focus')!
  private secondary = document.getElementById('ambient')!
  private last = 0
  private minorAt = 0
  private visible = true
  private next?: Transfer
  private timer?: number
  current?: Transfer
  onFocus: (tx: Transfer | undefined) => void
  constructor(onFocus: (tx: Transfer | undefined) => void) {
    this.onFocus = onFocus
  }
  accept(tx: Transfer, reduced: boolean) {
    if (!this.visible) return
    this.next = tx
    const now = performance.now()
    if (
      !reduced &&
      innerWidth >= 700 &&
      now - this.minorAt > 850 &&
      this.current &&
      now - this.last < 4100
    ) {
      this.minorAt = now
      const group = document.createElementNS(ns, 'g')
      group.classList.add('minor')
      group.innerHTML = background(tx, innerWidth, innerHeight)
      this.secondary.append(group)
      group.addEventListener('animationend', (e) => {
        if (e.target === group) group.remove()
      })
      if (this.secondary.childElementCount > 6) this.secondary.firstElementChild?.remove()
    }
  }
  draw(t: number, active: boolean, held: boolean) {
    this.visible = active
    if (!active) return
    if (held) return
    if (!this.current || t - this.last >= 5500) {
      if (this.next && Date.now() - this.next.received < 6500) {
        this.current = this.next
        this.next = undefined
        this.last = t
        this.onFocus(this.current)
        this.render()
      } else if (this.current && t - this.last > 12500) this.reset()
    }
  }
  render() {
    if (!this.current) return
    clearTimeout(this.timer)
    const group = document.createElementNS(ns, 'g')
    group.classList.add('feature')
    // Reserve the actual notice height, including its two timestamps on wide screens.
    const edge = document.getElementById('receipt')!.getBoundingClientRect().bottom
    group.innerHTML = feature(this.current, innerWidth, innerHeight, edge)
    const old = this.stage.lastElementChild
    this.stage.replaceChildren()
    if (old) {
      old.classList.add('retire')
      this.stage.append(old)
      this.timer = window.setTimeout(() => old.remove(), 450)
    }
    this.stage.append(group)
  }
  reset() {
    clearTimeout(this.timer)
    this.current = this.next = undefined
    this.stage.replaceChildren()
    this.secondary.replaceChildren()
    this.onFocus(undefined)
  }
}
