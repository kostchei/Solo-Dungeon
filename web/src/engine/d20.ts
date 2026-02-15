import { d20 as rollD20 } from './rng'

export type AdvState = 'adv' | 'dis' | 'none'

export type D20Roll = {
  advState: AdvState
  dieA: number
  dieB?: number
  chosen: number
  modifiers: Array<{ label: string; value: number }>
  total: number
}

export function resolveAdvantageState(advSources: number, disSources: number): AdvState {
  if (advSources > 0 && disSources > 0) return 'none'
  if (advSources > 0) return 'adv'
  if (disSources > 0) return 'dis'
  return 'none'
}

export function rollD20Test(
  rand: () => number,
  opts: {
    advState: AdvState
    modifiers?: Array<{ label: string; value: number }>
  },
): D20Roll {
  const mods = opts.modifiers ?? []
  const dieA = rollD20(rand)
  if (opts.advState === 'none') {
    const total = dieA + mods.reduce((s, m) => s + m.value, 0)
    return { advState: 'none', dieA, chosen: dieA, modifiers: mods, total }
  }

  const dieB = rollD20(rand)
  const chosen = opts.advState === 'adv' ? Math.max(dieA, dieB) : Math.min(dieA, dieB)
  const total = chosen + mods.reduce((s, m) => s + m.value, 0)
  return { advState: opts.advState, dieA, dieB, chosen, modifiers: mods, total }
}

