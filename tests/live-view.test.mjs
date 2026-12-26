import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decode, WindowStats, btc, period } from '../src/live/transfers.ts'
import { summarize } from '../tools/survey.mjs'

const id = 'b'.repeat(64)
const now = 1700000000000
const m = (scriptpubkey, value) => ({ scriptpubkey, value })
const out = (script, value) => ({ script, value })
function mp(outputs, inputs = [m('aa', 5000000000)]) {
  const tx = { txid: id, firstSeen: now / 1000, vin: inputs.map((prevout) => ({ prevout })), vout: outputs }
  return decode('mempool', JSON.stringify({ 'mempool-transactions': { added: [tx] } }), now).rows[0]
}
function bc() {
  return decode(
    'blockchain',
    JSON.stringify({
      op: 'utx',
      x: {
        hash: id,
        time: now / 1000 + 1,
        inputs: [{ prev_out: out('aa', 5000000000) }],
        out: [out('bb', 1000000000), out('aa', 4000000000)],
      },
    }),
    now + 1500,
  ).rows[0]
}
test('only the 10 BTC leaving the input destination gets a branch', () => {
  const row = mp([m('bb', 1000000000), m('aa', 4000000000)])
  assert.equal(btc(row.value), '10')
  assert.equal(btc(row.returned), '40')
  assert.deepEqual(row.outputs, [{ amount: 1000000000n, count: 1 }])
  assert.deepEqual(bc().outputs, row.outputs)
})
test('merge reports across the two clocks, deduplicate and expire', () => {
  const stats = new WindowStats()
  const tx = mp([m('bb', 1000000000), m('aa', 4000000000)])
  assert(stats.record(tx))
  assert(!stats.record(bc()))
  assert.equal(stats.stats(now + 2000).matched, 1)
  assert.equal(stats.stats(now + 2000).total, 1000000000n)
  assert.deepEqual(tx.stamps, { blockchain: now + 1000, mempool: now })
  assert.equal(stats.stats(now + period).total, 0n)
  assert(!stats.record({ ...tx, received: now + period + 1 }))
  stats.clear()
  assert(stats.record(bc()))
})
test('multiple inputs, direct return, grouped amounts, fee and data outputs', () => {
  const tx = mp(
    [m('aa', 45), m('bb', 5), m('bb', 1), m('01', 10), m('02', 5), m('03', 15), m('04', 10), m('6a', 5)],
    [m('aa', 75), m('ab', 25)],
  )
  assert.equal(tx.value, 46n)
  assert.equal(tx.fee, 4n)
  assert.equal(tx.destinations, 5)
  assert.equal(tx.outputs.length, 4)
  assert.equal(tx.outputs.at(-1).count, 2)
  assert.equal(
    tx.outputs.reduce((n, r) => n + r.amount, 0n),
    tx.value,
  )
  assert.equal(btc(tx.fee), '0.00000004')
  assert.equal(mp([m('aa', 30)]).outputs.length, 0)
})
test('malformed messages and invalid amounts are ignored', () => {
  for (const bad of [1.5, -1, Number.MAX_SAFE_INTEGER, '444', 5000000001])
    assert.equal(mp([m('bc', bad)]), undefined)
  for (const raw of ['{', '{}', 'null', '{"op":"utx"}'])
    assert.deepEqual(decode('blockchain', raw, now).rows, [])
})
test('survey exposes aggregate label positions only and records its own date', () => {
  const s = summarize({
    snapshot: now / 1000,
    total_nodes: 12,
    snapshot_metadata: { complete: true },
    countries: [{ code: 'US', nodes: 4, name: 'United States', extra: 'ignored' }],
  })
  assert.equal(s.unknown, 8)
  assert.equal(s.at, now)
  assert.deepEqual(Object.keys(s.regions[0]).sort(), ['code', 'count', 'lat', 'lon', 'name'])
  assert.throws(() => summarize({}))
})
