# General Description of Play (5e Kernel, Machine-Readable Notes)

This document is a normalized (ASCII) and structured version of the general 5e play description. It is intended to be
easy to implement mechanically.

## 1. Rhythm of Play (Core Loop)

Pillars: `social`, `exploration`, `combat`.

Loop:
1. `DescribeScene(sceneState) -> Presentation`
2. `ChooseIntent(presentation, playerInput) -> Intent`
3. `ResolveIntent(intent, rulesContext) -> Outcome`
4. `ApplyOutcome(outcome, worldState) -> worldState`
5. Repeat until `combat` or `scene change` or `end state`.

## 2. Exceptions Supersede General Rules

Rule: `specific overrides general`.

Sources of specific rules (non-exhaustive):
- class features
- feats
- weapon properties
- spells
- magic items
- monster abilities

Implementation pattern:
- Compute baseline result.
- Apply ordered rule hooks which may override: ability used, advantage state, target DC/AC, damage type, conditions, etc.

## 3. Dice and Notation

Dice notation:
- `dX` is an X-sided die (e.g. `d20`).
- `NdX + K` means roll N dice of size X and add K.

Percentile:
- `d100` is commonly rolled as `d10 (tens)` + `d10 (ones)`.
- `00`+`0` represents `100`.

Rounding:
- Default: round down on fractional results unless a rule says otherwise.

D3:
- Simulate `1d3` by rolling `1d6`, divide by 2, round up.

## 4. Ability Scores and Modifiers

Abilities: `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA`.

Ability score ranges:
- PC typical: `1..20` (some monsters up to `30`).

Ability modifier calculation:
- `mod = floor((score - 10) / 2)`

Ability modifier lookup (common reference):

Score | Mod
---:|---:
1 | -5
2-3 | -4
4-5 | -3
6-7 | -2
8-9 | -1
10-11 | +0
12-13 | +1
14-15 | +2
16-17 | +3
18-19 | +4
20-21 | +5
22-23 | +6
24-25 | +7
26-27 | +8
28-29 | +9
30 | +10

## 5. D20 Tests (Core Resolution)

A D20 Test is one of:
- `ability_check`
- `saving_throw`
- `attack_roll`

Resolution steps:
1. Roll `1d20`.
2. If advantage/disadvantage applies: roll `2d20`, take higher/lower (see Section 6).
3. Add modifiers:
   - relevant ability modifier
   - proficiency bonus (if proficient)
   - circumstantial bonuses/penalties (features/spells/items/etc.)
4. Compare to target:
   - `DC` for checks/saves
   - `AC` for attacks
5. `success` if total >= target else `fail`.

Targets:
- DC: set by effect or DM.
- AC: set by armor/base formula/features.

## 6. Advantage and Disadvantage

State:
- `advantage`: roll 2d20, use higher
- `disadvantage`: roll 2d20, use lower
- `none`: roll 1d20

Rules:
- Advantage sources do not stack (still only 2d20).
- Disadvantage sources do not stack (still only 2d20).
- If both advantage and disadvantage apply: they cancel to `none` (even if multiple sources exist).
- Rerolls/replacements: if a rule lets you reroll/replace a d20, you reroll/replace only one of the dice, not both.

## 7. Proficiency

Proficiency bonus:
- Used when a creature is proficient with the relevant skill, saving throw, weapon, tool, etc.
- Cannot be added more than once to a single roll/number.
- May be multiplied/divided by a specific rule (but each at most once per use).

Reference table:
- See `Solo_Dungeon/Proficiency_Bonus.md`.

## 8. Ability Checks

Definition:
- Ability checks are used when a creature attempts a non-attack task with meaningful chance of failure.

Typical DCs:

Difficulty | DC
---|---:
Very easy | 5
Easy | 10
Medium | 15
Hard | 20
Very hard | 25
Nearly impossible | 30

Skill checks:
- A skill check is an ability check that adds proficiency if the creature is proficient in the skill.
- Skills may sometimes use a different ability than the default if the situation supports it.
  - Example: Strength (Intimidation).

## 9. Saving Throws

