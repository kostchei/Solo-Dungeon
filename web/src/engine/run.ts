import { ENCOUNTERS } from '../content/encounters'
import { INDIVIDUAL_TREASURE_BY_CR } from '../content/treasure'
import { rollDice } from './dice'
import { clamp, d20, mulberry32 } from './rng'
import type { CombatState, RouteGraph, RouteNode, RunState } from './types'

const XP_TO_LEVEL: Array<{ level: number; totalXp: number }> = [
  { level: 2, totalXp: 300 },
  { level: 3, totalXp: 900 },
  { level: 4, totalXp: 2700 },
  { level: 5, totalXp: 6500 },
  { level: 6, totalXp: 14000 },
  { level: 7, totalXp: 23000 },
  { level: 8, totalXp: 34000 },
  { level: 9, totalXp: 48000 },
  { level: 10, totalXp: 64000 },
  { level: 11, totalXp: 85000 },
]

function applyXp(rs: RunState, gained: number): RunState {
  let xp = rs.player.xp + gained
  let level = rs.player.level
  let leveledUp = false

  while (true) {
    const next = XP_TO_LEVEL.find((x) => x.level === level + 1)
    if (!next) break
    if (xp < next.totalXp) break
    level += 1
    leveledUp = true
  }

  let out: RunState = {
    ...rs,
    player: { ...rs.player, xp, level },
  }
  out = appendLog(out, `+${gained} XP (XP=${out.player.xp}, level=${out.player.level}).`)
  if (leveledUp) out = appendLog(out, 'Level up reached. (WIP: apply choices)')
  return out
}

function shortRest(rs: RunState): RunState {
  // Placeholder policy (until hit dice): heal 50% missing HP, end rage, restore 1 rage up to 2.
  const missing = rs.player.hpMax - rs.player.hp
  const heal = Math.ceil(missing * 0.5)
  const player = {
    ...rs.player,
    hp: clamp(rs.player.hp + heal, 0, rs.player.hpMax),
    ragesRemaining: clamp(rs.player.ragesRemaining + 1, 0, 2),
    rageActive: false,
  }
  return appendLog({ ...rs, player }, `Short rest (HP=${player.hp}/${player.hpMax}, rages=${player.ragesRemaining}).`)
}

export function appendLog(rs: RunState, line: string): RunState {
  return { ...rs, log: [...rs.log, line] }
}

function nodeToEncounterId(rs: RunState, node: RouteNode): { rs: RunState; encounterId: string } {
  if ('encounterId' in node) return { rs, encounterId: node.encounterId }

  // Pool selection: avoid repeated combat signatures if possible.
  const rand = mulberry32((rs.seed ^ node.id.length ^ rs.player.level) >>> 0)
  const pool = [...node.encounterPool]
  // Shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }

  for (const encId of pool) {
    const e = ENCOUNTERS[encId]
    if (!e) continue
    if (e.kind === 'combat' && e.signature && rs.usedSignatures[e.signature]) continue
    return { rs, encounterId: encId }
  }

  // If we have no legal pick, take the first and log (we'll solve this properly later).
  const fallback = node.encounterPool[0] ?? 'enc_entrance'
  const rs2 = appendLog(rs, `WARN: encounter pool exhausted due to signature constraints; using fallback=${fallback}.`)
  return { rs: rs2, encounterId: fallback }
}

export function initialRun(seed: number, graph: RouteGraph): RunState {
  const nodeId = graph.startNodeId
  const node = graph.nodes[nodeId]
  if (!node) throw new Error(`RouteGraph missing start node: ${nodeId}`)

  const base: RunState = {
    seed,
    nodeId,
    phase: 'pre',
    encounterId: 'enc_entrance',
    usedSignatures: {},
    log: [`Run started (seed=${seed})`],
    player: { level: 1, xp: 0, hp: 14, hpMax: 14, ragesRemaining: 2, rageActive: false },
    wallet: { gp: 0, pp: 0 },
    combat: null,
  }

  const picked = nodeToEncounterId(base, node)
  return appendLog({ ...picked.rs, encounterId: picked.encounterId }, `Enter node ${nodeId} (${picked.encounterId}).`)
}

