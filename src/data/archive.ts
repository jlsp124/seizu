import { place, type Point } from './layout.ts'

export const LAST = 999
export const BTC = 100_000_000n
export type Ref = { txid: string; index: number }
export type Output = { script: string; index: number; value: bigint }
export type Tx = { position: number; txid: string; coinbase: boolean; inputs: Ref[]; outputs: Output[] }
export type Block = {
  height: number
  hash: string
  prevHash: string
  headerTime: number
  transactions: Tx[]
}
export type Coin = Ref & Output & { height: number; coinbase: boolean }
export type Change = { tx: Tx; spent: Coin[]; created: Coin[]; fee: bigint | null }
type Entry = { height: number; position: number; txid: string }
type Origin = { script: string; point: Point; history: Entry[] }
export type Star = Origin & { first: number; last: number; total: bigint; immature: bigint; coins: Coin[] }
export type Totals = { circulating: bigint; stars: number; payments: number }
export type Payment = { height: number; change: Change }
export type Frame = {
  payments: Payment[]
  block: Block
  stars: Star[]
  changes: Change[]
  circulating: bigint
  mature: bigint
}

const key = ({ txid, index }: Ref) => txid + ':' + index
const sum = (items: Output[]) => items.reduce((a, o) => a + o.value, 0n)
const hex = /^[a-f0-9]{64}$/
function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error(detail)
}
export function parsePack(text: string): Block[] {
  return JSON.parse(text, (k, v) => {
    if (k !== 'value') return v
    check(typeof v === 'string' && /^\d+$/.test(v), 'Invalid satoshi value')
    return BigInt(v)
  })
}

export class LocalArchive {
  readonly blocks: Block[]
  readonly scripts = new Map<string, Origin>()
  readonly occurrences = new Map<string, Tx>()
  readonly payments: Payment[] = []
  readonly totals: Totals[] = []
  private searchIndex = new Map<string, number>()
  private checkpoints = new Map<number, Map<string, Coin>>()
  private undo = new Map<number, Change[]>()
  private utxo = new Map<string, Coin>()
  private cursor = -1

  constructor(blocks: Block[], hashes: string[]) {
    check(blocks.length === LAST + 1 && hashes.length === blocks.length, 'Incomplete archive')
    this.blocks = blocks
    const points: Point[] = []
    const branches = new Map<Point, number>()
    let circulating = 0n
    for (const [i, block] of blocks.entries()) {
      const { hash, height, prevHash, transactions } = block
      check(i === height && hash === hashes[i] && hex.test(hash), 'Invalid block ' + i)
      check(prevHash === (blocks[i - 1]?.hash ?? '0'.repeat(64)), 'Stale parent at ' + i)
      check(transactions.length > 0, 'Missing coinbase')
      for (const [j, tx] of transactions.entries()) {
        check(hex.test(tx.txid) && tx.position === j && tx.coinbase === (j === 0), 'Invalid order')
        this.occurrences.set(hash + ':' + j, tx)
        this.searchIndex.set(hash, height)
        if (!this.searchIndex.has(tx.txid)) this.searchIndex.set(tx.txid, height)
        for (const out of tx.outputs)
          if (!this.searchIndex.has(out.script)) this.searchIndex.set(out.script, height)
      }
      const changes = this.apply(block)
      for (const { tx, spent, created } of changes) {
        if (!tx.coinbase) this.payments.push({ height, change: changes[tx.position] })
        const neighbour = this.scripts.get(spent[0]?.script)?.point
        const touched = new Set([...spent, ...created].map((c) => c.script))
        for (const script of touched) {
          let origin = this.scripts.get(script)
          if (!origin) {
            const branch = neighbour ? (branches.get(neighbour) ?? 0) : 0
            const point = place(script, i, points, neighbour, branch)
            if (neighbour) branches.set(neighbour, branch + 1)
            points.push(point)
            origin = { script, point, history: [] }
            this.scripts.set(script, origin)
          }
          origin.history.push({ height, position: tx.position, txid: tx.txid })
        }
      }
      if (i > 0)
        circulating += sum(changes[0].created) - changes.reduce((total, c) => total + (c.fee ?? 0n), 0n)
      this.totals.push({ circulating, stars: this.scripts.size, payments: this.payments.length })
      this.undo.set(i, changes)
      if (i % 32 === 0) this.checkpoints.set(i, new Map(this.utxo))
    }
    this.cursor = LAST
  }

  private apply(block: Block): Change[] {
    return block.transactions.map((tx) => {
      const spent = tx.inputs.map((input) => {
        const coin = this.utxo.get(key(input))
        check(coin, 'Missing input at ' + block.height)
        check(!coin.coinbase || block.height - coin.height >= 100, 'Immature reward')
        this.utxo.delete(key(input))
        return coin
      })
      const created = tx.outputs.map((out, i) => {
        check(
          out.index === i && /^(?:4104[0-9a-f]{128}ac|76a914[0-9a-f]{40}88ac)$/.test(out.script),
          'Unexpected early script',
        )
        const coin = { ...out, txid: tx.txid, height: block.height, coinbase: tx.coinbase }
        check(!this.utxo.has(key(coin)), 'Duplicate unspent output')
        if (block.height > 0) this.utxo.set(key(coin), coin)
        return coin
      })
      const fee = tx.coinbase ? null : sum(spent) - sum(created)
      check(fee === null || fee >= 0n, 'Invalid fee')
      return { tx, spent, created, fee }
    })
  }

  private rewind() {
    const changes = this.undo.get(this.cursor)!
    for (let i = changes.length - 1; i >= 0; i--) {
      for (const coin of changes[i].created) this.utxo.delete(key(coin))
      for (const coin of changes[i].spent) this.utxo.set(key(coin), coin)
    }
    this.cursor--
  }

  lookup(text: string) {
    const term = text.trim().toLowerCase()
    if (/^\d{1,10}$/.test(term)) return Number(term) <= LAST ? Number(term) : -1
    return this.searchIndex.get(term) ?? -1
  }

  atTime(seconds: number) {
    const times = this.blocks.map((b) => b.headerTime)
    if (seconds < Math.min(...times) || seconds > Math.max(...times)) return -1
    return this.blocks.findLastIndex((b) => b.headerTime <= seconds)
  }

  seek(height: number): Frame {
    check(Number.isInteger(height) && height >= 0 && height <= LAST, 'Outside archive')
    if (Math.abs(height - this.cursor) > 16) {
      this.cursor = height - (height % 32)
      this.utxo = new Map(this.checkpoints.get(this.cursor))
    }
    while (this.cursor > height) this.rewind()
    while (this.cursor < height) this.apply(this.blocks[++this.cursor])

    const balances = new Map<string, Coin[]>()
    for (const coin of this.utxo.values()) {
      const list = balances.get(coin.script) ?? []
      list.push(coin)
      balances.set(coin.script, list)
    }
    const stars: Star[] = []
    let circulating = 0n,
      mature = 0n
    for (const { script, point, history } of this.scripts.values()) {
      if (history[0].height > height) continue
      const past = history.filter((e) => e.height <= height)
      const coins = balances.get(script) ?? []
      const total = sum(coins)
      const immature = sum(coins.filter((c) => c.coinbase && height - c.height < 100))
      circulating += total
      mature += total - immature
      stars.push({
        script,
        point,
        history: past,
        coins,
        total,
        immature,
        first: past[0].height,
        last: past.at(-1)!.height,
      })
    }
    return {
      payments: this.payments.filter((p) => p.height <= height),
      block: this.blocks[height],
      changes: this.undo.get(height)!,
      stars,
      circulating,
      mature,
    }
  }
}
