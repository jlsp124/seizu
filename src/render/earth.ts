import * as T from 'three'
import vertexShader from './shaders/earth.vert.glsl?raw'
import fragmentShader from './shaders/earth.frag.glsl?raw'
type EarthState = {
  feed: { changedAt: number }
  layers: { lights: boolean; reflection: boolean; grain: boolean }
  live: boolean
  reduced: boolean
  warning: string
  update: () => void
}
type EarthCamera = {
  radius: number
  earthX: number
  earthY: number
  turn: number
  longitude: number
  latitude: number
  horizon?: number
}

export class Earth {
  private loader = new T.TextureLoader()
  private textures = new Set<T.Texture>()
  private disposed = false
  private high = false
  ready = false
  mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>

  constructor(viewport: T.Vector2, state: EarthState) {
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

        night: { value: null },
        rotation: { value: new T.Vector2() },
        layers: { value: new T.Vector2() },
        noiseAmount: { value: 0 },
        clock: { value: 0 },
        density: { value: 1 },
        detail: { value: 0.8 },
        newBlock: { value: 0 },
        horizon: { value: 0 },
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
  private async prepare(state: EarthState) {
    const u = this.mesh.material.uniforms
    try {
      const [day, night] = await Promise.all(['earth2048', 'lights2048'].map((m) => this.texture(m)))
      if (this.disposed) return
      u.surface.value = day

      u.night.value = night
      this.ready = true
    } catch {
      state.warning = 'Earth maps unavailable. Other views are still available.'
      state.update()
    }
  }
  private async refine(state: EarthState) {
    this.high = true
    try {
      const surface = await this.texture('earth4096')
      if (this.disposed) return
      const u = this.mesh.material.uniforms
      {
        const old = u.surface.value
        u.surface.value = surface
        old.dispose()
        this.textures.delete(old)
      }
    } catch {
      state.warning = '4K maps unavailable. Using the 2K maps.'
      state.update()
    }
  }
  tick(state: EarthState, camera: EarthCamera, now: number, density: number) {
    this.mesh.visible = this.ready && camera.turn < 0.97
    if (!this.mesh.visible) return
    if (!this.high && camera.radius * density > 255) void this.refine(state)
    const { layers } = state
    const u = this.mesh.material.uniforms
    u.center.value.set(camera.earthX, camera.earthY)
    u.radius.value = camera.radius
    const age = (now - state.feed.changedAt) / 2200
    u.newBlock.value =
      state.live && !state.reduced && age >= 0 && age <= 1 ? Math.sin(age * Math.PI) ** 2 : 0
    u.density.value = density
    u.horizon.value = camera.horizon ?? 0
    u.rotation.value.set(camera.longitude, camera.latitude)
    u.clock.value = now * 0.001
    u.layers.value.set(+layers.lights, +layers.reflection)
    u.noiseAmount.value = +(layers.grain && !state.reduced)
  }
  dispose() {
    this.disposed = true
    for (const texture of this.textures) texture.dispose()
    this.textures.clear()
  }
}
