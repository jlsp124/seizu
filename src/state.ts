import { LAST, type Frame, type Star } from './data/archive.ts'
import type { Point } from './data/layout.ts'

export const title = document.title
export type View = 'earth' | 'cosmos'
export type Panel = 'about' | 'ledger' | 'inspect' | 'layers' | 'jump' | 'stars' | null
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
export function orbit(view: View) {
  return {
    yaw: view === 'earth' ? 0.42 : 0,
    pitch: view === 'earth' ? 0.38 : 0,
    zoom: 1,
    focus: [0, 0, 0] as Point,
  }
}
const direct = location.hash === '#first-transfer'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
function firstVisit() {
  try {
    const seen = sessionStorage.getItem('intro')
    sessionStorage.setItem('intro', '1')
    return !seen
  } catch {
    return true
  }
}

export class Store extends EventTarget {
  view: View = direct ? 'cosmos' : 'earth'
  panel: Panel = direct ? 'inspect' : null
  frame?: Frame
  times: number[] = []
  requested = 169
  preview: number | null = null
  selection: string | null = null
  selectedBirth = 0
  display = false
  playing = false
  rate = 1
  reduced = motion.matches
  intro = !direct && !motion.matches && firstVisit()
  error = ''
  warning = ''
  fallback = false
  quality = 1
  layerDate = 'Reference · 2004 / 2016'
  layers = { clouds: true, lights: true, reflection: true, grain: true, shimmer: true }
  camera = { earth: orbit('earth'), cosmos: orbit('cosmos') }
  private review = direct
  private sequence = 0
  private worker = new Worker(new URL('./data/worker.ts', import.meta.url), { type: 'module' })
  private onMotion = () => {
    this.reduced = motion.matches
    this.intro = false
    this.update()
  }
  constructor() {
    super()
    motion.addEventListener('change', this.onMotion)
    this.worker.onmessage = ({ data }) => {
      if (data.times) {
        this.times = data.times
        return
      }
      if (data.id !== this.sequence) return
      if (data.error) {
        this.failure(data.error)
        return
      }
      if (!this.frame) performance.mark('archive-ready')
      this.frame = data.frame
      this.error = ''
      if (this.review && this.height === 169) {
        this.review = false
        this.selectReward()
      }
      if (this.height === LAST) this.playing = false
      this.update()
    }
    this.worker.onerror = () => this.failure('Cannot open the local archive.')
    this.seek(this.requested)
  }
  get height() {
    return this.frame?.block.height ?? -1
  }
  get selected() {
    return this.frame?.stars.find((s) => s.script === this.selection)
  }
  get focus() {
    return this.camera[this.view]
  }
  get widePanel() {
    return this.panel === 'inspect' || this.panel === 'ledger' || this.panel === 'stars'
  }
  update() {
    this.dispatchEvent(new Event('change'))
  }
  private failure(detail: string) {
    this.error = detail
    this.requested = this.height < 0 ? 169 : this.height
    this.playing = false
    this.update()
  }
  seek(height: number) {
    if (height < 0 || height > LAST || !Number.isInteger(height)) return
    if (height !== 169) this.review = false
    this.requested = height
    this.worker.postMessage({ height, id: ++this.sequence })
  }
  step(by: number) {
    this.playing = false
    this.seek(clamp(this.requested + by, 0, LAST))
    this.update()
  }
  play() {
    if (!this.frame || this.error) return
    this.playing = !this.playing
    if (this.playing && this.height === LAST) this.seek(0)
    this.update()
  }
  world(view: View) {
    this.view = view
    this.review = false
    this.panel = view === 'cosmos' && this.selected ? 'inspect' : null
    this.update()
  }
  toggle(panel: Panel) {
    this.panel = this.panel === panel ? null : panel
    this.update()
  }
  select(star: Star, approach = false) {
    this.selection = star.script
    this.selectedBirth = star.first
    this.panel = 'inspect'
    this.view = 'cosmos'
    if (approach) this.approach(star)
    this.update()
  }
  approach(star = this.selected) {
    if (star && this.view === 'cosmos') {
      this.camera.cosmos.focus = [...star.point]
      this.camera.cosmos.zoom = 2
    }
  }
  private selectReward() {
    const nine = this.frame!.stars.find((s) => s.first === 9)!
    this.selection = nine.script
    this.selectedBirth = nine.first
    this.camera.cosmos = {
      ...orbit('cosmos'),
      zoom: 1.78,
      focus: [nine.point[0] + 0.15, nine.point[1] + 0.06, nine.point[2]],
    }
  }
  shortcut() {
    this.playing = false
    this.view = 'cosmos'
    this.panel = 'inspect'
    this.review = true
    this.seek(169)
  }
  home() {
    this.camera[this.view] = orbit(this.view)
  }
  dispose() {
    motion.removeEventListener('change', this.onMotion)
    this.worker.terminate()
  }
}
