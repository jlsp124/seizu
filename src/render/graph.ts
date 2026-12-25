import * as T from 'three'
import vertexShader from './shaders/stars.vert.glsl?raw'
import fragmentShader from './shaders/stars.frag.glsl?raw'
import type { Store } from '../state.ts'
import type { Star } from '../data/archive.ts'
import type { Camera } from './camera.ts'

export type Projection = { x: number; y: number; star: Star }
export class Graph {
  private position = new T.BufferAttribute(new Float32Array(3 * 180), 3)
  private style = new T.BufferAttribute(new Float32Array(4 * 180), 4)
  private height = -1
  private changed = -Infinity
  points: T.Points<T.BufferGeometry, T.ShaderMaterial>
  projected: Projection[] = []
  constructor(viewport: T.Vector2) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', this.position.setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('style', this.style.setUsage(T.DynamicDrawUsage))
    const material = new T.ShaderMaterial({
      uniforms: {
        density: { value: 1 },
        viewport: { value: viewport },
        visibleAmount: { value: 0 },
        activation: { value: 1 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
    })
    this.points = new T.Points(geometry, material)
    this.points.frustumCulled = false
    this.points.renderOrder = 2
  }

  tick(state: Store, camera: Camera, t: number, density: number) {
    this.points.visible = !!state.frame && camera.graph > 0
    this.projected.length = 0
    if (!state.frame || !this.points.visible) return
    if (state.height !== this.height) {
      this.changed = state.height === this.height + 1 && !state.playing ? t : -Infinity
      this.height = state.height
    }
    const u = this.points.material.uniforms
    u.visibleAmount.value = camera.graph
    u.density.value = density
    u.activation.value = state.reduced ? 1 : Math.min(1, (t - this.changed) / 1500)
    const selected = state.selected
    for (const [i, star] of state.frame.stars.entries()) {
      const [x, y, z] = camera.project(star.point)
      this.projected.push({ x, y, star })
      const current = star.last === this.height
      const chosen = star === selected
      const size = 1.12 + Math.min(1.65, Math.log1p(Number(star.total) / 1e8) * 0.26)
      const depth = Math.max(0.3, 1 + z * 0.42)
      const intensity = (selected ? 0.46 : 0.9) * depth * (0.89 + (0.11 * star.last) / 170)
      const style = chosen ? 1 : star.first === 0 ? 3 : current ? 2 : 0
      this.style.setXYZW(
        i,
        chosen ? 108 : current ? 72 : 46,
        chosen ? 4 : current ? 3.6 : size * depth,
        chosen || current ? 1.25 : intensity,
        style,
      )
      this.position.setXYZ(i, x, y, 0)
    }
    this.points.geometry.setDrawRange(0, this.projected.length)
    this.position.needsUpdate = true
    this.style.needsUpdate = true
  }

  pick(x: number, y: number, tolerance: number) {
    let match: Star | undefined
    for (const p of this.projected) {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < tolerance) {
        tolerance = d
        match = p.star
      }
    }
    return match
  }
}
