import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { source } from './source.mjs'

export const digest = (bytes) => createHash('sha256').update(bytes).digest()
export const id = (bytes) => digest(digest(bytes)).reverse().toString('hex')
export const endpoint = 'https://blockstream.info/api/block/'
export const alternate = 'https://mempool.space/api/block/'
export const last = '0000000008e647742775a230787d66fdf92c46a48c896bfbc85cdc8acc67e87d'
export const genesis = '000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f'

export async function* earlyBlocks() {
  let hash = last
  for (let i = 999; i >= 0; i--) {
    const base = i >= 171 && i <= 305 ? alternate : endpoint
    const bytes = await source(base + hash + '/raw', i + '.dat', 32000, 1500)
    assert.equal(id(bytes.subarray(0, 80)), hash)
    if (i % 10 === 0) console.log('Verified header', i)
    if (i === 0) assert.equal(hash, genesis)
    yield { height: i, hash, bytes }
    hash = Buffer.from(bytes.subarray(4, 36)).reverse().toString('hex')
  }
  assert.equal(hash, '0'.repeat(64))
}
