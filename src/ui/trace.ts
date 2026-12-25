import { type Store, clamp } from '../state.ts'
import type { Scene } from '../render/scene.ts'
import { amount } from './format.ts'
import { find } from './shell.ts'

// Only the selected transaction gets a junction. The two arcs end on the
// actual locking-script positions, including the return to the same script.
export class Trace {
  private host = find('overlay')
  private last = ''
  private birth = 0
  constructor() {
    this.host.innerHTML = `<svg width="100%" height="100%" fill="none" stroke-width="1.25">
      <g id="edges">
        <path id="inputEdge" stroke="#b6cee3" pathLength="1"/>
        <path id="outEdge" stroke="#91baa9" pathLength="1"/>
        <path id="returnEdge" stroke="#91baa9" pathLength="1"/>
        <path id="junction" fill="#101919" stroke="#def2ef" d="M0-6 6 0 0 6-6 0Z"/>
      </g>
    </svg>
    <div class="tag" id="source"></div><div class="tag output" id="dest"></div><div class="tag output" id="loop"></div>`
  }
  private tag(id: string, x: number, y: number, text: string, opacity: number) {
    const label = find(id)
    if (label.textContent !== text) label.textContent = text
    label.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`
    label.style.opacity = String(opacity)
  }
  draw(state: Store, scene: Scene, now: number) {
    const chosen = state.selected
    const paths = scene.graph.projected
    const source = chosen && paths.find(p => p.star === chosen)
    this.host.hidden = !source || state.view !== 'cosmos' || scene.camera.graph < .93
    if (!source || this.host.hidden) return
    const { x, y, star } = source
    const split = state.height === 170 && star.first === 9
    const key = state.height + star.script
    if (key !== this.last) {
      this.birth = now
      this.last = key
    }
    this.host.classList.toggle('transfer',split)
    if (!split) {
      const text = star.first === 0 ? 'Genesis' : amount(star.total)
      this.tag('source',x+20,y-14,text,1)
      return
    }
    const change = state.frame!.changes[1]
    const b = paths.find(p => p.star.script === change.created[0].script)!
    const elapsed = state.reduced ? 2 : (now-this.birth)*.001
    const t1 = clamp(elapsed*1.8,0,1), t2 = clamp((elapsed-.55)*1.2,0,1)
    const dx = b.x-x, dy = b.y-y
    const d = Math.max(1, Math.hypot(dx,dy))
    const nx = -dy/d, ny = dx/d
    const jx = x+dx*.52, jy = y+dy*.52
    const rad = Math.min(124,d*.64)
    const kx = jx+nx*rad, ky = jy+ny*rad
    const lx = x+nx*rad, ly = y+ny*rad
    const path = (id:string, line:string, t:number) => {
      const p = document.getElementById(id)!
      p.setAttribute('d',line)
      p.setAttribute('stroke-dasharray',`${t} 1`)
    }
    path('inputEdge',`M${x} ${y} L${jx} ${jy}`,t1)
    path('outEdge',`M${jx} ${jy} L${b.x} ${b.y}`,t2)
    path('returnEdge',`M${jx} ${jy} C${kx} ${ky} ${lx} ${ly} ${x} ${y}`,t2)
    const junction = document.getElementById('junction')!
    junction.setAttribute('transform',`translate(${jx},${jy}) scale(${t1})`)
    const compact = innerWidth <= 760
    this.tag('source',x-(compact ? 62 : 82),y-37,amount(change.spent[0].value),1)
    this.tag('dest',b.x-20,b.y-42,amount(change.created[0].value),t2)
    this.tag('loop',(x+jx)*.5 + nx*rad*.86-20,(y+jy)*.5+ny*rad*.86+1,amount(change.created[1].value),t2)
  }
}
