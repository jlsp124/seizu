const statistics = 'https://mempool.space/api/v1/statistics/'
const daily =
  'https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=TxCnt,PriceUSD&start_time=2009-01-03&page_size=10000'
const ranges = new Set(['2h', '24h', '1w', '1m', '1y', 'all'])
// Each point is a count at a time or one UTC day's confirmed count, never a running sum.
export function samples(input, confirmed, now) {
  const result = []
  for (const row of confirmed ? input.data : input) {
    const at = confirmed ? Date.parse(row.time) : row.added * 1000
    const count = confirmed ? row.TxCnt : row.count
    if (
      !Number.isSafeInteger(at) ||
      at <= 0 ||
      at > now ||
      count == null ||
      !Number.isFinite(+count) ||
      +count < 0
    )
      continue
    if (confirmed && at + 86400000 > now) continue
    const price = confirmed && +row.PriceUSD
    result.push({
      at,
      count: Math.round(+count),
      ...(Number.isFinite(price) && price > 0 ? { price } : {}),
    })
  }
  if (result.length < 2) throw Error('No history')
  return result.sort((a, b) => a.at - b.at)
}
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
      const pending = fetch(confirmed ? daily : statistics + key, { signal: AbortSignal.timeout(16000) })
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
