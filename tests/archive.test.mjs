import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { BTC, LAST, LocalArchive, parsePack } from '../src/data/archive.ts'

const manifest = JSON.parse(readFileSync('public/data/manifest.json'))
const data = readFileSync('public/data/early.json')
const blocks = parsePack(data.toString())
const open = () => new LocalArchive(blocks, manifest.hashes)
test('mainnet checksum, ordered headers and parent links', () => {
  assert.equal(manifest.network, 'mainnet')
  assert.equal(createHash('sha256').update(data).digest('hex'), manifest.sha256)
  assert.equal(blocks.length, LAST + 1)
  assert.equal(blocks[0].hash, '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f')
  assert.equal(
    open().occurrences.size,
    blocks.reduce((n, b) => n + b.transactions.length, 0),
  )
  const copy = structuredClone(blocks)
  copy[54].prevHash = '0'.repeat(64)
  assert.throws(() => new LocalArchive(copy, manifest.hashes), /Stale parent/)
})
test('entire replay, maturity and non-spendable genesis', () => {
  const a = open()
  for (let h = 0; h <= LAST; h++) {
    const f = a.seek(h)
    assert.equal(f.block.height, h)
    assert.equal(f.changes[0].created[0].value, 50n * BTC)
    assert.equal(f.circulating, BigInt(h) * 50n * BTC)
    assert.equal(f.stars[0].total, 0n)
    if (h < LAST) assert.equal(f.mature, BigInt(Math.max(0, h - 100)) * 50n * BTC)
  }
})
test('20 exact undo cycles including the return to the same locking script', () => {
  const a = open()
  const b = open()
  b.seek(0)
  const expected = b.seek(169)
  const old = expected.stars.find((s) => s.first === 9)
  assert.equal(old.total, 50n * BTC)
  assert.equal(old.immature, 0n)
  for (let i = 0; i < 20; i++) {
    assert.deepEqual(a.seek(169), expected)
    const f = a.seek(170)
    const [reward, payment] = f.changes
    assert.equal(reward.tx.coinbase, true)
    assert.equal(reward.created[0].value, 50n * BTC)
    assert.equal(payment.tx.coinbase, false)
    assert.equal(payment.fee, 0n)
    assert.deepEqual(payment.spent, old.coins)
    assert.deepEqual(
      payment.created.map((c) => c.value),
      [10n * BTC, 40n * BTC],
    )
    assert.equal(payment.created[1].script, old.script)
    assert.deepEqual(f.stars.find((s) => s.script === old.script).coins, [payment.created[1]])
    assert.deepEqual(f.stars.find((s) => s.script === payment.created[0].script).coins, [
      payment.created[0],
    ])
    assert.deepEqual(a.seek(169), expected)
  }
})
test('checkpoint seeks, range checks and nonmonotonic header dates', () => {
  const a = open(),
    b = open()
  const all = blocks.map((_, i) => {
    const f = a.seek(i)
    return [f.mature, f.circulating, f.stars.map((s) => s.total).join()]
  })
  for (let n = 0; n <= LAST; n++) {
    const h = (n * 71) % (LAST + 1)
    const f = b.seek(h)
    assert.deepEqual([f.mature, f.circulating, f.stars.map((s) => s.total).join()], all[h])
  }
  for (const bad of [0.5, -1, LAST + 1, NaN]) assert.throws(() => b.seek(bad), /Outside/)
  assert.equal(a.atTime(0), -1)
  assert.equal(a.atTime(blocks[168].headerTime), 168)
  const irregular = structuredClone(blocks)
  irregular[169].headerTime = blocks[168].headerTime - 1
  const clock = new LocalArchive(irregular, manifest.hashes)
  assert.equal(clock.atTime(blocks[168].headerTime), 169)
})
test('reverse payment blocks, compare totals and search for a destination', () => {
  const archive = open()
  const other = open()
  for (const h of new Set(archive.payments.map((p) => p.height))) {
    const f = archive.seek(h)
    const stats = archive.totals[h]
    assert.deepEqual(stats, {
      circulating: f.circulating,
      stars: f.stars.length,
      payments: f.payments.length,
    })
    assert.equal(archive.lookup(f.block.hash), h)
    assert.equal(archive.lookup(f.block.transactions[1].txid.toUpperCase()), h)
    assert.deepEqual(archive.seek(h - 1), other.seek(h - 1))
  }
  assert.equal(archive.lookup(' 00169 '), 169)
  assert.equal(archive.lookup('1000'), -1)
  assert.equal(archive.lookup(''), -1)
  assert.equal(archive.lookup(blocks[170].transactions[1].outputs[1].script), 9)
  const multi = archive.seek(546)
  assert.equal(multi.changes.length, 4)
  assert.deepEqual(
    multi.changes.slice(1).map((c) => [c.spent.length, c.created.length]),
    [
      [2, 2],
      [2, 2],
      [2, 2],
    ],
  )
})

test('balance, creation, transaction, dormancy and neighbor filters leave positions untouched', async () => {
  const { defaults, matching } = await import('../src/data/filters.ts')
  const a = open()
  const f = a.seek(170)
  const old = f.stars.find((s) => s.first === 9)
  const recipient = f.stars.find((s) => s.script === f.changes[1].created[0].script)
  const before = structuredClone(f.stars.map((s) => s.point))
  const matches = (options) => matching(f, { ...defaults(), ...options }, old.script)
  for (const min of [1, 10, 40]) assert(matches({ min })(old))
  assert(!matches({ min: 50 })(old))
  assert(!matches({ min: 25 })(recipient))
  assert(matches({ payment: 50 })(recipient))
  assert(!matches({ payment: 100 })(recipient))
  assert(!matches({ active: true })(f.stars[0]))
  assert(!matches({ dormant: 1 })(old))
  assert(matches({ dormant: 1 })(f.stars[1]))
  assert.deepEqual(f.stars.filter(matches({ depth: 1 })), [old, recipient])
  assert.equal(f.stars.filter(matches({ from: 170 })).length, 2)
  assert.equal(f.stars.filter(matches({ through: 0 })).length, 1)
  assert.deepEqual(
    f.stars.map((s) => s.point),
    before,
  )
})
