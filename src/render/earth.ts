import * as T from 'three'
import vertexShader from './shaders/earth.vert.glsl?raw'
import fragmentShader from './shaders/earth.frag.glsl?raw'
import type { Store } from '../state.ts'
import type { Camera } from './camera.ts'

export class Earth {
  private loader = new T.TextureLoader()
  private textures = new Set<T.Texture>()
  private disposed = false
  private high = false
  ready = false
  mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>

  constructor(viewport: T.Vector2, state: Store) {
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      // The outer glow is already attenuated by distance.
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: {
        viewport: { value: viewport },
        center: { value: new T.Vector2() },
        radius: { value: 0 },
        surface: { value: null },
        cloudMap: { value: null },
        night: { value: null },
        rotation: { value: new T.Vector2() },
        layers: { value: new T.Vector3() },
        noiseAmount: { value: 0 },
        clock: { value: 0 },
        density: { value: 1 },
        detail: { value: 0.8 },
      },
    })
    this.mesh = new T.Mesh(new T.PlaneGeometry(), material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 1
    void this.prepare(state)
  }

  private async texture(name: string) {
    const map = await this.loader.loadAsync(import.meta.env.BASE_URL + 'maps/' + name + '.webp')
    if (this.disposed) {
      map.dispose()
      return map
    }
    map.wrapS = T.RepeatWrapping
    map.anisotropy = 4
    this.textures.add(map)
    return map
  }
  private async prepare(state: Store) {
    const u = this.mesh.material.uniforms
    try {
      const [day, clouds, night] = await Promise.all(
        ['earth2048', 'clouds2048', 'lights2048'].map((m) => this.texture(m)),
      )
      if (this.disposed) return
      u.surface.value = day
      u.cloudMap.value = clouds
      u.night.value = night
      this.ready = true
    } catch {
      state.warning = 'Earth maps unavailable. Cosmos and Ledger remain accessible.'
      state.update()
    }
  }
  private async refine(state: Store) {
    this.high = true
    try {
      const pair = await Promise.all([this.texture('earth4096'), this.texture('clouds4096')])
      if (this.disposed) return
      const u = this.mesh.material.uniforms
      for (const [i, name] of ['surface', 'cloudMap'].entries()) {
        const old = u[name].value
        u[name].value = pair[i]
        old.dispose()
        this.textures.delete(old)
      }
    } catch {
      state.warning = '4K maps unavailable. Using the 2K reference.'
      state.update()
    }
  }
  tick(state: Store, camera: Camera, now: number, density: number) {
    this.mesh.visible = this.ready && camera.turn < 0.97
    if (!this.mesh.visible) return
    if (!this.high && camera.radius * density > 255) void this.refine(state)
    const {
      layers,
      camera: { earth },
    } = state
    const u = this.mesh.material.uniforms
    u.center.value.set(camera.earthX, camera.earthY)
    u.radius.value = camera.radius
    u.density.value = density
    u.rotation.value.set(earth.yaw, earth.pitch)
    u.clock.value = now * 0.001
    u.layers.value.set(+layers.clouds, +layers.lights, +layers.reflection)
    u.noiseAmount.value = +(layers.grain && !state.reduced)
  }
  dispose() {
    this.disposed = true
    for (const texture of this.textures) texture.dispose()
    this.textures.clear()
  }
}
