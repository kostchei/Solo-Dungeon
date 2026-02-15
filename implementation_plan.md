# Implementation Plan (Rules Kernel -> Playable Game)

This document captures the "mechanical breakdown into implementable functions" and maps it to concrete modules in the
`Solo_Dungeon/web` codebase. Everything else (Barbarian features, monsters, traps) plugs into these primitives as
exceptions.

## A. Mechanical Function Inventory

### 1) Core Loop / Scene Graph
- `presentScene(state): SceneViewModel` (text + options + visible stats)
- `acceptPlayerIntent(state, intent): PendingResolution`
- `resolveIntent(state, pending): ResolutionResult`
- `applyOutcome(state, outcome): State` (HP/resources/flags/inventory)
- `appendNarration(log, outcome): LogEntry[]`

### 2) Dice + Rounding
- `rollDice(expr, rng): number`
- `rollPercent(rng): 1..100`
- `roundDown(n): number` (default), `roundUp(n): number` (only if explicitly required)
- `parseDiceNotation("3d8+5"): {count,sides,mod}`

### 3) Ability Scores and Modifiers
- `abilityMod(score): number`
- `computeDerivedStats(character): {ac, hpMax, speed, profBonus, saveMods, skillMods, attackMods}`

### 4) Proficiency
- `proficiencyBonusByLevel(level): number` (use `Solo_Dungeon/Proficiency_Bonus.md`)
- `proficiencyBonusByCr(cr): number` (for monsters)
- `applyProficiency(base, hasProf, multiplier=1): number` (enforce "doesn't stack")

### 5) Advantage / Disadvantage
- `resolveAdvantageState(sources): 'adv'|'dis'|'none'` (cancel if both)
- `rollD20Test(rng, {advState, modifiers[]}): {d20a, d20b?, chosen, total}`
- `applyRerollToOneDie(testRoll, rng): testRoll` (heroic inspiration style)

### 6) D20 Tests
- `abilityCheck(state, {ability, skill?, dc, advState, bonuses}): CheckResult`
- `savingThrow(state, {ability, dc, advState, bonuses}): SaveResult`
- `attackRoll(state, {attack, targetAc, advState, bonuses}): AttackResult`
- `compareToTarget(total, target): boolean`

### 7) Combat Engine (Turn/Round Structure)
- `rollInitiative(combatants, rng): InitiativeOrder` (include class features like Feral Instinct as modifiers/adv)
- `startCombat(state, encounter): CombatState`
- `startTurn(combat, actorId): CombatState` (reset action/bonus/reaction availability)
- `endTurn(combat): CombatState` (advance initiative pointer; increment round when wraps)
- `chooseAction(state, combat, choice): PendingResolution`
- `resolveAction(state, combat, pending): {state, combat, events}`

### 8) Multiple Enemies + Targeting
- `selectTarget(combat, constraints): TargetId`
- `applyDamage(state, {targetId, amount, type}): State` (resistance/vulnerability/immunity)
- `applyCondition(state, {targetId, condition, duration}): State`
- `removeDead(combat): CombatState`
- `checkCombatEnd(combat): 'ongoing'|'victory'|'defeat'|'retreat'`

### 9) Action Catalog (Registry)
Implement as a registry so encounters/features can add/override:
- `getAvailableActions(state, combat): ActionChoice[]`
- `resolveAttackAction(...)`
- `resolveHideAction(...)` (Stealth check vs Perception)
- `resolveInfluenceAction(...)` (social check vs DC; affects attitude/outcome)
- `resolveReadyAction(...)` (stores trigger+action; executes later as reaction interrupt)

### 10) Social Interaction (Attitude)
- `rollInitialAttitude(rng, modifiers): 'hostile'|'indifferent'|'friendly'` (from `Solo_Dungeon/Intial Attitude.md`)
- `influenceNpc(state, {skill, dc, approach}): {newAttitude?, consequence}`

### 11) Traps/Hazards (5etools)
- `triggerTrap(state, trapId): TrapInstance`
- `resolveTrap(trap, state, rng): {checks/saves -> damage/conditions -> outcome}`
- `renderTrapInfo(trap): {telegraph, counterplay, dc, damage}`

