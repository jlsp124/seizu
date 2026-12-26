import type { Orbit, World } from './world.ts'
import { utc } from './transfers.ts'

type Region = { code: string; count: number; name: string; lat: number; lon: number }
type Snapshot = {
  at: number
  total: number
  unknown: number
  mapped: number
  unplaced: number
  regions: Region[]
}
const rad = Math.PI / 180
export class Survey {
  data?: Snapshot
  failed = false
  chosen?: Region
  private request?: AbortController
  private expires = 0
  private signature = ''
  private pins: { r: Region; point: SVGGElement; x: number; y: number; show: boolean }[] = []
  readonly layer = document.getElementById('pins')!
  readonly legend = document.getElementById('survey')!
  async refresh() {
    if (this.request || this.expires > Date.now()) return
    this.request = new AbortController()
    try {
      const response = await fetch('/api/node-survey', {
        cache: 'no-store',
        signal: AbortSignal.any([this.request.signal, AbortSignal.timeout(10000)]),
      })
      if (!response.ok) throw Error()
      const data: Snapshot = await response.json()
      if (!Array.isArray(data.regions) || !Number.isFinite(data.at)) throw Error()
      this.failed = false
      this.data = data
      this.chosen = data.regions.find((r) => r.code === this.chosen?.code)
      this.expires = Date.now() + 300000
      this.signature = ''
      this.pins = data.regions.map((r) => {
        const point = document.createElementNS('http://www.w3.org/2000/svg', 'g')
        const size = 1.7 + Math.log10(1 + r.count) * 1.22
        point.innerHTML = `<circle r="${size * 2.5}" fill="#7affdf" opacity=".16"/><circle r="${size + 1.9}" fill="#10242b" stroke="#d7fff8"/><circle r="${size * 0.8}" fill="#a3ffda"/>`
        return { r, point, x: 0, y: 0, show: false }
      })
      this.layer.replaceChildren(...this.pins.map((p) => p.point).reverse())
    } catch {
      this.failed = true
      this.expires = Date.now() + 60000
    } finally {
      this.request = undefined
      this.caption()
    }
  }
  caption() {
    const d = this.data,
      r = this.chosen
    if (!d) {
      this.legend.textContent = this.failed ? 'Node survey unavailable · Retrying' : 'Checking node survey…'
      return
    }
    const date = new Date(d.at).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
    const title = r
      ? r.name + ' · ' + r.count.toLocaleString('en-US') + ' nodes'
      : d.mapped.toLocaleString('en-US') + ' nodes mapped'
    const b = document.createElement('b')
    b.textContent = title
    const time = document.createElement('small')
    time.textContent =
      (this.failed ? 'Last survey' : 'Survey') + ' · ' + date + ' · ' + utc(d.at).slice(0, 5) + ' UTC'
    this.legend.replaceChildren(b, time)
  }
  select(r: Region | undefined, orbit: Orbit) {
    this.chosen = r
    if (r) {
      const diff = r.lon * rad - orbit.lon
      orbit.lon += Math.atan2(Math.sin(diff), Math.cos(diff))
      orbit.lat = r.lat * rad
    }
    this.caption()
  }
  pick(x: number, y: number, touch: boolean) {
    let radius = touch ? 23 : 14,
      match
    for (const p of this.pins)
      if (p.show) {
        const distance = Math.hypot(x - p.x, y - p.y)
        if (distance < radius) {
          radius = distance
          match = p.r
        }
      }
    return match
  }
  draw(world: World) {
    const c = world.camera
    if (!world.ready || c.horizon > 0.56) {
      this.layer.style.visibility = 'hidden'
      return
    }
    this.layer.style.visibility = 'visible'
    const key =
      [c.earthX, c.earthY, c.radius, c.latitude * c.radius, c.longitude * c.radius, c.horizon * 100]
        .map((n) => n.toFixed(1))
        .join() + this.chosen?.code
    if (this.signature === key) return
    this.signature = key
    this.layer.style.opacity = String(Math.max(0, 1 - 2 * c.horizon))
    const ca = Math.cos(c.latitude),
      sa = Math.sin(c.latitude)
    for (const p of this.pins) {
      const lat = p.r.lat * rad,
        lon = p.r.lon * rad - c.longitude
      const x = Math.cos(lat) * Math.sin(lon),
        a = Math.cos(lat) * Math.cos(lon),
        b = Math.sin(lat)
      const depth = sa * b + ca * a
      p.show = depth > 0.03
      p.point.style.display = p.show ? '' : 'none'
      if (!p.show) continue
      p.x = c.earthX + c.radius * x
      p.y = c.earthY - c.radius * (ca * b - sa * a)
      const selected = this.chosen === p.r
      const scale = Math.min(1, depth * 3.8) * (innerWidth < 700 ? 0.79 : 1) * (selected ? 1.75 : 1)
      p.point.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${scale})`)
      p.point.style.opacity = this.chosen && !selected ? '.52' : '1'
    }
  }
  dispose() {
    this.request?.abort()
  }
}
