import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quote } from '../src/live/price.ts'
import { period, retention, WindowStats, decode } from '../src/live/transfers.ts'
import { clusters, liveTotals } from '../tools/survey.mjs'
import { samples } from '../tools/history.mjs'
const now = Date.UTC(2025, 11, 25)
test('ignore stale or unrelated market trades', () => {
  const t = {
    type: 'ticker',
    product_id: 'BTC-USD',
    time: new Date(now).toISOString(),
    price: '150',
    open_24h: '100',
  }
  assert.deepEqual(quote(t, now), { usd: 150, change: 50, at: now })
  for (const bad of [{ price: 'Infinity' }, { product_id: 'ETH-USD' }, { time: 'yesterday' }])
    assert.equal(quote({ ...t, ...bad }, now), undefined)
  assert.equal(quote(t, now + 100000), undefined)
})
test('enrich a single arrival with its fee rate without double counting across windows', () => {
  const out = (value, scriptpubkey) => ({ value, scriptpubkey })
  const tx = {
    txid: '1'.repeat(64),
    vsize: 150,
    vin: [{ prevout: out(1000, 'ab') }],
    vout: [out(700, 'cd')],
  }
  const packet = {
    'mempool-transactions': { added: [tx] },
    mempoolInfo: { size: 80 },
    fees: { fastestFee: 3 },
    blocks: [{ height: 116 }, { height: 123, timestamp: 1234567890 }, { height: 122 }],
    'mempool-blocks': [{ nTx: 52 }],
  }
  const d = decode('mempool', JSON.stringify(packet), now)
  assert.deepEqual([d.waiting, d.projected, d.height, d.estimates[0]], [80, 52, 123, 3])
  assert.equal(d.blockTime, 1234567890)
  const win = new WindowStats()
  win.record({ ...d.rows[0], rate: undefined })
  assert.equal(win.record(d.rows[0]), false)
  assert.equal(win.stats(now + period).count, 0)
  assert.equal(win.stats(now + period, retention).rows[0].rate, 2)
  assert.equal(win.stats(now + retention, retention).count, 0)
})
test('coarse samples and complete country totals remain independent', () => {
  const s = liveTotals(
    {
      live_total_nodes: 55,
      live_country_totals_complete: true,
      live_top_countries: [{ code: 'US', name: 'United States', nodes: 25 }],
    },
    now,
  )
  assert.equal(s.mapped, 25)
  const raw = { country: 'US', city: 'Example', lat: 41.874, lon: -73.11, address: 'ignored' }
  const result = clusters({ nodes: [raw, raw, raw, raw, { ...raw, lon: -91 }] }, now)
  assert.deepEqual(result.places, [{ country: 'US', count: 4, name: 'Example', lat: 42, lon: -73 }])
  assert.throws(() => liveTotals({}, now))
})
test('sort queue samples by time and omit incomplete days without losing genesis or inventing prices', () => {
  assert.deepEqual(
    samples(
      [
        { added: 15, count: 1.1 },
        { added: 10, count: 0 },
      ],
      false,
      now,
    ),
    [
      { at: 10000, count: 0 },
      { at: 15000, count: 1 },
    ],
  )
  const data = [
    { time: '2009-01-03', TxCnt: '0', PriceUSD: null },
    { time: '2025-12-24', TxCnt: '4', PriceUSD: '5' },
    { time: '2025-12-25', TxCnt: '42' },
  ]
  const d = samples({ data }, true, now)
  assert.equal(d.length, 2)
  assert.equal(d[0].price, undefined)
  assert.equal(d[1].price, 5)
})
test('history zoom preserves the selected day and restores the entire range', async () => {
  const { History } = await import('../src/live/history.ts')
  const h = new History()
  h.range = 'All'
  h.full = h.rows = Array.from({ length: 50 }, (_, i) => ({ at: (i + 1) * 86400000, count: i }))
  h.seek(0.4)
  const selected = h.point
  h.zoom(0.4)
  assert.equal(h.rows.length, 20)
  assert.equal(h.point, selected)
  h.goTo(86400000)
  assert.equal(h.rows.length, 50)
  assert.equal(h.point.count, 0)
  h.zoom(0.01)
  assert.equal(h.rows.length, 7)
  h.zoom(Infinity)
  assert.equal(h.rows.length, 50)
  assert.equal(h.peak, 49)
})
