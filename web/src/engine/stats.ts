import type { AbilityKey } from './types'

export function abilityMod(score: number) {
  return Math.floor((score - 10) / 2)
}

export function proficiencyBonusByLevel(level: number) {
  // Matches `Solo_Dungeon/Proficiency_Bonus.md`
  if (level <= 4) return 2
  if (level <= 8) return 3
  if (level <= 12) return 4
  if (level <= 16) return 5
  if (level <= 20) return 6
  if (level <= 24) return 7
  if (level <= 28) return 8
  return 9
}

export function proficiencyBonusByCr(cr: number) {
  return proficiencyBonusByLevel(Math.max(1, Math.round(cr)))
}

export function abilityLabel(a: AbilityKey) {
  switch (a) {
    case 'str':
      return 'STR'
    case 'dex':
      return 'DEX'
    case 'con':
      return 'CON'
    case 'int':
      return 'INT'
    case 'wis':
      return 'WIS'
    case 'cha':
      return 'CHA'
  }
}

