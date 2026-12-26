import { title, type Store } from '../state.ts'
import { LAST } from '../data/archive.ts'
import { icon } from './icons.ts'
import { network, number, observed } from '../render/network.ts'
import { stamp, timeline } from './timeline.ts'
import { date, utc } from './format.ts'
import { panelContent } from './panels.ts'

export function find<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

export function shell() {
  find('ui').innerHTML = `
  <header>
    <div class="brand"><span lang="ja">星図</span><b>${title}</b></div>
    <nav aria-label="Observatory">
      ${(['earth', 'cosmos', 'ledger', 'about'] as const)
        .map((n) => `<button id="${n}" data-do="${n}">${icon(n)}<span>${n}</span></button>`)
        .join('')}
    </nav>
    <div class="status">
      <button id="live" data-do="live" title="Read the latest block and recent transactions from mempool.space"><i></i><span>Live</span></button>
      <button title="Hide controls (H)" aria-label="Hide controls" data-do="display">${icon('display', 20)}<kbd>H</kbd></button>
    </div>
  </header>
  <main>
    <div class="tools">
      <button class="outline" id="layers" data-do="layers">${icon('layers')} Layers ${icon('down', 14)}</button>
      <button id="stars" class="outline" data-do="stars">${icon('list')} Stars</button>
    </div>
    <div id="zoom">
      <button data-do="plus" aria-label="Zoom in" title="Zoom in">${icon('plus')}</button>
      <button data-do="minus" aria-label="Zoom out" title="Zoom out">${icon('minus')}</button>
      <button data-do="reset" aria-label="Reset camera" title="Reset camera">${icon('focus', 19)}</button>
    </div>
    <button id="reference" data-do="nodes"></button>
    <div id="activity"><button id="paymentNote" hidden></button><div class="block-track"><i id="track"></i></div>
    <div id="caption"></div><div><b id="supply"></b> <span>in circulation</span></div></div>
    <div class="guide" id="guide"></div>
    <div id="messages" role="status"></div>
    <aside id="panel" aria-label="Details" hidden></aside>
  </main>
  <footer>
    ${timeline()}
    <div id="livebar"></div>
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
      <button class="shortcut" data-do="shortcut" title="Watch the first 10 BTC payment">${icon('transfer', 20)}First transfer ${icon('jump', 15)}</button>
    </div>
  </footer>`
}

export function update(s: Store) {
  document.body.classList.toggle('live-mode', s.live)
  find('live').setAttribute('aria-pressed', String(s.live))
  find('live').querySelector('span')!.textContent = s.live ? 'Replay' : 'Live'
  if (s.live) {
    const { data, status } = s.feed
    find('livebar').innerHTML =
      `<button data-do="livePanel">${data ? 'Block ' + number(data.tip.height) : 'Bitcoin network'} ${icon('down', 14)}</button><span>${status === 'online' ? 'Live · ' : status === 'stale' ? 'Offline · ' : 'Connecting…'}${data ? 'Last seen ' + utc(data.received / 1000) : ''}</span><button data-do="live">${icon('back')} Back to replay</button>`
  }
  const guide = find('guide')
  const hint =
    s.playing && !s.reduced
      ? s.view === 'earth'
        ? 'One orbit · 100 blocks'
        : 'Green rings · Recent activity'
      : 'Drag to orbit · Scroll to zoom'
  if (guide.textContent !== hint) guide.textContent = hint
  const reference = find('reference')
  reference.dataset.do = s.view === 'earth' ? 'nodes' : 'stars'
  reference.hidden = s.view === 'earth' && !s.layers.nodes
  const info =
    s.view === 'earth'
      ? `<span class="pin-key"><i></i>Bitcoin nodes ${icon('jump', 13)}</span><span>${number(network.located)} mapped · ${date(observed)}</span>`
      : `<span class="pin-key"><i></i>Stars receive bitcoin</span><span>${s.frame?.stars.length ?? 0} destinations · Select a star</span>`
  if (reference.dataset.value !== info) {
    reference.innerHTML = info
    reference.dataset.value = info
  }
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
  if (
    !changed &&
    panel.dataset.ready === String(!!s.frame) &&
    (s.panel === 'about' ||
      (s.panel === 'jump' &&
        panel.dataset.saved === s.saved.join() &&
        panel.dataset.height === String(s.height)) ||
      (s.panel === 'nodes' && panel.dataset.code === (s.region?.code ?? '')))
  )
    return
  const focused = document.activeElement as HTMLElement
  const restore = panel.contains(focused) ? focused.dataset.do : null
  const scroll =
    changed || s.panel === 'nodes' || (s.panel === 'inspect' && panel.dataset.selection !== s.selection)
      ? 0
      : panel.scrollTop
  panel.dataset.selection = s.selection ?? ''
  panel.dataset.kind = s.panel
  panel.dataset.saved = s.saved.join()
  panel.dataset.code = s.region?.code ?? ''
  panel.dataset.height = String(s.height)
  panel.dataset.ready = String(!!s.frame)
  const expanded = !!document.querySelector('#moreFilters[open]')
  panel.innerHTML = panelContent(s)
  if (expanded && s.panel === 'layers') document.querySelector('#moreFilters')?.setAttribute('open', '')
  panel.scrollTop = scroll
  if (restore)
    panel.querySelector<HTMLElement>(`[data-do="${CSS.escape(restore)}"]`)?.focus({ preventScroll: true })
  if (changed && s.panel === 'jump') find<HTMLInputElement>('jumpHeight')?.select()
}
