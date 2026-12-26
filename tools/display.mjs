// Bound the duration. Simulate a slow animation driver and loss of page visibility.
import assert from 'node:assert/strict'
import { launch, url, ready, desktop, height } from './browser.mjs'
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: desktop })
  const failures = []
  page.on('pageerror', (err) => failures.push(err.message))
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    const pending = new Map()
    let id = 0
    window.slow = true
    window.requestAnimationFrame = (fn) => {
      const key = ++id
      const start = () => pending.set(key, () => cancel(n))
      const submit = () => {
        n = frame((t) => {
          pending.delete(key)
          fn(t)
        })
        start()
      }
      let n
      if (!window.slow) submit()
      else {
        const timer = setTimeout(submit, 35)
        pending.set(key, () => clearTimeout(timer))
      }
      return key
    }
    window.cancelAnimationFrame = (key) => {
      pending.get(key)?.()
      pending.delete(key)
    }
  })
  await page.goto(url)
  await ready(page)
  await page.waitForFunction(() => document.querySelector('canvas').width < innerWidth)
  console.log(
    'Slow frame simulation reduced width to',
    await page.locator('canvas').evaluate((c) => c.width),
  )
  await page.evaluate(() => (window.slow = false))
  await page.selectOption('#speed', '25')
  await page.click('#play')
  await page.waitForSelector('#orbit:visible')
  await page.waitForSelector('#paymentNote:visible')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(150)
  const h = await page.textContent('#height')
  await page.waitForTimeout(1200)
  assert.equal(await page.textContent('#height'), h)
  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForFunction((h) => document.getElementById('height').textContent !== h, h)
  await page.click('#play')
  console.log('Hidden-tab playback paused at', h, 'and resumed')
  await page.click('#cosmos')
  await page.click('[data-do=jump]')
  await page.click('[data-do=seek-999]')
  await height(page, 999)
  await page.click('#layers')
  await page.click('[data-do=layer-drift]')
  await page.keyboard.press('Escape')
  await page.keyboard.press('h')
  await page.waitForTimeout(3200)
  const cdp = await page.context().newCDPSession(page)
  async function heap() {
    await cdp.send('HeapProfiler.collectGarbage')
    return (await cdp.send('Runtime.getHeapUsage')).usedSize
  }
  const before = await heap()
  await page.waitForTimeout(60000)
  const after = await heap()
  console.log('60s at 999, drift on, main JS heap after collection (bytes)', before, after)
  assert(after - before < 5000000)
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
