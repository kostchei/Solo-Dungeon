# Barbarian (2024) Notes (User-Provided)

This file contains the Barbarian class + Path of the Berserker subclass details used by the project.
It has been normalized to ASCII + Markdown formatting.

## Core Traits

Field | Value
---|---
Primary Ability | Strength
Hit Point Die | d12 per Barbarian level
Saving Throw Proficiencies | Strength, Constitution
Skill Proficiencies | Choose 2: Animal Handling, Athletics, Intimidation, Nature, Perception, Survival
Weapon Proficiencies | Simple weapons, Martial weapons
Armor Training | Light armor, Medium armor, Shields
Starting Equipment | Choose A or B: (A) Greataxe, 4 Handaxes, Explorer's Pack, and 15 GP; or (B) 75 GP

## Barbarian Features Table

Level | Proficiency Bonus | Class Features | Rages | Rage Damage | Weapon Mastery
---|---:|---|---:|---:|---:
1 | +2 | Rage, Unarmored Defense, Weapon Mastery | 2 | +2 | 2
2 | +2 | Danger Sense, Reckless Attack | 2 | +2 | 2
3 | +2 | Barbarian Subclass, Primal Knowledge | 3 | +2 | 2
4 | +2 | Ability Score Improvement | 3 | +2 | 3
5 | +3 | Extra Attack, Fast Movement | 3 | +2 | 3
6 | +3 | Subclass feature | 4 | +2 | 3
7 | +3 | Feral Instinct, Instinctive Pounce | 4 | +2 | 3
8 | +3 | Ability Score Improvement | 4 | +2 | 3
9 | +4 | Brutal Strike | 4 | +3 | 3
10 | +4 | Subclass feature | 4 | +3 | 4
11 | +4 | Relentless Rage | 4 | +3 | 4
12 | +4 | Ability Score Improvement | 5 | +3 | 4
13 | +5 | Improved Brutal Strike | 5 | +3 | 4
14 | +5 | Subclass feature | 5 | +3 | 4
15 | +5 | Persistent Rage | 5 | +3 | 4
16 | +5 | Ability Score Improvement | 5 | +4 | 4
17 | +6 | Improved Brutal Strike | 6 | +4 | 4
18 | +6 | Indomitable Might | 6 | +4 | 4
19 | +6 | Epic Boon | 6 | +4 | 4
20 | +6 | Primal Champion | 6 | +4 | 4

## Class Features (Mechanics)

### Level 1: Rage
- Bonus Action to enter if not wearing Heavy armor.
- Uses per level: per "Rages" column. Regain 1 use on Short Rest; regain all on Long Rest.
- While active:
  - Resistance to bludgeoning/piercing/slashing damage.
  - Add Rage Damage bonus to damage when you use Strength for an attack and deal damage (weapon or unarmed strike).
  - Advantage on Strength checks and Strength saving throws.
  - Can't maintain concentration; can't cast spells.
- Duration:
  - Lasts until end of your next turn; can be extended each round by:
    - making an attack roll against an enemy, or
    - forcing an enemy to make a saving throw, or
    - taking a Bonus Action to extend
  - Ends early if you don Heavy armor or have Incapacitated.
  - Up to 10 minutes.

### Level 1: Unarmored Defense
- While not wearing armor: AC = 10 + Dex mod + Con mod.
- Can still use a shield.

### Level 1: Weapon Mastery
- Can use mastery properties of 2 kinds of Simple or Martial Melee weapons (choice can change on Long Rest).
- Number of weapon types increases per table.

### Level 2: Danger Sense
- Advantage on Dexterity saving throws unless Incapacitated.

### Level 2: Reckless Attack
- On first attack roll of your turn, you can attack recklessly:
  - Advantage on Strength-based attack rolls until start of your next turn.
  - Attack rolls against you have advantage during that time.

### Level 3: Barbarian Subclass
- Gain subclass features at subclass levels.

### Level 3: Primal Knowledge
- Gain proficiency in one additional Barbarian skill from the level 1 list.
- While raging, you can make checks with these skills as Strength checks:
  - Acrobatics, Intimidation, Perception, Stealth, Survival

### Level 4/8/12/16: Ability Score Improvement
- Gain the ASI feat or another feat you qualify for.

### Level 5: Extra Attack
- Attack twice when you take the Attack action.

### Level 5: Fast Movement
- Speed +10 while not wearing Heavy armor.

### Level 7: Feral Instinct
- Advantage on Initiative rolls.

### Level 7: Instinctive Pounce
- As part of the Bonus Action used to enter Rage, you can move up to half your Speed.

### Level 9: Brutal Strike
- If you use Reckless Attack, you can forgo advantage on one Strength-based attack roll on your turn (must not have disadvantage).
- On hit, deal extra 1d10 damage (same type as weapon/unarmed strike), and choose one effect:
  - Forceful Blow: push target 15 feet straight away; then you can move up to half your speed straight toward the target without OAs.
  - Hamstring Blow: target speed reduced by 15 feet until start of your next turn (only 1 at a time).

### Level 11: Relentless Rage
- If you drop to 0 HP while raging and don't die outright: Con save DC 10.
- On success: HP becomes 2 * Barbarian level.
- DC increases by 5 each use after the first; resets to 10 on Short or Long Rest.

## Subclass: Path of the Berserker (Mechanics)

### Level 3: Frenzy
- If you use Reckless Attack while raging: deal extra damage to the first target you hit on your turn with a Strength-based attack.
- Extra damage: roll a number of d6 equal to your Rage Damage bonus; sum them; same damage type as the attack.

### Level 6: Mindless Rage
- While raging: immune to Charmed and Frightened.
- If you are Charmed or Frightened when you enter Rage: it ends.

### Level 10: Retaliation
- Reaction: when you take damage from a creature within 5 feet, make one melee attack against that creature.

### Level 14: Intimidating Presence
- Bonus Action: each chosen creature within 30 feet (emanation) makes Wis save:
  - DC = 8 + Str mod + proficiency bonus
  - On fail: Frightened for 1 minute; repeat save at end of each of its turns to end
- Recharge:
  - Once per Long Rest
  - Or expend a use of Rage (no action) to restore a use

