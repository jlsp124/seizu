import './view.css'
import './motion.css'
import { Stream } from './feed.ts'
import { World, clamp, orbit } from './world.ts'
import { Constellation } from './constellation.ts'
import { Survey } from './survey.ts'
import { mount, el, modal, show, notify, update, type Panel } from './shell.ts'

mount()
const canvas = el<HTMLCanvasElement>('sky')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const paths = new Constellation(notify)
const survey = new Survey()
const feed = new Stream((tx) => paths.accept(tx, motion.matches))
const controller = new AbortController()
const { signal } = controller
const listen = (id: string, fn: () => void) => el(id).addEventListener('click', fn, { signal })
let world: World | undefined
try {
  world = new World(canvas, feed)
} catch {
  document.body.classList.add('fallback')
}
let nodes = false,
  clean = false,
  lost = false,
  drift = true
let target = orbit(),
  frame = 0,
  previous = 0,
  updated = 0
function choose(map: boolean) {
  if (nodes === map) return
  nodes = map
  document.body.classList.toggle('map', map)
  el('flow').setAttribute('aria-pressed', String(!map))
  el('nodes').setAttribute('aria-pressed', String(map))
  document.querySelector<HTMLElement>('.globe')!.hidden = !map
  document.querySelector<HTMLElement>('.stream')!.hidden = map
  if (nodes) {
    paths.reset()
    survey.caption()
    void survey.refresh()
  }
}
function conceal() {
  clean = !clean
  document.body.classList.toggle('clean', clean)
  el('app').inert = clean
}
function details(panel: Panel) {
  show(panel, survey, paths.current)
  if (panel === 'about') {
    const btn = el<HTMLButtonElement>('drift')
    btn.disabled = motion.matches
    const label = () => {
      btn.querySelector('span')!.textContent = motion.matches ? 'Reduced motion' : drift ? 'On' : 'Off'
    }
    label()
    btn.onclick = () => {
      drift = !drift
      label()
    }
  }
  update(feed, paths.current)
}
function zoom(r: number) {
  target.zoom = clamp(target.zoom * r, 0.8, 2.9)
}
listen('flow', () => choose(false))
listen('nodes', () => choose(true))
listen('display', conceal)
listen('about', () => details('about'))
listen('receipt', () => details('receipt'))
listen('focus', () => {
  if (paths.current && !clean && !nodes) details('receipt')
})
for (const id of ['volume', 'activity', 'status', 'block']) listen(id, () => details('feeds'))
for (const id of ['countries', 'survey']) listen(id, () => details('countries'))
listen('home', () => {
  target = orbit()
  survey.select(undefined, target)
})
listen('plus', () => zoom(1.25))
listen('minus', () => zoom(0.8))
modal().addEventListener(
  'click',
  (event) => {
    const btn = (event.target as Element).closest('button')
    if (btn?.dataset.code)
      survey.select(
        survey.data?.regions.find((r) => r.code === btn.dataset.code),
        target,
      )
    else if (btn?.id !== 'close' && event.target !== modal()) return
    modal().close()
  },
  { signal },
)
window.addEventListener(
  'keydown',
  (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || modal().open || event.isComposing) return
    if (event.key === 'Escape' && clean) {
      conceal()
      return
    }
    if (event.key.toLowerCase() === 'h' && !event.repeat) {
      conceal()
      return
    }
    if (!nodes) return
    switch (event.key) {
      case 'ArrowLeft':
        target.lon -= 0.16
        break
      case 'ArrowRight':
        target.lon += 0.16
        break
      case 'ArrowDown':
        target.lat = clamp(target.lat - 0.14, -1.55, 1.55)
        break
      case 'ArrowUp':
        target.lat = clamp(target.lat + 0.14, -1.55, 1.55)
        break
      case '+':
      case '=':
        zoom(1.25)
        break
      case '-':
        zoom(0.8)
        break
      default:
        return
    }
    event.preventDefault()
  },
  { signal },
)
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!nodes || e.ctrlKey || e.metaKey || clean) return
    e.preventDefault()
    zoom(Math.exp(clamp(-e.deltaY * (e.deltaMode ? 0.04 : 0.0012), -0.35, 0.35)))
  },
  { signal, passive: false },
)
const points = new Map<number, { x: number; y: number }>()
let moved = false
function span() {
  const [a, b] = points.values()
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
}
canvas.addEventListener(
  'pointerdown',
  (e) => {
    if (clean) {
      conceal()
      return
    }
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved = points.size > 1
  },
  { signal },
)
canvas.addEventListener(
  'pointermove',
  (e) => {
    const prev = points.get(e.pointerId)
    if (!prev) return
    const dx = e.clientX - prev.x,
      dy = e.clientY - prev.y
    if (!moved && Math.hypot(dx, dy) < 4) return
    moved = true
    const old = points.size > 1 ? span() : 0
    prev.x = e.clientX
    prev.y = e.clientY
    if (!nodes) return
    if (old) {
      zoom(span() / old)
      return
    }
    const scale = 1 / Math.max(60, world?.camera.radius ?? 200)
    target.lon -= dx * scale
    target.lat = clamp(target.lat + dy * scale, -1.55, 1.55)
    if (survey.chosen) survey.select(undefined, target)
  },
  { signal },
)
canvas.addEventListener(
  'pointerup',
  (e) => {
    if (!points.delete(e.pointerId) || moved) return
    if (nodes) survey.select(survey.pick(e.clientX, e.clientY, e.pointerType === 'touch'), target)
  },
  { signal },
)
canvas.addEventListener(
  'pointercancel',
  (e) => {
    points.delete(e.pointerId)
    moved = true
  },
  { signal },
)
window.addEventListener('resize', () => paths.render(), { signal })
canvas.addEventListener(
  'webglcontextlost',
  (e) => {
    e.preventDefault()
    lost = true
    document.body.classList.add('fallback')
  },
  { signal },
)
canvas.addEventListener(
  'webglcontextrestored',
  () => {
    lost = false
    document.body.classList.remove('fallback')
  },
  { signal },
)

