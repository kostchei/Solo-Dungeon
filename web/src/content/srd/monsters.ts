import monsters from './monsters.srd.min.json'

export type SrdMonsterAttack = {
  name: string
  toHit: number
  damage: string // dice expression, e.g. "1d6+2"
  damageType: string | null
}

export type SrdMonster = {
  id: string
  name: string
  source: string
  cr: number | null
  ac: number | null
  hpAvg: number | null
  hpFormula: string | null
  speed: unknown
  abilities: { str: number; dex: number; con: number; int: number; wis: number; cha: number }
  attacks: SrdMonsterAttack[]
}

export const SRD_MONSTERS: SrdMonster[] = monsters as unknown as SrdMonster[]

export const SRD_MONSTERS_BY_ID: Record<string, SrdMonster> = Object.fromEntries(SRD_MONSTERS.map((m) => [m.id, m]))

