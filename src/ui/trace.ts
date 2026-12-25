import { type Store, clamp } from '../state.ts'
import type { Scene } from '../render/scene.ts'
import { amount } from './format.ts'
import { find } from './shell.ts'

// Block 170 has one ordinary transaction. Both arcs end at the
// actual locking-script positions, including the return to the same script.
export class Trace {
  private host = find('overlay')
  private last = ''
  private birth = 0
  private geometry = ''
  constructor() {
    this.host.innerHTML = `<svg width="100%" height="100%" fill="none" stroke-width="1.25">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" markerWidth="6" markerHeight="6" refX="8" refY="5" orient="auto">
          <path d="M0 0 10 5 0 10 2.5 5Z" fill="#cae2da"/>
        </marker>
      </defs>
      <g id="edges">
        <path id="inputEdge" stroke="#b6cee3" pathLength="1"/>
        <path id="outEdge" stroke="#91baa9" pathLength="1"/>
        <path id="returnEdge" stroke="#91baa9" pathLength="1"/>
        <g fill="#e9fffa"><circle id="inputEdgeHead"/><circle id="outEdgeHead"/><circle id="returnEdgeHead"/></g>
        <path id="junction" fill="#101919" stroke="#def2ef" d="M0-6 6 0 0 6-6 0Z"/>
      </g>
    </svg>
    <div class="tag" id="reward"></div><div class="tag" id="source"></div><div class="tag output" id="dest"></div><div class="tag output" id="loop"></div>`
  }
  private tag(id: string, x: number, y: number, text: string, opacity: number) {
    const label = find(id)
    if (label.textContent !== text) label.textContent = text
    label.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`
    label.style.opacity = String(opacity)
  }
  draw(state: Store, scene: Scene, now: number) {
    const chosen =
      state.selected ??
      (state.height === 170 && !state.selection
        ? state.frame?.stars.find((star) => star.first === 9)
        : undefined)
    const paths = scene.graph.projected
    const source = chosen && paths.find((p) => p.star === chosen)
    this.host.hidden = !source || state.view !== 'cosmos' || scene.camera.graph < 0.93
    if (!source || this.host.hidden) return
    const { x, y, star } = source
    const split = state.height === 170 && star.first === 9
    const key = state.height + star.script
    if (key !== this.last) {
      this.birth = now
      this.last = key
      this.geometry = ''
    }
    this.host.classList.toggle('transfer', split)
    if (!split) {
      const text = star.first === 0 ? 'Genesis' : amount(star.total)
      this.tag('source', x + 20, y - 14, text, 1)
      return
    }
    const change = state.frame!.changes[1]
    const b = paths.find((p) => p.star.script === change.created[0].script)!
    const elapsed = state.reduced ? 2 : (now - this.birth) * 0.001
    const reward = paths.find((p) => p.star.script === state.frame!.changes[0].created[0].script)!
    // Avoid rebuilding the SVG during stationary display.
    const geometry = [x, y, b.x, b.y, reward.x, reward.y, innerWidth, innerHeight]
      .map((v) => v.toFixed(2))
      .join()
    if (elapsed > 1.4 && geometry === this.geometry) return
    if (elapsed > 1.4) this.geometry = geometry
    else this.geometry = ''
    const t1 = clamp(elapsed * 1.8, 0, 1),
      t2 = clamp((elapsed - 0.55) * 1.2, 0, 1)
    const minted = state.frame!.changes[0].created[0]

    this.tag(
      'reward',
      reward.x - 134,
      reward.y + 11,
      amount(minted.value) + ' reward',
      innerWidth > 760 && reward.x > 152 && reward.x < innerWidth - 60 && reward.y < innerHeight - 190
        ? 1
        : 0,
    )
    const dx = b.x - x,
      dy = b.y - y
    const d = Math.max(1, Math.hypot(dx, dy))
    const nx = -dy / d,
      ny = dx / d
    const jx = x + dx * 0.52,
      jy = y + dy * 0.52
    const rad = Math.min(124, d * 0.64)
    const kx = jx + nx * rad,
      ky = jy + ny * rad
    const lx = x + nx * rad,
      ly = y + ny * rad
    const path = (id: string, line: string, t: number) => {
      const p = this.host.querySelector<SVGPathElement>('#' + id)!
      p.setAttribute('d', line)
      p.setAttribute('marker-mid', t === 1 ? 'url(#arrow)' : '')
      const head = document.getElementById(id + 'Head')!
      head.setAttribute('r', t > 0 && t < 1 ? '2.6' : '0')
      if (t > 0 && t < 1) {
        const point = p.getPointAtLength(t * p.getTotalLength())
        head.setAttribute('cx', String(point.x))
        head.setAttribute('cy', String(point.y))
      }
      p.setAttribute('stroke-dasharray', `${t} 1`)
    }
    path('inputEdge', `M${x} ${y} L${(x + jx) / 2} ${(y + jy) / 2} L${jx} ${jy}`, t1)
    path('outEdge', `M${jx} ${jy} L${(jx + b.x) / 2} ${(jy + b.y) / 2} L${b.x} ${b.y}`, t2)
    const mx = (kx + lx) * 0.5,
      my = (ky + ly) * 0.5
    path('returnEdge', `M${jx} ${jy} Q${kx} ${ky} ${mx} ${my} Q${lx} ${ly} ${x} ${y}`, t2)
    // The moving heads trace the consumption first, then both outputs together.
    const junction = document.getElementById('junction')!
    junction.setAttribute('transform', `translate(${jx},${jy}) scale(${t1})`)
    const compact = innerWidth <= 760
    this.tag('source', x - (compact ? 62 : 82), y - 37, amount(change.spent[0].value), 1)
    this.tag('dest', b.x - 20, b.y - 42, amount(change.created[0].value), t2)
    this.tag(
      'loop',
      (x + jx) * 0.5 + nx * rad * 1.02 - 20,
      (y + jy) * 0.5 + ny * rad * 1.02 + 1,
      amount(change.created[1].value),
      t2,
    )
  }
}
