import type { Encounter } from '../engine/types'

export const ENCOUNTERS: Record<string, Encounter> = {
  enc_entrance: {
    id: 'enc_entrance',
    title: 'Dungeon Entrance',
    kind: 'hazard',
    scene: { pre: 'pre: archway', mid: 'mid: -', post: 'post: inside' },
    text: {
      pre: 'A cold draft spills from the arch. Something skitters in the dark. You can push forward or proceed carefully.',
      mid: '',
      post: 'You pass the threshold. The air tastes of old stone.',
    },
    nonCombat: { xpAward: 10 },
    options: [
      { id: 'careful', label: 'Proceed carefully (WIP check)', allowedPhases: ['pre'] },
      { id: 'push', label: 'Push forward', allowedPhases: ['pre'] },
      { id: 'continue', label: 'Continue', allowedPhases: ['post'] },
    ],
  },

  enc_rats: {
    id: 'enc_rats',
    title: 'Rats in the Hall',
    kind: 'combat',
    signature: 'ratx3',
    scene: { pre: 'pre: corridor', mid: 'mid: melee', post: 'post: quiet' },
    text: {
      pre: 'A knot of rats spills from a cracked wall. They hiss and surge toward you.',
      mid: 'Combat: choose your actions. Rage is suggested in round 1 if you want it.',
      post: 'The corridor is still again. You wipe blood from your forearm.',
    },
    combat: { monsters: [{ monsterId: 'swarm_of_rats__mm', count: 1 }] },
    options: [
      { id: 'startCombat', label: 'Fight', allowedPhases: ['pre'] },
      { id: 'attack_greataxe', label: 'Action: Attack (Greataxe)', allowedPhases: ['mid'], cost: { action: true } },
      { id: 'attack_battleaxe', label: 'Action: Attack (Battleaxe + Shield)', allowedPhases: ['mid'], cost: { action: true } },
      { id: 'attack_handaxe_main', label: 'Action: Attack (Handaxe main hand)', allowedPhases: ['mid'], cost: { action: true } },
      { id: 'attack_handaxe_off', label: 'Bonus: Attack (Handaxe off hand)', allowedPhases: ['mid'], cost: { bonus: true } },
      { id: 'rage', label: 'Bonus: Rage', allowedPhases: ['mid'], cost: { bonus: true } },
      { id: 'reckless', label: 'Toggle: Reckless Attack', allowedPhases: ['mid'] },
      { id: 'run', label: 'Action: Run', allowedPhases: ['mid'], cost: { action: true } },
      { id: 'endTurn', label: 'End Turn', allowedPhases: ['mid'] },
      { id: 'continue', label: 'Continue', allowedPhases: ['post'] },
    ],
  },

  enc_skeleton: {
    id: 'enc_skeleton',
    title: 'Rattling Bones',
    kind: 'combat',
    signature: 'skeletonx1',
    scene: { pre: 'pre: ossuary', mid: 'mid: clash', post: 'post: dust' },
    text: {
      pre: 'A skeleton rises from a broken niche, sword scraping stone as it advances.',
      mid: 'Combat: it fights without fear.',
      post: 'The bones collapse into a heap.',
    },
    combat: { monsters: [{ monsterId: 'skeleton__mm', count: 1 }] },
    options: [
      { id: 'startCombat', label: 'Fight', allowedPhases: ['pre'] },
      { id: 'attack_greataxe', label: 'Action: Attack (Greataxe)', allowedPhases: ['mid'], cost: { action: true } },
      { id: 'attack_battleaxe', label: 'Action: Attack (Battleaxe + Shield)', allowedPhases: ['mid'], cost: { action: true } },
      { id: 'attack_handaxe_main', label: 'Action: Attack (Handaxe main hand)', allowedPhases: ['mid'], cost: { action: true } },
      { id: 'attack_handaxe_off', label: 'Bonus: Attack (Handaxe off hand)', allowedPhases: ['mid'], cost: { bonus: true } },
      { id: 'rage', label: 'Bonus: Rage', allowedPhases: ['mid'], cost: { bonus: true } },
      { id: 'reckless', label: 'Toggle: Reckless Attack', allowedPhases: ['mid'] },
      { id: 'run', label: 'Action: Run', allowedPhases: ['mid'], cost: { action: true } },
      { id: 'endTurn', label: 'End Turn', allowedPhases: ['mid'] },
      { id: 'continue', label: 'Continue', allowedPhases: ['post'] },
    ],
  },

  enc_scouts: {
    id: 'enc_scouts',
    title: 'Nervous Scouts',
    kind: 'social',
    scene: { pre: 'pre: torchlight', mid: 'mid: -', post: 'post: passage' },
    text: {
      pre: 'Three armed figures raise their weapons, then hesitate. They look hungry, not eager.',
      mid: '',
      post: 'You move on with a clearer path ahead.',
    },
    nonCombat: { xpAward: 30 },
    options: [
      { id: 'parley', label: 'Parley (WIP Persuasion/Deception)', allowedPhases: ['pre'] },
      { id: 'intimidate', label: 'Glare and advance (WIP)', allowedPhases: ['pre'] },
      { id: 'continue', label: 'Continue', allowedPhases: ['post'] },
    ],
  },
}
