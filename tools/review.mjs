// A real browser against the production preview, using only loopback resources.
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { launch, url, ready, height, desktop, phone } from './browser.mjs'

const browser = await launch()
const issues = []
const measurements = { browser: browser.version() }
const listen = (page) => {
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) issues.push(m.text())
  })
  page.on('requestfailed', (r) => issues.push(r.url() + ' ' + r.failure()?.errorText))
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.url())
  })
  page.on('request', (r) => {
    if (!r.url().startsWith(url)) issues.push(r.url())
  })
}
const frames = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const samples = []
        let previous
        function next(t) {
          if (previous !== undefined) samples.push(t - previous)
          previous = t
          if (samples.length < 120) return requestAnimationFrame(next)
          samples.sort((a, b) => a - b)
          const fps = (1000 * samples.length) / samples.reduce((a, b) => a + b, 0)
          resolve({
            fps: +fps.toFixed(1),
            median: +samples[60].toFixed(2),
            p95: +samples[113].toFixed(2),
            width: document.querySelector('canvas').width,
          })
        }
        requestAnimationFrame(next)
      }),
  )
const geometry = (page) =>
  page.evaluate(() =>
    Object.fromEntries(
      ['source', 'loop', 'dest', 'panel'].map((id) => {
        const { x, y, width, height } = document.getElementById(id).getBoundingClientRect()
        return [id, { x, y, width, height }]
      }),
    ),
  )
const press = (p, key) => p.keyboard.press(key)
const click = (p, id) =>
  p
    .locator('[data-do="' + id + '"]')
    .first()
    .click()