function tick(t: number) {
  const dt = previous ? Math.min(0.1, (t - previous) / 1000) : 0.016
  previous = t
  if (world && !lost) {
    world.draw(
      t,
      dt,
      target,
      nodes,
      motion.matches,
      drift && (!nodes || clean) && !survey.chosen && !modal().open,
    )
    survey.draw(world)
  }
  paths.draw(t, !nodes, modal().open)
  if (t - updated >= 300 || !updated) {
    updated = t
    update(feed, paths.current)
    if (nodes) void survey.refresh()
    const warning =
      !world || lost
        ? '3D Earth unavailable. The transfer chart and country list still work.'
        : world.state.warning
    if (warning !== el('warning').textContent) el('warning').textContent = warning
  }
  frame = requestAnimationFrame(tick)
}
function visibility() {
  cancelAnimationFrame(frame)
  previous = updated = 0
  if (document.hidden) {
    feed.stop()
    paths.reset()
    if (modal().open) modal().close()
  } else {
    feed.start()
    frame = requestAnimationFrame(tick)
  }
}
document.addEventListener('visibilitychange', visibility, { signal })
window.addEventListener('online', () => feed.start(), { signal })
window.addEventListener(
  'offline',
  () => {
    feed.stop()
    update(feed, paths.current)
  },
  { signal },
)
function dispose() {
  cancelAnimationFrame(frame)
  controller.abort()
  feed.stop()
  feed.stats.clear()
  paths.reset()
  survey.dispose()
  world?.dispose()
}
window.addEventListener(
  'pagehide',
  (e) => {
    if (!e.persisted) dispose()
  },
  { signal },
)
if (import.meta.hot) import.meta.hot.dispose(dispose)
visibility()
