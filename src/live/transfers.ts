// Retain a receipt and a few display amounts. Discard raw messages, full addresses,
// scripts, signatures and any network metadata as soon as a message is parsed.
export type Source = 'blockchain' | 'mempool'
export type Destination = { amount: bigint; count: number; label?: string }
export type Transfer = {
  id: string
  received: number
  stamps: Partial<Record<Source, number>>
  sources: number
  destinations: number
  outputs: Destination[]
  value: bigint
  returned: bigint
  fee: bigint
  rate?: number
}
export type Block = { height: number; at: number; count: number }
export const period = 30_000
const maxMoney = 21000000n * 100000000n
const hex = /^[a-f0-9]{64}$/
type ObjectMap = Record<string, unknown>
function object(x: unknown): ObjectMap | undefined {
  if (x && typeof x === 'object' && !Array.isArray(x)) return x as ObjectMap
}
function coin(x: unknown) {
  const c = object(x)
  const script = c?.scriptpubkey ?? c?.script
  const value = c?.value
  if (
    typeof script !== 'string' ||
    !/^(?:[\da-f]{2})*$/.test(script) ||
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0
  )
    return
  const amount = BigInt(value)
  if (amount > maxMoney) return
  return { script, amount }
}
function parse(source: Source, raw: unknown, received: number): Transfer | undefined {
  const tx = object(raw)
  if (!tx) return
  const [id, inputs, outputs, stamp] =
    source === 'mempool' ? [tx.txid, tx.vin, tx.vout, tx.firstSeen] : [tx.hash, tx.inputs, tx.out, tx.time]
  if (
    typeof id !== 'string' ||
    !hex.test(id) ||
    !Array.isArray(inputs) ||
    !Array.isArray(outputs) ||
    !inputs.length ||
    !outputs.length
  )
    return
  const sources = new Set<string>()
  const destinations = new Map<string, bigint>()
  const labels = new Map<string, string>()
  let available = 0n,
    spent = 0n,
    returned = 0n,
    value = 0n
  for (const raw of inputs) {
    const input = object(raw)
    const prev = coin(input?.prevout ?? input?.prev_out)
    if (!prev) return
    sources.add(prev.script)
    available += prev.amount
  }
  if (available > maxMoney) return
  for (const raw of outputs) {
    const out = coin(raw)
    if (!out) return
    spent += out.amount
    if (!out.amount || !out.script || out.script.startsWith('6a')) continue
    if (sources.has(out.script)) {
      returned += out.amount
      continue
    }
    const label = object(raw)?.scriptpubkey_address ?? object(raw)?.addr
    if (typeof label === 'string' && /^[A-Za-z0-9]{24,90}$/.test(label))
      labels.set(out.script, label.slice(0, 6) + '…' + label.slice(-5))
    value += out.amount
    destinations.set(out.script, (destinations.get(out.script) ?? 0n) + out.amount)
  }
  if (spent > available) return
  const amounts = [...destinations].sort(([, a], [, b]) => (a === b ? 0 : a > b ? -1 : 1))
  const shown: Destination[] = amounts.slice(0, 4).map(([key, amount]) => {
    const label = labels.get(key)
    return label ? { amount, count: 1, label } : { amount, count: 1 }
  })
  if (amounts.length > 4)
    shown.splice(3, 1, {
      amount: amounts.slice(3).reduce((a, [, b]) => a + b, 0n),
      count: amounts.length - 3,
    })
  const stamps: Transfer['stamps'] = {}
  if (typeof stamp === 'number' && Number.isSafeInteger(stamp) && stamp > 1231006505 && stamp < 1e10)
    stamps[source] = stamp * 1000
  return {
    id,
    received,
    stamps,
    sources: sources.size,
    destinations: destinations.size,
    outputs: shown,
    value,
    returned,
    fee: available - spent,
    rate:
      source === 'mempool' && typeof tx.vsize === 'number' && tx.vsize > 0 && Number.isSafeInteger(tx.vsize)
        ? Number(available - spent) / tx.vsize
        : undefined,
  }
}

