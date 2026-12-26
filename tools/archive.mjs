// Bounded, pre-SegWit mainnet reader for heights 0..999 only. Reject larger encodings.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { earlyBlocks, digest, id, endpoint, alternate } from './blocks.mjs'
import { source } from './source.mjs'

function parse({ height, hash, bytes }) {
  let p = 0
  function take(n) {
    assert(p + n <= bytes.length)
    p += n
    return bytes.subarray(p - n, p)
  }
  const hashLE = () => Buffer.from(take(32)).reverse().toString('hex')
  const uint = () => take(4).readUInt32LE()
  function small() {
    const n = take(1)[0]
    assert(n < 253, 'Expected one-byte CompactSize')
    return n
  }
  const readList = (read) => Array.from({ length: small() }, (_, i) => read(i))
  assert.equal(uint(), 1)
  const prevHash = hashLE()
  const merkle = hashLE()
  const headerTime = uint()
  take(8)
  const transactions = readList((position) => {
    const start = p
    assert.equal(uint(), 1)
    const inputs = readList(() => {
      const txid = hashLE()
      const index = uint()
      take(small()) // No scriptSig or historical messages are redistributed.
      uint()
      return { txid, index }
    })
    const outputs = readList((index) => {
      const value = take(8).readBigUInt64LE().toString()
      return { index, value, script: take(small()).toString('hex') }
    })
    uint()
    const txid = id(bytes.subarray(start, p))
    const coinbase =
      inputs.length === 1 && inputs[0].txid === '0'.repeat(64) && inputs[0].index === 0xffffffff
    assert.equal(coinbase, position === 0)
    return { txid, position, coinbase, inputs: coinbase ? [] : inputs, outputs }
  })
  assert.equal(p, bytes.length)
  assert(transactions.length > 0)
  let layer = transactions.map((tx) => tx.txid)
  while (layer.length > 1) {
    const parents = []
    for (let i = 0; i < layer.length; i += 2) {
      const pair = [layer[i], layer[i + 1] ?? layer[i]]
      parents.push(id(Buffer.concat(pair.map((hash) => Buffer.from(hash, 'hex').reverse()))))
    }
    layer = parents
  }
  assert.equal(layer[0], merkle)
  return { height, hash, prevHash, headerTime, transactions }
}

const blocks = []
for await (const record of earlyBlocks()) blocks.unshift(parse(record))
const independent = 'https://blockchain.info/rawblock/'
const anchors = [0, 9, 169, 170, 546, 999]
for (const h of anchors) {
  const b = blocks[h]
  const data = await source(independent + b.hash, 'check-' + h + '.json', 32000, 1200)
  const other = JSON.parse(data)
  assert.equal(other.height, h)
  assert.equal(other.hash, b.hash)
  assert.equal(other.time, b.headerTime)
  assert.deepEqual(
    other.tx.map((t) => [t.hash, t.out.map((o) => [String(o.value), o.script])]),
    b.transactions.map((t) => [t.txid, t.outputs.map((o) => [o.value, o.script])]),
  )
  console.log('Cross-checked', h)
}
const pack = JSON.stringify(blocks) + '\n'
const time = (h) => statSync('.work/raw/' + h + '.dat').mtime
const manifest = {
  schema: 1,
  network: 'mainnet',
  ranges: [[0, 999]],
  source: endpoint + '{hash}/raw',
  additionalSource: { url: alternate + '{hash}/raw', ranges: [[171, 305]] },
  crossCheck: { url: independent + '{hash}', heights: anchors },
  retrievalUTC: { first: time(170), last: time(171) },
  rights:
    'Public Bitcoin ledger facts. Derived numeric fields, identifiers and locking scripts only. No copyright claimed in chain data.',
  file: 'early.json',
  sha256: digest(pack).toString('hex'),
  hashes: blocks.map((b) => b.hash),
}
mkdirSync('public/data', { recursive: true })
writeFileSync('public/data/' + manifest.file, pack)
writeFileSync('public/data/manifest.json', JSON.stringify(manifest, null, 2) + '\n')
console.log(blocks.length, 'blocks;', pack.length, 'bytes;', manifest.sha256)
