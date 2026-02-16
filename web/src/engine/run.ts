import { ENCOUNTERS } from '../content/encounters'
import { INDIVIDUAL_TREASURE_BY_CR } from '../content/treasure'
import { SRD_MONSTERS_BY_ID } from '../content/srd/monsters'
import { rollDice } from './dice'
import { hash32 } from './hash'
import { clamp, mulberry32 } from './rng'
import { rollD20Test, type AdvState } from './d20'
import { abilityMod, proficiencyBonusByLevel } from './stats'
import { formatCr, xpForCr } from './xp'
import type { AbilityKey, ActionEconomy, AttackProfile, Combatant, CombatState, RouteGraph, RouteNode, RunState } from './types'

const DAMAGE_TYPES: ReadonlySet<string> = new Set([
  'bludgeoning',
  'piercing',
  'slashing',
  'acid',
  'cold',
  'fire',
  'force',
  'lightning',
  'necrotic',
  'poison',
  'psychic',
  'radiant',
  'thunder',
])

function parseDamageType(dt: string | null): AttackProfile['damageType'] {
  if (!dt) return null
  return DAMAGE_TYPES.has(dt) ? (dt as AttackProfile['damageType']) : null
}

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
  const xp = rs.player.xp + gained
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

function computeCombatXpFromMonsters(
  monsters: Array<{ monsterId: string; count: number }>,
): { total: number; breakdown: string } {
  let total = 0
  const parts: string[] = []
  for (const spec of monsters) {
    const m = SRD_MONSTERS_BY_ID[spec.monsterId]
    const cr = m?.cr ?? null
    const each = xpForCr(cr)
    const gained = each * spec.count
    total += gained
    const name = m?.name ?? spec.monsterId
    parts.push(`${name} (CR ${formatCr(cr)}) x${spec.count}=${gained}`)
  }
  return { total, breakdown: parts.join(', ') }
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
    recklessActive: false,
  }
  return appendLog({ ...rs, player }, `Short rest (HP=${player.hp}/${player.hpMax}, rages=${player.ragesRemaining}).`)
}

export function appendLog(rs: RunState, line: string): RunState {
  return { ...rs, log: [...rs.log, line] }
}

