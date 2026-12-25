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
  assert.equal(blocks.length, 171)
  assert.equal(blocks[0].hash, '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f')
  assert.equal(open().occurrences.size, 172)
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
  const all = blocks.map((_, i) => a.seek(i))
  for (let n = 0; n <= LAST; n++) {
    const h = (n * 71) % 171
    assert.deepEqual(b.seek(h), all[h])
  }
  for (const bad of [0.5, -1, 171, NaN]) assert.throws(() => b.seek(bad), /Outside/)
  assert.equal(a.atTime(0), -1)
  assert.equal(a.atTime(blocks[168].headerTime), 168)
  const irregular = structuredClone(blocks)
  irregular[169].headerTime = blocks[168].headerTime - 1
  const clock = new LocalArchive(irregular, manifest.hashes)
  assert.equal(clock.atTime(blocks[168].headerTime), 169)
})
