import { LAST } from '../data/archive.ts'
import { clamp, type Store } from '../state.ts'
import type { Scene } from '../render/scene.ts'
import { network } from '../render/network.ts'
import { scope, stamp, windowStep } from './timeline.ts'
import type { Scope } from '../data/range.ts'
import { comparison } from './panels.ts'
import { find, update } from './shell.ts'

export function controls(s: Store, sky: HTMLCanvasElement, scene?: Scene) {
  const controller = new AbortController()
  const signal = controller.signal
  window.addEventListener(
    'hashchange',
    () => {
      if (location.hash === '#first-transfer') {
        s.intro = false
        s.display = false
        s.shortcut(true)
      }
    },
    { signal },
  )
  const pointers = new Map<number, { x: number; y: number }>()
  let moved = false,
    distance = 0,
    lastTap = 0
  let hiddenTimer = 0
  function wake() {
    document.body.classList.remove('idle')
    clearTimeout(hiddenTimer)
    if (s.display) hiddenTimer = window.setTimeout(() => document.body.classList.add('idle'), 1800)
  }
  function clean() {
    s.display = !s.display
    wake()
    s.update()
  }
  function back() {
    if (s.display) clean()
    else if (s.panel) s.toggle(null)
    else if (s.selection && s.view === 'cosmos') {
      s.selection = null
      s.update()
    } else s.home()
  }
  function zoom(ratio: number) {
    s.focus.zoom = clamp(s.focus.zoom * ratio, 0.68, s.view === 'earth' ? 2.8 : 4)
  }
  function action(name: string) {
    const [key, value, position] = name.split('-')
    switch (key) {
      case 'earth':
      case 'cosmos':
        s.world(key)
        break
      case 'live':
        s.toggleLive()
        break
      case 'livePanel':
        s.toggle('live')
        break
      case 'country': {
        const region = network.regions.find((r) => r.code === value)
        if (region) s.showCountry(region)
        break
      }
      case 'nodes':
        s.toggle('nodes')
        break
      case 'zoom': {
        const start = Number(value),
          end = Number(position)
        s.scope = end - start < 25 ? 'detail' : end - start < 144 ? 'day' : 'month'
        s.anchor = Math.floor((start + end) / 2)
        s.playing = false
        s.seek(start)
        s.toggle(null)
        break
      }
      case 'event':
        s.showPayment(Number(value), Number(position ?? 1))
        break
      case 'earlier':
        windowStep(s, -1)
        break
      case 'later':
        windowStep(s, 1)
        break
      case 'save':
        s.bookmark()
        break
      case 'day':
      case 'seek':
        s.playing = false
        if (key === 'day') {
          s.scope = 'day'
          s.anchor = Number(value)
        }
        s.seek(Number(value))
        s.toggle(null)
        break
      case 'filter': {
        const id = value as 'active' | 'rewards'
        s.filters[id] = !s.filters[id]
        s.update()
        break
      }
      case 'clear':
        s.clearFilters()
        break
      case 'about':
      case 'ledger':
      case 'layers':
      case 'stars':
      case 'jump':
        if (key === 'ledger' && s.live) {
          s.toggle('live')
          break
        }
        if (key === 'jump' || key === 'stars' || key === 'ledger') s.playing = false
        s.toggle(key)
        break
      case 'close':
        back()
        break
      case 'display':
        clean()
        break
      case 'next':
        s.step(1)
        break
      case 'prev':
        s.step(-1)
        break
      case 'play':
        s.play()
        break
      case 'shortcut':
        s.shortcut(true)
        break
      case 'retry':
        s.seek(s.requested)
        break
      case 'plus':
        zoom(1.25)
        break
      case 'minus':
        zoom(0.8)
        break
      case 'reset':
        s.home()
        break
      case 'focus':
        s.approach()
        break
      case 'star':
        s.select(s.frame!.stars[Number(value)], true)
        break
      case 'history':
        s.playing = false
        s.seek(Number(value))
        s.panel = 'ledger'
        break
      case 'layer': {
        const id = value as keyof typeof s.layers
        s.layers[id] = !s.layers[id]
        s.update()
        break
      }
    }
  }
  find('ui').addEventListener(
    'click',
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>('[data-do]')
      if (button) {
        if (event.detail) button.blur()
        action(button.dataset.do!)
      }
    },
    { signal },
  )
  find('panel').addEventListener(
    'submit',
    (event) => {
      event.preventDefault()
      if ((event.target as HTMLFormElement).id === 'searchForm') {
        s.search(find<HTMLInputElement>('search').value)
        return
      }
      const height =
        (event.target as HTMLFormElement).id === 'jumpForm'
          ? find<HTMLInputElement>('jumpHeight').valueAsNumber
          : s.times.findLastIndex((time) => time <= find<HTMLInputElement>('jumpUTC').valueAsNumber / 1000)
      if (height >= 0 && height <= LAST) {
        s.seek(height)
        s.toggle(null)
      }
    },
    { signal },
  )
  find('speed').addEventListener(
    'change',
    () => {
      s.rate = Number(find<HTMLSelectElement>('speed').value)
      find('speed').blur()
    },
    { signal },
  )
  window.addEventListener('resize', () => stamp(s), { signal })
  find('scope').addEventListener(
    'change',
    (e) => {
      const select = e.target as HTMLSelectElement
      scope(s, select.value as Scope)
      select.blur()
    },
    { signal },
  )
  find('panel').addEventListener(
    'change',
    (e) => {
      const el = e.target as HTMLSelectElement
      const key = el.dataset.filter as 'min' | 'payment' | 'dormant' | 'from' | 'through' | 'depth'
      if (key && el.validity.valid) {
        s.filters[key] = Number(el.value)
        s.update()
      }
    },
    { signal },
  )
  find('panel').addEventListener(
    'input',
    (e) => {
      const el = e.target as HTMLInputElement
      if (el.id !== 'compare') return
      if (el.validity.valid) s.compare = el.valueAsNumber
      find('comparison').innerHTML = el.validity.valid
        ? comparison(s)
        : 'Enter a block from 0 to ' + LAST + '.'
    },
    { signal },
  )
  const seek = find<HTMLInputElement>('seek')
  seek.addEventListener(
    'input',
    () => {
      s.playing = false
      s.preview = seek.valueAsNumber
      stamp(s)
    },
    { signal },
  )
  seek.addEventListener(
    'change',
    () => {
      s.preview = null
      s.seek(seek.valueAsNumber)
      seek.blur()
    },
    { signal },
  )
  seek.addEventListener(
    'pointercancel',
    () => {
      s.preview = null
      s.update()
    },
    { signal },
  )

  window.addEventListener(
    'pointerdown',
    () => {
      s.intro = false
    },
    { signal, capture: true },
  )
  window.addEventListener('pointermove', wake, { signal })
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
      s.intro = false
      if (e.key === 'Escape') {
        back()
        return
      }
      const target = e.target as HTMLElement
      if (target.matches('input,select,textarea,[contenteditable]')) return
      if (e.key === ' ' && target.matches('button,summary') && target.matches(':focus-visible')) return
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && s.panel === 'stars') {
        const items = [...document.querySelectorAll<HTMLButtonElement>('#panel .entry')]
        const i = items.findIndex((item) => item === target)
        if (items.length) items[clamp(i + (e.key === 'ArrowUp' ? -1 : 1), 0, items.length - 1)].focus()
        e.preventDefault()
        return
      }
      switch (e.key.toLowerCase()) {
        case 'h':
          if (!e.repeat) clean()
          break
        case 'f':
          s.approach()
          break
        case ' ':
          if (!e.repeat) s.play()
          break
        case 'arrowright':
          s.step(1)
          break
        case 'arrowleft':
          s.step(-1)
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

  sky.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey || s.display) return
      s.intro = false
      e.preventDefault()
      zoom(Math.exp(clamp(-e.deltaY * (e.deltaMode ? 0.04 : 0.0012), -0.35, 0.35)))
    },
    { signal, passive: false },
  )
  const span = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  sky.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return
      if (s.display) {
        clean()
        return
      }
      if (['layers', 'about', 'jump'].includes(s.panel ?? '')) s.toggle(null)
      sky.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      moved = pointers.size > 1
      if (moved) distance = span()
    },
    { signal },
  )
  sky.addEventListener(
    'pointermove',
    (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      if (!moved && Math.hypot(dx, dy) < 4) return
      moved = true
      p.x = e.clientX
      p.y = e.clientY
      if (pointers.size > 1) {
        const next = span()
        if (distance && next) zoom(next / distance)
        distance = next
        return
      }
      const scale = 3 / (Math.min(innerWidth, innerHeight) * s.focus.zoom)
      s.focus.yaw += (s.view === 'earth' ? -1 : 1) * dx * scale
      s.focus.pitch = clamp(s.focus.pitch + (s.view === 'earth' ? 1 : -1) * dy * scale, -1.55, 1.55)
    },
    { signal },
  )
  sky.addEventListener(
    'pointercancel',
    (e) => {
      pointers.delete(e.pointerId)
      moved = true
    },
    { signal },
  )
  sky.addEventListener(
    'pointerup',
    (e) => {
      if (!pointers.delete(e.pointerId) || moved) return
      const double = e.timeStamp - lastTap < 340
      lastTap = e.timeStamp
      if (s.view === 'cosmos' && scene) {
        const star = scene.graph.pick(e.clientX, e.clientY, e.pointerType === 'touch' ? 23 : 14)
        if (star) s.select(star, double || innerWidth <= 760)
        else if (s.panel === 'inspect') s.toggle(null)
      } else {
        const region =
          s.layers.nodes && scene?.network.pick(e.clientX, e.clientY, e.pointerType === 'touch' ? 22 : 14)
        if (region) s.showCountry(region)
        else if (double) zoom(1.5)
        else if (s.panel === 'nodes') s.toggle(null)
      }
    },
    { signal },
  )
  s.addEventListener('change', () => update(s), { signal })
  update(s)
  return () => {
    controller.abort()
    clearTimeout(hiddenTimer)
  }
}