const numeric = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined)
export function decode(source: Source, text: string, now: number) {
  const rows: Transfer[] = []
  if (text.length > 8_000_000) return { rows }
  let data: ObjectMap | undefined
  try {
    data = object(JSON.parse(text))
  } catch {
    return { rows }
  }
  if (!data) return { rows }
  // The init payload currently runs from oldest to newest. Accept either order.
  let firstBlock = object(data.block)
  if (!firstBlock && Array.isArray(data.blocks)) {
    for (const entry of data.blocks) {
      const candidate = object(entry)
      if ((numeric(candidate?.height) ?? 0) > (numeric(firstBlock?.height) ?? 0)) firstBlock = candidate
    }
  }
  const blocks: Block[] = []
  if (firstBlock) {
    for (const item of data.block ? [data.block] : (data.blocks as unknown[])) {
      const b = object(item)
      const height = numeric(b?.height),
        count = numeric(b?.tx_count),
        at = numeric(b?.timestamp)
      if (height && count && at && at < 1e10 && Number.isSafeInteger(height) && Number.isSafeInteger(count))
        blocks.push({ height, count, at: at * 1000 })
    }
  }
  const block = firstBlock?.height
  const blockTime = numeric(firstBlock?.timestamp)
  const waiting = numeric(object(data.mempoolInfo)?.size)
  const fees = object(data.fees)
  const estimates = [numeric(fees?.fastestFee), numeric(fees?.halfHourFee), numeric(fees?.hourFee)]
  const candidate = Array.isArray(data['mempool-blocks']) ? object(data['mempool-blocks'][0]) : undefined
  const projected = numeric(candidate?.nTx)
  const height = typeof block === 'number' && Number.isSafeInteger(block) && block > 0 ? block : undefined
  const items =
    source === 'blockchain'
      ? data.op === 'utx'
        ? [data.x]
        : []
      : object(data['mempool-transactions'])?.added
  if (Array.isArray(items))
    for (const item of items) {
      const row = parse(source, item, now)
      if (row) rows.push(row)
    }
  return { rows, height, blockTime, waiting, estimates, projected, blocks }
}

export const retention = 300_000
export const capacity = 8192
export class WindowStats {
  private recent = new Map<string, Transfer>()
  private expiredAt = -Infinity
  record(tx: Transfer) {
    this.expire(tx.received)
    const existing = this.recent.get(tx.id)
    if (existing) {
      for (const key of ['blockchain', 'mempool'] as const)
        if (tx.stamps[key] && !existing.stamps[key]) existing.stamps[key] = tx.stamps[key]
      existing.rate ??= tx.rate
      return false
    }
    this.recent.set(tx.id, tx)
    if (this.recent.size > capacity) {
      const oldest = this.recent.values().next().value!
      this.recent.delete(oldest.id)
      this.expiredAt = oldest.received
    }
    return true
  }
  private expire(now: number) {
    for (const [id, tx] of this.recent) {
      if (tx.received > now - retention) break
      this.recent.delete(id)
    }
  }
  stats(now: number, window = period) {
    this.expire(now)
    let total = 0n,
      matched = 0
    const rows: Transfer[] = []
    for (const tx of this.recent.values()) {
      if (tx.received <= now - window || tx.received > now) continue
      total += tx.value
      if (tx.stamps.blockchain && tx.stamps.mempool) matched++
      rows.push(tx)
    }
    return { total, count: rows.length, matched, rows, limited: now - this.expiredAt < window }
  }
  clear() {
    this.recent.clear()
    this.expiredAt = -Infinity
  }
}
export function btc(amount: bigint) {
  const sat = (amount % 100000000n).toString().padStart(8, '0').replace(/0+$/, '')
  return String(amount / 100000000n) + (sat ? '.' + sat : '')
}
export function utc(t: number) {
  return new Date(t).toISOString().slice(11, 19)
}
