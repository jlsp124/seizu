import type { Payment } from '../data/archive.ts'
import { type Store, clamp } from '../state.ts'
import type { Scene } from '../render/scene.ts'
import type { Projection } from '../render/graph.ts'
import { amount } from './format.ts'
import { find } from './shell.ts'

type XY = { x: number; y: number }
const ease = (n: number) => {
  const t = clamp(n, 0, 1)
  return t * t * (3 - 2 * t)
}
const lerp = (a: XY, b: XY, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
const coord = (p: XY) => p.x.toFixed(2) + ' ' + p.y.toFixed(2)
const svgNS = 'http://www.w3.org/2000/svg'

// One junction per transaction. Inputs never get paired with particular outputs.
class Flight {
  private group = document.createElementNS(svgNS, 'g')
  private edges: { line: SVGPathElement; head: SVGGElement }[] = []
  private diamond = document.createElementNS(svgNS, 'path')
  started: number
  constructor(layer: SVGGElement, n: number, t: number) {
    this.started = t
    this.group.innerHTML = Array.from(
      { length: n },
      () => `<path fill="none" pathLength="1" stroke-width="1.6"/>
      <g class="comet"><circle r="14" opacity=".14"/><circle r="8" opacity=".4"/><circle r="4.3" fill="white"/></g>`,
    ).join('')
    for (const line of this.group.querySelectorAll('path')) {
      this.edges.push({ line, head: line.nextElementSibling as SVGGElement })
    }
    this.diamond.setAttribute('d', 'M0 -6L6 0 0 6-6 0Z')
    this.diamond.setAttribute('fill', '#112424')
    this.diamond.setAttribute('stroke', '#d0f0e0')
    this.group.append(this.diamond)
    layer.append(this.group)
  }
  junction(p: XY, t: number, opacity: number) {
    this.group.style.opacity = String(opacity)
    this.diamond.setAttribute('transform', `translate(${coord(p)}) scale(${t})`)
  }
  edge(index: number, a: XY, b: XY, t: number, color: string, bend = 0) {
    const { line, head } = this.edges[index]
    const mid = lerp(a, b, 0.5)
    let d = `M${coord(a)} L${coord(mid)} L${coord(b)}`
    if (bend) {
      const length = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
      const off = (p: XY) => ({
        x: p.x + ((b.y - a.y) * bend) / length,
        y: p.y - ((b.x - a.x) * bend) / length,
      })
      d = `M${coord(a)} Q${coord(off(a))} ${coord(off(mid))} Q${coord(off(b))} ${coord(b)}`
    }
    if (line.getAttribute('d') !== d) line.setAttribute('d', d)
    const active = t > 0 && t < 1
    line.setAttribute('stroke', color)
    line.setAttribute('stroke-dasharray', `${t} 1`)
    line.setAttribute('marker-mid', t >= 1 ? 'url(#arrow)' : 'none')
    head.style.display = active ? '' : 'none'
    if (active) {
      const p = line.getPointAtLength(t * line.getTotalLength())
      head.setAttribute('fill', color)
      head.setAttribute('transform', `translate(${coord(p)})`)
    }
  }
  remove() {
    this.group.remove()
  }
}

export class Trace {
  private host = find('overlay')
  private flights = new Map<string, Flight>()
  private layer: SVGGElement
  private previous = -1
  private signature = ''
  private restart = -1
  constructor() {
    this.host.innerHTML = `<svg width="100%" height="100%"><defs>
      <marker id="arrow" viewBox="0 0 10 10" markerWidth="6" markerHeight="6" refX="8" refY="5" orient="auto">
        <path d="M0 0 10 5 0 10 2.5 5Z" fill="#daf8ee"/>
      </marker></defs><g class="paths"></g></svg>
      ${['source', 'dest', 'loop', 'reward'].map((id) => `<div id="${id}" class="tag" hidden></div>`).join('')}`
    this.layer = this.host.querySelector('g')!
  }
  private tag(id: string, x: number, y: number, text: string, alpha = 1) {
    const el = find(id)
    el.hidden = false
    if (el.textContent !== text) el.textContent = text
    el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`
    el.style.opacity = String(alpha)
  }
  private payment(
    e: Payment,
    map: Map<string, Projection>,
    flight: Flight,
    t: number,
    focus: boolean,
    active: boolean,
  ) {
    const { created, spent } = e.change
    const from = spent.map((c) => map.get(c.script))
    const to = created.map((c) => map.get(c.script))
    if (from.some((p) => !p) || to.some((p) => !p)) {
      flight.junction({ x: 0, y: 0 }, 0, 0)
      return
    }
    const left = from as Projection[],
      right = to as Projection[]
    const centre = (ps: Projection[]) => ps.reduce((c, p, i) => lerp(c, p, 1 / (i + 1)), { x: 0, y: 0 })
    const other = right.filter((p) => !left.includes(p))
    const a = centre(left),
      b = centre(other.length ? other : right)
    const j = lerp(a, b, 0.53)
    const distance = Math.hypot(b.x - a.x, b.y - a.y)
    if (distance < 32) j.y -= 75
    const ins = ease(t / 950),
      outs = ease((t - 940) / 1480)
    const opacity = focus ? 1 : active ? 0.7 - 0.55 * ease((t - 2400) / 1300) : 0.15
    flight.junction(j, ins, opacity)
    // Identical endpoints still represent two separate amounts.
    const side = (list: Projection[], p: Projection, i: number) => (list.indexOf(p) === i ? 1 : -1)
    left.forEach((p, i) =>
      flight.edge(
        i,
        p,
        j,
        ins,
        '#abd4f8',
        left.indexOf(p) !== left.lastIndexOf(p) ? side(left, p, i) * 21 : 0,
      ),
    )
    right.forEach((p, i) =>
      flight.edge(
        left.length + i,
        j,
        p,
        outs,
        '#92e3bb',
        left.includes(p) ? side(right, p, i) * Math.min(120, Math.max(46, distance * 0.52)) : 0,
      ),
    )
    if (!focus) return
    const mobile = innerWidth <= 760
    const total = spent.reduce((a, c) => a + c.value, 0n)
    this.tag('source', a.x - (mobile ? 84 : 104), a.y - 38, amount(total) + ' spent')
    right.forEach((p, i) => {
      if (i > 1) return
      const back = left.includes(p)
      const txt =
        amount(created[i].value) +
        (back && left.length === 1 ? ' back' : e.height === 170 ? ' sent' : ' received')
      if (back) {
        const dx = j.x - p.x,
          dy = j.y - p.y
        const r =
          (side(right, p, i) * Math.min(120, Math.max(46, distance * 0.52))) /
          Math.max(1, Math.hypot(dx, dy))
        this.tag(
          i ? 'loop' : 'dest',
          (j.x + p.x) / 2 - dy * r - 17,
          (j.y + p.y) / 2 + dx * r + 4,
          txt,
          ease(outs * 2),
        )
      } else
        this.tag(i ? 'loop' : 'dest', p.x - (mobile ? 37 : 24), p.y + (i ? 14 : -40), txt, ease(outs * 2))
    })
  }
  draw(s: Store, scene: Scene, now: number) {
    const frame = s.frame
    this.host.hidden = !frame || s.view !== 'cosmos' || scene.camera.graph < 0.95
    if (!frame || this.host.hidden) {
      this.previous = -1
      this.signature = ''
      return
    }
    const chosen = s.selected
    const payments = frame.payments.slice(-10)
    const paths = scene.graph.projected
    const moving = [...this.flights.values()].some((f) => now - f.started < 3800)
    const key = [
      s.height,
      s.trail,
      s.selection,
      s.display,
      s.playing,
      s.panel,
      ...Object.values(s.filters),
      ...paths.slice(0, 3).flatMap((p) => [p.x.toFixed(1), p.y.toFixed(1)]),
    ].join(':')
    if (!moving && key === this.signature) return
    this.signature = key
    const map = new Map(paths.map((p) => [p.star.script, p]))
    for (const id of ['source', 'dest', 'loop', 'reward']) find(id).hidden = true
    const keep = new Set(payments.map((e) => e.change.tx.txid))
    for (const [id, flight] of this.flights)
      if (!keep.has(id)) {
        flight.remove()
        this.flights.delete(id)
      }
    let shown = false
    for (const e of payments) {
      const id = e.change.tx.txid
      const current = e.height === s.height
      const focus =
        current &&
        (!chosen || [...e.change.spent, ...e.change.created].some((c) => c.script === chosen.script))
      if (!this.flights.has(id)) {
        this.flights.set(
          id,
          new Flight(
            this.layer,
            e.change.spent.length + e.change.created.length,
            current ? now : -Infinity,
          ),
        )
      }
      const flight = this.flights.get(id)!
      if (current && (this.previous !== s.height || this.restart !== s.trail)) flight.started = now
      const t = s.reduced ? Infinity : now - flight.started
      const target =
        s.following && current ? s.following.position === e.change.tx.position : e === payments.at(-1)
      const show = focus || (s.playing && t < 3000 && target)
      const label = show && (chosen ? focus : target)
      this.payment(
        e,
        map,
        flight,
        s.following && !target ? Infinity : t,
        label,
        !s.following && (t < 3700 || current),
      )
      shown ||= show
      if (label && innerWidth > 920) {
        const coin = frame.changes[0].created[0]
        const reward = map.get(coin.script)
        if (current && reward && reward.x > 145 && reward.y < innerHeight - 178)
          this.tag('reward', reward.x - 134, reward.y + 12, amount(coin.value) + ' mined')
      }
    }
    if (!shown && chosen) {
      const p = map.get(chosen.script)
      if (p) this.tag('source', p.x + 18, p.y - 14, chosen.first === 0 ? 'Genesis' : amount(chosen.total))
    }
    this.previous = s.height
    this.restart = s.trail
  }
}
