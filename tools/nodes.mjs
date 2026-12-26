// Use the aggregate home feed exclusively. No network addresses or city records.
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const url = 'https://btcnodes.io/api/home'
const root =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/'
async function json(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
  if (!response.ok) throw new Error(url + ' ' + response.status)
  return response.json()
}
const { snapshot, total_nodes, countries, snapshot_metadata } = await json(url)
assert(snapshot_metadata.complete && snapshot > 0 && total_nodes > 0 && countries.length)
const labels = new Map()
for (const table of ['countries', 'map_units']) {
  const { features } = await json(root + 'ne_50m_admin_0_' + table + '.geojson')
  for (const { properties: p } of features) {
    if (!labels.has(p.ISO_A2_EH)) labels.set(p.ISO_A2_EH, p)
  }
}
const regions = countries.map(({ code, name, nodes }) => {
  const pos = labels.get(code)
  assert(pos && Math.abs(pos.LABEL_X) <= 180 && Math.abs(pos.LABEL_Y) <= 90, code)
  assert(Number.isInteger(nodes) && nodes > 0 && /^[A-Z]{2}$/.test(code))
  return { code, name, count: nodes, lat: +pos.LABEL_Y.toFixed(2), lon: +pos.LABEL_X.toFixed(2) }
})
const located = regions.reduce((total, r) => total + r.count, 0)
assert(located <= total_nodes && new Set(regions.map((r) => r.code)).size === regions.length)
const data = {
  source: url,
  utc: new Date(snapshot * 1000).toISOString(),
  total: total_nodes,
  located,
  unknown: total_nodes - located,
  regions,
}
writeFileSync('src/data/nodes.json', JSON.stringify(data, null, 2) + '\n')
console.log(data.utc, total_nodes, located, regions.length)
