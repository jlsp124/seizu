import { historyURL, ranges, samples } from '../src/live/series.ts'
export { samples }
export function attachHistory(server) {
  const cache = new Map()
  server.middlewares.use('/api/history', async (req, res) => {
    const key = req.url.slice(1)
    const confirmed = key === 'confirmed'
    if (req.method !== 'GET' || (!confirmed && !ranges.has(key))) {
      res.writeHead(404).end()
      return
    }
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    let entry = cache.get(key)
    if (!entry || entry.until <= Date.now()) {
      const pending = fetch(historyURL(key), { signal: AbortSignal.timeout(16000) })
        .then((r) => {
          if (!r.ok) throw Error('History unavailable')
          return r.json()
        })
        .then((data) => JSON.stringify(samples(data, confirmed, Date.now())))
      entry = { pending, until: Date.now() + (confirmed ? 3600000 : 60000) }
      cache.set(key, entry)
    }
    try {
      res.end(await entry.pending)
    } catch {
      entry.until = Date.now() + 30000
      res.writeHead(503).end('[]')
    }
  })
}
