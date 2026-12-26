import './style.css'
import './ui/replay.css'
import { Activity } from './ui/activity.ts'
import { Store } from './state.ts'
import { Scene } from './render/scene.ts'
import { shell } from './ui/shell.ts'
import { controls } from './ui/controls.ts'
import { Trace } from './ui/trace.ts'

shell()
const state = new Store()
const canvas = document.querySelector('canvas')!
let scene: Scene | undefined
try {
  scene = new Scene(canvas, state)
} catch (error) {
  console.warn('Using the local ledger', error)
  state.fallback = true
  state.panel = 'ledger'
}
const trace = new Trace()
const activity = new Activity()
const release = controls(state, canvas, scene)
let last = 0,
  request = 0,
  elapsed = 0,
  slow = 0
function tick(now: number) {
  const dt = last ? Math.min(0.1, (now - last) * 0.001) : 0.016
  last = now
  if (state.watchAt && now >= state.watchAt) {
    state.watchAt = 0
    if (state.height === 169 && state.view === 'cosmos') state.step(1)
  }
  if (state.playing && state.requested === state.height && state.height >= 0) {
    elapsed += dt * state.rate
    if (elapsed >= 1) {
      elapsed -= 1
      state.seek(state.height + 1)
    }
  } else if (!state.playing) elapsed = 0
  if (scene && !state.fallback) {
    scene.render(state, now, dt)
    trace.draw(state, scene, now)
    activity.draw(state, scene.camera, now, dt)
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 70) {
      state.quality = Math.max(0.68, state.quality * 0.84)
      slow = 0
    }
  }
  request = requestAnimationFrame(tick)
}
function visibility() {
  cancelAnimationFrame(request)
  last = 0
  if (!document.hidden) request = requestAnimationFrame(tick)
}
function lost(event: Event) {
  event.preventDefault()
  state.fallback = true
  state.panel = 'ledger'
  state.display = false
  state.update()
}
function restored() {
  state.fallback = !scene
  state.update()
}
canvas.addEventListener('webglcontextlost', lost)
canvas.addEventListener('webglcontextrestored', restored)
document.addEventListener('visibilitychange', visibility)
visibility()

function dispose() {
  cancelAnimationFrame(request)
  document.removeEventListener('visibilitychange', visibility)
  canvas.removeEventListener('webglcontextlost', lost)
  canvas.removeEventListener('webglcontextrestored', restored)
  scene?.dispose()
  state.dispose()
  release()
}
window.addEventListener('pagehide', (e) => {
  if (!e.persisted) dispose()
})
if (import.meta.hot) import.meta.hot.dispose(dispose)
