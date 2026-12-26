export type Tip = {
  id: string
  height: number
  timestamp: number
  tx_count: number
  previousblockhash: string
}
export type Observed = { txid: string; value: number; vsize: number; fee: number }
export type Feed = {
  tip: Tip
  recent: Observed[]
  received: number
  revised: boolean
  samples: { at: number; ids: string[] }[]
  count: number
  trace: number[]
}
const root = 'https://mempool.space/api/'
const hex = /^[a-f0-9]{64}$/
const natural = (n: number) => Number.isSafeInteger(n) && n >= 0

export function parseLive(blocks: Tip[], recent: Observed[], previous?: Feed): Feed {
  const tip = blocks?.[0]
  if (
    !Array.isArray(blocks) ||
    !tip ||
    !hex.test(tip.id) ||
    !natural(tip.height) ||
    !natural(tip.timestamp) ||
    !natural(tip.tx_count) ||
    !Array.isArray(recent) ||
    !recent.every((tx) => hex.test(tx.txid) && natural(tx.value) && natural(tx.fee) && natural(tx.vsize))
  )
    throw new Error('Unrecognized network response')
  const prior = previous?.tip
  const revised =
    !!prior &&
    (tip.height < prior.height ||
      blocks.some((b) => b.height === prior.height && b.id !== prior.id) ||
      (tip.height === prior.height + 1 && tip.previousblockhash !== prior.id))
  const received = Date.now()
  const history = previous && !revised && received - previous.received < 30000 ? previous : undefined
  const samples = (history?.samples ?? []).filter((s) => s.at > received - 30000)
  const observed = recent.slice(0, 10)
  samples.push({ at: received, ids: observed.map((tx) => tx.txid) })
  const count = new Set(samples.flatMap((s) => s.ids)).size
  const trace = [...(history?.trace ?? []), count].slice(-32)
  return { tip, recent: observed, received, revised, samples, count, trace }
}

// One public, read-only source. This poll cannot identify regional propagation.
export class LiveFeed {
  data?: Feed
  status: 'idle' | 'connecting' | 'online' | 'stale' = 'idle'
  private request?: AbortController
  private timer = 0
  private next = 0
  changedAt = -Infinity
  private listener: () => void
  constructor(listener: () => void) {
    this.listener = listener
  }
  stop() {
    this.request?.abort()
    clearTimeout(this.timer)
    this.status = 'idle'
  }
  async refresh() {
    this.stop()
    if (Date.now() < this.next) {
      this.status = 'stale'
      this.timer = window.setTimeout(() => this.refresh(), this.next - Date.now() + 10)
      this.listener()
      return
    }
    this.status = this.data ? 'stale' : 'connecting'
    const request = (this.request = new AbortController())
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10000)])
    const read = async (path: string) => {
      const r = await fetch(root + path, {
        signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
      })
      if (r.status === 429)
        this.next = Math.max(
          this.next,
          Date.now() + 1000 * Math.max(60, Number(r.headers.get('Retry-After')) || 0),
        )
      if (!r.ok) throw new Error('Network unavailable')
      return r.json()
    }
    try {
      const [blocks, recent] = await Promise.all([read('blocks'), read('mempool/recent')])
      if (request.signal.aborted) return
      const feed = parseLive(blocks, recent, this.data)
      if (this.data && feed.tip.id !== this.data.tip.id) this.changedAt = performance.now()
      this.data = feed
      this.status = 'online'
    } catch {
      if (request.signal.aborted) return
      this.status = 'stale'
    }
    this.listener()
    this.timer = window.setTimeout(() => this.refresh(), this.status === 'online' ? 15000 : 60000)
  }
  offline() {
    this.stop()
    this.status = 'stale'
    this.listener()
  }
}
