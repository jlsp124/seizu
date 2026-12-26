import { icon } from '../ui/icons.ts'
import { btc, utc, type Transfer } from './transfers.ts'
import { sources, type Stream } from './feed.ts'
import type { Survey } from './survey.ts'
import { escapeHTML } from '../ui/format.ts'

export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const digits = (n: number) => n.toLocaleString('en-US')
const value = (v: bigint) => btc(v) + ' BTC'
const row = (a: string, b: string) => `<div class="row"><span>${a}</span><strong>${b}</strong></div>`
const time = (t?: number) => (t ? utc(t) + ' UTC' : 'No report')
const breakdown = (n: number) => digits(n) + (n === 1 ? ' destination' : ' destinations')
const title = document.title

export function mount() {
  el('app').innerHTML = `
  <header>
    <div class="brand"><span lang="ja">星図</span><b>${title}</b></div>
    <nav aria-label="View"><button id="flow" aria-pressed="true">${icon('cosmos')} Transfers</button><button id="nodes" aria-pressed="false">${icon('earth')} Nodes</button></nav>
    <div class="tools"><button id="about" aria-label="How to read Seizu" title="How to read Seizu">${icon('about', 20)}</button><button id="display" title="Clean display (H)" aria-label="Clean display">${icon('display', 20)}</button></div>
  </header>
  <section class="stream">
    <button id="status" title="See feed status"><i></i><span id="health" role="status">Connecting</span><time id="time"></time></button>
    <button id="receipt" hidden aria-label="Inspect featured transaction"></button>
    <div id="waiting">Listening for Bitcoin transactions…</div>
    <footer>
      <button id="volume" title="How volume is measured">
        <div><span id="amount">—</span> <b>BTC</b></div>
        <small>To other addresses · 30s</small>
      </button>
      <button id="activity" title="See the two live feeds">
        <svg width="104" height="36" viewBox="0 0 104 36" id="signal" aria-hidden="true"></svg>
        <div><div id="count">—</div><small>Transactions · 30s</small></div>
      </button>
      <button id="block" title="Latest observed Bitcoin block">${icon('layers', 18)} <span id="height">Waiting for block</span></button>
    </footer>
  </section>
  <section class="globe" hidden>
    <button id="survey"></button>
    <div id="zoom">
      <button id="plus" aria-label="Zoom in">${icon('plus')}</button>
      <button id="minus" aria-label="Zoom out">${icon('minus')}</button>
      <button id="home" aria-label="Reset globe">${icon('focus')}</button>
    </div>
    <footer><button id="countries">${icon('list')} Countries</button><span>Dots show node counts by country</span></footer>
  </section>
  <div id="warning" role="status"></div>`
}

export function notify(tx?: Transfer) {
  const notice = el('receipt')
  notice.hidden = !tx
  if (!tx) {
    notice.replaceChildren()
    return
  }
  notice.setAttribute(
    'aria-label',
    'Inspect transfer of ' + value(tx.value) + ' to ' + breakdown(tx.destinations),
  )
  notice.innerHTML = `<div class="note">
    <div class="note-title">${icon('transfer', 18)}<span>Transfer</span><time class="local-time" title="Seen here">${utc(tx.received)} UTC</time>${icon('jump', 15)}</div>
    <strong>${btc(tx.value)} <b>BTC</b></strong>
    <div class="note-sub">To ${breakdown(tx.destinations)} <small>· Unconfirmed</small></div>
    <div class="timing">${sources.map((k) => `<div>${providers[k]}<time id="clock-${k}">${time(tx.stamps[k])}</time></div>`).join('')}</div>
    <div class="meter"></div></div>`
}
export type Panel = 'about' | 'countries' | 'receipt' | 'feeds'
export const modal = () => el<HTMLDialogElement>('detail')
const subtitle = (label: string) =>
  `<div class="heading"><h2 id="heading">${label}</h2><button id="close" aria-label="Close">${icon('close')}</button></div>`
const providers = { blockchain: 'Blockchain.com', mempool: 'mempool.space' }

