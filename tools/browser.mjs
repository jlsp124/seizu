import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

export const url = 'http://127.0.0.1:7170/'
export const desktop = { width: 1440, height: 900 }
export const phone = { width: 390, height: 844 }
export const launch = () =>
  chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    args: ['--disable-background-networking'],
  })
export const ready = async (page) => {
  await page.waitForFunction(
    () =>
      performance.getEntriesByName('earth-settled').length &&
      document.querySelector('#height')?.textContent === '169',
  )
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}
export const height = (page, n) =>
  page.waitForFunction(
    (h) =>
      document.querySelector('#height')?.textContent === String(h) &&
      !document.body.classList.contains('preview'),
    n,
  )
export const shoot = async (page, name) => {
  mkdirSync('docs/review', { recursive: true })
  await page.screenshot({ path: 'docs/review/' + name + '.jpg', quality: 95, type: 'jpeg' })
}
