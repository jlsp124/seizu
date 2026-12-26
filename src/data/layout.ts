export type Point = [number, number, number]

// Visual scatter only. An insertion looks exclusively at scripts already on the map.
export function place(script: string, birth: number, earlier: Point[], parent?: Point, branch = 0): Point {
  if (birth === 0) return [0, 0, 0]
  let seed = 2166136261
  for (const char of script) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619)
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  let point: Point
  let tries = 0
  do {
    const theta = rand() * Math.PI * 2
    const z = rand() * 2 - 1
    const r = 0.21 + 0.065 * Math.sqrt(Math.min(170, birth)) + Math.max(0, birth - 170) * 0.00082
    const xy = r * Math.sqrt(1 - z * z)
    point = [xy * Math.cos(theta), xy * Math.sin(theta), z * r]
    if (parent) {
      // Start a new neighbour near the source with room to trace the junction.
      // Rotate successive branches through the golden angle using only prior payments.
      const angle = branch * 2.3999632297
      const dx = 0.45 * Math.cos(angle) - 0.22 * Math.sin(angle)
      const dy = 0.45 * Math.sin(angle) + 0.22 * Math.cos(angle)
      point = [
        parent[0] + dx + point[0] * 0.09,
        parent[1] + dy + point[1] * 0.09,
        parent[2] + point[2] * 0.18,
      ]
    }
  } while (
    ++tries < 64 &&
    earlier.some(
      ([x, y, z]) =>
        Math.hypot(point[0] - x, point[1] - y) < (birth <= 170 ? 0.068 : 0.042) ||
        Math.hypot(point[0] - x, point[1] - y, point[2] - z) < (birth <= 170 ? 0.125 : 0.075),
    )
  )
  return point
}
