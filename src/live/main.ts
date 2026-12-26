import './base.css'
import './view.css'
import './motion.css'
import { Stream } from './feed.ts'
import type { Transfer } from './transfers.ts'
import { World, clamp, orbit } from './world.ts'
import { Constellation } from './constellation.ts'
import { Survey } from './survey.ts'
import { History, type Range } from './history.ts'
import { mount, el, modal, show, rangeUI, update, type Panel } from './shell.ts'

mount()
const canvas = el<HTMLCanvasElement>('sky')
const chart = el<HTMLCanvasElement>('paths')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const paths = new Constellation()
const survey = new Survey()
const feed = new Stream()
const history = new History()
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
  film = false,
  lost = false,
  drift = true
let target = orbit(),
  frame = 0,
  previous = 0,
  updated = 0
let rows: Transfer[] = [],
  inspected: Transfer | undefined
function refresh() {
  rows = update(feed, history, paths.current, inspected)
}
function reset() {
  target = orbit()
  survey.select(undefined, target)
  el('pointer').hidden = true
}
function choose(map: boolean) {
  if (nodes === map) return
  nodes = map
  document.body.classList.toggle('map', map)
  el('flow').setAttribute('aria-pressed', String(!map))
  el('nodes').setAttribute('aria-pressed', String(map))
  document.querySelector<HTMLElement>('.globe')!.hidden = !map
  document.querySelector<HTMLElement>('.stream')!.hidden = map
  paths.reset()
  if (nodes) {
    survey.caption()
    void survey.refresh()
  } else {
    canvas.style.cursor = ''
    refresh()
  }
}
function cinematic() {
  film = !film
  document.body.classList.toggle('film', film)
  el('exit').hidden = !film
  el('pointer').hidden = true
  if (nodes) reset()
  paths.reset()
  refresh()
}
function details(panel: Panel, tx?: Transfer) {
  inspected = tx
  show(panel, survey, feed, history, tx)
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
  refresh()
}
function zoom(r: number, x?: number, y?: number) {
  const old = target.zoom
  target.zoom = clamp(old * r, 0.7, 6)
  const c = world?.camera
  if (c && x !== undefined && y !== undefined) {
    const scale = (1 - old / target.zoom) / Math.max(90, c.radius)
    target.lon += ((x - c.earthX) * scale) / Math.max(0.5, Math.cos(c.latitude))
    target.lat = clamp(target.lat + (c.earthY - y) * scale, -1.55, 1.55)
  }
  if (target.zoom > 1.46) void survey.zoomed()
  el('pointer').hidden = true
}
async function range(r: Range, daily?: boolean) {
  const keepDaily = history.confirmed && ['7d', '30d', '1y'].includes(r)
  const loading = history.load(r, daily ?? (keepDaily || r === 'All'))
  paths.reset()
  rangeUI(history)
  refresh()
  await loading
  if (signal.aborted) return
  rangeUI(history)
  refresh()
}
listen('flow', () => choose(false))
listen('nodes', () => choose(true))
listen('display', cinematic)
listen('exit', cinematic)
listen('receipt', () => {
  if (paths.current) details('receipt', paths.current)
})
for (const [id, panel] of Object.entries({
  market: 'market',
  about: 'about',
  status: 'feeds',
  block: 'blocks',
  volume: 'feeds',
  activity: 'arrivals',
  fees: 'fees',
  pool: 'fees',
  key: 'fees',
  countries: 'countries',
  survey: 'countries',
}))
  listen(id, () => details(panel as Panel))
for (const button of document.querySelectorAll<HTMLElement>('[data-range]'))
  button.addEventListener('click', () => void range(button.dataset.range as Range), { signal })
