import labels from './countries.json' with { type: 'json' }
const url = 'https://btcnodes.io/api/home'
export function summarize({ snapshot, total_nodes, countries, snapshot_metadata }) {
  if (
    !snapshot_metadata?.complete ||
    !Number.isSafeInteger(snapshot) ||
    snapshot <= 0 ||
    !Number.isSafeInteger(total_nodes) ||
    total_nodes < 1 ||
    !Array.isArray(countries)
  )
    throw Error('No survey')
  const used = new Set()
  let mapped = 0,
    unplaced = 0
  const regions = []
  for (const { code, name, nodes } of countries) {
    if (
      !/^[A-Z]{2}$/.test(code) ||
      used.has(code) ||
      typeof name !== 'string' ||
      !Number.isSafeInteger(nodes) ||
      nodes < 1
    )
      throw Error('Invalid country')
    used.add(code)
    const point = labels[code]
    if (!point) {
      unplaced += nodes
      continue
    }
    mapped += nodes
    regions.push({ code, name, count: nodes, lat: point[0], lon: point[1] })
  }
  if (!mapped || mapped + unplaced > total_nodes) throw Error('Invalid total')
  return {
    at: snapshot * 1000,
    total: total_nodes,
    mapped,
    unplaced,
    unknown: total_nodes - mapped - unplaced,
    regions: regions.sort((a, b) => b.count - a.count),
  }
}
// The provider has no browser CORS header. A fixed path on loopback returns
// only the dated aggregates and map symbols. Share one request across tabs.
export function attachSurvey(server) {
  let pending,
    expires = 0
  server.middlewares.use('/api/node-survey', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'GET' || req.url !== '/') {
      res.statusCode = 404
      res.end()
      return
    }
    res.setHeader('Content-Type', 'application/json')
    try {
      if (Date.now() >= expires) {
        expires = Date.now() + 300000
        pending = fetch(url, { signal: AbortSignal.timeout(8500) })
          .then((r) => {
            if (!r.ok) throw Error('Survey unavailable')
            return r.json()
          })
          .then(summarize)
      }
      res.end(JSON.stringify(await pending))
    } catch {
      res.statusCode = 503
      res.end('{}')
    }
  })
}
