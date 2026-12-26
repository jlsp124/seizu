import { decode, WindowStats, type Source, type Transfer } from './transfers.ts'

const providers = {
  blockchain: { url: 'wss://ws.blockchain.info/inv', subscribe: { op: 'unconfirmed_sub' } },
  mempool: {
    url: 'wss://mempool.space/api/v1/ws',
    subscribe: { 'track-mempool': true, action: 'want', data: ['blocks'] },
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
  last = 0
  started = 0
  height?: number
  changedAt = -Infinity
  accepted: (row: Transfer) => void
  constructor(accept: (row: Transfer) => void) {
    this.accepted = accept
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
      socket.send(JSON.stringify(provider.subscribe))
      session.open = true
    }
    socket.onmessage = ({ data }) => {
      if (session.socket !== socket || typeof data !== 'string') return
      const now = Date.now()
      const { rows, height } = decode(key, data, now)
      if (height) this.block(height)
      if (!rows.length) return
      watchdog()
      session.last = this.last = now
      session.failures = 0
      for (const row of rows) if (this.stats.record(row) && row.value > 0n) this.accepted(row)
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
    this.started = Date.now()
    for (const key of sources) this.connect(key)
    void this.tip()
  }
  stop() {
    this.running = false
    clearTimeout(this.poll)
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
