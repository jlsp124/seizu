import * as T from 'three'
import { Camera } from './camera.ts'
import { sky } from './sky.ts'
import { Earth } from './earth.ts'
import { Network } from './network.ts'
import { Graph } from './graph.ts'
import type { Store } from '../state.ts'

export class Scene {
  private renderer: T.WebGLRenderer
  private viewport = new T.Vector2()
  private world = new T.Scene()
  private projection = new T.Camera()
  private field = sky(this.viewport)
  private earth: Earth
  camera: Camera
  graph = new Graph(this.viewport)
  network = new Network()
  private density = 0
  private measured = false
  private settled = false

  constructor(canvas: HTMLCanvasElement, state: Store) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'default',
    })
    this.camera = new Camera(state)
    this.earth = new Earth(this.viewport, state)
    this.world.add(this.field, this.earth.mesh, this.graph.points)
  }

  render(state: Store, t: number, dt: number) {
    const w = innerWidth,
      h = innerHeight
    const d = Math.min(devicePixelRatio, 2, Math.sqrt(4200000 / (w * h))) * state.quality
    if (w !== this.viewport.x || h !== this.viewport.y || this.density !== d) {
      this.viewport.set(w, h)
      this.density = d
      this.renderer.setDrawingBufferSize(w, h, d)
    }
    this.camera.tick(state, t, dt, w, h, this.earth.ready)
    this.earth.tick(state, this.camera, t, d)
    this.graph.tick(state, this.camera, t, d)
    this.network.draw(state, this.camera, this.earth.ready)
    const u = this.field.material.uniforms
    u.angle.value = this.camera.angle
    u.density.value = d
    u.shimmer.value = state.reduced || !state.layers.shimmer ? 0 : t * 0.00069
    this.renderer.render(this.world, this.projection)
    if (this.earth.ready && !this.measured) {
      performance.mark('earth-drawn')
      this.measured = true
    }
    if (this.measured && !state.intro && !this.settled) {
      this.settled = true
      performance.mark('earth-settled')
    }
  }
  dispose() {
    this.earth.dispose()
    this.network.dispose()
    for (const object of [this.field, this.earth.mesh, this.graph.points]) {
      object.geometry.dispose()
      object.material.dispose()
    }
    this.renderer.dispose()
  }
}