export function show(panel: Panel, survey: Survey, tx?: Transfer) {
  const box = modal()
  if (panel === 'receipt' && tx) {
    box.innerHTML =
      subtitle('Transfer details') +
      `
      <h1>${value(tx.value)}</h1>
      <p>From ${digits(tx.sources)} ${tx.sources === 1 ? 'address' : 'addresses'} to ${breakdown(tx.destinations)}. Unconfirmed when seen.</p>
      ${tx.outputs.map((o, i) => row(o.count === 1 ? escapeHTML(o.label ?? 'Star ' + (i + 1)) : digits(o.count) + ' more destinations', value(o.amount))).join('')}
      ${tx.returned ? row('Stayed at sending addresses', value(tx.returned)) : ''}
      ${row('Network fee', value(tx.fee))}
      <p>Money sent straight back to the same address is left out. A different address could still be change for the sender.</p>
      <h3>Reported times</h3>
      ${sources.map((k) => row(providers[k], `<span id="seen-${k}">${time(tx.stamps[k])}</span>`)).join('')}
      <p>Two public feeds, each with its own clock. A relay can be anywhere. These times cannot locate the sender.</p>
      <a target="_blank" rel="noopener noreferrer" href="https://mempool.space/tx/${tx.id}">View transaction ${icon('jump', 14)}</a>`
  } else if (panel === 'countries') {
    const d = survey.data
    box.innerHTML =
      subtitle('Bitcoin nodes') +
      `<p>Nodes are computers that check and share Bitcoin data. Each dot marks a country or territory. Larger dots mean more reachable nodes.</p>
      ${
        d
          ? `<h3>Snapshot · ${new Date(d.at).toISOString().slice(0, 10)} · ${utc(d.at)} UTC</h3>
        ${row('All observed', digits(d.total)) + row('Mapped', digits(d.mapped)) + row('Country unknown', digits(d.unknown)) + (d.unplaced ? row('No map label', digits(d.unplaced)) : '')}
        <p>BTC Nodes publishes a periodic count. It has no record of which nodes received the transfer on screen.</p>
        ${d.regions.map((r) => `<button class="country" data-code="${r.code}">${escapeHTML(r.name)} <span>${digits(r.count)}</span></button>`).join('')}`
          : '<p>Waiting for an available survey from BTC Nodes.</p>'
      }`
  } else if (panel === 'feeds') {
    box.innerHTML =
      subtitle('Live Bitcoin feeds') +
      `
      <p>Seizu counts each transaction once across both feeds. The chart shows arrivals per second over the last 30 seconds.</p>
      ${sources.map((k) => row(providers[k], `<span id="feed-${k}"></span>`)).join('')}
      ${row('Seen by both · 30s', '<span id="matched"></span>') + row('Latest block', '<span id="tip"></span>')}
      <h3>How much moved?</h3>
      <p>We add up the bitcoin sent to other addresses, leaving out fees and direct returns. Some destinations may be change for the sender. These are unconfirmed observations, including transactions that could be replaced.</p>
      <p id="limit"></p><p>Feed times on this panel are the last local receipts. Select the corner notice for the two reported times of a single transaction.</p>`
  } else {
    box.innerHTML =
      subtitle('Reading the sky') +
      `
      <p>Watch bitcoin travel from the blue star to the green stars. Seizu picks one recent transaction every few seconds. Smaller trails show other transfers arriving nearby in time.</p>
      <p>Each green star is a destination. A wallet can use many. Busy transactions group extra destinations into the last star. The positions are drawn for clarity and have no geographic meaning.</p>
      <p>The notice shows the total in those branches. Select it for amounts, fees and reported times. The numbers below cover the last 30 seconds of incoming observations.</p>
      <h3>Controls</h3>
      ${row('Clean display', 'H · Tap to exit') + row('Switch view', 'Transfers / Nodes') + row('Rotate Earth', 'Drag or use arrows') + row('Zoom Earth', 'Pinch or scroll')}
      <button class="country" id="drift">Slow drift <span></span></button>
      <h3>Data and credits</h3>
      <p>${title} by Jovan Pahal. This local view reads <a href="https://www.blockchain.com/explorer/api/api_websocket">Blockchain.com</a> and <a href="https://mempool.space/docs/api/websocket">mempool.space</a> when visible. Recent data stays in memory. <a href="https://btcnodes.io/">BTC Nodes</a> country survey with <a href="https://www.naturalearthdata.com/">Natural Earth</a> label points.</p>
      <p>NASA Earth Observatory, Blue Marble by Reto Stöckli (2004) and Black Marble by Joshua Stevens with Suomi NPP data from Miguel Román (2016). Recolored with artistic lighting.</p>
      <p>Fonts under SIL OFL · <a href="/fonts/Geist-OFL.txt">Geist Mono</a> and <a href="/fonts/NotoSerifJP-OFL.txt">Noto Serif JP</a>. <a href="/three-license.txt">Three.js</a> under MIT.</p>`
  }
  box.showModal()
  box.scrollTop = 0
  el('close').focus({ preventScroll: true })
}
function set(id: string, text: string) {
  const item = el(id)
  if (item && item.textContent !== text) item.textContent = text
}
export function update(feed: Stream, tx?: Transfer) {
  const now = Date.now(),
    stats = feed.stats.stats(now),
    state = feed.status(now)
  const live = state === 'Live'
  document.body.classList.toggle('online', live)
  set('health', state)
  set('time', live ? utc(now) + ' UTC' : feed.last ? 'Last seen ' + time(feed.last) : '')
  set('height', feed.height ? 'Block ' + digits(feed.height) : 'Block unavailable')
  set('count', live ? digits(stats.count) + (stats.limited ? '+' : '') : '—')
  const full = btc(stats.total)
  set(
    'amount',
    live
      ? stats.total > 0n && stats.total < 10000n
        ? '<0.0001'
        : (+full).toLocaleString('en-US', { maximumFractionDigits: 4 })
      : '—',
  )
  el('waiting').hidden = !!tx && live
  set(
    'waiting',
    live
      ? 'Listening for a transfer…'
      : state === 'Offline'
        ? 'Offline · Waiting for a connection'
        : state === 'Reconnecting'
          ? 'Waiting for fresh data…'
          : 'Listening for Bitcoin transactions…',
  )
  const max = Math.max(3, ...stats.buckets)
  el('signal').innerHTML = stats.buckets
    .map(
      (n, i) =>
        `<path d="M${2 + i * 3.45} 34v-${1 + 32 * Math.sqrt(n / max)}" stroke="currentColor" stroke-width="2" opacity="${0.32 + i * 0.022}"/>`,
    )
    .join('')
  for (const k of sources) {
    set('clock-' + k, time(tx?.stamps[k]))
    set('seen-' + k, time(tx?.stamps[k]))
    const s = feed.channels[k]
    set('feed-' + k, s.last && now - s.last < 25000 ? time(s.last) : 'Waiting')
  }
  set('matched', digits(stats.matched) + ' of ' + digits(stats.count))
  set('limit', stats.limited ? 'Only the latest 4,096 reports fit in this window.' : '')
  set('tip', feed.height ? digits(feed.height) : 'Waiting')
}