export function enterNode(rs0: RunState, graph: RouteGraph, nodeId: string): RunState {
  const node = graph.nodes[nodeId]
  if (!node) return appendLog(rs0, `ERROR: missing node ${nodeId}`)
  let rs: RunState = { ...rs0, nodeId, phase: 'pre', combat: null }
  const picked = nodeToEncounterId(rs, node)
  rs = { ...picked.rs, encounterId: picked.encounterId }
  rs = appendLog(rs, `Enter node ${nodeId} (${picked.encounterId}).`)
  return rs
}

function startCombat(rs0: RunState): RunState {
  const e = ENCOUNTERS[rs0.encounterId]
  if (!e?.combat) return appendLog(rs0, 'ERROR: tried to start combat without combat payload.')

  const combat: CombatState = {
    turn: 'player',
    round: 1,
    economy: { actionAvailable: true, bonusAvailable: true, reactionAvailable: true },
    enemyName: e.combat.enemyName,
    enemyHp: e.combat.enemyHp,
    enemyHpMax: e.combat.enemyHp,
  }
  return appendLog({ ...rs0, phase: 'mid', combat }, `Combat started: ${e.title}`)
}

function resolveVictory(rs0: RunState): RunState {
  const e = ENCOUNTERS[rs0.encounterId]
  let rs: RunState = { ...rs0, phase: 'post', combat: null }
  if (e?.signature) rs = { ...rs, usedSignatures: { ...rs.usedSignatures, [e.signature]: true } }
  if (e?.combat?.xpAward) rs = applyXp(rs, e.combat.xpAward)

  // v0 treasure: roll individual treasure based on enemy CR band and add to wallet.
  if (e?.combat?.enemyCr != null) {
    const band = INDIVIDUAL_TREASURE_BY_CR.find((b) => {
      if (e.combat!.enemyCr < b.band.minCr) return false
      if (b.band.maxCr == null) return true
      return e.combat!.enemyCr <= b.band.maxCr
    })
    if (band) {
      const rand = mulberry32((rs.seed ^ rs.player.xp ^ rs.encounterId.length) >>> 0)
      const base = rollDice(rand, band.amount.expr)
      const mult = band.amount.multiplier ?? 1
      const gained = base * mult
      const wallet = { ...rs.wallet, [band.currency]: (rs.wallet[band.currency] ?? 0) + gained }
      rs = { ...rs, wallet }
      rs = appendLog(rs, `Treasure: +${gained} ${band.currency} (roll ${band.amount.expr}${mult !== 1 ? ` * ${mult}` : ''}).`)
    }
  }

  return appendLog(rs, 'Victory.')
}

function resolveNonCombatSuccess(rs0: RunState, reason: string): RunState {
  const e = ENCOUNTERS[rs0.encounterId]
  let rs: RunState = appendLog(rs0, reason)
  rs = { ...rs, phase: 'post', combat: null }
  if (e?.nonCombat?.xpAward) rs = applyXp(rs, e.nonCombat.xpAward)
  return appendLog(rs, `Encounter resolved: ${e?.title ?? rs0.encounterId}`)
}

function enemyTurn(rs0: RunState): RunState {
  const c0 = rs0.combat
  if (!c0) return rs0

  const rand = mulberry32((rs0.seed ^ c0.round ^ c0.enemyHpMax) >>> 0)
  const roll = d20(rand)
  const hit = roll >= 9 // placeholder "AC"
  const dmg = hit ? 2 + Math.floor(rand() * 5) : 0 // 2-6
  const hp = clamp(rs0.player.hp - dmg, 0, rs0.player.hpMax)

  let rs = appendLog(rs0, `Enemy turn: roll=${roll} -> ${hit ? `hit for ${dmg}` : 'miss'}.`)
  rs = { ...rs, player: { ...rs.player, hp } }
  if (hp <= 0) {
    return appendLog({ ...rs, phase: 'post', combat: null }, 'Defeat. (WIP: end run)')
  }

  const c1: CombatState = {
    ...c0,
    turn: 'player',
    round: c0.round + 1,
    economy: { actionAvailable: true, bonusAvailable: true, reactionAvailable: true },
  }
  return appendLog({ ...rs, combat: c1 }, `Round ${c1.round}.`)
}