### 12) Exceptions Beat General Rules (Hooks)
Hook system:
- `applyRuleHooks(phase, context): context`
  - modify advantage/disadvantage
  - modify modifiers (Rage adds damage, Reckless changes adv states)
  - inject reactions (Retaliation trigger)
  - change which ability is used (Primal Knowledge: use STR for certain skills while raging)

### 13) Player-Facing "What Happened" Interface (Events)
Represent each action as atomic events:
- `AttackDeclared(weapon, mode)`
- `D20Rolled(dieA, dieB?, chosen, advState)`
- `ToHitComputed(total, breakdown[])`
- `HitOrMiss(targetAc, hit)`
- `DamageRolled(expr, rolls[], flatBonuses[], total, type)`
- `DamageApplied(beforeHp, afterHp, resistApplied)`

Render helpers:
- `eventsToLogLines(events): string[]`
- `eventsToUiPanels(events): {attackCard, rollBreakdown, damageBreakdown}`

## B. Mapping to Current Codebase

Existing modules:
- Dice: `web/src/engine/dice.ts` (extend to support percentiles + round helpers)
- RNG: `web/src/engine/rng.ts`
- Run loop/combat stub: `web/src/engine/run.ts` (will be replaced with full combatants + initiative)
- Types: `web/src/engine/types.ts`
- SRD monsters extract output: `web/src/content/srd/monsters.srd.min.json` (CR <= 10)

New modules we will add:
- D20 tests: `web/src/engine/d20.ts`
- Modifiers/derived stats: `web/src/engine/stats.ts`
- Combat system: `web/src/engine/combat/*.ts`
- Actions registry: `web/src/engine/actions/*.ts`
- Rules hooks: `web/src/engine/hooks/*.ts`
- Trap data + resolver: `web/src/content/srd/traps.srd.min.json`, `web/src/engine/traps/*.ts`
- UI event renderer: `web/src/ui/events/*.ts`

## C. Implementation Milestones (Discrete Commits)

Milestone 1: Rules kernel primitives
1. Implement `d20` tests and advantage/disadvantage (unit tested).
2. Implement `abilityMod`, proficiency bonus lookup, and derived stat helpers for PC and monsters.
3. Introduce the event model for "what happened" and render it to log lines.

Milestone 2: Character model (Barbarian only)
1. Character sheet state: abilities, proficiencies, saves, skills, equipment.
2. Rage rules: duration/extension, resistances, damage bonus, can't cast spells (spells can be out-of-scope).
3. Reckless Attack: advantage to attacker; "attacks against you have advantage" flag for enemy turns.
4. Berserker: Frenzy, Mindless Rage, Retaliation triggers.

Milestone 3: Combat engine (multiple enemies + initiative)
1. Multiple combatants (player + N enemies) using initiative order.
2. Action economy per actor per turn (action/bonus/reaction).
3. Real attack rolls vs AC with weapon profiles and damage dice.
4. Advantage/disadvantage propagation from features and conditions.

Milestone 4: Encounters + data-driven monsters
1. Load SRD monsters from `monsters.srd.min.json`.
2. Build encounters from monster groups (multiple enemies) and compute encounter signatures.
3. Enforce "no repeated monster groups" at selection time (hard constraint).

Milestone 5: Short rest via Hit Dice
1. Track hit dice (d12) and spent dice per short rest.
2. UI to spend hit dice (or a deterministic policy toggle).
3. Rage use recovery: regain 1 rage per short rest (per `barbarian_details.md`).

Milestone 6: Traps/hazards (SRD-only extraction + resolver)
1. Extract SRD traps/hazards from 5etools `trapshazards.json`.
2. Represent trap resolution as saves/checks with DCs parsed from entries.
3. Surface trap "telegraph" and "counterplay" in the pre-frame.

## D. First Implementation Target (Next Commit)

Implement the kernel for a single combat round with real rolls, using:
- Player weapon choice: Greataxe vs two-weapon handaxes
- One SRD monster loaded from 5etools (e.g., `skeleton__mm`)
- Full event breakdown shown in UI and in log