Definition:
- Saving throws are forced by effects/hazards; the creature typically does not choose to roll, but may choose to fail.

Common mapping (examples):
- STR: resist direct physical force
- DEX: dodge out of the way
- CON: endure toxins/hazards
- INT: recognize illusion as fake
- WIS: resist mental assault
- CHA: assert identity/force of personality

## 10. Attack Rolls and Armor Class

Attack roll ability:
- Melee weapon/unarmed strike: usually STR
- Ranged weapon: usually DEX
- Finesse weapons: STR or DEX (attacker chooses)
- Spell attacks: spellcasting ability

Proficiency:
- Add proficiency bonus to attack rolls if proficient with the weapon (or spell attack).

Armor Class (AC):
- Baseline: `AC = 10 + DEX mod`
- Armor, shields, spells, and features can modify AC.
- If multiple base AC calculations are available, choose only one.

Natural 20 / Natural 1 (attack rolls):
- Nat 20: hits regardless of modifiers/AC; is a critical hit (damage rules live in combat engine).
- Nat 1: misses regardless of modifiers/AC.

## 11. Action Economy (Action / Bonus Action / Reaction)

Action:
- You can take one action per turn.

Bonus Action:
- You can take at most one bonus action per turn.
- Only available if a feature/spell says you can take one.

Reaction:
- Triggered by specific events (e.g., opportunity attack).
- At most one reaction per round (until the start of your next turn).
- Executes immediately after its trigger unless stated otherwise.

## 12. Common Actions (Action Catalog)

Action | Summary | Typical check
---|---|---
Attack | Weapon attack or Unarmed Strike | attack roll vs AC
Dash | Gain extra movement equal to Speed for the turn | none
Disengage | Movement doesn't provoke opportunity attacks for the turn | none
Dodge | Attacks against you have disadvantage; you have advantage on Dex saves | none
Help | Aid another creature (check/attack/first aid) | varies
Hide | Attempt to become hidden | Dex (Stealth)
Influence | Attempt to alter attitude or outcome via interaction | Cha (Deception/Intimidation/Performance/Persuasion) or Wis (Animal Handling)
Magic | Cast a spell/use a magical feature | varies
Ready | Prepare action in response to trigger | varies
Search | Actively look, read, track | Wis (Insight/Medicine/Perception/Survival)
Study | Recall or analyze | Int (Arcana/History/Investigation/Nature/Religion)
Utilize | Use a nonmagical object | varies

## 13. Social Interaction (High-Level)

NPC attitude states:
- `friendly`
- `indifferent`
- `hostile`

Interaction resolution:
- Roleplay can shift context and modifiers.
- A DM may require an Influence action/check to determine outcome.

For this project:
- Initial attitude roll table is tracked separately in `Solo_Dungeon/Intial Attitude.md`.

## 14. Mechanical Function List (Implementation Targets)

These are the mechanical primitives this document implies.

### Dice
- `rollDice(expr, rng) -> int`
- `rollD20(rng) -> 1..20`
- `rollD100(rng) -> 1..100`
- `rollWithAdvState(rng, advState) -> {d20a, d20b?, chosen}`

### Modifiers
- `abilityMod(score) -> int`
- `proficiencyBonusForLevel(level) -> int`
- `proficiencyBonusForCr(cr) -> int`

### D20 tests
- `abilityCheck({ability, skill?, dc, advState, bonuses[]}) -> CheckResult`
- `savingThrow({ability, dc, advState, bonuses[]}) -> SaveResult`
- `attackRoll({ability, toHitBonus, targetAc, advState, bonuses[]}) -> AttackResult`

### Advantage/Disadvantage
- `mergeAdvSources(sources[]) -> advState`
- `cancelAdvDis(advCount, disCount) -> advState`

### Action economy
- `startTurn(actor) -> {action=true, bonus=true, reaction=true}`
- `spendAction(economy) -> economy`
- `spendBonus(economy) -> economy`
- `spendReaction(economy) -> economy`

### Combat shell
- `rollInitiative(combatants, rng) -> orderedIds[]`
- `startCombat(encounter, state) -> combatState`
- `advanceTurn(combatState) -> combatState`

