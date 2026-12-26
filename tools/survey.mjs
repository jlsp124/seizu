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

const current = 'https://btcnodes.io/api/live/current?limit='
async function read(endpoint) {
  const res = await fetch(endpoint, { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw Error('Nodes unavailable')
  return res.json()
}
export function liveTotals(data, at) {
  if (!data.live_country_totals_complete) throw Error('Partial countries')
  const summary = summarize({
    snapshot: Math.floor(at / 1000),
    total_nodes: data.live_total_nodes,
    snapshot_metadata: { complete: true },
    countries: data.live_top_countries,
  })
  const networks = {}
  for (const key of ['ipv4', 'ipv6', 'tor', 'i2p', 'cjdns']) {
    const count = data.live_network_totals?.[key]
    if (Number.isSafeInteger(count) && count >= 0) networks[key] = count
  }
  return { ...summary, live: true, networks }
}
// One bounded page of the public map. Only coarse concentrations in the sample
// cross the loopback boundary. Never keep peer records, host identifiers or exact positions.
export function clusters(data, at) {
  const bins = new Map()
  for (const { country, lat, lon, city } of data.nodes) {
    if (
      !/^[A-Z]{2}$/.test(country) ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180 ||
      (!lat && !lon)
    )
      continue
    const key = [country, Math.round(lat), Math.round(lon)].join('.')
    const bin = bins.get(key) ?? {
      lat: Math.round(lat),
      lon: Math.round(lon),
      country,
      count: 0,
      cities: new Map(),
    }
    bin.count++
    if (typeof city === 'string' && city.length > 0 && city.length < 80)
      bin.cities.set(city, (bin.cities.get(city) ?? 0) + 1)
    bins.set(key, bin)
  }
  const places = []
  for (const { lat, lon, country, count, cities } of bins.values()) {
    if (count < 4) continue
    const top = [...cities].sort((a, b) => b[1] - a[1])[0]
    places.push({ lat, lon, country, count, name: top && top[1] >= 3 ? top[0] : '' })
  }
  return { at, sample: data.nodes.length, places: places.sort((a, b) => b.count - a.count) }
}
export async function countrySurvey() {
  try {
    return liveTotals(await read(current + '1&offset=0'), Date.now())
  } catch {
    return summarize(await read(url))
  }
}
export async function areaSurvey() {
  const data = clusters(await read(current + '10000&offset=0'), Date.now())
  if (!data.places.length) throw Error('Regional survey empty')
  return data
}
export function attachSurvey(server) {
  route(server, '/api/node-survey', 60000, countrySurvey)
  route(server, '/api/areas', 300000, areaSurvey)
}
function route(server, path, ttl, load) {
  let pending,
    expires = 0
  server.middlewares.use(path, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'GET' || req.url !== '/') {
      res.writeHead(404).end()
      return
    }
    res.setHeader('Content-Type', 'application/json')
    try {
      if (Date.now() >= expires) {
        expires = Date.now() + ttl
        pending = load()
      }
      res.end(JSON.stringify(await pending))
    } catch {
      res.writeHead(503).end('{}')
    }
  })
}
