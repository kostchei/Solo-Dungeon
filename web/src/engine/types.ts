export type EncounterPhase = 'pre' | 'mid' | 'post'
export type EncounterKind = 'combat' | 'social' | 'stealth' | 'barter' | 'trap' | 'hazard'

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

  // v0 combat payload (placeholder). We'll replace this with real monster groups later.
  combat?: {
    enemyName: string
    enemyHp: number
    xpAward: number
    enemyCr: number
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

export type CombatTurn = 'player' | 'enemy'

export type ActionEconomy = {
  actionAvailable: boolean
  bonusAvailable: boolean
  reactionAvailable: boolean
}

export type CombatState = {
  turn: CombatTurn
  round: number
  economy: ActionEconomy
  enemyName: string
  enemyHp: number
  enemyHpMax: number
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
