// Rebuild only static public-domain label positions. No peer or transaction data.
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const root =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/'
const labels = {}
for (const table of ['countries', 'map_units']) {
  const r = await fetch(root + 'ne_50m_admin_0_' + table + '.geojson', {
    signal: AbortSignal.timeout(30000),
  })
  assert(r.ok)
  for (const { properties: p } of (await r.json()).features) {
    const code = p.ISO_A2_EH
    if (!/^[A-Z]{2}$/.test(code) || labels[code]) continue
    assert(Math.abs(p.LABEL_X) <= 180 && Math.abs(p.LABEL_Y) <= 90)
    labels[code] = [+p.LABEL_Y.toFixed(2), +p.LABEL_X.toFixed(2)]
  }
}
assert(Object.keys(labels).length > 220)
writeFileSync('tools/countries.json', JSON.stringify(labels) + '\n')
console.log(Object.keys(labels).length, 'country labels')
