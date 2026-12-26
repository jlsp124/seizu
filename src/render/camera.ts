import { clamp, type Store } from '../state.ts'
import type { Point } from '../data/layout.ts'

const ease = (a: number) => a * a * (3 - 2 * a)
export class Camera {
  turn: number
  private speed = 0
  private shift = 0
  private start = 0
  private zoom = 1
  private focus: Point = [0, 0, 0]
  private cosY = 1
  private sinY = 0
  private cosP = 1
  private sinP = 0
  private scale = 1
  cx = 0
  cy = 0
  radius = 0
  earthX = 0
  earthY = 0
  longitude = 0
  latitude = 0
  private earthZoom = 1
  graph = 0
  angle = 0

  constructor(state: Store) {
    this.longitude = state.camera.earth.yaw
    this.latitude = state.camera.earth.pitch
    this.turn = +(state.view === 'cosmos')
    this.shift = +state.widePanel
    this.zoom = state.camera.cosmos.zoom
    this.focus = [...state.camera.cosmos.focus]
  }

  tick(state: Store, t: number, dt: number, w: number, h: number, ready: boolean) {
    const goal = +(state.view === 'cosmos')
    if (state.reduced) {
      this.turn = goal
      this.speed = 0
    } else {
      // Bounded acceleration keeps velocity continuous, including interrupted turns.
      const a = 1.42,
        d = goal - this.turn
      const v = Math.sign(d) * Math.min(0.83, Math.sqrt(2 * a * Math.abs(d)))
      this.speed += clamp(v - this.speed, -a * dt, a * dt)
      this.turn = clamp(this.turn + this.speed * dt, 0, 1)
      if (this.turn === goal) this.speed = 0
    }
    if (ready && !this.start) this.start = t
    const intro = state.intro ? Math.pow(1 - clamp((t - (this.start || t)) / 3050, 0, 1), 3) : 0
    if (this.start && !intro) state.intro = false
    const k = state.reduced ? 1 : 1 - Math.exp(-dt * 10)
    const compact = w <= 760
    const panel = state.widePanel && !state.display ? 1 : 0
    this.shift += (panel - this.shift) * k
    const inset = compact ? 0 : Math.min(400, 0.34 * w) * this.shift
    const bottom = compact ? Math.min(334, h * 0.395) * this.shift : 0
    const span = Math.min((w - inset) * (compact ? 0.89 : 0.78), (h - bottom) * 0.74)
    this.cx = (w - inset) / 2
    this.cy = (h - bottom) / 2 - (state.display ? 0 : compact ? 26 : 21)
    const earth = state.camera.earth,
      cosmos = state.camera.cosmos
    this.angle = this.turn * 1.84
    const follow = state.reduced ? 1 : 1 - Math.exp(-dt * 15)
    if (state.layers.drift && !state.reduced && state.display) {
      if (state.view === 'earth') earth.yaw += dt * 0.016
      else cosmos.yaw += dt * 0.024
    }
    this.longitude += (earth.yaw - this.longitude) * follow
    this.latitude += (earth.pitch - this.latitude) * follow
    this.earthZoom += (earth.zoom - this.earthZoom) * k
    this.radius = span * 0.5 * this.earthZoom * (1 + 1.55 * intro)
    this.earthX = this.cx + span * 0.3 * intro - (w * 0.74 + this.radius) * Math.pow(this.turn, 1.25) * 1.75
    this.earthY = this.cy + span * 0.59 * intro + 0.08 * h * Math.sin(this.turn * Math.PI)
    this.graph = ease(clamp((this.turn - 0.38) / 0.62, 0, 1))
    this.cx += (1 - this.graph) * w * 0.64
    this.zoom += (cosmos.zoom - this.zoom) * k
    for (let i = 0; i < 3; i++) this.focus[i] += (cosmos.focus[i] - this.focus[i]) * k
    this.cosY = Math.cos(cosmos.yaw)
    this.sinY = Math.sin(cosmos.yaw)
    this.cosP = Math.cos(cosmos.pitch)
    this.sinP = Math.sin(cosmos.pitch)
    this.scale = (span * this.zoom * 0.5) / (1 + 0.00084 * Math.max(0, state.height - 170))
  }

  project([x, y, z]: Point): Point {
    x -= this.focus[0]
    y -= this.focus[1]
    z -= this.focus[2]
    const rx = x * this.cosY + z * this.sinY
    const rz = z * this.cosY - x * this.sinY
    const ry = y * this.cosP + rz * this.sinP
    const depth = rz * this.cosP - y * this.sinP
    const scale = this.scale / (1 - depth * 0.16)
    return [this.cx + rx * scale, this.cy - ry * scale, depth]
  }
}
