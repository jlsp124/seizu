import * as T from 'three'
import vertexShader from './shaders/sky.vert.glsl?raw'
import fragmentShader from './shaders/sky.frag.glsl?raw'

// A deterministic, unpickable field on the unit sphere shared by both views.
export function sky(viewport: T.Vector2) {
  let seed = 901
  const rand = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  const p: number[] = [],
    light: number[] = []
  for (let i = 0; i < 41000; i++) {
    const a = rand() * Math.PI * 2
    const band = i > 24500
    const t = band
      ? (rand() + rand() + rand() - 1.5) * 0.26 + 0.27 * Math.sin(a * 1.5) - 0.065
      : 2 * rand() - 1
    const r = Math.sqrt(1 - t * t)
    p.push(r * Math.sin(a), t, r * Math.cos(a))
    const b = Math.pow(rand(), 8)
    light.push(b > 0.94 && !band ? 18 : 4, (band ? 0.14 : 0.52) * (0.19 + b), rand())
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geometry.setAttribute('photometry', new T.Float32BufferAttribute(light, 3))
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    depthWrite: false,
    depthTest: false,
    blending: T.AdditiveBlending,
    transparent: true,
    uniforms: {
      viewport: { value: viewport },
      angle: { value: 0 },
      density: { value: 1 },
      shimmer: { value: 0 },
    },
  })
  const field = new T.Points(geometry, material)
  field.frustumCulled = false
  field.renderOrder = 0
  return field
}
