import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { source } from './source.mjs'

export const digest = (bytes) => createHash('sha256').update(bytes).digest()
export const id = (bytes) => digest(digest(bytes)).reverse().toString('hex')
export const endpoint = 'https://blockstream.info/api/block/'
export const last = '00000000d1145790a8694403d4063f323d499e655c83426834d4ce2f8dd4a2ee'
export const genesis = '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f'

export async function* earlyBlocks() {
  let hash = last
  for (let i = 170; i >= 0; i--) {
    const bytes = await source(endpoint + hash + '/raw', i + '.dat', 1024, 1100)
    assert.equal(id(bytes.subarray(0, 80)), hash)
    if (i % 10 === 0) console.log('Verified header', i)
    if (i === 0) assert.equal(hash, genesis)
    yield { height: i, hash, bytes }
    hash = Buffer.from(bytes.subarray(4, 36)).reverse().toString('hex')
  }
  assert.equal(hash, '0'.repeat(64))
}
