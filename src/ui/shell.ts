import { title, type Store } from '../state.ts'
import { LAST } from '../data/archive.ts'
import { icon } from './icons.ts'
import { date, utc } from './format.ts'
import { panelContent } from './panels.ts'

export function find<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

const ticks = Array.from(
  { length: LAST + 1 },
  (_, i) =>
    `<i style="left:${(i / LAST) * 100}%" class="${i % 10 === 0 ? 'major' : i % 5 === 0 ? 'minor' : ''}"></i>`,
).join('')

export function shell() {
  find('ui').innerHTML = `
  <header>
    <div class="brand"><img src="${import.meta.env.BASE_URL}mark.svg" width="34" alt="">${title}</div>
    <nav aria-label="Observatory">
      ${(['earth', 'cosmos', 'ledger', 'about'] as const)
        .map((n) => `<button id="${n}" data-do="${n}">${icon(n)}<span>${n}</span></button>`)
        .join('')}
    </nav>
    <div class="status">
      <span class="local"><i></i>Bitcoin archive <b>0–${LAST}</b></span>
      <button title="Hide controls (H)" aria-label="Hide controls" data-do="display">${icon('display', 20)}<kbd>H</kbd></button>
    </div>
  </header>
  <main>
    <div class="tools">
      <button class="outline" id="layers" data-do="layers">${icon('layers')} Layers ${icon('down', 14)}</button>
      <button id="stars" class="outline" data-do="stars">${icon('list')} Scripts</button>
    </div>
    <div id="zoom">
      <button data-do="plus" aria-label="Zoom in" title="Zoom in">${icon('plus')}</button>
      <button data-do="minus" aria-label="Zoom out" title="Zoom out">${icon('minus')}</button>
      <button data-do="reset" aria-label="Reset camera" title="Reset camera">${icon('focus', 19)}</button>
    </div>
    <div id="reference"></div><span class="coverage device">BLOCKS 0–${LAST}</span>
    <div class="guide">${icon('pointer', 16)}Drag to orbit <em>·</em> Scroll to zoom</div>
    <div id="messages" role="status"></div>
    <aside id="panel" aria-label="Details" hidden></aside>
  </main>
  <footer>
    <div class="ruler">
      <div class="ticks">${ticks}</div>
      <span id="cursor"></span>
      <input type="range" id="seek" min="0" max="${LAST}" aria-label="Block height" value="169">
    </div>
    <div class="transport">
      <button class="stamp" data-do="jump" aria-label="Jump to a block or UTC date" title="Jump to a block or UTC date">
        <span class="device">BLOCK</span><strong id="height">—</strong>${icon('down', 16)}
        <time><span id="date"></span> <span id="time"></span></time>
      </button>
      <div class="controls">
        <button title="Previous block (←)" aria-label="Previous block" id="prev" data-do="prev">${icon('prev', 19)}</button>
        <button title="Play or pause (Space)" aria-label="Play" id="play" data-do="play">${icon('play', 18)}</button>
        <button title="Next block (→)" aria-label="Next block" id="next" data-do="next">${icon('next', 19)}</button>
        <label class="speed"><select id="speed" aria-label="Blocks per second" title="Blocks per second">
          <option value="1">1×</option><option value="5">5×</option><option value="25">25×</option>
        </select>${icon('down', 14)}</label>
      </div>
      <button class="shortcut" data-do="shortcut" title="Focus the block 9 reward at block 169">${icon('transfer', 20)}First transfer ${icon('jump', 15)}</button>
    </div>
  </footer>`
}

export function stamp(s: Store) {
  const h = s.preview ?? s.height
  if (h < 0) return
  find('cursor').style.left = (h / LAST) * 100 + '%'
  find('height').textContent = String(h)
  find('date').textContent = date(s.times[h])
  find('time').textContent = utc(s.times[h])
  const input = find<HTMLInputElement>('seek')
  input.value = String(h)
  input.setAttribute('aria-valuetext', 'Block ' + h)
  document.body.classList.toggle('preview', s.preview !== null)
}
export function update(s: Store) {
  document.body.dataset.world = s.view
  document.body.classList.toggle('clean', s.display)
  document.body.classList.toggle('open', s.widePanel)
  document.body.classList.toggle('fallback', s.fallback)
  find('ui').inert = s.display
  for (const n of ['earth', 'cosmos', 'ledger', 'about', 'layers', 'stars']) {
    const active = n === s.panel || (s.panel !== 'ledger' && s.panel !== 'about' && n === s.view)
    find(n).setAttribute('aria-pressed', String(active))
  }
  find('stars').hidden = s.view !== 'cosmos'
  find<HTMLInputElement>('seek').disabled = !s.frame
  find<HTMLButtonElement>('play').disabled = !s.frame
  find('play').innerHTML = icon(s.playing ? 'pause' : 'play', 18)
  find('play').setAttribute('aria-label', s.playing ? 'Pause' : 'Play')
  find<HTMLButtonElement>('prev').disabled = s.height < 1
  find<HTMLButtonElement>('next').disabled = s.height === LAST || !s.frame
  find('reference').innerHTML =
    s.view === 'earth'
      ? `<span class="device">REFERENCE IMAGERY</span><span>NASA <em>/</em> 2004 + 2016</span>`
      : `<span class="device">SCRIPT MAP</span><span>${s.frame?.stars.length ?? '—'} scripts <em>/</em> mainnet</span>`
  const msg = find('messages')
  msg.hidden = !s.error && !s.warning && !s.fallback
  msg.textContent =
    s.error || s.warning || (s.fallback ? '3D unavailable. Use Ledger for the local archive.' : '')
  if (s.error) msg.insertAdjacentHTML('beforeend', '<button data-do="retry">Retry</button>')
  stamp(s)
  const panel = find('panel')
  panel.hidden = !s.panel
  if (!s.panel) {
    panel.replaceChildren()
    panel.dataset.kind = ''
    return
  }
  const changed = panel.dataset.kind !== s.panel
  if (!changed && panel.dataset.ready === String(!!s.frame) && (s.panel === 'about' || s.panel === 'jump'))
    return
  const focused = document.activeElement as HTMLElement
  const restore = panel.contains(focused) ? focused.dataset.do : null
  const scroll = changed ? 0 : panel.scrollTop
  panel.dataset.kind = s.panel
  panel.dataset.ready = String(!!s.frame)
  panel.innerHTML = panelContent(s)
  panel.scrollTop = scroll
  if (restore)
    panel.querySelector<HTMLElement>(`[data-do="${CSS.escape(restore)}"]`)?.focus({ preventScroll: true })
  if (changed && s.panel === 'jump') find<HTMLInputElement>('jumpHeight')?.select()
}
