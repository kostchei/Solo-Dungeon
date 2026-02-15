export type EncounterPhase = 'pre' | 'mid' | 'post'
export type EncounterKind = 'combat' | 'social' | 'stealth' | 'barter' | 'trap' | 'hazard'

export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'

export type DamageType =
  | 'bludgeoning'
  | 'piercing'
  | 'slashing'
  | 'acid'
  | 'cold'
  | 'fire'
  | 'force'
  | 'lightning'
  | 'necrotic'
  | 'poison'
  | 'psychic'
  | 'radiant'
  | 'thunder'

export type EncounterOption = {
  id: string
  label: string
  allowedPhases: EncounterPhase[]
  cost?: { action?: boolean; bonus?: boolean }
}

export type Encounter = {
  id: string
  title: string
  kind: EncounterKind
  signature?: string // used for "no repeats"
  scene: { pre: string; mid: string; post: string }
  text: { pre: string; mid: string; post: string }
  options: EncounterOption[]

  // v0 combat payload. This will move to data-driven encounter generation.
  combat?: {
    monsters: Array<{ monsterId: string; count: number }>
    xpAward?: number
  }

  // v0 non-combat payload (placeholder).
  nonCombat?: {
    xpAward: number
  }
}

export type PlayerState = {
  level: number
  xp: number
  hp: number
  hpMax: number
  ragesRemaining: number
  rageActive: boolean
  recklessActive: boolean
  abilities: Record<AbilityKey, number>
  loadout: 'greataxe' | 'dual_handaxe' | 'battleaxe_shield'
}

export type Wallet = {
  gp: number
  pp: number
}

export type RouteEdge = {
  id: string
  label: string
  toNodeId: string
}

export type RouteNode =
  | {
      id: string
      // Fixed encounter.
      encounterId: string
      edges: RouteEdge[]
    }
  | {
      id: string
      // Choose an encounter from a pool at runtime (used for variety + signature constraints).
      encounterPool: string[]
      edges: RouteEdge[]
    }

export type RouteGraph = {
  startNodeId: string
  nodes: Record<string, RouteNode>
}

export type ActionEconomy = {
  actionAvailable: boolean
  bonusAvailable: boolean
  reactionAvailable: boolean
}

export type AttackKind = 'melee' | 'ranged'

export type AttackProfile = {
  id: string
  name: string
  kind: AttackKind
  // For PCs, `toHit` is computed; for monsters, it can be explicit.
  toHit?: number
  ability?: AbilityKey
  damage: string // dice expr, e.g. "1d12+3"
  damageType: DamageType | null
}

export type CombatantSide = 'pc' | 'enemy'

export type Combatant = {
  id: string
  side: CombatantSide
  name: string
  ac: number
  hp: number
  hpMax: number
  abilities: Record<AbilityKey, number>
  attacks: AttackProfile[]
}

export type CombatState = {
  round: number
  initiativeOrder: string[] // combatant ids, highest first
  activeIndex: number
  economyById: Record<string, ActionEconomy>
  combatants: Record<string, Combatant>

  // Turn-scoped flags
  pcMadeLightWeaponAttackThisTurn: boolean
  // Until the start of the PC's next turn.
  enemiesHaveAdvAgainstPc: boolean
}

export type RunState = {
  seed: number
  nodeId: string
  phase: EncounterPhase
  encounterId: string
  usedSignatures: Record<string, boolean>
  log: string[]
  player: PlayerState
  wallet: Wallet
  combat: CombatState | null
}
