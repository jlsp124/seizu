import { Price } from './price.ts'
import { decode, WindowStats, type Source, type Block } from './transfers.ts'

const providers = {
  blockchain: { url: 'wss://ws.blockchain.info/inv', subscribe: { op: 'unconfirmed_sub' } },
  mempool: {
    url: 'wss://mempool.space/api/v1/ws',
    subscribe: { 'track-mempool': true, action: 'want', data: ['blocks', 'stats', 'mempool-blocks'] },
  },
}
export const sources = ['blockchain', 'mempool'] as const
type Session = {
  socket?: WebSocket
  retry?: number
  timeout?: number
  failures: number
  last: number
  open: boolean
}

export class Stream {
  stats = new WindowStats()
  channels: Record<Source, Session> = {
    blockchain: { failures: 0, last: 0, open: false },
    mempool: { failures: 0, last: 0, open: false },
  }
  private running = false
  private request?: AbortController
  private poll?: number
  private fallback?: number
  last = 0
  started = 0
  height?: number
  blocks: Block[] = []
  changedAt = -Infinity
  price = new Price()
  blockAt?: number
  waiting?: number
  projected?: number
  sampleAt = 0
  estimates: (number | undefined)[] = []
  fresh(now: number) {
    return this.running && now - this.sampleAt < 60000
  }
  status(now: number) {
    const fresh = sources.filter(
      (key) => this.channels[key].open && this.channels[key].last && now - this.channels[key].last < 25000,
    )
    return fresh.length
      ? 'Live'
      : !navigator.onLine
        ? 'Offline'
        : now - this.started < 12000 && !this.last
          ? 'Connecting'
          : 'Reconnecting'
  }
  private block(height: number) {
    if (this.height !== undefined && height !== this.height) this.changedAt = performance.now()
    if (this.height !== height) this.blockAt = undefined
    this.height = height
  }
  private async tip() {
    const task = (this.request = new AbortController())
    let next = 120000
    try {
      const res = await fetch('https://mempool.space/api/blocks/tip/height', {
        signal: AbortSignal.any([task.signal, AbortSignal.timeout(8000)]),
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
      })
      if (res.status === 429) next = Math.max(120000, (Number(res.headers.get('retry-after')) || 0) * 1000)
      if (res.ok) {
        const text = await res.text()
        if (!task.signal.aborted && /^[1-9]\d{0,8}$/.test(text)) this.block(Number(text))
      }
    } catch {
      /* A missing block height must not interrupt the transaction feeds. */
    }
    if (!task.signal.aborted) this.poll = window.setTimeout(() => this.tip(), next)
  }
  // A browser can receive transfers while the other socket is still connecting.
  // Only fetch a small snapshot when queue updates have actually gone missing.
  private async snapshot() {
    const task = this.request
    if (!task || task.signal.aborted) return
    const now = Date.now()
    if (now - this.sampleAt > 45000) {
      try {
        const [queue, fees] = await Promise.all(
          ['mempool', 'v1/fees/recommended'].map(async (path) => {
            const r = await fetch('https://mempool.space/api/' + path, {
              signal: AbortSignal.any([task.signal, AbortSignal.timeout(8000)]),
              credentials: 'omit',
              cache: 'no-store',
              referrerPolicy: 'no-referrer',
            })
            if (!r.ok) throw Error()
            return r.json()
          }),
        )
        if (
          !task.signal.aborted &&
          this.sampleAt < now &&
          Number.isSafeInteger(queue.count) &&
          queue.count >= 0
        ) {
          this.waiting = queue.count
          this.estimates = [fees.fastestFee, fees.halfHourFee, fees.hourFee].map((v) =>
            Number.isFinite(v) && v >= 0 ? v : undefined,
          )
          this.projected = undefined
          this.sampleAt = now
        }
      } catch {
        /* No snapshot available. Keep the other sources independent. */
      }
    }
    if (!task.signal.aborted) this.fallback = window.setTimeout(() => this.snapshot(), 50000)
  }
  private connect(key: Source) {
    const session = this.channels[key],
      provider = providers[key]
    const socket = (session.socket = new WebSocket(provider.url))
    const watchdog = () => {
      clearTimeout(session.timeout)
      session.timeout = window.setTimeout(() => socket.close(), 45000)
    }
    watchdog()
    socket.onopen = () => {
      if (session.socket !== socket) return
      if (key === 'mempool') socket.send(JSON.stringify({ action: 'init' }))
      socket.send(JSON.stringify(provider.subscribe))
      session.open = true
    }
    socket.onmessage = ({ data }) => {
      if (session.socket !== socket || typeof data !== 'string') return
      const now = Date.now()
      const { rows, height, blockTime, waiting, estimates, projected, blocks } = decode(key, data, now)
      if (key === 'mempool') {
        if (height) {
          if (blocks?.length)
            this.blocks = [
              ...blocks,
              ...this.blocks.filter(
                (old) => old.height < height && !blocks.some((b) => b.height === old.height),
              ),
            ]
              .sort((a, b) => b.height - a.height)
              .slice(0, 8)
          this.block(height)
          if (blockTime) this.blockAt = blockTime * 1000
        }
        if (waiting !== undefined) {
          this.waiting = waiting
          this.sampleAt = now
        }
        if (estimates?.[0] !== undefined) this.estimates = estimates
        if (projected !== undefined) this.projected = projected
      }
      if (!rows.length) return
      watchdog()
      session.last = this.last = now
      session.failures = 0
      for (const row of rows) this.stats.record(row)
    }
    socket.onclose = () => {
      if (session.socket !== socket) return
      session.open = false
      clearTimeout(session.timeout)
      session.socket = undefined
      if (this.running)
        session.retry = window.setTimeout(
          () => this.connect(key),
          Math.min(60000, 2000 * 2 ** session.failures++),
        )
    }
  }
  start() {
    if (this.running || document.hidden || !navigator.onLine) return
    this.running = true
    this.price.start()
    this.started = Date.now()
    this.stats.clear()
    for (const key of sources) this.connect(key)
    void this.tip()
    this.fallback = window.setTimeout(() => this.snapshot(), 4200)
  }
  stop() {
    this.running = false
    this.price.stop()
    this.sampleAt = 0
    this.estimates = []
    this.projected = undefined
    clearTimeout(this.poll)
    clearTimeout(this.fallback)
    this.request?.abort()
    for (const key of sources) {
      const session = this.channels[key]
      clearTimeout(session.retry)
      clearTimeout(session.timeout)
      const socket = session.socket
      session.socket = undefined
      session.open = false
      session.last = 0
      session.failures = 0
      socket?.close()
    }
  }
}
