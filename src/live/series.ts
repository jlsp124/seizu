const statistics = 'https://mempool.space/api/v1/statistics/'
const daily =
  'https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=TxCnt,PriceUSD&start_time=2009-01-03&page_size=10000'
export const ranges = new Set(['2h', '24h', '1w', '1m', '1y', 'all'])
// Each point is a count at a time or one UTC day's confirmed count, never a running sum.
export function historyURL(key: string) {
  if (key === 'confirmed') return daily
  if (!ranges.has(key)) throw Error('Unsupported history range')
  return statistics + key
}
type Entry = { time: string; added: number; TxCnt: string; count: number; PriceUSD: string | null }
export type Sample = { at: number; count: number; price?: number }
export function samples(input: unknown, confirmed: boolean, now: number) {
  const result: Sample[] = []
  const rows = confirmed ? (input as { data?: unknown })?.data : input
  if (!Array.isArray(rows)) throw Error('No history')
  for (const row of rows as Entry[]) {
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
    const price = confirmed ? Number(row.PriceUSD) : 0
    result.push({
      at,
      count: Math.round(+count),
      ...(Number.isFinite(price) && price > 0 ? { price } : {}),
    })
  }
  if (result.length < 2) throw Error('No history')
  return result.sort((a, b) => a.at - b.at)
}