listen('daily', () => void range(['1h', '24h'].includes(history.range) ? '7d' : history.range, true))
listen('backlog', () => void range(history.range, false))
listen('waiting', () => void range(history.range, history.confirmed))
el('date').addEventListener(
  'change',
  () => {
    const d = el<HTMLInputElement>('date')
    if (!d.value || !history.rows.length) return
    history.goTo(d.valueAsNumber)
    rangeUI(history)
    refresh()
  },
  { signal },
)
el('filter').addEventListener('input', () => survey.list(), { signal })
el('list').addEventListener(
  'click',
  (e) => {
    const code = (e.target as Element).closest('button')?.dataset.code
    if (!code) return
    survey.select(
      survey.data?.regions.find((r) => r.code === code),
      target,
    )
    el('filter').blur()
  },
  { signal },
)
el('place').addEventListener(
  'click',
  (e) => {
    if ((e.target as Element).id === 'reset') reset()
  },
  { signal },
)
modal().addEventListener(
  'click',
  (e) => {
    const btn = (e.target as Element).closest('button')
    if (btn?.dataset.id) {
      const tx = rows.find((r) => r.id === btn.dataset.id)
      if (tx) details('receipt', tx)
      else btn.textContent = 'Outside this window'
    } else if (btn?.id === 'close' || e.target === modal()) modal().close()
  },
  { signal },
)
modal().addEventListener(
  'close',
  () => {
    inspected = undefined
  },
  { signal },
)
window.addEventListener(
  'keydown',
  (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      modal().open ||
      e.isComposing ||
      e.target instanceof HTMLInputElement
    )
      return
    if (e.key === 'Escape') {
      if (film) cinematic()
      else if (nodes) reset()
      return
    }
    if (e.key.toLowerCase() === 'h' && !e.repeat) {
      cinematic()
      return
    }
    if (film) return
    if (!nodes) {
      if (history.rows.length && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
        history.selected =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? history.rows.length - 1
              : clamp(history.selected + (e.key === 'ArrowLeft' ? -1 : 1), 0, history.rows.length - 1)
        refresh()
        e.preventDefault()
      }
      return
    }
    switch (e.key) {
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
    e.preventDefault()
  },
  { signal },
)
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!nodes || e.metaKey || film) return
    e.preventDefault()
    zoom(
      Math.exp(clamp(-e.deltaY * (e.deltaMode ? 0.045 : e.ctrlKey ? 0.011 : 0.0016), -0.35, 0.35)),
      e.clientX,
      e.clientY,
    )
  },
  { signal, passive: false },
)
canvas.addEventListener(
  'dblclick',
  () => {
    if (nodes && !film) reset()
  },
  { signal },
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
    if (film) {
      cinematic()
      return
    }
    if (!nodes || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved = points.size > 1
  },
  { signal },
)
canvas.addEventListener(
  'pointermove',
  (e) => {
    if (!nodes || film) return
    const prev = points.get(e.pointerId)
    if (!prev) {
      if (e.pointerType === 'mouse') survey.hover(e.clientX, e.clientY)
      return
    }
    const dx = e.clientX - prev.x,
      dy = e.clientY - prev.y
    if (!moved && Math.hypot(dx, dy) < 4) return
    moved = true
    el('pointer').hidden = true
    const old = points.size > 1 ? span() : 0
    prev.x = e.clientX
    prev.y = e.clientY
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
canvas.addEventListener('pointerleave', () => (el('pointer').hidden = true), { signal })
canvas.addEventListener(
  'pointerup',
  (e) => {
    if (!points.delete(e.pointerId) || moved) return
    const chosen = survey.pick(e.clientX, e.clientY, e.pointerType === 'touch')
    survey.select(chosen, target)
    el('pointer').hidden = true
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
function point(e: PointerEvent) {
  if (film) return
  if (history.active) {
    paths.seek(history, e.clientX)
    refresh()
  } else {
    const tx = paths.select(e.clientX, e.clientY, e.pointerType === 'touch' ? 23 : 14)
    chart.style.cursor = tx ? 'pointer' : ''
    if (paths.hovered !== tx) {
      paths.hovered = tx
      refresh()
    }
  }
}
chart.addEventListener(
  'wheel',
  (e) => {
    if (!history.active || !history.rows.length || film || e.metaKey) return
    e.preventDefault()
    paths.seek(history, e.clientX)
    history.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.065 : e.ctrlKey ? 0.016 : 0.0028), -0.5, 0.5)))
    rangeUI(history)
    refresh()
  },
  { signal, passive: false },
)
chart.addEventListener(
  'dblclick',
  () => {
    if (!history.active || !history.rows.length || film) return
    history.zoom(Infinity)
    rangeUI(history)
    refresh()
  },
  { signal },
)
chart.addEventListener('pointermove', point, { signal })
chart.addEventListener(
  'pointerdown',
  (e) => {
    if (film) {
      cinematic()
      return
    }
    point(e)
    if (history.active) chart.setPointerCapture(e.pointerId)
    else if (paths.hovered) details('receipt', paths.hovered)
  },
  { signal },
)
chart.addEventListener(
  'pointerleave',
  () => {
    paths.hovered = undefined
    refresh()
  },
  { signal },
)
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
  if (nodes && film && !motion.matches && !modal().open) survey.tour(t, target)
  if (world && !lost) {
    world.draw(
      t,
      dt,
      target,
      nodes,
      motion.matches,
      drift && (!nodes || film) && (!nodes || !survey.chosen) && !modal().open,
      film,
    )
    survey.draw(world)
  }
  if (t - updated >= 240 || !updated) {
    updated = t
    refresh()
    if (nodes) {
      void survey.refresh()
      if (target.zoom > 1.46) void survey.zoomed()
    }
    const warning =
      !world || lost ? '3D Earth unavailable. Charts and country totals still work.' : world.state.warning
    if (warning !== el('warning').textContent) el('warning').textContent = warning
  }
  if (!nodes) {
    const old = paths.current
    paths.draw(t, Date.now(), rows, feed.started, history, film, motion.matches)
    if (old !== paths.current) refresh()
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
    refresh()
  },
  { signal },
)
function dispose() {
  cancelAnimationFrame(frame)
  controller.abort()
  history.stop()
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
