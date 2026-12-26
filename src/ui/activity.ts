import type { Store } from '../state.ts'
import type { Camera } from '../render/camera.ts'
import { amount } from './format.ts'
import { number } from '../render/network.ts'

import type { Change } from '../data/archive.ts'

// The small diagram stays off the globe. It has no geographic endpoints.
function notice(h: number, payments: Change[]) {
  const { spent, created } = payments[0]
  if (payments.length > 1) return `<span>Block ${h} · View ↗</span>${payments.length} payments`
  const total = spent.reduce((n, c) => n + c.value, 0n)
  const branch = created.length === 2
  const out = created
    .map((c) => {
      const back = spent.some((i) => i.script === c.script)
      return `<b>${amount(c.value)}${branch ? (back ? ' back' : ' sent') : ''}</b>`
    })
    .join('')
  return `<span>Block ${h} · Watch payment ↗</span>
    <div class="preview-flow"><b>${branch ? amount(total) : spent.length > 1 ? new Set(spent.map((c) => c.script)).size + ' stars' : 'Payment'}</b>
      <svg viewBox="0 0 46 36" aria-hidden="true">
        <path d="${branch ? 'M2 18H17Q24 18 29 8H44M17 18Q24 18 29 28H44' : 'M2 18H44'}" pathLength="1"/>
      </svg><div>${out}</div></div>`
}

// Keep a short visual history independent of the 40 ms block cadence at 25x.
export class Activity {
  private host = document.getElementById('activity')!
  private orbit = document.getElementById('orbit')!
  private previous = -1
  private when = 0
  private eventTime = -Infinity
  private eventHeight = -1
  private progress = 0
  private displayed = -1
  private head = document.getElementById('progressHead')!
  private tail = document.getElementById('progressTail')!
  private track = document.getElementById('track')!
  private amount = document.getElementById('supply')!
  private caption = document.getElementById('caption')!
  private note = document.getElementById('paymentNote')!
  draw(s: Store, cam: Camera, t: number, dt: number) {
    const f = s.frame
    if (!f || s.live) {
      this.host.hidden = true
      this.orbit.hidden = true
      return
    }
    const h = s.height
    if (h !== this.previous) {
      const sequential = this.previous === h - 1 && h > 0
      this.when = sequential ? t : -Infinity
      if (!sequential || s.reduced) this.progress = h
      if (h < this.eventHeight || !sequential) this.eventTime = -Infinity
      if (f.changes.length > 1) {
        this.eventHeight = h
        this.eventTime = t
        this.note.innerHTML = notice(h, f.changes.slice(1))
        this.note.dataset.do = (f.changes.length > 2 ? 'history-' : 'event-') + h
      }
      this.previous = h
      this.caption.textContent =
        h === 0 ? 'Genesis · reward locked' : '+ ' + amount(f.changes[0].created[0].value) + ' mined'
    }
    this.progress += (h - this.progress) * (s.reduced ? 1 : 1 - Math.exp(-dt * 11))
    const total = Number(f.circulating / 100000000n)
    if (this.displayed !== total) {
      this.amount.textContent = number(total) + ' BTC'
      this.displayed = total
    }
    this.host.hidden = s.widePanel
    this.note.hidden =
      (h !== this.eventHeight && t - this.eventTime > 4400) || (s.view === 'cosmos' && !!s.following)
    const active = (s.playing || t - this.when < 1480) && !s.reduced
    this.track.style.transform = `translateX(${(this.progress % 1) * 14}px)`
    this.host.classList.toggle('adding', active)
    this.orbit.hidden = cam.turn > 0.02 || !active || s.intro
    if (this.orbit.hidden) return
    const radius = cam.radius + 14
    this.orbit.style.transform = `translate(${cam.earthX}px,${cam.earthY}px) rotate(${this.progress * 3.6 - 90}deg)`
    this.orbit.style.opacity = String(s.playing ? 1 : Math.min(1, (1480 - t + this.when) / 650))
    this.head.setAttribute('cx', String(radius))
    this.tail.setAttribute('r', String(radius))
  }
}
