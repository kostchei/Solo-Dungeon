import { clamp } from './rng'

export type DiceParse = {
  count: number
  sides: number
  modifier: number
}

export function parseDice(expr: string): DiceParse | null {
  // Supported:
  // - "NdM"
  // - "NdM+K"
  // - "NdM-K"
  const m = expr.replace(/\s+/g, '').match(/^(\d+)d(\d+)([+-]\d+)?$/i)
  if (!m) return null
  const count = Number.parseInt(m[1]!, 10)
  const sides = Number.parseInt(m[2]!, 10)
  const modifier = m[3] ? Number.parseInt(m[3], 10) : 0
  if (!Number.isFinite(count) || !Number.isFinite(sides) || !Number.isFinite(modifier)) return null
  if (count <= 0 || sides <= 0) return null
  return { count, sides, modifier }
}

export function rollDice(rand: () => number, expr: string): number {
  const t = expr.replace(/\s+/g, '')
  if (/^[+-]?\d+$/.test(t)) return Number.parseInt(t, 10)
  const p = parseDice(t)
  if (!p) throw new Error(`Unsupported dice expr: ${expr}`)
  let total = p.modifier
  for (let i = 0; i < p.count; i++) {
    total += 1 + Math.floor(rand() * p.sides)
  }
  return total
}

export function rollInt(rand: () => number, minInclusive: number, maxInclusive: number): number {
  const min = Math.ceil(minInclusive)
  const max = Math.floor(maxInclusive)
  if (max < min) throw new Error(`Invalid range: ${minInclusive}..${maxInclusive}`)
  const v = min + Math.floor(rand() * (max - min + 1))
  return clamp(v, min, max)
}
