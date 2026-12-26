export type Scope = 'archive' | 'month' | 'day' | 'detail'
export const levels: Scope[] = ['archive', 'month', 'day', 'detail']
export function windowFor(times: number[], height: number, scope: Scope) {
  const end = times.length - 1
  if (scope === 'archive' || height < 0 || !times.length) return [0, Math.max(0, end)]
  if (scope === 'detail') {
    const first = Math.max(0, Math.min(end - 24, height - 12))
    return [first, Math.min(first + 24, end)]
  }
  // Keep chain order even if an individual miner's clock goes backwards.
  const key = (n: number) => new Date(times[n] * 1000).toISOString().slice(0, scope === 'day' ? 10 : 7)
  const date = key(height)
  let start = height,
    stop = height
  while (start > 0 && key(start - 1) === date) start--
  while (stop < end && key(stop + 1) === date) stop++
  return [start, stop]
}
export function ticks(lo: number, hi: number, width: number) {
  const step = Math.max(1, Math.ceil((hi - lo) / Math.max(1, width / 8)))
  const scale = 10 ** Math.floor(Math.log10(step))
  const tick = ([1, 2, 5, 10].find((k) => k * scale >= step) ?? 10) * scale
  const values: number[] = []
  for (let n = Math.ceil(lo / tick) * tick; n <= hi; n += tick) values.push(n)
  return { values, tick }
}
