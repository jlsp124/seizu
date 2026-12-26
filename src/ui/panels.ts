import { title, type Store } from '../state.ts'
import { LAST, type Change, type Frame, type Star } from '../data/archive.ts'
import { amount, short, iso } from './format.ts'
import { icon } from './icons.ts'

function heading(label: string) {
  return `<div class="head"><h2>${label}</h2><button aria-label="Close panel" data-do="close">${icon('close')}</button></div>`
}
function row(k: string, v: string | number) {
  return `<div class="row"><span>${k}</span><b>${v}</b></div>`
}
function jump(s: Store) {
  return `${heading('Jump to')}
    <form id="jumpForm">
      <label>Block height · 0–${LAST}<input id="jumpHeight" type="number" required min="0" max="${LAST}" value="${s.height}"></label>
      <button class="action">Go to block ${icon('right')}</button>
    </form>
    <form id="utcForm">
      <label>Last block at or before UTC<input id="jumpUTC" type="datetime-local" step="1" required
        value="${iso(s.times[s.height])}" min="${iso(Math.min(...s.times))}" max="${iso(Math.max(...s.times))}"></label>
      <button class="action">Go to time ${icon('right')}</button>
    </form>`
}
function about() {
  return `${heading('About ' + title)}
    <p>A local Bitcoin observatory by Jovan Pahal. Explore the first 171 mainnet blocks, January 3–12, 2009. Each timestamp comes from a block header.</p>
    <h3>Two views</h3>
    <p>Earth uses reference imagery. Its lighting is artistic. No node observations for this date.</p>
    <p>Cosmos assigns one star to each distinct locking script. Position follows first appearance and a deterministic direction. The faint sky is decorative. Stars imply neither location nor identity.</p>
    <h3>Reading the map</h3>
    <p>Silver marks scripts. A ring marks selection, jade marks activity in the chosen block, and a diamond marks genesis. Genesis recorded 50 BTC that cannot be spent. Rewards mature after 100 blocks.</p>
    <h3>Controls</h3>
    ${
      row('Drag / pinch / wheel', 'Orbit / zoom') +
      row('Space', 'Play or pause') +
      row('←  →', 'Step one block') +
      row('F / double-click', 'Focus') +
      row('H', 'Clean display') +
      row('Esc / tap', 'Restore display')
    }
    <h3>Data and credits</h3>
    <p>Parsed from <a href="https://github.com/Blockstream/esplora/blob/master/API.md">Blockstream</a> raw blocks. Hashes, timestamps, transactions and outputs at 0, 9, 169 and 170 cross-checked with <a href="https://www.blockchain.com/explorer/api/blockchain_api">Blockchain.com</a>. No full consensus validation. <a href="${import.meta.env.BASE_URL}data/manifest.json">Archive manifest</a>.</p>
    <p>NASA Earth Observatory · <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/">Blue Marble</a>, Reto Stöckli (2004) and <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">Black Marble</a>, Joshua Stevens with Suomi NPP data from Miguel Román (2016). Resized and shaded in silver. No endorsement implied.</p>
    <p>Clouds from <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, resized and shaded. Composite date unspecified.</p>
    <p>Fonts under SIL OFL 1.1 · <a href="${import.meta.env.BASE_URL}fonts/Geist-OFL.txt">Geist Mono</a> and <a href="${import.meta.env.BASE_URL}fonts/Departure-LICENSE.txt">Departure Mono</a>. <a href="${import.meta.env.BASE_URL}three-license.txt">Three.js</a> under MIT. Original code license pending.</p>`
}
function layers(s: Store) {
  function toggle(key: keyof Store['layers'], label: string) {
    const disabled = s.reduced && (key === 'grain' || key === 'shimmer')
    return `<button class="switch" data-do="layer-${key}" role="switch" aria-checked="${s.layers[key] && !disabled}" ${disabled ? 'disabled' : ''}>${label}<i></i></button>`
  }
  return `${heading('Layers')}
    ${
      s.view === 'earth'
        ? `<h3>${s.layerDate}</h3>
    ${toggle('clouds', 'Cloud cover') + toggle('lights', 'Night lights') + toggle('reflection', 'Ocean reflection') + toggle('grain', 'Fine grain')}
    <p>No node observations for this date. The reference maps stay fixed during replay.</p>`
        : `<p>Each star represents one locking script. Positions have no geographic meaning.</p>
    ${row('Recorded scripts', s.frame?.stars.length ?? '—') + row('Genesis', 'Diamond') + row('Block activity', 'Jade') + row('Selection', 'Ring')}`
    }
    ${toggle('shimmer', 'Sky shimmer')}
    ${s.reduced ? '<p>Reduced motion is on.</p>' : ''}`
}
function detailScript(star: Star) {
  return `<details><summary>Script and history</summary><h3>Pay to public key</h3>
    <code>${star.script}</code>
    ${star.history.map((e) => `<button class="entry" data-do="history-${e.height}">#${e.height} <span>${short(e.txid)}</span>${icon('ledger', 15)}</button>`).join('')}
    </details>`
}
function split(change: Change) {
  return `<div class="split">
    <div><small>INPUT</small>${amount(change.spent[0].value)}</div>
    <svg viewBox="0 0 72 72" aria-hidden="true"><path d="M0 36H30C46 36 44 10 60 10H72M30 36C46 36 44 62 60 62H72"/><rect x="26" y="32" width="8" height="8" transform="rotate(45 30 36)"/></svg>
    <div><small>OUTPUTS</small><b>${amount(change.created[0].value)}</b><b>${amount(change.created[1].value)}</b></div>
  </div>`
}
function inspector(s: Store, frame: Frame) {
  const star = s.selected
  if (!star) return heading('Script') + '<p>First appears at block ' + s.selectedBirth + '.</p>'
  const review = star.first === 9 && s.height >= 169
  const after = review && s.height === 170
  const name = after
    ? 'First transfer'
    : star.first === 0
      ? 'Genesis'
      : star.coins[0]?.coinbase
        ? 'Block ' + star.first + ' reward'
        : 'Transfer output'
  return `${heading(name)}
    ${
      after
        ? `<div class="event">${split(frame.changes[1])}
      <p>The 40 BTC output reuses the block 9 script. The 10 BTC output uses a new script.</p>
      ${row('Transaction fee', amount(frame.changes[1].fee!))}
      ${row('Separate mining reward', amount(frame.changes[0].created[0].value))}</div>`
        : `<div class="value">${amount(star.total)}<small>${star.first === 0 ? 'SPENDABLE' : 'SCRIPT BALANCE'}</small></div>
        ${
          review
            ? '<p>This 50 BTC output is still unspent. Advance one block to follow the first transfer.</p>'
            : star.first === 0
              ? '<p>The 50 BTC genesis output is recorded but excluded from spendable balances.</p>'
              : ''
        }`
    }
    ${review ? `<button class="action" data-do="${after ? 'prev' : 'next'}">${after ? icon('back') + 'Restore block 169' : 'Advance to 170' + icon('right')}</button>` : ''}
    <div class="metrics">
    ${after ? row('Script balance', amount(star.total)) : ''}
    ${
      row('First / last block', star.first + ' / ' + star.last) +
      row('Immature', amount(star.immature)) +
      row('Unspent outputs', star.coins.length)
    }
    </div>
    ${detailScript(star)}
    <div class="actions"><button data-do="focus">${icon('focus', 16)}Focus</button>
    <button data-do="history-${star.last}">${icon('ledger', 16)}Ledger #${star.last}</button></div>`
}
function ledger(s: Store, f: Frame) {
  return `${heading('Ledger · ' + s.height)}
    <h3>Block hash</h3><code>${f.block.hash}</code>
    ${row('Mining pool', 'Unknown') + row('Transactions', f.changes.length)}
    ${f.changes
      .map(
        (c, i) => `
      <section><h3>${i === 0 ? '01 / Mining reward' : '02 / Transfer'}</h3>
      <code>${c.tx.txid}</code>
      ${c.tx.coinbase ? row('Coinbase', amount(c.created[0].value)) : split(c) + row('Fee', amount(c.fee!))}
      ${c.created
        .map((coin) => {
          const idx = f.stars.findIndex((star) => star.script === coin.script)
          return `<button data-do="star-${idx}" class="entry ${coin.script === s.selection ? 'chosen' : ''}">
          <span>Out ${coin.index} · ${amount(coin.value)}</span> Cosmos ${icon('jump', 14)}</button>`
        })
        .join('')}
      </section>`,
      )
      .join('')}`
}
export function panelContent(s: Store) {
  if (s.panel === 'about') return about()
  if (s.panel === 'layers') return layers(s)
  const frame = s.frame
  if (!frame) return heading('Local archive') + (s.error ? 'Data unavailable' : 'Reading blocks…')
  if (s.panel === 'jump') return jump(s)
  if (s.panel === 'ledger') return ledger(s, frame)
  if (s.panel === 'stars')
    return (
      heading('Scripts · ' + frame.stars.length) +
      frame.stars
        .map(
          (
            star,
            i,
          ) => `<button data-do="star-${i}" class="entry ${star.script === s.selection ? 'chosen' : ''}">
      <span>#${star.first} · ${short(star.script.slice(4))}</span>${amount(star.total)}</button>`,
        )
        .join('')
    )
  return inspector(s, frame)
}
