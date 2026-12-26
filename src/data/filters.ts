import { BTC, LAST, type Frame, type Star } from './archive.ts'

export function defaults() {
  return { active: false, rewards: true, min: 0, dormant: 0, payment: 0, from: 0, through: LAST, depth: 0 }
}
export type Filters = ReturnType<typeof defaults>

// Work on the visible prefix of the archive. A transaction relates its participants
// as a group. There is no implied pairing of individual inputs and outputs.
export function matching(frame: Frame, filters: Filters, selection: string | null) {
  const f = filters
  const minimum = BigInt(f.min) * BTC
  const threshold = BigInt(f.payment) * BTC
  const payments = new Set<string>()
  const groups: string[][] = []
  if (f.payment || f.depth) {
    for (const { change } of frame.payments) {
      const group = [...change.spent, ...change.created].map((c) => c.script)
      if (f.payment && change.created.reduce((sum, c) => sum + c.value, 0n) >= threshold)
        for (const script of group) payments.add(script)
      if (f.depth) groups.push(group)
    }
  }
  const related = new Set(selection ? [selection] : [])
  for (let n = 0; n < f.depth && selection; n++) {
    const layer = groups.filter((g) => g.some((script) => related.has(script)))
    for (const g of layer) for (const script of g) related.add(script)
  }
  return (star: Star) =>
    (!f.active || star.total > 0n) &&
    (f.rewards || star.history.some((e) => e.position > 0)) &&
    star.total >= minimum &&
    star.first >= f.from &&
    star.first <= f.through &&
    frame.block.height - star.last >= f.dormant &&
    (!f.payment || payments.has(star.script)) &&
    (!f.depth || !selection || related.has(star.script))
}
