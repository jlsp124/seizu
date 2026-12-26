import type { Orbit, World } from './world.ts'
import { utc } from './transfers.ts'
import { escapeHTML as safe } from '../ui/format.ts'

type Region = { code: string; count: number; name: string; lat: number; lon: number; area?: boolean }
type Snapshot = {
  at: number
  live?: boolean
  total: number
  unknown: number
  mapped: number
  unplaced: number
  regions: Region[]
  networks?: Record<string, number>
}
type Areas = {
  at: number
  sample: number
  places: { lat: number; lon: number; country: string; count: number; name: string }[]
}
const hosted = import.meta.env.MODE === 'pages'
const surveyURL = (name: string) => (hosted ? import.meta.env.BASE_URL + name + '.json' : '/api/' + name)
const rad = Math.PI / 180
const el = (id: string) => document.getElementById(id)!
const digits = (n: number) => n.toLocaleString('en-US')
const portion = (n: number, total: number) => ((100 * n) / total).toFixed(1) + '%'
export class Survey {
  data?: Snapshot
  chosen?: Region
  private area?: Region
  private last?: Snapshot
  private failed = false
  private request?: AbortController
  private areaRequest?: AbortController
  private areas?: Areas
  private expires = 0
  private areaExpires = 0
  private signature = ''
  private tourAt = 0
  private tourIndex = 0
  private detail = false
  private pins: { r: Region; point: SVGGElement; x: number; y: number; show: boolean }[] = []
  private layer = el('pins')
  private filter = el('filter') as HTMLInputElement
  async refresh() {
    if (this.request || this.expires > Date.now()) return
    this.request = new AbortController()
    try {
      const response = await fetch(surveyURL('node-survey'), {
        cache: 'no-store',
        signal: AbortSignal.any([this.request.signal, AbortSignal.timeout(32000)]),
      })
      if (!response.ok) throw Error()
      const data: Snapshot = await response.json()
      if (!Array.isArray(data.regions) || !Number.isFinite(data.at)) throw Error()
      this.failed = false
      this.last = this.data
      this.data = data
      this.chosen = data.regions.find((r) => r.code === this.chosen?.code)
      this.expires = Date.now() + (hosted ? 300000 : 60000)
      this.makePins()
      this.list()
    } catch {
      this.failed = true
      this.expires = Date.now() + (hosted ? 300000 : 60000)
    } finally {
      this.request = undefined
      this.caption()
    }
  }
  async zoomed() {
    if (this.areaRequest || this.areaExpires > Date.now()) return
    this.areaRequest = new AbortController()
    el('areaKey').textContent = 'Checking regional sample…'
    try {
      const res = await fetch(surveyURL('areas'), {
        cache: 'no-store',
        signal: AbortSignal.any([this.areaRequest.signal, AbortSignal.timeout(18000)]),
      })
      if (!res.ok) throw Error()
      const data: Areas = await res.json()
      if (!data.places?.length) throw Error()
      this.areas = data
      this.area = undefined
      this.areaExpires = Date.now() + 300000
      this.makePins()
      this.caption()
    } catch {
      this.areaExpires = Date.now() + 60000
      el('areaKey').textContent = 'Regional sample unavailable'
    } finally {
      this.areaRequest = undefined
    }
  }
  private makePins() {
    if (!this.data) return
    const places =
      this.areas?.places.map((p) => ({
        lat: p.lat,
        lon: p.lon,
        area: true,
        code: p.country,
        count: p.count,
        name: (p.name ? p.name + ' area' : 'Region') + ' · ' + p.country,
      })) ?? []
    this.signature = ''
    this.pins = [...this.data.regions, ...places].map((r) => {
      const point = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      const size = (r.area ? 1 : 2.4) + Math.log10(1 + r.count) * 1.55
      const color = r.area ? '#9ccaff' : '#95ffcc'
      point.innerHTML = `<circle r="${size * 2.9}" fill="${color}" opacity=".19"/><circle r="${size + 1.7}" fill="#10212b" stroke="${color}"/><circle r="${size * 0.79}" fill="${color}"/>`
      if (!r.area && r.count >= 100) {
        const text = document.createElementNS(point.namespaceURI, 'text')
        text.setAttribute('x', String(size + 7))
        text.setAttribute('y', '4')
        text.textContent = r.code + '  ' + digits(r.count)
        point.append(text)
      }
      return { r, point, x: 0, y: 0, show: false }
    })
    this.layer.replaceChildren(...this.pins.map((p) => p.point).reverse())
  }
  list() {
    const list = el('list')
    const query = this.filter.value.toLowerCase().trim()
    const regions =
      this.data?.regions.filter((r) => (r.name + ' ' + r.code).toLowerCase().includes(query)) ?? []
    list.innerHTML = regions.length
      ? regions
          .map(
            (r) =>
              `<button class="region" data-code="${r.code}" aria-pressed="${this.chosen === r}" style="--share:${(r.count / this.data!.regions[0].count) * 100}%"><span>${safe(r.name)}</span><b>${digits(r.count)}</b></button>`,
          )
          .join('')
      : 'No matches'
  }
  caption() {
    const d = this.data
    const r = this.chosen
    if (!d) {
      el('survey').textContent = this.failed ? 'Node data unavailable · Retrying' : 'Checking BTC Nodes…'
      return
    }
    const at =
      d.live && !this.failed
        ? 'Checked ' + utc(d.at)
        : new Date(d.at).toISOString().slice(0, 10) + ' ' + utc(d.at)
    el('survey').innerHTML =
      `<small>${d.live && !this.failed ? 'BTC Nodes · Live' : hosted ? 'BTC Nodes · Snapshot' : 'Last survey'}<br>${at} UTC</small><strong>${digits(d.total)} nodes</strong><span>${digits(d.mapped)} mapped · ${d.regions.length} countries</span>`
    const place = el('place')
    place.hidden = !r
    if (!r) return
    const prev = this.last?.regions.find((p) => p.code === r.code)
    const delta = prev && this.last && this.last.at < d.at ? r.count - prev.count : undefined
    const change = delta !== undefined ? ' · ' + (delta > 0 ? '+' : '') + delta + ' since last check' : ''
    const spots = this.areas?.places.filter((a) => a.country === r.code && a.name).slice(0, 2) ?? []
    const regional = this.area
      ? `<small class="selectedArea">${safe(this.area.name)} · ${digits(this.area.count)} sampled</small>`
      : ''
    place.innerHTML = `<button id="reset" title="Reset globe" aria-label="Reset globe">×</button><b>${safe(r.name)}</b>
      <strong>${digits(r.count)} nodes</strong><small>#${d.regions.indexOf(r) + 1} · ${portion(r.count, d.mapped)} of mapped${change}</small>
      ${regional || (spots.length ? ' <small>Area sample · ' + spots.map((p) => safe(p.name) + ' ' + p.count).join(' · ') + '</small>' : '')}`
  }
  select(r: Region | undefined, orbit: Orbit, tour = false) {
    this.area = r?.area ? r : undefined
    this.signature = ''
    this.chosen = this.data?.regions.find((p) => p.code === r?.code)
    if (r) {
      const diff = r.lon * rad - orbit.lon
      orbit.lon += Math.atan2(Math.sin(diff), Math.cos(diff))
      orbit.lat = r.lat * rad
      orbit.zoom = tour ? 1.16 : r.area ? Math.max(3, orbit.zoom) : 1.88
      if (!tour) void this.zoomed()
    }
    this.caption()
    for (const b of el('list').querySelectorAll<HTMLElement>('button'))
      b.setAttribute('aria-pressed', String(b.dataset.code === r?.code))
  }
  tour(t: number, orbit: Orbit) {
    if (!this.data || t < this.tourAt) return
    const top = this.data.regions.slice(0, 14)
    this.select(top[this.tourIndex++ % top.length], orbit, true)
    this.tourAt = t + 9000
  }
  pick(x: number, y: number, touch: boolean) {
    let radius = touch ? 24 : 16,
      match: Region | undefined
    for (const p of this.pins)
      if (p.show) {
        const d = Math.hypot(x - p.x, y - p.y)
        if (d < radius) {
          radius = d
          match = p.r
        }
      }
    return match
  }
  hover(x: number, y: number) {
    const r = this.pick(x, y, false)
    const tip = el('pointer')
    tip.hidden = !r
    el('sky').style.cursor = r ? 'pointer' : ''
    if (!r) return
    tip.textContent = r.name + ' · ' + digits(r.count) + (r.area ? ' sampled' : ' nodes')
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x + 14)) + 'px'
    tip.style.top = Math.max(8, y - 42) + 'px'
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
    this.detail = !!this.areas && c.zoom > 1.46
    if (this.areas)
      el('areaKey').textContent = this.detail
        ? 'Blue · Areas with 4+ in a ' +
          digits(this.areas.sample) +
          ' node sample · ' +
          (hosted ? new Date(this.areas.at).toISOString().slice(0, 10) + ' ' : '') +
          utc(this.areas.at) +
          ' UTC'
        : ''
    const ca = Math.cos(c.latitude),
      sa = Math.sin(c.latitude)
    const labels: { x: number; y: number }[] = []
    for (const p of this.pins) {
      const lat = p.r.lat * rad,
        lon = p.r.lon * rad - c.longitude
      const x = Math.cos(lat) * Math.sin(lon),
        a = Math.cos(lat) * Math.cos(lon),
        b = Math.sin(lat)
      const depth = sa * b + ca * a
      p.x = c.earthX + c.radius * x
      p.y = c.earthY - c.radius * (ca * b - sa * a)
      p.show =
        depth > 0.03 &&
        (!p.r.area || this.detail) &&
        p.x >= 0 &&
        p.x <= innerWidth &&
        p.y >= 0 &&
        p.y <= innerHeight
      p.point.style.display = p.show ? '' : 'none'
      if (!p.show) continue
      const selected = (this.area ?? this.chosen) === p.r
      const scale = Math.min(1, depth * 4) * (innerWidth < 700 ? 0.8 : 1) * (selected ? 1.3 : 1)
      p.point.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${scale})`)
      p.point.style.opacity = this.detail && !p.r.area && !selected ? '.66' : '1'
      const label = p.point.querySelector('text')
      if (label) {
        const hide =
          !selected &&
          (depth < 0.32 ||
            innerWidth < 700 ||
            labels.some((l) => Math.abs(l.x - p.x) < 88 && Math.abs(l.y - p.y) < 22))
        label.style.display = hide ? 'none' : ''
        if (!hide) labels.push(p)
      }
    }
  }
  dispose() {
    this.request?.abort()
    this.areaRequest?.abort()
  }
}
