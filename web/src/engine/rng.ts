export function mulberry32(seed: number) {
  let a = seed >>> 0
  return function rand() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n))
}

export function d20(rand: () => number) {
  return 1 + Math.floor(rand() * 20)
}

export function pickOne<T>(rand: () => number, xs: readonly T[]): T | null {
  if (xs.length === 0) return null
  return xs[Math.floor(rand() * xs.length)] ?? null
}

