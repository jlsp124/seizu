// Fixture messages exist only inside these browser tests. --live uses the public feeds.
import { launch, desktop, phone, url as local } from './browser.mjs'
import assert from 'node:assert/strict'
const live = process.argv.includes('--live')
const url = live && process.env.SEIZU_REVIEW_URL ? process.env.SEIZU_REVIEW_URL : local
const browser = await launch()
const issues = []
const sources = new Set()
const time = Math.floor(Date.now() / 1000)
const id = 'f'.repeat(64)
const tx = {
  txid: id,
  firstSeen: time,
  vsize: 175,
  vin: [{ prevout: { scriptpubkey: 'aa', value: 5000000000 } }],
  vout: [
    { scriptpubkey: 'bb', value: 1000000000 },
    { scriptpubkey: 'aa', value: 4000000000 },
  ],
}
const summary = async (p) => {
  const storage = await p.evaluate(async () => [
    localStorage.length,
    sessionStorage.length,
    (await indexedDB.databases()).length,
    (await caches.keys()).length,
  ])
  assert.deepEqual(storage, [0, 0, 0, 0])
  assert.doesNotMatch(await p.innerText('body'), /mainnet|first transfer|reference imagery|scripts|replay/i)
}
async function setup(viewport, isPhone = false, crowded = false) {
  const p = await browser.newPage({
    viewport,
    isMobile: isPhone,
    hasTouch: isPhone,
    reducedMotion: isPhone ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(26000)
  p.on('pageerror', (e) => issues.push(e.message))
  p.on('request', (req) => {
    if (req.url().includes('/data/')) issues.push('Unexpected archive request')
  })
  p.on('websocket', (ws) => sources.add(new URL(ws.url()).hostname))
  if (!live) {
    await p.route('**/api/blocks/tip/height', (r) =>
      r.fulfill({ body: '800000', headers: { 'access-control-allow-origin': '*' } }),
    )
    await p.route('**/api/node-survey', (r) =>
      r.fulfill({
        json: {
          at: Date.now(),
          live: true,
          total: 10,
          mapped: 6,
          unknown: 4,
          unplaced: 0,
          regions: [{ name: 'United States', code: 'US', count: 6, lat: 39, lon: -97 }],
        },
      }),
    )
    await p.route('**/api/areas', (r) =>
      r.fulfill({
        json: {
          at: Date.now(),
          sample: 10,
          places: [{ lat: 38, lon: -100, country: 'US', name: 'Example', count: 4 }],
        },
      }),
    )
    await p.route('**/api/history/*', (r) =>
      r.fulfill({
        json: [
          { at: Date.UTC(2009, 0, 3), count: 0 },
          { at: Date.UTC(2017, 5, 3), count: 20000, price: 999 },
          { at: Date.UTC(2025, 5, 3), count: 50000, price: 50000 },
        ],
      }),
    )
    await p.routeWebSocket(/wss:.*/, (s) => {
      s.onMessage(() => {
        if (s.url().includes('coinbase')) {
          s.send(
            JSON.stringify({
              type: 'ticker',
              product_id: 'BTC-USD',
              time: new Date().toISOString(),
              price: '150',
              open_24h: '100',
            }),
          )
        } else if (s.url().includes('mempool')) {
          const item = crowded
            ? {
                ...tx,
                vin: [{ prevout: { scriptpubkey: 'aa', value: 1000000000000 } }],
                vout: Array.from({ length: 12 }, (_, i) => ({
                  scriptpubkey: String(10 + i),
                  value: 12345678912 + i,
                })),
              }
            : tx
          s.send(
            JSON.stringify({
              mempoolInfo: { size: 42000 },
              fees: { fastestFee: 2, halfHourFee: 1, hourFee: 0.5 },
              'mempool-transactions': { added: [item] },
            }),
          )
        } else if (!crowded)
          s.send(
            JSON.stringify({
              op: 'utx',
              x: {
                hash: id,
                time,
                inputs: [{ prev_out: { script: 'aa', value: 5000000000 } }],
                out: [
                  { script: 'bb', value: 1000000000 },
                  { script: 'aa', value: 4000000000 },
                ],
              },
            }),
          )
      })
    })
  }
  await p.goto(url)
  await p.waitForSelector('#receipt:visible')
  await p.waitForFunction(
    () =>
      document.querySelector('#price').textContent.includes('$') &&
      document.querySelector('#queue').textContent !== '—',
  )
  return p
}
async function survey(p) {
  await p.click('#nodes')
  await p.waitForFunction(() => document.getElementById('survey').textContent.includes('UTC'))
  assert.equal(await p.locator('#zoom,#plus,#minus').count(), 0)
  await p.fill('#filter', 'United States')
  await p.locator('.region[data-code=US]').click()
  assert.match(await p.innerText('#place'), /United States/)
  await p.waitForFunction(
    () =>
      document.getElementById('areaKey').textContent.includes('sample') &&
      document.getElementById('areaKey').textContent.includes('UTC'),
  )
  await p.click('#countries')
  assert.match(await p.innerText('dialog'), /Country unknown/)
  await p.keyboard.press('Escape')
  await p.click('#reset')
  await p.waitForTimeout(850)
  const dot = () => p.locator('#pins g').last().getAttribute('transform')
  const before = await dot()
  const { width, height } = p.viewportSize()
  await p.mouse.move(width * 0.59, height * 0.44)
  await p.mouse.wheel(0, -280)
  await p.waitForTimeout(500)
  assert.notEqual(await dot(), before)
  await p.mouse.dblclick(width * 0.59, height * 0.44)
  await p.click('#display')
  if (!(await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)))
    await p.waitForSelector('#place:visible')
  await p.click('#exit')
  await p.click('#flow')
}
async function past(p) {
  await p.click('[data-range="5m"]')
  assert.match(await p.innerText('#activity'), /5m/)
  if (live) {
    await p.click('[data-range="1h"]')
    await p.waitForSelector('#historical:visible')
    assert.match(await p.innerText('#pastCount'), /waiting/)
  }
  await p.click('[data-range="All"]')
  await p.waitForSelector('#historical:visible')
  await p.keyboard.press('Home')
  assert.match(await p.innerText('#dateLabel'), /2009-01-03/)
  await p.keyboard.press('ArrowRight')
  assert.doesNotMatch(await p.innerText('#dateLabel'), /2009-01-03/)
  await p.keyboard.press('End')
  assert.match(await p.innerText('#pastPrice'), /USD/)
  await p.fill('#date', '2017-06-03')
  await p.locator('#date').blur()
  assert.match(await p.innerText('#dateLabel'), /2017-06-03/)
  await p.click('#backlog')
  await p.waitForSelector('#historical:visible')
  await p.keyboard.press('Home')
  if (live) assert.match(await p.innerText('#dateLabel'), /2016-12/)
  assert.match(await p.innerText('#pastCount'), /waiting/)
  await p.click('[data-range="30s"]')
}
async function real() {
  const p = await setup(desktop)
  await summary(p)
  const marks = await p.evaluate(async () => {
    const samples = []
    let last = performance.now()
    for (let i = 0; i < 240; i++) {
      await new Promise((r) => requestAnimationFrame(r))
      const t = performance.now()
      samples.push(t - last)
      last = t
    }
    return {
      fps: Math.round((1000 * samples.length) / samples.reduce((a, b) => a + b)),
      p95: +samples.sort((a, b) => a - b)[227].toFixed(1),
    }
  })
  console.log(
    'Live',
    marks,
    await p.innerText('#price'),
    (await p.innerText('#stats')).replaceAll('\n', ' '),
  )
  await p.click('#status')
  await p.waitForFunction(() => parseInt(document.getElementById('matched').textContent) > 0)
  console.log('Reported by both', await p.innerText('#matched'))
  for (const host of ['ws.blockchain.info', 'mempool.space', 'ws-feed.exchange.coinbase.com'])
    assert(sources.has(host))
  await p.keyboard.press('Escape')
  await past(p)
  await survey(p)
  await p.context().setOffline(true)
  await p.waitForFunction(() => document.getElementById('health').textContent === 'Offline')
  assert.match(await p.innerText('#time'), /Last seen/)
  assert(!(await p.isVisible('#receipt')))
  assert.equal(await p.innerText('#price'), '—')
  await p.context().setOffline(false)
  await p.waitForSelector('#receipt:visible')
  await summary(p)
  console.log(
    'Three web sockets, price, mempool, two histories, live node map, disconnect and recovery passed',
  )
  await p.close()
}
async function controlled(viewport, isPhone) {
  const p = await setup(viewport, isPhone)
  await summary(p)
  assert.equal(await p.innerText('#count'), '1')
  assert.equal(await p.innerText('#amount'), '10')
  assert.equal(await p.innerText('#price'), '$150.00')
  assert.equal(await p.innerText('#queue'), '42,000')
  assert.doesNotMatch(await p.innerText('body'), /40 BTC|50 BTC/)
  await p.click('#activity')
  await p.click('button[data-id]')
  assert.match(await p.innerText('#heading'), /Transaction details/)
  await p.keyboard.press('Escape')
  await p.click('#receipt')
  assert.match(await p.innerText('dialog'), /10 BTC/)
  assert.doesNotMatch(await p.innerText('dialog'), /40 BTC/)
  for (const k of ['blockchain', 'mempool']) assert.match(await p.innerText('#seen-' + k), /UTC/)
  await p.keyboard.press('Escape')
  // Locate and pick the real rendered dot for the controlled 10 BTC transaction.
  await p.waitForTimeout(500)
  const pos = await p.locator('#paths').evaluate((c) => {
    const r = c.getBoundingClientRect(),
      g = c.getContext('2d'),
      scale = c.width / r.width
    const row = g.getImageData(0, Math.round(18 * scale), c.width, 1).data
    let x = 0,
      brightness = 0
    for (let i = Math.round(65 * scale); i < c.width; i++) {
      const t = row[i * 4] + row[i * 4 + 1] + row[i * 4 + 2]
      if (t > brightness) {
        x = i
        brightness = t
      }
    }
    return { x: r.x + x / scale, y: r.y + 18 }
  })
  if (isPhone) await p.touchscreen.tap(pos.x, pos.y)
  else await p.mouse.click(pos.x, pos.y)
  await p.waitForSelector('dialog[open]')
  await p.keyboard.press('Escape')
  await p.click('#fees')
  assert.match(await p.innerText('dialog'), /0.5 sat\/vB/)
  await p.keyboard.press('Escape')
  await p.click('#display')
  assert(await p.locator('.film').count())
  const frame = () => p.locator('#paths').evaluate((c) => c.toDataURL().length)
  const a = await frame()
  await p.waitForTimeout(480)
  if (!isPhone) assert.notEqual(a, await frame())
  if (isPhone) await p.touchscreen.tap(130, 270)
  else await p.keyboard.press('Escape')
  assert.equal(await p.locator('.film').count(), 0)
  await past(p)
  await survey(p)
  await p.close()
  console.log(
    viewport,
    'star inspection, prices, fees, deduplication, cinema, both history series and map passed',
  )
}
async function crowded() {
  const p = await setup(desktop, false, true)
  await p.click('#receipt')
  assert.match(await p.innerText('dialog'), /9 more destinations/)
  await p.keyboard.press('Escape')
  for (const [width, height] of [
    [320, 568],
    [360, 760],
    [390, 844],
    [667, 375],
    [768, 680],
    [1024, 768],
    [1130, 800],
    [1366, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(130)
    const errors = await p.evaluate(() => {
      const sels = [
        '#receipt',
        'nav',
        '#activity',
        '#volume',
        '#status',
        '.tools',
        '.brand',
        '#paths',
        '#ranges',
        '#key',
        '#pool',
        '#fees',
      ]
      const items = sels
        .map((s) => ({ s, b: document.querySelector(s).getBoundingClientRect() }))
        .filter((v) => v.b.width)
      const failures = []
      for (const [i, { s, b }] of items.entries()) {
        if (b.x < 0 || b.right > innerWidth + 1 || b.y < 0 || b.bottom > innerHeight + 1)
          failures.push(s + ' overflow')
        for (const { s: key, b: a } of items.slice(i + 1))
          if (a.x < b.right - 1 && a.right > b.x + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1)
            failures.push(s + ' overlaps ' + key)
      }
      return failures
    })
    assert.deepEqual(errors, [], width + 'px ' + errors.join(', '))
  }
  await p.close()
  console.log('12 destinations and nine viewport sizes passed')
}
try {
  if (live) await real()
  else {
    await controlled(desktop, false)
    await controlled(phone, true)
    await crowded()
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
