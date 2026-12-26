import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { windowFor, ticks } from '../src/data/range.ts'
import { parseLive } from '../src/data/live.ts'

test('the globe carries dated country totals, with no individual node data', () => {
  const data = JSON.parse(readFileSync('src/data/nodes.json'))
  assert(Number.isFinite(Date.parse(data.utc)))
  assert.equal(data.located + data.unknown, data.total)
  assert.equal(
    data.regions.reduce((s, r) => s + r.count, 0),
    data.located,
  )
  assert.equal(new Set(data.regions.map((r) => r.code)).size, data.regions.length)
  for (const item of data.regions) {
    assert.deepEqual(Object.keys(item).sort(), ['code', 'count', 'lat', 'lon', 'name'])
    assert(Math.abs(item.lat) <= 90 && Math.abs(item.lon) <= 180 && item.count > 0)
  }
})
test('a 15-year test clock allows coarse and fine seeks with a bounded number of ticks', () => {
  const t = Date.UTC(2009, 0, 1) / 1000
  const times = Array.from({ length: 15 * 365 * 144 }, (_, i) => t + 600 * i)
  const end = times.length - 1
  assert.deepEqual(windowFor(times, 169, 'archive'), [0, end])
  assert.deepEqual(windowFor(times, 169, 'day'), [144, 287])
  assert.deepEqual(windowFor(times, 169, 'month'), [0, 31 * 144 - 1])
  assert.deepEqual(windowFor(times, 0, 'detail'), [0, 24])
  assert.deepEqual(windowFor(times, end, 'detail'), [end - 24, end])
  assert.deepEqual(windowFor(times, 160, 'detail'), [148, 172])
  assert.deepEqual(windowFor([t, t + 86400, t + 86401, t], 1, 'day'), [1, 2])
  for (const width of [160, 320, 1120, 1920]) {
    const result = ticks(0, end, width)
    assert(result.values.length <= 1 + width / 8)
    assert(result.values.every((n) => Number.isInteger(n) && n <= end))
  }
})
test('live data rejects invalid values and detects a change to observed history', () => {
  const tip = {
    id: '1'.repeat(64),
    timestamp: 1600000000,
    tx_count: 400,
    height: 123,
    previousblockhash: '0'.repeat(64),
  }
  const sample = { txid: 'a'.repeat(64), value: 300, vsize: 123, fee: 15 }
  const original = parseLive([tip], [sample])
  assert(!original.revised)
  const next = { ...tip, id: '2'.repeat(64), height: 124, previousblockhash: tip.id }
  assert(!parseLive([next, tip], [sample], original).revised)
  assert(parseLive([{ ...tip, id: '3'.repeat(64) }], [], original).revised)
  assert(parseLive([{ ...tip, height: 120 }], [], original).revised)
  assert.throws(() => parseLive([], []))
  assert.throws(() => parseLive([tip], [{ ...sample, value: -1 }]))
  assert.throws(() => parseLive([tip], [{ ...sample, txid: 'bad' }]))
})
