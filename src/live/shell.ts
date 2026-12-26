import { icon } from '../ui/icons.ts'
import { btc, utc, type Transfer } from './transfers.ts'
import { sources, type Stream } from './feed.ts'
import { ranges, dateOf, dateTime, money, type History } from './history.ts'
import type { Survey } from './survey.ts'
import { escapeHTML } from '../ui/format.ts'

export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const digits = (n: number) => n.toLocaleString('en-US')
const value = (v: bigint) => btc(v) + ' BTC'
const row = (a: string, b: string) => `<div class="row"><span>${a}</span><strong>${b}</strong></div>`
const time = (t?: number) => (t ? utc(t) + ' UTC' : 'No report')
const breakdown = (n: number) => digits(n) + (n === 1 ? ' destination' : ' destinations')
const providers = { blockchain: 'Blockchain.com', mempool: 'mempool.space' }
const rate = (v?: number) => (v === undefined ? '—' : String(+v.toFixed(2)))
const amount = (n: bigint) =>
  n > 0n && n < 10000n ? '<0.0001' : (+btc(n)).toLocaleString('en-US', { maximumFractionDigits: 4 })
const set = (id: string, text: string) => {
  const target = el(id)
  if (target && target.textContent !== text) target.textContent = text
}
export function mount() {
  el('app').innerHTML = `
  <header>
    <div class="brand"><span lang="ja">星図</span><b>Seizu</b></div>
    <nav aria-label="View"><button id="flow" aria-pressed="true">${icon('cosmos')} Mempool</button><button id="nodes" aria-pressed="false">${icon('earth')} Nodes</button></nav>
    <div class="tools">
      <button id="market" title="Bitcoin market data from Coinbase"><small>BTC / USD</small><b id="price">—</b><span id="change"></span></button>
      <button id="about" aria-label="How to read Seizu" title="How to read Seizu">${icon('about', 20)}</button>
      <button id="display" title="Cinematic mode (H)" aria-label="Cinematic mode">${icon('display', 20)}</button>
    </div>
  </header>
  <section class="stream">
    <div class="summary">
      <div class="arrival">
        <button id="status" title="See feed status"><i></i><span id="health" role="status">Connecting</span><time id="time"></time></button>
        <div class="explain">1 star = 1 transaction</div>
        <small id="coverage">Higher = more BTC</small>
      </div>
      <div class="past">
        <div class="switch">
          <button id="backlog">Waiting</button>
          <button id="daily">Confirmed</button>
        </div>
        <label id="dates"><input type="date" id="date" aria-label="Choose a date"/><small id="since"></small></label>
      </div>
      <button id="receipt" hidden>
        <div class="note"><span id="headline"></span>
        <strong id="txCoin"></strong>
        <small id="txExtra"></small></div>
        ${icon('jump', 16)}
      </button>
      <div id="historical" class="past"><span id="dateLabel"></span><strong id="pastCount"></strong><small id="pastPrice"></small></div>
    </div>
    <button id="waiting" disabled>Connecting to Bitcoin…</button>
    <div class="legend">
      <button id="key"><span>Fee rate</span><i></i> &lt;1 <i></i> 1–5 <i></i> 5+ <i></i> Unknown <span>sat/vB</span></button>
      <span id="hint">Pick a star for details</span>
      <span id="historyKey"></span>
    </div>
    <div class="dock">
      <div id="ranges" role="group" aria-label="Time range">
        ${ranges.map((r) => `<button data-range="${r}" aria-pressed="${r === '30s'}" title="${r === '30d' ? 'Thirty days' : r}">${r}</button>`).join('')}
      </div>
      <footer id="stats">
        <button id="pool"><small>Waiting</small><strong id="queue">—</strong></button>
        <button id="fees"><small>Next block fee</small><strong><span id="rate">—</span> <em>sat/vB</em></strong></button>
        <button id="activity" title="Browse recent transactions"><small id="countLabel">Arrivals · 30s</small><strong id="count">—</strong></button>
        <button id="volume"><small id="volLabel">BTC moved · 30s</small><strong id="amount">—</strong></button>
        <button id="block"><small id="blockAge">Latest block</small><strong id="height">—</strong></button>
      </footer>
      <footer id="historyStats" class="past"></footer>
    </div>
  </section>
  <section class="globe" hidden>
    <div class="atlas">
      <button id="survey" title="See node coverage"></button>
      <div id="place" hidden></div>
      <label class="find">${icon('earth', 15)}<input id="filter" type="search" autocomplete="off" placeholder="Country" aria-label="Find a country"></label>
      <div id="list"></div>
      <button id="countries">${icon('list')} Network breakdown</button>
    </div>
    <div id="pointer" hidden></div>
    <footer class="nodeHint"><span id="guide">Drag to rotate · Scroll or pinch to zoom · Double-click to reset</span><span id="areaKey"></span></footer>
  </section>
  <button id="exit" hidden aria-label="Exit cinematic mode">Exit cinematic ${icon('close', 14)}</button>
  <div id="warning" role="status"></div>`
}
export type Panel = 'about' | 'countries' | 'receipt' | 'feeds' | 'market' | 'fees' | 'arrivals' | 'blocks'
export const modal = () => el<HTMLDialogElement>('detail')
const subtitle = (label: string) =>
  `<div class="heading"><h2 id="heading">${label}</h2><button id="close" aria-label="Close">${icon('close')}</button></div>`
