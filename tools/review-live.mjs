// No recordings or transaction payloads leave the browser. Test data is injected
// here only. --live runs separately against the public feeds on loopback.
import { launch, desktop, phone, url } from './browser.mjs'
import assert from 'node:assert/strict'
const live = process.argv.includes('--live')
const browser = await launch()
const issues = []
const sources = new Set()
const listen = (p) => {
  p.setDefaultTimeout(14000)
  p.on('pageerror', (e) => issues.push(e.message))
  p.on('request', (req) => {
    if (req.url().includes('/data/')) issues.push('Unexpected archive request')
  })
  p.on('websocket', (ws) => sources.add(new URL(ws.url()).hostname))
}
const idle = (p) =>
  p.waitForFunction(
    () => document.querySelector('#receipt .note') && document.body.classList.contains('online'),
  )
async function summary(p) {
  const storage = await p.evaluate(async () => [
    localStorage.length,
    sessionStorage.length,
    (await indexedDB.databases()).length,
    (await caches.keys()).length,
  ])
  assert.deepEqual(storage, [0, 0, 0, 0])
  assert.doesNotMatch(
    await p.innerText('body'),
    /mainnet|first transfer|reference imagery|scripts|replay|2009/i,
  )
}
async function survey(p) {
  await p.click('#nodes')
  await p.waitForFunction(() => document.getElementById('survey').textContent.includes('UTC'))
  await p.waitForTimeout(1320)
  await p.click('#countries')
  await p.locator('.country[data-code=US]').click()
  assert.match(await p.innerText('#survey'), /United States/)
  await p.click('#home')
  await p.click('#flow')
}
async function real() {
  const p = await browser.newPage({ viewport: desktop })
  listen(p)
  await p.goto(url)
  await idle(p)
  await p.waitForSelector('#receipt:visible')
  await p.waitForFunction(
    () => Number(document.getElementById('count').textContent.replaceAll(',', '')) > 2,
  )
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
  await p.click('#activity')
  await p.waitForFunction(
    () => parseInt(document.getElementById('matched').textContent) > 0,
    {},
    { timeout: 22000 },
  )
  console.log('Live (240 frames)', marks, 'matched', await p.innerText('#matched'))
  assert(sources.has('ws.blockchain.info') && sources.has('mempool.space'))
  await p.keyboard.press('Escape')
  await survey(p)
  await idle(p)
  await p.context().setOffline(true)
  await p.waitForFunction(() => document.getElementById('health').textContent === 'Offline')
  assert.match(await p.innerText('#time'), /Last seen/)
  assert(!(await p.isVisible('#receipt')))
  await p.context().setOffline(false)
  await idle(p)
  await p.waitForFunction(() => document.getElementById('count').textContent !== '—')
  await summary(p)
  console.log('Both live streams, node survey, offline state and recovery passed')
  await p.close()
}
async function crowded() {
  const p = await browser.newPage({ reducedMotion: 'reduce' })
  listen(p)
  await p.route('**/api/blocks/tip/height', (r) =>
    r.fulfill({ body: '800000', headers: { 'access-control-allow-origin': '*' } }),
  )
  await p.routeWebSocket(/wss:.*/, (socket) =>
    socket.onMessage(() => {
      if (!socket.url().includes('mempool')) return
      const tx = {
        txid: 'f'.repeat(64),
        firstSeen: Math.floor(Date.now() / 1000),
        vin: [{ prevout: { scriptpubkey: '00', value: 1000000000000 } }],
        vout: Array.from({ length: 12 }, (_, i) => ({
          scriptpubkey: String(10 + i),
          value: 12345678912 + i,
        })),
      }
      socket.send(JSON.stringify({ 'mempool-transactions': { added: [tx] } }))
    }),
  )
  await p.goto(url)
  await idle(p)
  assert.equal(await p.locator('.feature .spark:not(.blue)').count(), 4)
  await p.click('#status')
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
    await p.waitForTimeout(160)
    const collisions = await p.evaluate(() => {
      const ids = [
        '.captions text',
        '#receipt',
        'nav',
        '#activity',
        '#volume',
        '#status',
        '.tools',
        '.brand',
        '.feature .spark circle[r="4.8"]',
      ]
      const els = ids
        .flatMap((k) =>
          Array.from(document.querySelectorAll(k), (node) => ({ k, b: node.getBoundingClientRect() })),
        )
        .filter((e) => e.b.width > 0)
      const errors = []
      for (const [i, { k, b }] of els.entries()) {
        if (b.x < 0 || b.right > innerWidth || b.y < 0 || b.bottom > innerHeight)
          errors.push(k + ' overflow')
        for (const { b: a, k: s } of els.slice(i + 1))
          if (a.x < b.right && a.right > b.x && a.top < b.bottom && a.bottom > b.y)
            errors.push(k + ' overlaps ' + s)
      }
      return errors
    })
    assert.deepEqual(collisions, [], String(width) + 'px')
  }
  await p.close()
  console.log('Passed twelve destinations and nine viewport sizes')
}
async function controlled(viewport, isPhone) {
  const p = await browser.newPage({
    viewport,
    isMobile: isPhone,
    hasTouch: isPhone,
    reducedMotion: isPhone ? 'reduce' : 'no-preference',
  })
  listen(p)
  await p.route('**/api/blocks/tip/height', (route) =>
    route.fulfill({ body: '800000', headers: { 'Access-Control-Allow-Origin': '*' } }),
  )
  await p.route('**/api/node-survey', (route) =>
    route.fulfill({
      json: {
        at: Date.now(),
        total: 10,
        mapped: 6,
        unknown: 4,
        unplaced: 0,
        regions: [{ name: 'United States', code: 'US', count: 6, lat: 39, lon: -97 }],
      },
    }),
  )
  const id = 'f'.repeat(64)
  const time = Math.floor(Date.now() / 1000)
  const payload = {
    txid: id,
    firstSeen: time,
    vin: [{ prevout: { scriptpubkey: 'aa', value: 5000000000 } }],
    vout: [
      { scriptpubkey: 'bb', value: 1000000000 },
      { scriptpubkey: 'aa', value: 4000000000 },
    ],
  }
  await p.routeWebSocket(/wss:.*/, (socket) => {
    const mp = socket.url().includes('mempool')
    socket.onMessage(() => {
      socket.send(
        JSON.stringify(
          mp
            ? { 'mempool-transactions': { added: [payload] } }
            : {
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
              },
        ),
      )
    })
  })
  await p.goto(url)
  await idle(p)
  await p.waitForFunction(
    () =>
      document.querySelector('#clock-mempool').textContent.includes('UTC') &&
      document.querySelector('#clock-blockchain').textContent.includes('UTC'),
  )
  assert.equal(await p.textContent('#count'), '1')
  assert.equal(await p.textContent('#amount'), '10')
  assert.equal(await p.locator('.feature .spark:not(.blue)').count(), 1)
  assert.doesNotMatch(await p.innerText('body'), /40 BTC|50 BTC/)
  if (!isPhone) {
    await p.waitForTimeout(500)
    const tip = () => p.locator('.feature .tip').evaluate((e) => getComputedStyle(e).strokeDashoffset)
    const a = await tip()
    await p.waitForTimeout(300)
    assert.notEqual(a, await tip())
  } else assert.equal(await p.locator('.feature .tip').evaluate((e) => getComputedStyle(e).display), 'none')
  await summary(p)
  const boxes = await p
    .locator('.captions text,#receipt,nav,#activity,#volume')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
  assert(
    boxes.every(
      (b) => b.left >= 0 && b.right <= viewport.width + 1 && b.top >= 0 && b.bottom <= viewport.height,
    ),
  )
  await p.click('#receipt')
  assert.match(await p.innerText('dialog'), /10 BTC/)
  assert.match(await p.innerText('dialog'), /40 BTC/)
  await p.keyboard.press('Escape')
  await p.click('#display')
  assert(await p.locator('.clean').count())
  if (isPhone) await p.touchscreen.tap(130, 190)
  else await p.keyboard.press('Escape')
  assert.equal(await p.locator('.clean').count(), 0)
  await survey(p)
  await p.close()
  console.log(
    'Passed',
    viewport,
    'single branch, deduplication, animation, clean display, nodes, storage and bounds',
  )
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
