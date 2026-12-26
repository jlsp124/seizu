import data from '../data/nodes.json'
import { clamp, type Store } from '../state.ts'
import { escapeHTML } from '../ui/format.ts'
import type { Camera } from './camera.ts'

export const network = data
export const observed = Date.parse(data.utc) / 1000
export const number = (n: number) => n.toLocaleString('en-US')
export type Region = (typeof data.regions)[number]
const rad = Math.PI / 180
const ns = 'http://www.w3.org/2000/svg'

// Inverse of mapPoint in earth.frag.glsl. Only country label positions are used.
export function project(region: Region, camera: Camera) {
  const lat = region.lat * rad,
    lon = region.lon * rad - camera.longitude
  const xy = Math.cos(lat),
    a = xy * Math.cos(lon),
    b = Math.sin(lat)
  const c = Math.cos(camera.latitude),
    s = Math.sin(camera.latitude)
  return {
    x: camera.earthX + camera.radius * xy * Math.sin(lon),
    y: camera.earthY - camera.radius * (c * b - s * a),
    depth: s * b + c * a,
  }
}

export class Network {
  private svg = document.createElementNS(ns, 'svg')
  private pins = data.regions.map((region) => {
    const group = document.createElementNS(ns, 'g')
    const size = 1.5 + Math.log10(1 + region.count) * 1.23
    group.innerHTML = `<circle r="${size * 2.35}" fill="#6be8cb" opacity=".16"/><circle r="${size + 1.8}" fill="#09282b" stroke="#b5efdf" stroke-width=".85"/><circle r="${size * 0.78}" fill="#abf8db"/>`
    return { region, group, x: 0, y: 0, visible: false }
  })
  private labels = document.createElementNS(ns, 'g')
  private signature = ''
  constructor() {
    this.svg.id = 'network'
    this.svg.setAttribute('aria-hidden', 'true')
    this.svg.append(...this.pins.map((p) => p.group).reverse(), this.labels)
    document.getElementById('overlay')!.before(this.svg)
  }
  dispose() {
    this.svg.remove()
  }
  pick(x: number, y: number, tolerance: number) {
    let hit: Region | undefined
    for (const pin of this.pins) {
      if (!pin.visible) continue
      const dist = Math.hypot(x - pin.x, y - pin.y)
      if (dist < tolerance) {
        hit = pin.region
        tolerance = dist
      }
    }
    return hit
  }
  draw(state: Store, cam: Camera, ready: boolean) {
    const show = ready && state.layers.nodes && cam.turn < 0.53
    this.svg.style.display = show ? '' : 'none'
    if (!show) return
    const w = innerWidth,
      h = innerHeight,
      r = cam.radius
    const alpha = clamp(1 - cam.turn * 2, 0, 1)
    const signature =
      [cam.earthX, cam.earthY, r, cam.longitude * r, cam.latitude * r, alpha * 100]
        .map((v) => v.toFixed(1))
        .join() + [w, h, state.display, state.region?.code, state.widePanel, state.intro].join()
    if (this.signature === signature) return
    this.signature = signature
    this.svg.style.opacity = String(alpha)
    const taken: { x: number; y: number }[] = []
    let labels = ''
    for (const pin of this.pins) {
      const { region, group } = pin
      const { x, y, depth } = project(region, cam)
      const hot = region.code === state.region?.code
      pin.visible = depth > 0.025 && x > 0 && x < w && y > 0 && y < h
      group.style.display = pin.visible ? '' : 'none'
      if (!pin.visible) continue
      pin.x = x
      pin.y = y
      const scale = (w <= 760 ? 0.78 : 1) * clamp(depth * 2.8, 0.48, 1) * (hot ? 1.4 : 1)
      group.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`)
      group.setAttribute('opacity', String(clamp(depth * 5, 0.16, 1)))
      if (state.display || state.intro || cam.turn > 0.04 || depth < 0.2 || (state.widePanel && !hot))
        continue
      const sign = x < cam.earthX ? -1 : 1
      if (!hot && (w < 1000 || r > h * 0.49 || taken.length >= 3 || region.count < 35)) continue
      if (!hot && taken.some((p) => (p.x - cam.earthX) * sign > 0 && Math.abs(p.y - y) < 112)) continue
      const lx = hot ? clamp(x + sign * 54, 145, w - 145) : cam.earthX + sign * (r + 29)
      const ly = clamp(y + (y < cam.earthY ? -36 : 36), 160, h - 216)
      if (!hot && (lx < 128 || lx > w - 184 || Math.abs(y - ly) > 95)) continue
      const end = lx + sign * 20
      const name = escapeHTML(region.name)
      labels += `<g class="map-label"><path d="M${x + sign * 8} ${y} L${lx - sign * 22} ${ly} H${end}" fill="none" stroke="#a2cec1" opacity=".68"/>
        <text x="${end + sign * 9}" y="${ly - 3}" text-anchor="${sign < 0 ? 'end' : 'start'}">${name}</text>
        <text class="map-count" x="${end + sign * 9}" y="${ly + 15}" text-anchor="${sign < 0 ? 'end' : 'start'}">${number(region.count)} nodes</text></g>`
      taken.push({ x, y })
    }
    if (this.labels.innerHTML !== labels) this.labels.innerHTML = labels
  }
}
