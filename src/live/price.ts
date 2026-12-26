export type Quote = { usd: number; change?: number; at: number }
export function quote(data: unknown, now: number): Quote | undefined {
  const x = data as Record<string, string> | null
  if (!x || x.type !== 'ticker' || x.product_id !== 'BTC-USD') return
  const usd = Number(x.price),
    open = Number(x.open_24h),
    at = Date.parse(x.time)
  if (!Number.isFinite(usd) || usd <= 0 || !Number.isFinite(at) || at > now + 60_000 || now - at > 90_000)
    return
  return { usd, at, change: Number.isFinite(open) && open > 0 ? (usd / open - 1) * 100 : undefined }
}
export class Price {
  private socket?: WebSocket
  private timer?: number
  private retry = 0
  private active = false
  last?: Quote
  current(now: number) {
    return this.active && this.last && now - this.last.at < 90_000 ? this.last : undefined
  }
  start() {
    if (this.active || document.hidden || !navigator.onLine) return
    this.active = true
    this.connect()
  }
  private connect() {
    const ws = (this.socket = new WebSocket('wss://ws-feed.exchange.coinbase.com'))
    const watch = () => {
      clearTimeout(this.timer)
      this.timer = window.setTimeout(() => ws.close(), 25_000)
    }
    watch()
    ws.onopen = () =>
      ws.send(JSON.stringify({ type: 'subscribe', channels: ['ticker'], product_ids: ['BTC-USD'] }))
    ws.onmessage = ({ data }) => {
      if (ws !== this.socket || typeof data !== 'string') return
      try {
        const q = quote(JSON.parse(data), Date.now())
        if (q && (!this.last || q.at >= this.last.at)) {
          this.last = q
          this.retry = 0
          watch()
        }
      } catch {
        /* Ignore malformed trades. */
      }
    }
    ws.onclose = () => {
      if (ws !== this.socket) return
      clearTimeout(this.timer)
      this.timer = window.setTimeout(() => this.connect(), Math.min(60000, 2500 * 2 ** this.retry++))
    }
  }
  stop() {
    this.active = false
    clearTimeout(this.timer)
    this.socket?.close()
    this.socket = undefined
    this.last = undefined
  }
}