const info = (label: string, id: string) => row(label, `<span id="${id}">—</span>`)
export function show(panel: Panel, survey: Survey, feed: Stream, h: History, tx?: Transfer) {
  const box = modal()
  if (panel === 'receipt' && tx) {
    const usd = feed.price.current(Date.now())?.usd
    box.innerHTML =
      subtitle('Transaction details') +
      `
      <h1>${value(tx.value)}</h1>
      <p>${usd ? '≈ ' + money(+btc(tx.value) * usd) + ' · ' : ''}To ${breakdown(tx.destinations)}<br>Unconfirmed when seen at ${time(tx.received)}</p>
      ${tx.outputs.map((o, i) => row(o.count === 1 ? escapeHTML(o.label ?? 'Destination ' + (i + 1)) : digits(o.count) + ' more destinations', value(o.amount))).join('')}
      ${row('Network fee', digits(Number(tx.fee)) + ' sats') + row('Fee rate', tx.rate === undefined ? 'Unavailable' : rate(tx.rate) + ' sat/vB')}
      <p>The amount excludes fees and returns to the same address. Other addresses can still belong to the sender.</p>
      <h3>When each feed saw it</h3>
      ${sources.map((k) => info(providers[k], 'seen-' + k)).join('')}
      <p>These feeds have separate clocks. Neither can locate the sender or tell which node saw it first.</p>
      <a target="_blank" rel="noopener noreferrer" href="https://mempool.space/tx/${tx.id}">See current status on mempool.space ${icon('jump', 14)}</a>`
  } else if (panel === 'countries') {
    const d = survey.data
    box.innerHTML =
      subtitle('Bitcoin nodes') +
      `<p>Nodes are computers that check and relay Bitcoin data. Larger markers show more nodes. Select a country to explore its share of the network.</p>
    ${
      d
        ? `<h3>${d.live ? 'Live totals checked' : 'Survey taken'} · ${dateTime(d.at, false)}</h3>
    ${row('All observed', digits(d.total)) + row('Mapped by country', digits(d.mapped)) + row('Country unknown', digits(d.unknown)) + (d.unplaced ? row('No map label', digits(d.unplaced)) : '')}
    ${
      d.networks
        ? '<h3>By network</h3>' +
          Object.entries(d.networks)
            .map(([k, v]) => row(k.toUpperCase(), digits(v)))
            .join('')
        : ''
    }
    <p>BTC Nodes updates country totals independently of its map sample. Blue markers group at least four observations within roughly one degree. Hidden locations remain off the map. These counts cannot tell us where a payment started.</p>
    <a href="https://btcnodes.io/" target="_blank" rel="noreferrer">Open BTC Nodes ${icon('jump', 14)}</a>`
        : '<p>Waiting for country data from BTC Nodes.</p>'
    }`
  } else if (panel === 'market') {
    box.innerHTML =
      subtitle('Bitcoin in US dollars') +
      `<h1 id="trade"></h1>${info('24-hour change', 'day') + info('Last trade', 'tradeTime')}<p>Latest BTC–USD trade on <a href="https://exchange.coinbase.com/trade/BTC-USD">Coinbase Exchange</a>. The change uses its rolling 24-hour opening price. Daily prices in history come from Coin Metrics.</p>`
  } else if (panel === 'blocks') {
    box.innerHTML =
      subtitle('Recent blocks') +
      `<p>Each block adds a batch of transactions to Bitcoin’s public record. Times below come from the blocks and are shown in UTC.</p>
      ${feed.blocks.length ? feed.blocks.map((b) => row(`<a href="https://mempool.space/block/${b.height}" target="_blank" rel="noreferrer">#${digits(b.height)}</a> · ${utc(b.at)}`, digits(b.count) + ' transactions')).join('') : feed.height ? row('Latest height', digits(feed.height)) : '<p>Waiting for block data…</p>'}`
  } else if (panel === 'fees') {
    box.innerHTML =
      subtitle('The waiting line') +
      `<p>The mempool is the queue of transactions waiting to be included in a block. Higher fees can help a transaction get picked sooner.</p>
      ${info('Waiting at mempool.space', 'pending') + info('Projected in next block', 'next')}
      <h3>Estimated fee rates</h3>
      ${['Next block', 'About 30 minutes', 'About an hour'].map((label, i) => info(label, 'fee' + i)).join('')}
      <p>One satoshi is 0.00000001 BTC. The fee rate is the number of satoshis paid per unit of transaction size (sat/vB). Timing is an estimate. Each node can have a different queue.</p>
      <p>Blue stars pay under 1, green pay 1 to under 5, and gold pay 5 or more. Grey means the feed hasn’t reported enough information.</p>
      <a href="https://mempool.space/" target="_blank" rel="noreferrer">Open mempool.space ${icon('jump', 14)}</a>`
  } else if (panel === 'arrivals') {
    const rows = feed.stats.stats(Date.now(), h.duration).rows.reverse().slice(0, 100)
    box.innerHTML =
      subtitle('Recent transactions') +
      `<p>Newest first · up to 100 arrivals in ${h.range}</p>${rows.map((tx) => `<button class="country" data-id="${tx.id}">${utc(tx.received)} <span>${value(tx.value)} ${icon('jump', 13)}</span></button>`).join('')}`
  } else if (panel === 'feeds') {
    box.innerHTML =
      subtitle('Live activity') +
      `
      <p>Seizu counts each transaction once across two public feeds. Arrivals cover the time this tab has been visible within the last ${h.range}.</p>
      ${sources.map((k) => info(providers[k], 'feed-' + k)).join('')}
      ${info('Seen by both', 'matched') + info('Latest block', 'tip')}
      <h3>How much moved?</h3><p>We add up bitcoin sent to different addresses. Fees and returns to the same address are excluded. Some destinations can be change for the sender. Transactions may be replaced or dropped.</p>
      <p id="limit"></p><p>Times here are local receipts in UTC. Open a transaction to compare the two providers’ timestamps.</p>`
  } else {
    box.innerHTML =
      subtitle('Reading the sky') +
      `
      <p>Each glowing star is a new Bitcoin transaction. New arrivals appear on the right and move left as they age. Each step up means ten times as much BTC, up to 10 or more. Color shows the fee rate. Select a star to see the destinations.</p>
      <p>30s and 5m show arrivals seen here. Longer ranges show the size of the waiting line at different times or a daily count of confirmed transactions. Choose All to go back to January 2009.</p>
      <h3>Controls</h3>
      ${row('Cinematic mode', 'H · Escape to exit') + row('Rotate Earth', 'Drag or use arrows') + row('Zoom Earth', 'Pinch or scroll') + row('Reset view', 'Double-click')}
      <button class="country" id="drift">Slow drift <span></span></button>
      <h3>Data and credits</h3>
      <p>Seizu by Jovan Pahal. <a href="https://www.blockchain.com/explorer/api/api_websocket">Blockchain.com</a> and <a href="https://mempool.space/docs/api/websocket">mempool.space</a> arrivals. Fees and queue history from mempool.space. Live price from <a href="https://exchange.coinbase.com/">Coinbase Exchange</a>. Daily activity and prices from <a href="https://coinmetrics.io/community-network-data/">Coin Metrics</a>. <a href="https://btcnodes.io/">BTC Nodes</a> counts with <a href="https://www.naturalearthdata.com/">Natural Earth</a> label points. Recent data stays in memory.</p>
      <p>NASA Earth Observatory, Blue Marble by Reto Stöckli (2004) and Black Marble by Joshua Stevens with Suomi NPP data from Miguel Román (2016). Recolored with artistic lighting.</p>
      <p>Fonts under SIL OFL · <a href="${import.meta.env.BASE_URL}fonts/Geist-OFL.txt">Geist Mono</a> and <a href="${import.meta.env.BASE_URL}fonts/NotoSerifJP-OFL.txt">Noto Serif JP</a>. <a href="${import.meta.env.BASE_URL}three-license.txt">Three.js</a> under MIT.</p>`
  }

  box.showModal()
  box.scrollTop = 0
  el('close').focus({ preventScroll: true })
}
export function rangeUI(h: History) {
  document.body.classList.toggle('history', h.active)
  for (const btn of document.querySelectorAll<HTMLElement>('[data-range]'))
    btn.setAttribute('aria-pressed', String(btn.dataset.range === h.range))
  set('countLabel', 'Arrivals · ' + h.range)
  set('volLabel', 'BTC moved · ' + h.range)
  el('daily').setAttribute('aria-pressed', String(h.confirmed))
  el('backlog').setAttribute('aria-pressed', String(!h.confirmed))
  el('dates').hidden = !h.full.length || h.full.at(-1)!.at - h.full[0].at < 86400000
  set('since', h.confirmed ? 'Daily · UTC' : 'Queue · UTC')
  el('historyStats').replaceChildren()
  if (!h.rows.length) {
    set('historyKey', '')
    el('historical').hidden = true
    return
  }
  const input = el<HTMLInputElement>('date')
  input.min = dateOf(h.full[0].at)
  input.max = dateOf(h.full.at(-1)!.at)
  input.value = dateOf(h.point.at)
  el('historical').hidden = false
  set(
    'historyKey',
    (h.confirmed ? 'Coin Metrics · Daily confirmations' : 'mempool.space · Queue samples') +
      ' · Drag to explore · Scroll to zoom',
  )
  const stat = (name: string, data: string) => `<div><small>${name}</small><strong>${data}</strong></div>`
  el('historyStats').innerHTML =
    stat('From', dateOf(h.rows[0].at)) +
    stat('Through', dateOf(h.last.at)) +
    stat(h.confirmed ? 'Transactions' : 'Samples', digits(h.confirmed ? h.total : h.rows.length)) +
    stat(h.confirmed ? 'Busiest day' : 'Peak waiting', digits(h.peak)) +
    stat(h.confirmed ? 'Last day' : 'Latest sample', digits(h.last.count))
}
export function update(feed: Stream, h: History, tx?: Transfer, inspected?: Transfer) {
  const now = Date.now(),
    stats = feed.stats.stats(now, h.duration)
  const state = feed.status(now),
    live = state === 'Live'
  document.body.classList.toggle('online', live)
  const price = feed.price.current(now)
  const usd = price ? money(price.usd) : '—'
  const change = price?.change
  const delta = change === undefined ? '' : (change >= 0 ? '+' : '') + change.toFixed(2) + '%'
  set('price', usd)
  set('trade', price ? usd : 'Price unavailable')
  set('change', delta ? delta + ' · 24h' : '')
  set('day', delta || '—')
  set('tradeTime', time(price?.at))
  el('change').classList.toggle('negative', (change ?? 0) < 0)
  set('health', state)
  set('time', live ? time(now) : feed.last ? 'Last seen ' + time(feed.last) : '')
  const fresh = feed.fresh(now)
  const pending = fresh && feed.waiting !== undefined ? digits(feed.waiting) : '—'
  set('queue', pending)
  set('pending', pending)
  set('next', fresh && feed.projected !== undefined ? digits(feed.projected) : '—')
  set('rate', fresh ? rate(feed.estimates[0]) : '—')
  for (let i = 0; i < 3; i++)
    set('fee' + i, fresh && feed.estimates[i] !== undefined ? rate(feed.estimates[i]) + ' sat/vB' : '—')
  set('height', feed.height ? '#' + digits(feed.height) : '—')
  const age = feed.blockAt ? Math.max(0, Math.floor((now - feed.blockAt) / 60000)) : undefined
  set('blockAge', age !== undefined ? 'Block · ' + (age ? age + 'm ago' : 'just now') : 'Latest block')
  set('count', live ? digits(stats.count) + (stats.limited ? '+' : '') : '—')
  set('amount', live ? amount(stats.total) : '—')
  const sec = Math.max(0, Math.floor((now - feed.started) / 1000))
  set('coverage', 'Higher = more BTC' + (sec < h.duration / 1000 ? ' · ' + sec + 's seen' : ''))
  el('waiting').hidden = h.active ? !!h.rows.length : live && !!stats.count
  el<HTMLButtonElement>('waiting').disabled = !h.active || !h.error
  set(
    'waiting',
    h.active
      ? h.error
        ? 'History unavailable · Retry'
        : 'Loading history…'
      : live
        ? 'Waiting for transactions…'
        : state === 'Offline'
          ? 'Offline · Waiting for a connection'
          : state === 'Reconnecting'
            ? 'Waiting for fresh data…'
            : 'Listening for Bitcoin transactions…',
  )
  el('receipt').hidden = h.active || !live || !tx
  if (h.active && h.point) {
    set('dateLabel', dateTime(h.point.at, h.confirmed))
    set('pastCount', digits(h.point.count) + (h.confirmed ? ' confirmed' : ' waiting'))
    set(
      'pastPrice',
      h.confirmed
        ? h.point.price
          ? 'BTC / USD  ' + money(h.point.price)
          : 'No USD price reported'
        : 'Transactions in the queue',
    )
    const date = el<HTMLInputElement>('date')
    if (document.activeElement !== date) date.value = dateOf(h.point.at)
  } else if (tx && live) {
    const phrase = tx.destinations ? 'To ' + breakdown(tx.destinations) : 'No new destination'
    set('headline', phrase + ' · ' + utc(tx.received))
    set('txCoin', value(tx.value))
    set(
      'txExtra',
      [
        price ? '≈ ' + money(+btc(tx.value) * price.usd) : '',
        tx.rate !== undefined ? rate(tx.rate) + ' sat/vB' : 'Rate unavailable',
      ]
        .filter(Boolean)
        .join(' · '),
    )
  }
  for (const k of sources) {
    set('seen-' + k, time(inspected?.stamps[k]))
    const s = feed.channels[k]
    set('feed-' + k, s.last && now - s.last < 25000 ? time(s.last) : 'Waiting')
  }
  set('matched', digits(stats.matched) + ' of ' + digits(stats.count))
  set('limit', stats.limited ? 'Only the latest 8,192 arrivals fit in this window.' : '')
  set(
    'tip',
    feed.height ? digits(feed.height) + (feed.blockAt ? ' · ' + time(feed.blockAt) : '') : 'Waiting',
  )
  return live ? stats.rows : []
}
