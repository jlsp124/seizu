// Fault injection is intentionally separate from the error-free review run.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { launch, url, height, desktop, ready } from './browser.mjs'
mkdirSync('.work', { recursive: true })
const b = await launch()
try {
  const p = await b.newPage({ viewport: desktop, reducedMotion: 'reduce' })
  p.setDefaultTimeout(8000)
  await p.route('**/data/early.json', (route) => route.fulfill({ status: 404, body: '' }), { times: 1 })
  await p.goto(url)
  await p.waitForSelector('#messages button')
  assert.match(await p.innerText('#messages'), /Cannot read/)
  assert(await p.isDisabled('#play'))
  await p.click('[data-do="retry"]')
  await ready(p)
  assert(!(await p.locator('#messages').isVisible()))
  console.log('Recovered after missing pack')
  await p.goto(url + '#first-transfer')
  await p.waitForSelector('#source')
  await p.keyboard.press('ArrowRight')
  await height(p, 170)
  await p.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    window.recovery = gl.getExtension('WEBGL_lose_context')
    window.recovery.loseContext()
  })
  await p.waitForSelector('body.fallback #panel')
  assert.match(await p.innerText('#panel'), /Ledger/)
  await p.keyboard.press('ArrowLeft')
  await height(p, 169)
  await p.waitForTimeout(400)
  await p.evaluate(() => window.recovery.restoreContext())
  await p.waitForSelector('body:not(.fallback) #sky')
  await p.waitForSelector('#source')
  await p.close()
  console.log('Ledger usable during loss and WebGL restored')
  const fallback = await b.newPage({ viewport: desktop })
  await fallback.addInitScript(() => {
    const create = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name.startsWith('webgl') ? null : create.call(this, name, ...args)
    }
  })
  await fallback.goto(url)
  await height(fallback, 169)
  assert.match(await fallback.innerText('#panel'), /Ledger/)
  await fallback.keyboard.press('ArrowRight')
  await height(fallback, 170)
  await fallback.waitForLoadState('networkidle')
  await fallback.screenshot({ path: '.work/fallback.jpg', quality: 93 })
  assert.match(await fallback.innerText('#panel'), /10 BTC/)
  console.log('Static fallback available without WebGL')
} finally {
  await b.close()
}
