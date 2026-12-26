import * as T from 'three'
import { Earth } from '../render/earth.ts'
import { sky } from '../render/sky.ts'
import type { Stream } from './feed.ts'

const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(n, b))
export type Orbit = { lon: number; lat: number; zoom: number }
export const orbit = (): Orbit => ({ lon: -0.55, lat: 0.56, zoom: 1 })

export class World {
  private renderer: T.WebGLRenderer
  private viewport = new T.Vector2()
  private scene = new T.Scene()
  private lens = new T.Camera()
  private sky = sky(this.viewport)
  private surface: Earth
  private dpr = 0
  private slow = 0
  private quality = 1
  private phase = 0
  // Easing on one analytic sphere keeps the same terrain during an interrupted transition.
  private offset = 0
  private orbit = orbit()
  camera = { turn: 0, earthX: 0, earthY: 0, longitude: 0, latitude: 0, radius: 0, horizon: 1, zoom: 1 }
  state: {
    feed: Stream
    warning: string
    live: boolean
    reduced: boolean
    update: () => void
    layers: { lights: boolean; reflection: boolean; grain: boolean }
  }
  constructor(canvas: HTMLCanvasElement, feed: Stream) {
    this.renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: false })
    this.state = {
      feed,
      live: true,
      warning: '',
      reduced: false,
      update: () => {},
      layers: { lights: true, reflection: true, grain: true },
    }
    this.surface = new Earth(this.viewport, this.state)
    this.scene.add(this.surface.mesh, this.sky)
  }
  get ready() {
    return this.surface.ready
  }
  draw(
    t: number,
    dt: number,
    target: Orbit,
    nodes: boolean,
    reduced: boolean,
    drift: boolean,
    film: boolean,
  ) {
    this.state.reduced = reduced
    const w = innerWidth,
      h = innerHeight
    this.slow = dt > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 1)
    if (this.slow > 80) {
      this.quality = Math.max(0.72, this.quality * 0.84)
      this.slow = 0
    }
    const d = Math.min(devicePixelRatio, 2, Math.sqrt(3800000 / (w * h))) * this.quality
    if (w !== this.viewport.x || h !== this.viewport.y || this.dpr !== d) {
      this.viewport.set(w, h)
      this.renderer.setDrawingBufferSize(w, h, d)
      this.dpr = d
    }
    this.phase = clamp(this.phase + (nodes ? 1 : -1) * (reduced ? 1 : dt * 0.89), 0, 1)
    const k = this.phase * this.phase * (3 - 2 * this.phase)
    if (!reduced && drift) {
      if (nodes) target.lon += dt * 0.014
      else this.offset += dt * (film ? 0.024 : 0.007)
    }
    const rate = reduced ? 1 : 1 - Math.exp(-dt * (film ? 1.45 : 13))
    const o = this.orbit
    o.lat = mix(o.lat, target.lat, rate)
    o.lon = mix(o.lon, target.lon, rate)
    o.zoom = mix(o.zoom, target.zoom, rate)
    const cam = this.camera
    const mobile = w < 760
    cam.zoom = o.zoom
    const full =
      Math.min((mobile ? w : w - 300) * 0.455, Math.max(90, (h - (mobile ? 322 : 188)) * 0.485)) * o.zoom
    const horizonRadius = Math.max(w * 1.02, h * 0.7)
    cam.horizon = 1 - k
    cam.radius = mix(horizonRadius, full, k)
    cam.earthX = w * 0.5 + (mobile ? 0 : 135) * k
    const edge = mix(h * (film ? 0.645 : 0.702), h * 0.5 - (mobile ? 56 : 0) - full, k)
    cam.earthY = edge + cam.radius
    cam.latitude = mix(-0.28, o.lat, k)
    cam.longitude = mix(0.21 + this.offset, o.lon, k)
    this.surface.tick(this.state, cam, t, d)
    const u = this.sky.material.uniforms
    u.angle.value = k * 0.5 + this.offset * 0.18
    u.density.value = d
    u.shimmer.value = reduced ? 0 : t * 0.00045
    this.renderer.render(this.scene, this.lens)
  }
  dispose() {
    this.surface.dispose()
    for (const obj of [this.sky, this.surface.mesh]) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
    this.renderer.dispose()
  }
}