export function handleOption(rs0: RunState, graph: RouteGraph, optionId: string): RunState {
  const e = ENCOUNTERS[rs0.encounterId]
  const node = graph.nodes[rs0.nodeId]
  if (!node || !e) return rs0

  // Post phase: moving to next node is controlled by edge IDs.
  if (rs0.phase === 'post') {
    if (optionId === 'shortRestAndChooseNext') {
      return appendLog(rs0, 'ERROR: internal option should not be used directly.')
    }
    const edge = node.edges.find((x) => x.id === optionId)
    if (!edge) return rs0
    const rested = shortRest(rs0)
    return enterNode(rested, graph, edge.toNodeId)
  }

  // Pre-phase: non-combat resolve or start combat.
  if (rs0.phase === 'pre') {
    if (optionId === 'startCombat') return startCombat(rs0)
    if (optionId === 'careful') return resolveNonCombatSuccess(rs0, 'You proceed carefully. (WIP: skill check)')
    if (optionId === 'push') return resolveNonCombatSuccess(rs0, 'You push forward. (WIP consequences)')
    if (optionId === 'parley') return resolveNonCombatSuccess(rs0, 'You talk first. (WIP: attitude + skill checks)')
    if (optionId === 'intimidate') return resolveNonCombatSuccess(rs0, 'You bare your teeth and advance. (WIP)')
    return rs0
  }

  // Mid-phase: combat options.
  if (rs0.phase === 'mid' && rs0.combat) {
    const c0 = rs0.combat
    const economy = c0.economy

    if (optionId === 'rage') {
      if (!economy.bonusAvailable) return appendLog(rs0, 'Bonus already spent this turn.')
      if (rs0.player.ragesRemaining <= 0) return appendLog(rs0, 'No rages remaining.')
      const player = {
        ...rs0.player,
        ragesRemaining: rs0.player.ragesRemaining - 1,
        rageActive: true,
      }
      const c1: CombatState = { ...c0, economy: { ...economy, bonusAvailable: false } }
      return appendLog({ ...rs0, player, combat: c1 }, 'Rage activated.')
    }

    if (optionId === 'attack') {
      if (c0.turn !== 'player') return appendLog(rs0, 'Not your turn.')
      if (!economy.actionAvailable) return appendLog(rs0, 'Action already spent this turn.')
      const rand = mulberry32((rs0.seed ^ c0.round ^ e.id.length) >>> 0)
      const roll = d20(rand)
      const hit = roll >= 10 // placeholder "to hit" vs AC
      const base = 3 + Math.floor(rand() * 6) // 3-8
      const dmg = hit ? base + (rs0.player.rageActive ? 2 : 0) : 0
      const enemyHp = clamp(c0.enemyHp - dmg, 0, c0.enemyHpMax)
      let rs = appendLog(rs0, `You attack: roll=${roll} -> ${hit ? `hit for ${dmg}` : 'miss'}.`)
      const c1: CombatState = {
        ...c0,
        enemyHp,
        economy: { ...economy, actionAvailable: false },
      }
      rs = { ...rs, combat: c1 }
      if (enemyHp <= 0) return resolveVictory(rs)
      return rs
    }

    if (optionId === 'run') {
      if (c0.turn !== 'player') return appendLog(rs0, 'Not your turn.')
      if (!economy.actionAvailable) return appendLog(rs0, 'Action already spent this turn.')
      const rand = mulberry32((rs0.seed ^ 0xa5a5a5a5 ^ c0.round) >>> 0)
      const roll = d20(rand)
      const success = roll >= 9
      if (success) {
        return appendLog({ ...rs0, phase: 'post', combat: null }, `Retreat successful (roll=${roll}). 0 XP by default.`)
      }
      const c1: CombatState = { ...c0, economy: { ...economy, actionAvailable: false } }
      return appendLog({ ...rs0, combat: c1 }, `Retreat failed (roll=${roll}); you remain engaged.`)
    }

    if (optionId === 'endTurn') {
      if (c0.turn !== 'player') return appendLog(rs0, 'Not your turn.')
      const c1: CombatState = { ...c0, turn: 'enemy' }
      return enemyTurn({ ...rs0, combat: c1 })
    }
  }

  return rs0
}
