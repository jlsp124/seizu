import { LAST, type Frame, type Star, type Totals } from './data/archive.ts'
import { defaults, matching } from './data/filters.ts'
import { LiveFeed } from './data/live.ts'
import type { Scope } from './data/range.ts'
import type { Region } from './render/network.ts'
import type { Point } from './data/layout.ts'

export const title = document.title
export type View = 'earth' | 'cosmos'
export type Panel = 'about' | 'ledger' | 'inspect' | 'layers' | 'jump' | 'stars' | 'nodes' | 'live' | null
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
export function orbit(view: View) {
  return {
    yaw: view === 'earth' ? -0.6 : 0,
    pitch: view === 'earth' ? 0.59 : 0,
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
  events: number[] = []
  live = false
  feed = new LiveFeed(() => this.update())
  region?: Region
  scope: Scope = 'archive'
  anchor = 169
  saved: number[] = []
  totals: Totals[] = []
  compare = 0
  trail = 0
  following?: { height: number; position: number }
  watchAt = 0
  filters = defaults()
  get visibleStars() {
    return this.frame?.stars.filter((star) => this.passes(star)) ?? []
  }
  passes: (star: Star) => boolean = () => true
  private online = () => {
    if (this.live) void this.feed.refresh()
  }
  private offline = () => {
    if (this.live) this.feed.offline()
  }
  private beforeLive: View = 'earth'
  toggleLive() {
    if (this.live) {
      this.feed.stop()
      this.live = false
      this.view = this.beforeLive
      this.panel = this.view === 'cosmos' && this.selected ? 'inspect' : null
    } else {
      this.playing = false
      this.watchAt = 0
      this.beforeLive = this.view
      this.live = true
      this.view = 'earth'
      this.panel = 'live'
      void this.feed.refresh()
    }
    this.update()
  }
  showCountry(region: Region) {
    this.region = region
    this.panel = 'nodes'
    const globe = this.camera.earth
    const delta = (region.lon * Math.PI) / 180 - globe.yaw
    globe.yaw += Math.atan2(Math.sin(delta), Math.cos(delta))
    globe.pitch = (region.lat * Math.PI) / 180
    this.update()
  }
  bookmark() {
    const h = this.height
    this.saved = this.saved.includes(h)
      ? this.saved.filter((x) => x !== h)
      : [...this.saved, h].sort((a, b) => a - b)
    try {
      localStorage.setItem('seizu.saved', JSON.stringify(this.saved))
    } catch {
      /* session only */
    }
    this.update()
  }
  search(text: string) {
    this.playing = false
    this.worker.postMessage({ search: text, id: ++this.sequence })
  }
  searchError = ''
  clearFilters() {
    this.filters = defaults()
    this.update()
  }
  layers = { nodes: true, drift: false, lights: true, reflection: true, grain: true, shimmer: true }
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
    window.addEventListener('online', this.online)
    window.addEventListener('offline', this.offline)
    try {
      const saved = JSON.parse(localStorage.getItem('seizu.saved') ?? '[]')
      if (Array.isArray(saved)) this.saved = saved.filter((h) => Number.isInteger(h) && h >= 0 && h <= LAST)
    } catch {
      /* no stored bookmarks */
    }
    motion.addEventListener('change', this.onMotion)
    this.worker.onmessage = ({ data }) => {
      if (data.times) {
        this.times = data.times
        this.totals = data.totals
        this.events = data.events
        return
      }
      if (data.id !== this.sequence) return
      if (data.result !== undefined) {
        this.searchError = data.result < 0 ? 'No match in blocks 0–' + LAST + '.' : ''
        if (data.result >= 0) this.seek(data.result)
        else this.update()
        return
      }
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
      if (this.following?.height === this.height) this.framePayment()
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
    return (
      this.panel === 'inspect' ||
      this.panel === 'ledger' ||
      this.panel === 'stars' ||
      this.panel === 'nodes' ||
      this.panel === 'live'
    )
  }
  update() {
    if (this.frame) this.passes = matching(this.frame, this.filters, this.selection)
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
    if (height !== 169) {
      this.review = false
      this.watchAt = 0
    }
    if (this.live) return
    if (this.following?.height !== height) this.following = undefined
    this.requested = height
    this.worker.postMessage({ height, id: ++this.sequence })
  }
  step(by: number) {
    this.playing = false
    this.seek(clamp(this.requested + by, 0, LAST))
    this.update()
  }
  play() {
    if (this.live || !this.frame || this.error) return
    this.watchAt = 0
    this.playing = !this.playing
    if (this.playing && this.height === LAST) this.seek(0)
    this.update()
  }
  world(view: View) {
    if (this.live && view === 'cosmos') this.toggleLive()
    this.region = undefined
    this.watchAt = 0
    this.view = view
    this.review = false
    this.panel = view === 'cosmos' && this.selected ? 'inspect' : null
    this.update()
  }
  toggle(panel: Panel) {
    this.region = undefined
    this.searchError = ''
    this.watchAt = 0
    this.panel = this.panel === panel ? null : panel
    this.update()
  }
  select(star: Star, approach = false) {
    this.watchAt = 0
    this.following = undefined
    this.playing = false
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
  private framePayment() {
    const tx = this.frame?.changes[this.following!.position]
    if (!tx || !this.frame) return
    const scripts = new Set([...tx.spent, ...tx.created].map((c) => c.script))
    const points = this.frame.stars.filter((star) => scripts.has(star.script)).map((star) => star.point)
    if (!points.length) return
    const centre = [0, 1, 2].map((i) => {
      const coords = points.map((p) => p[i])
      return (Math.min(...coords) + Math.max(...coords)) * 0.5
    }) as Point
    const diameter =
      2 *
      Math.max(
        ...points.map(
          (p) => Math.hypot(p[0] - centre[0], p[1] - centre[1]) * (1 + 0.16 * (p[2] - centre[2])),
        ),
      )
    this.camera.cosmos = {
      ...orbit('cosmos'),
      focus: centre,
      zoom: clamp(
        ((innerWidth <= 760 ? 0.92 : 1.18) * (1 + 0.00084 * (this.height - 170))) / diameter,
        0.68,
        3,
      ),
    }
  }
  showPayment(h: number, position = 1) {
    if (h === 170) {
      this.shortcut(true)
      return
    }
    this.playing = false
    this.panel = null
    this.view = 'cosmos'
    this.selection = null
    this.filters = defaults()
    this.following = { height: h, position }
    this.trail++
    this.seek(h)
  }
  shortcut(animate = false) {
    if (this.live) this.toggleLive()
    this.watchAt = animate ? performance.now() + (this.view === 'earth' && !this.reduced ? 2800 : 1150) : 0
    this.filters = defaults()
    this.region = undefined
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
    this.feed.stop()
    window.removeEventListener('online', this.online)
    window.removeEventListener('offline', this.offline)
    this.worker.terminate()
  }
}
