import { LAST } from '../data/archive.ts'
import { clamp, type Store } from '../state.ts'
import { ticks, windowFor, type Scope } from '../data/range.ts'
import { date, utc } from './format.ts'
import { icon } from './icons.ts'

const get = (id: string) => document.getElementById(id)!
export function timeline() {
  return `<div class="timeline">
    <div class="scale">
      <button data-do="earlier" id="earlier" title="Previous time window" aria-label="Previous time window">${icon('back', 15)}</button>
      <label class="scale-select"><select id="scope" aria-label="Timeline zoom"><option value="archive">All blocks</option><option value="month">Month</option><option value="day">Day</option><option value="detail">25 blocks</option></select>${icon('down', 13)}</label>
      <button data-do="later" id="later" title="Next time window" aria-label="Next time window">${icon('right', 15)}</button>
    </div>
    <div class="ruler">
      <div class="ticks" id="ticks"></div>
      <span id="cursor"></span>
      <input type="range" id="seek" min="0" max="${LAST}" aria-label="Block height" value="169">
      <div id="milestones"></div>
    </div>
  </div>`
}
let signature = ''
let bounds = [0, LAST]
function windowBounds(s: Store) {
  if (!s.times.length || s.live || s.height !== s.requested) return
  const h = s.height
  if ((h < bounds[0] || h > bounds[1]) && h >= 0 && s.anchor >= bounds[0] && s.anchor <= bounds[1])
    s.anchor = h
  const key = [s.anchor, s.scope, innerWidth, s.events.length, s.saved.join()].join(':')
  if (key === signature) return
  signature = key
  bounds = windowFor(s.times, Math.min(s.anchor, LAST), s.scope)
  if (h < bounds[0] || h > bounds[1]) {
    s.anchor = h
    bounds = windowFor(s.times, h, s.scope)
  }
  const [lo, hi] = bounds
  const pct = (n: number) => (100 * (n - lo)) / Math.max(1, hi - lo)
  const input = get('seek') as HTMLInputElement
  input.min = String(lo)
  input.max = String(hi)
  ;(get('scope') as HTMLSelectElement).value = s.scope
  ;(get('earlier') as HTMLButtonElement).disabled = lo <= 0
  ;(get('later') as HTMLButtonElement).disabled = hi >= LAST
  const { values, tick } = ticks(lo, hi, input.clientWidth || innerWidth - 200)
  get('ticks').innerHTML =
    values
      .map(
        (n) =>
          `<i style="left:${pct(n)}%" class="${n % (tick * 10) === 0 ? 'major' : n % (tick * 5) === 0 ? 'minor' : ''}"></i>`,
      )
      .join('') + `<span class="bound">${lo}</span><span class="bound end">${hi}</span>`
  const events = [...new Set([...s.events, ...s.saved])].filter((n) => n >= lo && n <= hi)
  const groups: number[][] = []
  for (const h of events.sort((a, b) => a - b)) {
    const last = groups.at(-1)
    if (last && s.scope !== 'detail' && (pct(h) - pct(last[0])) * input.clientWidth < 1600) last.push(h)
    else groups.push([h])
  }
  get('milestones').innerHTML = groups
    .map((list) => {
      const first = list[0],
        last = list.at(-1)!
      const saved = list.some((n) => s.saved.includes(n))
      const group = list.length > 1
      const payment = s.events.includes(first)
      const name = group
        ? `Zoom in on blocks ${first}–${last}`
        : `${payment ? 'Payment' : 'Saved'} at block ${first}`
      const action = group ? `zoom-${first}-${last}` : `${payment ? 'event' : 'seek'}-${first}`
      return `<button class="marker ${saved ? 'saved' : ''} ${group ? 'group' : ''}" title="${name}" aria-label="${name}" data-do="${action}" style="left:${pct(first)}%">${group ? list.length : ''}</button>`
    })
    .join('')
}
export function windowStep(s: Store, by: number) {
  const h = clamp(by > 0 ? bounds[1] + 1 : bounds[0] - 1, 0, LAST)
  s.playing = false
  s.anchor = s.scope === 'detail' ? clamp(h + by * 12, 0, LAST) : h
  s.seek(h)
}
export function scope(s: Store, value: Scope) {
  s.scope = value
  s.anchor = s.height
  s.update()
}
export function stamp(s: Store) {
  const h = s.preview ?? s.height
  if (h < 0) return
  if (s.preview === null) windowBounds(s)
  const [lo, hi] = bounds
  get('cursor').style.left = ((h - lo) / Math.max(1, hi - lo)) * 100 + '%'
  get('height').textContent = String(h)
  get('date').textContent = date(s.times[h])
  get('time').textContent = utc(s.times[h])
  const input = get('seek') as HTMLInputElement
  input.value = String(h)
  input.setAttribute('aria-valuetext', 'Block ' + h)
  document.body.classList.toggle('preview', s.preview !== null)
}
