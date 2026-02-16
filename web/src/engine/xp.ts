const EPS = 1e-9

// 5e base XP by Challenge Rating (CR). Used for XP awards and encounter XP math.
// Note: XP awards for an encounter are the sum of each monster's base XP (no multipliers).
const XP_BY_CR: Array<{ cr: number; xp: number }> = [
  { cr: 0, xp: 10 },
  { cr: 0.125, xp: 25 }, // 1/8
  { cr: 0.25, xp: 50 }, // 1/4
  { cr: 0.5, xp: 100 }, // 1/2
  { cr: 1, xp: 200 },
  { cr: 2, xp: 450 },
  { cr: 3, xp: 700 },
  { cr: 4, xp: 1100 },
  { cr: 5, xp: 1800 },
  { cr: 6, xp: 2300 },
  { cr: 7, xp: 2900 },
  { cr: 8, xp: 3900 },
  { cr: 9, xp: 5000 },
  { cr: 10, xp: 5900 },
  { cr: 11, xp: 7200 },
  { cr: 12, xp: 8400 },
  { cr: 13, xp: 10000 },
  { cr: 14, xp: 11500 },
  { cr: 15, xp: 13000 },
  { cr: 16, xp: 15000 },
  { cr: 17, xp: 18000 },
  { cr: 18, xp: 20000 },
  { cr: 19, xp: 22000 },
  { cr: 20, xp: 25000 },
  { cr: 21, xp: 33000 },
  { cr: 22, xp: 41000 },
  { cr: 23, xp: 50000 },
  { cr: 24, xp: 62000 },
  { cr: 25, xp: 75000 },
  { cr: 26, xp: 90000 },
  { cr: 27, xp: 105000 },
  { cr: 28, xp: 120000 },
  { cr: 29, xp: 135000 },
  { cr: 30, xp: 155000 },
]

export function xpForCr(cr: number | null): number {
  if (cr == null) return 0
  const exact = XP_BY_CR.find((r) => Math.abs(r.cr - cr) < EPS)
  if (exact) return exact.xp
  // If a source encodes CR integers as floats (e.g. 2.0000), snap to int.
  const snapped = Math.round(cr)
  if (Math.abs(cr - snapped) < EPS) {
    const r = XP_BY_CR.find((x) => x.cr === snapped)
    return r?.xp ?? 0
  }
  return 0
}

export function formatCr(cr: number | null): string {
  if (cr == null) return '?'
  if (Math.abs(cr - 0.125) < EPS) return '1/8'
  if (Math.abs(cr - 0.25) < EPS) return '1/4'
  if (Math.abs(cr - 0.5) < EPS) return '1/2'
  if (Number.isInteger(cr)) return String(cr)
  return String(cr)
}