const jump = async (p, n) => {
  await click(p, 'jump')
  await p.fill('#jumpHeight', String(n))
  await press(p, 'Enter')
  await height(p, n)
}
const waitForTurn = (p) => p.waitForTimeout(1950)
try {
  const p = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1 })
  listen(p)
  const received = []
  p.context().on('response', (response) => received.push(response))
  await p.goto(url)
  await ready(p)
  await p.waitForLoadState('networkidle')
  measurements.desktop = await p.evaluate(async () => {
    const c = document.getElementById('sky'),
      gl = c.getContext('webgl2')
    const marks = Object.fromEntries(
      performance.getEntriesByType('mark').map((e) => [e.name, Math.round(e.startTime)]),
    )
    return {
      renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      marks,
      load: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
      fonts: [...document.fonts].map((f) => [f.family, f.status]),
      storage: (await navigator.storage.estimate()).usage,
      cacheStorage: await caches.keys(),
    }
  })
  assert.equal(measurements.desktop.fonts.filter(([, s]) => s === 'loaded').length, 3)
  assert(!(await p.locator('#messages').isVisible()))
  measurements.bytes = (await Promise.all(received.map(async (r) => (await r.body()).length))).reduce(
    (a, b) => a + b,
    0,
  )
  measurements.requests = received.length
  measurements.earth = await frames(p)
  console.log('Cold page', measurements)
  const ss = () => p.locator('#sky').screenshot({ type: 'jpeg', quality: 65 })
  const before = await ss()
  await p.mouse.move(720, 400)
  await p.mouse.down()
  await p.mouse.move(532, 455, { steps: 12 })
  await p.mouse.up()
  const after = await ss()
  assert(!before.equals(after))
  await p.mouse.wheel(0, -480)
  await p.waitForTimeout(150)
  assert(!after.equals(await ss()))
  await click(p, 'reset')
  await click(p, 'layers')
  await click(p, 'layer-nodes')
  assert.equal(await p.locator('[data-do="layer-nodes"]').getAttribute('aria-checked'), 'false')
  await click(p, 'layer-nodes')
  await press(p, 'Escape')
  await click(p, 'cosmos')
  await p.waitForTimeout(675)
  await click(p, 'earth')
  await waitForTurn(p)
  assert.equal(await p.getAttribute('body', 'data-world'), 'earth')
  await height(p, 169)
  await click(p, 'cosmos')
  await waitForTurn(p)
  measurements.cosmos = await frames(p)
  console.log('Cosmos', measurements.cosmos)
  await click(p, 'stars')
  await press(p, 'ArrowDown')
  assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'star-0')
  await press(p, 'Enter')
  assert.match(await p.innerText('#panel'), /Genesis/)
  await click(p, 'earth')
  await waitForTurn(p)
  await click(p, 'shortcut')
  await waitForTurn(p)
  await height(p, 169)
  await p.waitForSelector('#source')
  assert.match(await p.innerText('#panel'), /Block 9 reward/)
  await press(p, 'ArrowRight')
  await height(p, 170)
  await p.waitForFunction(
    () => [...document.querySelectorAll('.comet')].filter((g) => g.style.display !== 'none').length === 2,
  )
  const head = p.locator('.comet').last()
  const position = await head.getAttribute('transform')
  await p.waitForTimeout(280)
  assert.notEqual(await head.getAttribute('transform'), position)
  await p.waitForTimeout(450)
  assert.match(await p.innerText('#panel'), /Separate mining reward/)
  assert.equal(await p.textContent('#dest'), '10 BTC sent')
  assert.equal(await p.textContent('#loop'), '40 BTC back')
  measurements.transfer = await frames(p)
  console.log('Transfer', measurements.transfer)
  await click(p, 'ledger')
  assert.equal(await p.locator('#panel section').count(), 2)
  await p.locator('#panel .entry').last().click()
  assert.match(await p.innerText('#panel'), /The first payment/)
  await press(p, 'f')
  await p.waitForTimeout(600)
  await press(p, 'h')
  assert(!(await p.locator('nav').isVisible()))
  await press(p, 'Escape')
  await height(p, 170)
  assert(await p.locator('#panel').isVisible())
  await press(p, 'ArrowLeft')
  await height(p, 169)
  assert.match(await p.innerText('#panel'), /50 BTC/)
  await click(p, 'earth')
  await waitForTurn(p)
  await height(p, 169)
  const slider = await p.locator('#seek').boundingBox()
  await p.mouse.move(slider.x + slider.width - 10, slider.y + 22)
  await p.mouse.down()
  await p.mouse.move(slider.x + slider.width * 0.5, slider.y + 22, { steps: 10 })
  assert(await p.locator('.preview').count())
  await p.mouse.up()
  await p.waitForFunction(
    () =>
      [499, 500].includes(Number(document.getElementById('height').textContent)) &&
      !document.body.classList.contains('preview'),
  )
  await jump(p, 0)
  await click(p, 'jump')
  await p.fill('#jumpUTC', '2009-01-12T03:30:24')
  await p.click('#utcForm button')
  await height(p, 169)
  await jump(p, 0)
  await p.context().setOffline(true)
  await p.selectOption('#speed', '25')
  await p.evaluate(() => {
    const label = document.getElementById('height')
    window.visits = [0]
    window.start = performance.now()
    window.observed = false
    new MutationObserver(() => {
      const n = Number(label.textContent)
      if (
        n > 170 &&
        n < 190 &&
        !document.getElementById('paymentNote').hidden &&
        !document.getElementById('orbit').hidden
      )
        window.observed = true
      if (n !== window.visits.at(-1)) window.visits.push(n)
    }).observe(label, { childList: true })
  })
  await press(p, 'Space')
  await p.waitForFunction(() => document.getElementById('height').textContent === '999', undefined, {
    timeout: 80000,
  })
  const visits = await p.evaluate(() => window.visits)
  assert.deepEqual(
    visits,
    Array.from({ length: 1000 }, (_, i) => i),
  )
  assert(await p.evaluate(() => window.observed))
  measurements.replaySeconds = await p.evaluate(
    () => +((performance.now() - window.start) / 1000).toFixed(2),
  )
  console.log('Offline playback', visits.length, measurements.replaySeconds, 's')
  await p.close()
  const m = await browser.newPage({
    viewport: phone,
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  listen(m)
  await m.goto(url + '#first-transfer')
  await height(m, 169)
  await m.waitForSelector('#source')
  const old = await geometry(m)
  await m.tap('#panel .action')
  await height(m, 170)
  await m.waitForTimeout(150)
  const g = await geometry(m)
  for (const tag of [g.source, g.loop, g.dest]) {
    assert(tag.x > 0 && tag.x + tag.width < 390 && tag.y > 60 && tag.y + tag.height < g.panel.y)
  }
  const restore = await m.locator('#panel .action').boundingBox()
  assert(restore.y + restore.height <= g.panel.y + g.panel.height)
  await press(m, 'ArrowLeft')
  await height(m, 169)
  assert.deepEqual((await geometry(m)).source, old.source)
  await m.tap('[data-do="display"]')
  await m.touchscreen.tap(190, 200)
  assert(await m.locator('nav').isVisible())
  const cdp = await m.context().newCDPSession(m)
  const touch = (type, dx) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: dx
        ? [
            { x: 195 - dx, y: 228, id: 1 },
            { x: 195 + dx, y: 228, id: 2 },
          ]
        : [],
    })
  await touch('touchStart', 30)
  await touch('touchMove', 45)
  await touch('touchMove', 55)
  await touch('touchEnd')
  await m.waitForTimeout(200)
  assert((await geometry(m)).source.x < old.source.x - 10)
  await m.tap('#earth')
  await m.tap('#layers')
  assert(await m.isDisabled('[data-do="layer-grain"]'))
  assert(await m.isDisabled('[data-do="layer-shimmer"]'))
  await m.close()
  const q = await browser.newPage({ viewport: desktop })
  listen(q)
  await q.goto(url)
  await q.waitForFunction(() => performance.getEntriesByName('earth-drawn').length)
  await q.mouse.click(740, 441)
  await ready(q)
  const interrupted = await q.evaluate(
    () =>
      performance.getEntriesByName('earth-settled')[0].startTime -
      performance.getEntriesByName('earth-drawn')[0].startTime,
  )
  assert(interrupted < 2000)
  await q.reload()
  await ready(q)
  const repeat = await q.evaluate(
    () =>
      performance.getEntriesByName('earth-settled')[0].startTime -
      performance.getEntriesByName('earth-drawn')[0].startTime,
  )
  assert(repeat < 100)
  console.log('Intro interruption / repeat', interrupted, repeat)
  assert.deepEqual(issues, [])
  mkdirSync('.work', { recursive: true })
  writeFileSync('.work/performance.json', JSON.stringify(measurements, null, 2))
  console.log('Passed desktop, touch, keyboard, interruption, reduced motion, display and offline checks.')
} finally {
  if (issues.length) console.error(issues)
  await browser.close()
}
