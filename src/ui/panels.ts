import { title, type Store } from '../state.ts'
import { LAST, type Change, type Frame, type Star } from '../data/archive.ts'
import { amount, short, iso, date, utc, escapeHTML } from './format.ts'
import { network, observed, number } from '../render/network.ts'
import { icon } from './icons.ts'

function heading(label: string) {
  return `<div class="head"><h2>${label}</h2><button aria-label="Close panel" data-do="close">${icon('close')}</button></div>`
}
function row(k: string, v: string | number) {
  return `<div class="row"><span>${k}</span><b>${v}</b></div>`
}

export function comparison(s: Store) {
  const base = s.totals[s.compare]
  const here = s.totals[s.height]
  if (!base || !here) return ''
  return `<div class="compare">
    ${row('Block', '#' + s.compare + ' → #' + s.height)}
    ${row('In circulation', amount(base.circulating) + ' → ' + amount(here.circulating))}
    ${row('Stars', base.stars + ' → ' + here.stars)}
    ${row('Payments', base.payments + ' → ' + here.payments)}</div>`
}
function jump(s: Store) {
  const month = s.times.map((t) => iso(t).slice(0, 7))
  const periods = [...new Set(month)]
  return `${heading('Explore the archive')}
    <div class="jumpbar"><button class="outline" data-do="seek-0">Genesis</button><button class="outline" data-do="seek-${LAST}">#${LAST}</button>
    <button class="outline" data-do="save">${s.saved.includes(s.height) ? 'Unsave' : 'Save'} #${s.height}</button></div>
    <form id="jumpForm">
      <label>Block height · 0–${LAST}<input id="jumpHeight" type="number" required min="0" max="${LAST}" value="${s.height}"></label>
      <button class="action">Go to block ${icon('right')}</button>
    </form>
    <form id="utcForm">
      <label>Last block at or before UTC<input id="jumpUTC" type="datetime-local" step="1" required
        value="${iso(s.times[s.height])}" min="${iso(Math.min(...s.times))}" max="${iso(Math.max(...s.times))}"></label>
      <button class="action">Go to time ${icon('right')}</button>
    </form>
    ${s.saved.length ? `<h3>Saved blocks</h3><div class="bookmarks">${s.saved.map((h) => `<button data-do="seek-${h}">#${h}</button>`).join('')}</div>` : ''}
    <details><summary>Compare blocks</summary>
      <label>Compare the current block with<input id="compare" type="number" min="0" max="${LAST}" value="${s.compare}" required></label>
      <div id="comparison">${comparison(s)}</div>
    </details>
    <h3>Payments</h3><div class="bookmarks">${s.events.map((h) => `<button data-do="event-${h}">#${h}</button>`).join('')}</div>
    <h3>Browse by date</h3>
    ${periods.map((m) => `<details ${m === month[s.height] ? 'open' : ''}><summary>${m}</summary><div class="bookmarks">${[...new Set(s.times.filter((_, i) => month[i] === m).map((t) => iso(t).slice(0, 10)))].map((d) => `<button data-do="day-${s.times.findIndex((t) => iso(t).startsWith(d))}">${d.slice(-2)}</button>`).join('')}</div></details>`).join('')}`
}

function about() {
  return `${heading('About ' + title)}
    <p>A Bitcoin observatory by Jovan Pahal. Replay blocks 0–${LAST} from January 2009. Each time comes from a block header.</p>
    <h3>What am I seeing?</h3>
    <p>Bitcoin nodes are computers that check the rules and share information. Earth shows country totals from ${date(observed)}. The timeline replays the early blockchain separately. Nobody knows where a payment took place from this map.</p>
    <p>A miner can collect a reward for adding a block. In this archive, each reward is 50 BTC. It must wait 100 blocks before it can be spent. The very first reward, in the genesis block, cannot be spent at all.</p>
    <p>In Cosmos, each bright star is a destination for bitcoin. A wallet can use many destinations. The data tells us how much went where, but cannot establish who owns a wallet.</p>
    <p>When a payment uses a 50 BTC reward, the whole amount goes into the transaction. A smaller payment can leave change. At block 170, 10 BTC goes to a new star and 40 BTC goes back to the original one.</p>
    <h3>Reading the map</h3>
    <p>Jade marks new activity, a blue ring marks selection and a diamond marks genesis. A line meets a diamond where a payment splits. Small diamonds on the timeline mark payments. Select a number to zoom into several nearby blocks. On Earth, one orbit marks 100 blocks. The faint background is decorative. Positions in Cosmos have no geographic meaning.</p>
    <h3>Controls</h3>
    ${row('Drag / pinch / wheel', 'Orbit / zoom') + row('Space', 'Play or pause') + row('←  →', 'Step one block') + row('F / double-click', 'Focus') + row('H', 'Clean display') + row('Esc / tap', 'Restore display')}
    <h3>Data and credits</h3>
    <p>One destination can receive bitcoin more than once. The archive uses <a href="https://github.com/Blockstream/esplora/blob/master/API.md">Blockstream</a> and <a href="https://mempool.space/docs/api/rest">mempool.space</a> block records with <a href="https://www.blockchain.com/explorer/api/blockchain_api">Blockchain.com</a> anchor checks. No full consensus validation. <a href="${import.meta.env.BASE_URL}data/manifest.json">Archive manifest</a>.</p>
    <p><a href="https://btcnodes.io/">BTC Nodes</a> · reachable computers by country. <a href="https://www.naturalearthdata.com/">Natural Earth</a> country label positions. Live reads recent samples from mempool.space every 15 seconds only when enabled.</p>
    <p>NASA Earth Observatory · <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/">Blue Marble</a>, Reto Stöckli (2004) and <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">Black Marble</a>, Joshua Stevens with Suomi NPP data from Miguel Román (2016). Resized and recolored. Artistic lighting. No endorsement implied.</p>
    <p>Fonts under SIL OFL 1.1 · <a href="${import.meta.env.BASE_URL}fonts/Geist-OFL.txt">Geist Mono</a>, <a href="${import.meta.env.BASE_URL}fonts/Departure-LICENSE.txt">Departure Mono</a> and <a href="${import.meta.env.BASE_URL}fonts/NotoSerifJP-OFL.txt">Noto Serif JP</a>. <a href="${import.meta.env.BASE_URL}three-license.txt">Three.js</a> under MIT. Original code license pending.</p>`
}
function nodes(s: Store) {
  const chosen = s.region
  const name = chosen ? escapeHTML(chosen.name) : 'Bitcoin nodes'
  return `${heading(name)}
    <div class="value">${number(chosen?.count ?? network.total)}<small>reachable nodes</small></div>
    <p>Nodes are computers that check Bitcoin transactions. Each green dot marks a country. Larger dots mean more nodes.</p>
    <h3>Snapshot · ${date(observed)}</h3>
    ${row('Located by country', number(network.located)) + row('Country unknown', number(network.unknown)) + row('Total observed', number(network.total))}
    <p class="fine">BTC Nodes · ${utc(observed)}. This map stays fixed during the 2009 replay. Dots show country totals only.</p>
    ${network.regions.map((r) => `<button class="entry ${chosen === r ? 'chosen' : ''}" data-do="country-${r.code}"><span>${escapeHTML(r.name)}</span>${number(r.count)}</button>`).join('')}`
}

function live(s: Store) {
  const data = s.feed.data,
    status = s.feed.status
  return `${heading('Live Bitcoin network')}
    <p class="fine">mempool.space · ${status === 'stale' ? 'Connection lost. Waiting to retry.' : status === 'connecting' ? 'Connecting…' : 'Checked every 15 seconds'}</p>
    ${
      data
        ? `<div class="value">#${number(data.tip.height)}<small>${status === 'online' ? 'Latest block' : 'Last known block'}</small></div>
    ${row('Transactions', number(data.tip.tx_count)) + row('Block time', utc(data.tip.timestamp)) + row('Last received', utc(data.received / 1000))}
    ${data.revised ? '<p>Block history changed. The latest tip has been refreshed.</p>' : ''}
    <h3>Recently seen</h3>
    <div class="signal" aria-hidden="true">${data.trace.map((n) => `<i style="height:${Math.max(1, n * 1.5)}px"></i>`).join('')}</div>
    <p class="fine">${data.count} distinct transactions sampled in the 30 seconds up to the last check. These payments are unconfirmed. Totals can include change. The country map has its own date.</p>
    ${data.recent.map((t) => `<details><summary>${amount(BigInt(t.value))}</summary><code>${t.txid}</code>${row('Fee', number(t.fee) + ' sat')}</details>`).join('')}`
        : ''
    }
    <button class="action" data-do="live">Return to block ${s.height} ${icon('back')}</button>`
}
function layers(s: Store) {
  function toggle(key: keyof Store['layers'], label: string) {
    const disabled = s.reduced && ['grain', 'shimmer', 'drift'].includes(key)
    return `<button class="switch" data-do="layer-${key}" role="switch" aria-checked="${s.layers[key] && !disabled}" ${disabled ? 'disabled' : ''}>${label}<i></i></button>`
  }
  function filter(key: 'active' | 'rewards', label: string) {
    return `<button class="switch" data-do="filter-${key}" role="switch" aria-checked="${s.filters[key]}">${label}<i></i></button>`
  }
  function quantity(
    key: 'min' | 'payment' | 'dormant' | 'depth',
    label: string,
    options: number[],
    unit: string,
  ) {
    return `<label class="row">${label}<select class="threshold" data-filter="${key}" id="${key === 'min' ? 'threshold' : key}">
    ${options.map((n) => `<option value="${n}" ${s.filters[key] === n ? 'selected' : ''}>${n ? n + unit : 'Any'}</option>`).join('')}</select></label>`
  }
  return `${heading('Layers')}
    ${
      s.view === 'earth'
        ? `<h3>Nodes · ${date(observed)}</h3>
    ${toggle('nodes', 'Country totals') + toggle('lights', 'Night lights') + toggle('reflection', 'Ocean reflection') + toggle('grain', 'Fine grain')}
    <p class="fine">Terrain from 2004. Night lights from 2016. No node observations for the 2009 replay.</p>`
        : `<p>A bright star marks a place that received bitcoin. One wallet can use many stars.</p>
     ${filter('active', 'Only stars with bitcoin') + filter('rewards', 'Include reward-only stars')}
     ${quantity('min', 'Minimum balance', [0, 1, 10, 25, 40, 50, 100], ' BTC')}
     <details id="moreFilters"><summary>More filters</summary>
       ${quantity('payment', 'Payment total ≥', [0, 1, 10, 25, 40, 50, 100, 250], ' BTC')}
       <p class="fine">Includes change. A reward alone is not a payment.</p>
       ${quantity('dormant', 'Inactive for', [0, 10, 50, 100, 250, 500], ' blocks')}
       ${s.selection ? quantity('depth', 'From selection', [0, 1, 2, 3], ' steps') : '<p class="fine">Select a star to trace its neighbors.</p>'}
       <div class="dates">${(['from', 'through'] as const).map((key) => `<label>First seen ${key}<input type="number" min="0" max="${LAST}" required data-filter="${key}" value="${s.filters[key]}"></label>`).join('')}</div>
     </details>
     ${row('Hidden stars', (s.frame?.stars.length ?? 0) - s.visibleStars.length)}
     <button class="entry" data-do="clear">Clear filters</button>`
    }
    ${toggle('shimmer', 'Sky shimmer') + toggle('drift', 'Drift in display mode')}
    ${s.reduced ? '<p>Reduced motion is on.</p>' : ''}`
}
function detailScript(star: Star) {
  return `<details><summary>History & technical details</summary>${row('Unspent amounts', star.coins.length) + row('Waiting to mature', amount(star.immature))}<h3>${star.script.startsWith('76a9') ? 'Pay to public key hash' : 'Pay to public key'}</h3><code>${star.script}</code>
  ${star.history.map((e) => `<button class="entry" data-do="history-${e.height}">#${e.height}<span>${short(e.txid)}</span>${icon('ledger', 15)}</button>`).join('')}</details>`
}

function split(change: Change) {
  const first = change.tx.txid.startsWith('f4184fc596403b9d')
  if (change.spent.length !== 1 || change.created.length !== 2) {
    const total = change.spent.reduce((sum, c) => sum + c.value, 0n)
    return `<div class="multi">${row('Total spent', amount(total))}
      ${change.created.map((o, i) => row('Destination ' + (i + 1), amount(o.value))).join('')}
      <details><summary>Funding history</summary>${change.spent.map((o) => row('From block ' + o.height, amount(o.value))).join('')}</details></div>`
  }
  return `<div class="split">
    <div><small>SPENT</small>${change.spent.map((c) => `<b>${amount(c.value)}</b>`).join('')}</div>
    <svg viewBox="0 0 72 72" aria-hidden="true"><path d="M0 36H30C46 36 44 10 60 10H72M30 36C46 36 44 62 60 62H72"/><rect x="26" y="32" width="8" height="8" transform="rotate(45 30 36)"/></svg>
    <div>${change.created.map((c, i) => `<b>${first ? (i ? 'Back' : 'Sent') + ' ' : ''}${amount(c.value)}</b>`).join('')}</div>
  </div>`
}

function inspector(s: Store, frame: Frame) {
  const star = s.selected
  if (!star)
    return (
      heading('Destination') +
      `<p>First appears at block ${s.selectedBirth}.</p><button class="action" data-do="history-${s.selectedBirth}">See its first block</button>`
    )
  const review = star.first === 9 && [169, 170].includes(s.height)
  const after = review && s.height === 170
  const reward = star.history[0].position === 0
  const name = after
    ? 'The first payment'
    : star.first === 0
      ? 'Genesis'
      : reward
        ? 'Block ' + star.first + ' reward'
        : 'Payment destination'
  const payment = frame.payments.findLast((p) =>
    [...p.change.spent, ...p.change.created].some((c) => c.script === star.script),
  )
  return `${heading(name)}
    ${!s.passes(star) ? '<button class="action" data-do="clear">Hidden by filter · Show all</button>' : ''}
    ${
      after
        ? `<div class="event">
      ${split(frame.changes[1])}
      <p>The miner paid <strong>10 BTC</strong> from a 50 BTC reward. The straight line leads to a new star. The curve carries <strong>40 BTC</strong> in change back to the original star.</p>
      ${row('Separate mining reward', amount(frame.changes[0].created[0].value))}</div>`
        : `<div class="value">${amount(star.total)}<small>${star.first === 0 ? 'Spendable' : 'at this destination'}</small></div>
      <p>${
        review
          ? 'This star received 50 BTC for mining block 9. It’s one place a wallet can receive bitcoin. Watch 10 BTC move to another star.'
          : star.first === 0
            ? 'The first block recorded a reward of 50 BTC that can never be spent.'
            : reward
              ? 'This star first received 50 BTC for mining a block.'
              : 'Bitcoin arrived here in a payment. A wallet can have several destinations.'
      }</p>
      ${star.immature ? `<p class="fine">Available to spend at block ${star.first + 100}, after the 100-block wait.</p>` : ''}`
    }
    ${
      review
        ? `<button class="action" data-do="${after ? 'shortcut' : 'next'}">${icon(after ? 'rotate' : 'play', 15)} ${after ? 'Replay payment' : 'Watch 10 BTC move'}</button>`
        : payment
          ? `<button class="action" data-do="event-${payment.height}-${payment.change.tx.position}">Follow the payment ${icon('right')}</button>`
          : ''
    }
    <div class="metrics">
      ${after ? row('Left here', amount(star.total)) : ''}
      ${row('First seen', 'Block ' + star.first) + row('Last activity', 'Block ' + star.last) + row('Available', amount(star.total - star.immature))}
    </div>
    ${detailScript(star)}
    <div class="actions"><button data-do="focus">${icon('focus', 16)}Focus</button>
    <button data-do="history-${star.last}">${icon('ledger', 16)}Ledger #${star.last}</button></div>`
}