function nodeToEncounterId(rs: RunState, node: RouteNode): { rs: RunState; encounterId: string } {
  if ('encounterId' in node) return { rs, encounterId: node.encounterId }

  // Pool selection: avoid repeated combat signatures if possible.
  const rand = mulberry32((rs.seed ^ hash32(node.id) ^ rs.player.level) >>> 0)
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
    // Default stats sum to 75 (per your constraint): 16+14+16+8+12+9 = 75
    player: {
      level: 1,
      xp: 0,
      hp: 15,
      hpMax: 15,
      ragesRemaining: 2,
      rageActive: false,
      recklessActive: false,
      abilities: { str: 16, dex: 14, con: 16, int: 8, wis: 12, cha: 9 },
      loadout: 'greataxe',
    },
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

function pcAcFromUnarmoredDefense(rs: RunState) {
  const base = 10 + abilityMod(rs.player.abilities.dex) + abilityMod(rs.player.abilities.con)
  const shield = rs.player.loadout === 'battleaxe_shield' ? 2 : 0
  return base + shield
}

function rageDamageBonus(level: number) {
  if (level <= 8) return 2
  if (level <= 15) return 3
  return 4
}

function newEconomy(): ActionEconomy {
  return { actionAvailable: true, bonusAvailable: true, reactionAvailable: true }
}

function buildPcCombatant(rs: RunState): Combatant {
  const prof = proficiencyBonusByLevel(rs.player.level)
  const strMod = abilityMod(rs.player.abilities.str)

  const greataxe: AttackProfile = {
    id: 'pc_greataxe',
    name: 'Greataxe',
    kind: 'melee',
    ability: 'str',
    damage: `1d12+${strMod}`,
    damageType: 'slashing',
  }

  const handaxeMain: AttackProfile = {
    id: 'pc_handaxe_main',
    name: 'Handaxe (main hand)',
    kind: 'melee',
    ability: 'str',
    damage: `1d6+${strMod}`,
    damageType: 'slashing',
  }

  // Two-weapon fighting v0: offhand attack uses bonus action; does NOT add ability mod to damage.
  // Rage damage bonus still applies if raging, since it's keyed to "attack using Strength and deal damage".
  const handaxeOff: AttackProfile = {
    id: 'pc_handaxe_off',
    name: 'Handaxe (off hand)',
    kind: 'melee',
    ability: 'str',
    damage: `1d6+0`,
    damageType: 'slashing',
  }

  // toHit computed at runtime so we can apply advantage and temporary bonuses.
  // Keep `ability` on each attack and compute: prof + ability mod.
  void prof

  const battleaxe: AttackProfile = {
    id: 'pc_battleaxe',
    name: 'Battleaxe',
    kind: 'melee',
    ability: 'str',
    damage: `1d8+${strMod}`,
    damageType: 'slashing',
  }

  const attacks =
    rs.player.loadout === 'greataxe'
      ? [greataxe]
      : rs.player.loadout === 'battleaxe_shield'
        ? [battleaxe]
        : [handaxeMain, handaxeOff]

  return {
    id: 'pc1',
    side: 'pc',
    name: 'Human Barbarian',
    ac: pcAcFromUnarmoredDefense(rs),
    hp: rs.player.hp,
    hpMax: rs.player.hpMax,
    abilities: rs.player.abilities,
    attacks,
  }
}

function buildMonsterCombatants(encounterMonsters: Array<{ monsterId: string; count: number }>): Combatant[] {
  const out: Combatant[] = []
  for (const spec of encounterMonsters) {
    const m = SRD_MONSTERS_BY_ID[spec.monsterId]
    if (!m) continue
    const ac = m.ac ?? 10
    const hp = m.hpAvg ?? 1
    const abilities: Record<AbilityKey, number> = {
      str: m.abilities.str,
      dex: m.abilities.dex,
      con: m.abilities.con,
      int: m.abilities.int,
      wis: m.abilities.wis,
      cha: m.abilities.cha,
    }
    const attacks: AttackProfile[] =
      m.attacks?.map((a, idx) => ({
        id: `${m.id}_atk_${idx}`,
        name: a.name,
        kind: 'melee',
        toHit: a.toHit,
        damage: a.damage,
        damageType: parseDamageType(a.damageType),
      })) ?? []

    for (let i = 0; i < spec.count; i++) {
      out.push({
        id: `${m.id}__${i + 1}`,
        side: 'enemy',
        name: m.name,
        ac,
        hp,
        hpMax: hp,
        abilities,
        attacks,
      })
    }
  }
  return out
}

function rollInitiative(rs: RunState, combatants: Combatant[]): Array<{ id: string; init: number }> {
  const rand = mulberry32((rs.seed ^ 0x1eaf_cafe ^ hash32(rs.nodeId) ^ hash32(rs.encounterId)) >>> 0)
  return combatants.map((c) => {
    const dexMod = abilityMod(c.abilities.dex)
    const advState = c.side === 'pc' && rs.player.level >= 7 ? 'adv' : 'none'
    const roll = rollD20Test(rand, { advState, modifiers: [{ label: 'DEX', value: dexMod }] })
    // Log initiative breakdowns separately (we'll add events next).
    return { id: c.id, init: roll.total }
  })
}

function activeCombatant(combat: CombatState): Combatant {
  const id = combat.initiativeOrder[combat.activeIndex]
  const c = id ? combat.combatants[id] : null
  if (!c) throw new Error('CombatState has no active combatant')
  return c
}

function startTurn(combat0: CombatState, actorId: string): CombatState {
  const economyById = { ...combat0.economyById, [actorId]: newEconomy() }
  let combat: CombatState = { ...combat0, economyById }
  if (actorId === 'pc1') {
    combat = { ...combat, pcMadeLightWeaponAttackThisTurn: false, enemiesHaveAdvAgainstPc: false }
  }
  return combat
}

function endTurn(combat0: CombatState): CombatState {
  const len = combat0.initiativeOrder.length
  if (len === 0) return combat0

  let idx = combat0.activeIndex
  let round = combat0.round
  for (let steps = 0; steps < len; steps++) {
    idx = (idx + 1) % len
    if (idx === 0) round += 1
    const nextId = combat0.initiativeOrder[idx]!
    const c = combat0.combatants[nextId]
    if (c && c.hp > 0) {
      let combat = { ...combat0, activeIndex: idx, round }
      combat = startTurn(combat, nextId)
      return combat
    }
  }

  // All combatants appear dead; callers should end combat explicitly.
  return combat0
}

function startCombat(rs0: RunState): RunState {
  const e = ENCOUNTERS[rs0.encounterId]
  if (!e?.combat) return appendLog(rs0, 'ERROR: tried to start combat without combat payload.')

  // Once combat begins, count this encounter signature as "seen" to enforce no repeats even on retreat.
  let rsPre: RunState = rs0
  if (e.signature) rsPre = { ...rs0, usedSignatures: { ...rs0.usedSignatures, [e.signature]: true } }

  const pc = buildPcCombatant(rsPre)
  const enemies = buildMonsterCombatants(e.combat.monsters)
  if (enemies.length === 0) return appendLog(rsPre, 'ERROR: combat encounter produced no enemies (missing SRD ids?).')

  const all = [pc, ...enemies]
  const inits = rollInitiative(rsPre, all)
  inits.sort((a, b) => b.init - a.init)
  const initiativeOrder = inits.map((x) => x.id)

  let combat: CombatState = {
    round: 1,
    initiativeOrder,
    activeIndex: 0,
    economyById: Object.fromEntries(all.map((c) => [c.id, newEconomy()])),
    combatants: Object.fromEntries(all.map((c) => [c.id, c])),
    pcMadeLightWeaponAttackThisTurn: false,
    enemiesHaveAdvAgainstPc: false,
  }
  combat = startTurn(combat, initiativeOrder[0]!)

  let rs = appendLog({ ...rsPre, phase: 'mid', combat }, `Combat started: ${e.title}`)
  rs = appendLog(rs, `Initiative order: ${initiativeOrder.join(', ')}`)
  return rs
}

function resolveVictory(rs0: RunState): RunState {
  const e = ENCOUNTERS[rs0.encounterId]
  let rs: RunState = { ...rs0, phase: 'post', combat: null }
  if (e?.signature) rs = { ...rs, usedSignatures: { ...rs.usedSignatures, [e.signature]: true } }

  if (e?.combat) {
    if (e.combat.xpAward != null) {
      rs = applyXp(rs, e.combat.xpAward)
    } else {
      const xp = computeCombatXpFromMonsters(e.combat.monsters)
      if (xp.total > 0) {
        rs = appendLog(rs, `Combat XP (by CR): ${xp.total} (${xp.breakdown}).`)
        rs = applyXp(rs, xp.total)
      } else {
        rs = appendLog(rs, 'Combat XP: 0 (missing CR data).')
      }
    }
  }

  // v0 treasure: roll individual treasure based on enemy CR band and add to wallet.
  let maxCr: number | null = null
  for (const spec of e?.combat?.monsters ?? []) {
    const m = SRD_MONSTERS_BY_ID[spec.monsterId]
    if (m?.cr == null) continue
    maxCr = maxCr == null ? m.cr : Math.max(maxCr, m.cr)
  }
  if (maxCr != null) {
    const band = INDIVIDUAL_TREASURE_BY_CR.find((b) => {
      if (maxCr! < b.band.minCr) return false
      if (b.band.maxCr == null) return true
      return maxCr! <= b.band.maxCr
    })
    if (band) {
      const rand = mulberry32((rs.seed ^ rs.player.xp ^ hash32(rs.encounterId) ^ rs.log.length) >>> 0)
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

function applyDamageToCombatant(
  rs0: RunState,
  combat0: CombatState,
  targetId: string,
  rawDamage: number,
  damageType: AttackProfile['damageType'],
): { rs: RunState; combat: CombatState; applied: number } {
  const t0 = combat0.combatants[targetId]
  if (!t0) return { rs: rs0, combat: combat0, applied: 0 }

  let applied = rawDamage
  if (targetId === 'pc1' && rs0.player.rageActive && (damageType === 'bludgeoning' || damageType === 'piercing' || damageType === 'slashing')) {
    applied = Math.floor(applied / 2)
  }

  const hp = clamp(t0.hp - applied, 0, t0.hpMax)
  const t1: Combatant = { ...t0, hp }
  const combat = { ...combat0, combatants: { ...combat0.combatants, [targetId]: t1 } }

  let rs = rs0
  if (targetId === 'pc1') {
    rs = { ...rs0, player: { ...rs0.player, hp } }
  }

  return { rs, combat, applied }
}

function resolveAttack(
  rs0: RunState,
  combat0: CombatState,
  attackerId: string,
  targetId: string,
  attack: AttackProfile,
): { rs: RunState; combat: CombatState; hit: boolean } {
  const attacker = combat0.combatants[attackerId]
  const target = combat0.combatants[targetId]
  if (!attacker || !target) return { rs: appendLog(rs0, 'ERROR: invalid attacker/target.'), combat: combat0, hit: false }

  const rand = mulberry32(
    (rs0.seed ^ combat0.round ^ hash32(attackerId) ^ hash32(targetId) ^ hash32(attack.id) ^ rs0.log.length) >>> 0,
  )

  // Determine advantage state for this attack.
  let advState: AdvState = 'none'
  if (attackerId === 'pc1' && rs0.player.recklessActive && attack.ability === 'str') advState = 'adv'
  if (attackerId !== 'pc1' && targetId === 'pc1' && combat0.enemiesHaveAdvAgainstPc) advState = 'adv'

  // Determine to-hit modifiers.
  let toHitBonus = 0
  const mods: Array<{ label: string; value: number }> = []

  if (attackerId === 'pc1') {
    const prof = proficiencyBonusByLevel(rs0.player.level)
    const ability: AbilityKey = attack.ability ?? 'str'
    const mod = abilityMod(rs0.player.abilities[ability])
    toHitBonus = prof + mod
    mods.push({ label: 'PROF', value: prof })
    mods.push({ label: String(ability).toUpperCase(), value: mod })
  } else {
    toHitBonus = attack.toHit ?? 0
    mods.push({ label: 'TO HIT', value: toHitBonus })
  }

  const d20Roll = rollD20Test(rand, { advState, modifiers: mods })
  const nat = d20Roll.chosen
  const autoHit = nat === 20
  const autoMiss = nat === 1
  const hit = autoHit ? true : autoMiss ? false : d20Roll.total >= target.ac

  let rs = appendLog(
    rs0,
    `${attacker.name} uses ${attack.name} vs ${target.name}: d20=${d20Roll.dieA}${d20Roll.dieB ? `/${d20Roll.dieB}` : ''} (${d20Roll.advState}) -> ${d20Roll.chosen} + ${mods
      .map((m) => `${m.label}${m.value >= 0 ? `+${m.value}` : `${m.value}`}`)
      .join(' ')} = ${d20Roll.total} vs AC ${target.ac} => ${hit ? 'HIT' : 'MISS'}`,
  )

  if (!hit) return { rs, combat: combat0, hit: false }

  // Damage roll
  let dmg = rollDice(rand, attack.damage)

  // Rage damage bonus applies when PC uses STR and deals damage.
  if (attackerId === 'pc1' && rs0.player.rageActive && attack.ability === 'str') {
    dmg += rageDamageBonus(rs0.player.level)
  }

  // Berserker Frenzy (level 3+) is WIP; will be added once subclass tracking exists.

  const beforeHp = target.hp
  const res = applyDamageToCombatant(rs, combat0, targetId, dmg, attack.damageType)
  rs = res.rs
  const combat = res.combat
  rs = appendLog(rs, `Damage: ${dmg} ${attack.damageType ?? ''} (target HP ${beforeHp} -> ${combat.combatants[targetId]!.hp})`)

  return { rs, combat, hit: true }
}

function enemyAiTurn(rs0: RunState): RunState {
  const c0 = rs0.combat
  if (!c0) return rs0

  const actor = activeCombatant(c0)
  if (actor.side !== 'enemy') return rs0

  const atk = actor.attacks[0]
  if (!atk) {
    const rs = appendLog(rs0, `${actor.name} has no attacks and wastes its turn.`)
    return { ...rs, combat: endTurn(c0) }
  }

  const res = resolveAttack(rs0, c0, actor.id, 'pc1', atk)
  let rs = { ...res.rs, combat: res.combat }

  if (rs.player.hp <= 0) return appendLog({ ...rs, phase: 'post', combat: null }, 'Defeat.')

  rs = { ...rs, combat: endTurn(rs.combat!) }
  return rs
}

export function handleOption(rs0: RunState, graph: RouteGraph, optionId: string): RunState {
  if (rs0.player.hp <= 0) return appendLog(rs0, 'You are defeated and cannot continue. End the run.')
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
    const actor = activeCombatant(c0)
    if (actor.id !== 'pc1') {
      // If it's not the player's turn, let the player "advance" by clicking End Turn (or any button), but don't allow actions.
      if (optionId === 'endTurn') return enemyAiTurn({ ...rs0, combat: c0 })
      return appendLog(rs0, 'Waiting for enemy turn. Use End Turn to advance.')
    }
    const economy = c0.economyById[actor.id] ?? newEconomy()

    if (optionId === 'rage') {
      if (!economy.bonusAvailable) return appendLog(rs0, 'Bonus already spent this turn.')
      if (rs0.player.ragesRemaining <= 0) return appendLog(rs0, 'No rages remaining.')
      const player = {
        ...rs0.player,
        ragesRemaining: rs0.player.ragesRemaining - 1,
        rageActive: true,
      }
      const c1: CombatState = { ...c0, economyById: { ...c0.economyById, [actor.id]: { ...economy, bonusAvailable: false } } }
      return appendLog({ ...rs0, player, combat: c1 }, 'Rage activated.')
    }

    if (optionId === 'reckless') {
      const player = { ...rs0.player, recklessActive: !rs0.player.recklessActive }
      const combat = player.recklessActive ? { ...c0, enemiesHaveAdvAgainstPc: true } : { ...c0, enemiesHaveAdvAgainstPc: false }
      return appendLog({ ...rs0, player, combat }, `Reckless Attack ${player.recklessActive ? 'ON' : 'OFF'}.`)
    }

    if (
      optionId === 'attack_greataxe' ||
      optionId === 'attack_battleaxe' ||
      optionId === 'attack_handaxe_main' ||
      optionId === 'attack_handaxe_off'
    ) {
      // Auto-equip the loadout implied by the chosen attack.
      let desiredLoadout = rs0.player.loadout
      if (optionId === 'attack_greataxe') desiredLoadout = 'greataxe'
      if (optionId === 'attack_battleaxe') desiredLoadout = 'battleaxe_shield'
      if (optionId === 'attack_handaxe_main' || optionId === 'attack_handaxe_off') desiredLoadout = 'dual_handaxe'

      let rsEquip = rs0
      let cEquip = c0
      if (desiredLoadout !== rs0.player.loadout) {
        const player = { ...rs0.player, loadout: desiredLoadout }
        rsEquip = appendLog({ ...rs0, player }, `You switch loadout to ${desiredLoadout}.`)
        // Update PC combatant sheet (AC/attacks) immediately.
        const pc = buildPcCombatant(rsEquip)
        cEquip = { ...c0, combatants: { ...c0.combatants, [pc.id]: pc } }
      }

      const isOff = optionId === 'attack_handaxe_off'
      const spend = isOff ? 'bonusAvailable' : 'actionAvailable'
      const economy2 = cEquip.economyById[actor.id] ?? economy
      if (!economy2[spend]) return appendLog(rsEquip, `${isOff ? 'Bonus' : 'Action'} already spent this turn.`)
      if (optionId === 'attack_handaxe_off' && !cEquip.pcMadeLightWeaponAttackThisTurn) {
        return appendLog(rsEquip, 'You must first make a Light weapon attack with your action before you can make an off-hand attack. (v0 rule)')
      }

      // target selection v0: first living enemy
      const targetId = cEquip.initiativeOrder.find((id) => cEquip.combatants[id]?.side === 'enemy' && cEquip.combatants[id]!.hp > 0)
      if (!targetId) return resolveVictory({ ...rs0, combat: null, phase: 'post' })

      const actor2 = cEquip.combatants[actor.id]!
      const atk2 = actor2.attacks.find((a) => a.id === `pc_${optionId.replace('attack_', '')}`)
      if (!atk2) return appendLog(rsEquip, 'ERROR: missing equipped attack profile.')

      const res = resolveAttack(rsEquip, cEquip, actor.id, targetId, atk2)
      let combat = res.combat

      // Spend economy and track light-weapon trigger for offhand.
      const nextEco = { ...economy2, [spend]: false }
      combat = { ...combat, economyById: { ...combat.economyById, [actor.id]: nextEco } }
      if (optionId === 'attack_handaxe_main') combat = { ...combat, pcMadeLightWeaponAttackThisTurn: true }

      const rs = { ...res.rs, combat }
      if (combat.combatants[targetId]!.hp <= 0) {
        // Treat as victory if no enemies remain.
        const anyAlive = Object.values(combat.combatants).some((c) => c.side === 'enemy' && c.hp > 0)
        if (!anyAlive) return resolveVictory(rs)
      }
      return rs
    }

    if (optionId === 'run') {
      if (!economy.actionAvailable) return appendLog(rs0, 'Action already spent this turn.')
      const rand = mulberry32((rs0.seed ^ 0xa5a5a5a5 ^ c0.round ^ hash32(rs0.encounterId) ^ rs0.log.length) >>> 0)
      const roll = rollD20Test(rand, { advState: 'none', modifiers: [] })
      const success = roll.chosen >= 9
      if (success) {
        return appendLog({ ...rs0, phase: 'post', combat: null }, `Retreat successful (roll=${roll.chosen}). 0 XP by default.`)
      }
      const c1: CombatState = { ...c0, economyById: { ...c0.economyById, [actor.id]: { ...economy, actionAvailable: false } } }
      return appendLog({ ...rs0, combat: c1 }, `Retreat failed (roll=${roll.chosen}); you remain engaged.`)
    }

    if (optionId === 'endTurn') {
      // End PC turn -> advance to next combatant and run AI if it's an enemy.
      let rs: RunState = { ...rs0, combat: endTurn(c0) }
      // If next actor is enemy, auto-play enemy turn(s) until PC is up again or combat ends.
      while (rs.combat && activeCombatant(rs.combat).side === 'enemy') {
        rs = enemyAiTurn(rs)
        if (rs.phase !== 'mid') break
      }
      return rs
    }
  }

  return rs0
}