function ledger(s: Store, f: Frame) {
  return `${heading('Ledger · ' + s.height)}
   <form id="searchForm" class="search"><input type="search" id="search" aria-label="Find a block, transaction or destination" placeholder="Block or transaction ID" required><button>Find</button></form>
   ${s.searchError ? `<p role="status">${s.searchError}</p>` : ''}
   ${row('Transactions', f.changes.length)}
   ${f.changes
     .map(
       (c, i) => `<section><h3>${c.tx.coinbase ? 'Mining reward' : 'Payment ' + i}</h3>
     ${c.tx.coinbase ? row('New bitcoin', amount(c.created[0].value)) : split(c) + row('Fee', amount(c.fee!)) + `<button class="action" data-do="event-${s.height}-${i}">Watch payment ${icon('right')}</button>`}
     ${c.created
       .map((coin) => {
         const idx = f.stars.findIndex((star) => star.script === coin.script)
         return `<button data-do="star-${idx}" class="entry ${coin.script === s.selection ? 'chosen' : ''}"><span>${amount(coin.value)}</span> Show star ${icon('jump', 14)}</button>`
       })
       .join('')}
     <details><summary>Transaction ID</summary><code>${c.tx.txid}</code></details></section>`,
     )
     .join('')}
     <details><summary>Block details</summary><code>${f.block.hash}</code>${row('Mining pool', 'Unknown')}</details>`
}

export function panelContent(s: Store) {
  if (s.panel === 'about') return about()
  if (s.panel === 'layers') return layers(s)
  if (s.panel === 'nodes') return nodes(s)
  if (s.panel === 'live') return live(s)
  const f = s.frame
  if (!f) return heading('Local archive') + (s.error ? 'Data unavailable' : 'Reading blocks…')
  if (s.panel === 'jump') return jump(s)
  if (s.panel === 'ledger') return ledger(s, f)
  if (s.panel === 'stars')
    return (
      heading('Destinations · ' + s.visibleStars.length) +
      '<p>Each bright star is a place that received bitcoin. Select one to see its balance and history.</p>' +
      f.stars
        .map((star, i) =>
          s.passes(star)
            ? `<button data-do="star-${i}" class="entry ${star.script === s.selection ? 'chosen' : ''}"><span>${star.first === 0 ? 'Genesis' : star.history[0].position ? 'Payment' : 'Reward'} · #${star.first}</span>${amount(star.total)}</button>`
            : '',
        )
        .join('')
    )
  return inspector(s, f)
}
