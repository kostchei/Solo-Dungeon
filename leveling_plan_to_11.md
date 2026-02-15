Leveling Plan (1 -> 11)

Purpose: define how the game gets a single Barbarian (Berserker) from level 1 to level 11, including how many
encounters that implies, and the expected difficulty curve.

This document does NOT solve the "no repeating monster groups" content-volume problem; it quantifies the demand so we
can solve it next.

--- Model Choice (v1) ---

Use actual XP leveling (not milestones).

Key rule: XP is awarded for overcoming encounters, not only for killing.
- If you negotiate, sneak past, or otherwise "defeat" the encounter objective, you still gain XP.
- Retreat/run generally grants 0 XP unless the encounter defines a partial objective met.

XP-to-level table (target: level 11):

Level reached | Total XP required
---|---:
2 | 300
3 | 900
4 | 2,700
5 | 6,500
6 | 14,000
7 | 23,000
8 | 34,000
9 | 48,000
10 | 64,000
11 | 85,000

Note: if you want a different XP table (e.g., your preferred 2024 baseline), keep this table in config and treat the
numbers above as the default.

--- Floors / Tiers ---

Define floors as pacing units with an expected character level per depth.

Core idea:
- Floor N is balanced around a level N solo character.
- You *can* push deeper early (risk), and you can also linger/explore (reward), but the generator uses the floor's
  baseline to pick encounter budgets and monster CR bands.

Level-ups can happen mid-floor when XP thresholds are crossed.

Each floor has:
- 1 boss node (combat, High budget)
- 1 mini-boss node (combat, Moderate/High budget)
- 2-4 standard combats (Low/Moderate budget)
- 2-4 non-combat nodes (trap/hazard/social/stealth/barter)
- 0-2 optional nodes (side rooms) based on branching choices

Target node count per floor:
- Minimum path: 8 nodes (player takes the "short" branch).
- Maximum path: 12 nodes (player explores extra nodes).

Expected floor-to-level mapping (v1):
- Floor 1 expects level 1
- Floor 2 expects level 2
- ...
- Floor 11 expects level 11

You can generate floors beyond 11 later (post-11 content) by continuing the same pattern, but for the first edition
we only need to balance up through floor 11.

--- Encounter Mix Targets ---

Per floor (target):
- Combat: 4-6 (including mini-boss and boss)
- Non-combat: 3-6

Across levels 1-11 (10 floors), target totals:
- Combat encounters: 40-60
- Non-combat encounters: 30-60
- Total nodes visited: 80-120 (depends on branching behavior)

This is the number that drives the unique-monster-signature requirement for combat.

--- XP Awards (Rules) ---

We need XP to be:
- Deterministic (seeded), auditable (logged), and consistent across combat and non-combat outcomes.

Combat encounters:
- XP award = sum of base monster XP values in the encounter (based on each monster's CR).
- Do NOT apply the "multiple monsters" multiplier to XP awards; use it only for difficulty math if you use it at all.
  (If you want to house-rule otherwise, make it a config switch.)

Non-combat encounters (social/stealth/barter/trap/hazard):
- XP award = the encounter's `xpAward` value if the player successfully overcomes it.
- Default `xpAward` should be derived from the same difficulty budget system used for fights so the pacing stays stable.
  Example: set `xpAward` close to the floor's target Low/Moderate/High budget for that node.

Retreat/run:
- Default: 0 XP.
- Optional: partial XP (e.g., 25%-50%) if the player achieved a defined objective (stole the key, survived X rounds,
  forced morale break, etc.). This must be encounter-defined to avoid exploits.

--- Difficulty Curve ---

Per floor, use the floor's expected level as the baseline (not necessarily the player's current level).

Combat budget targets (using `encounter_budget.md`):
- Standard fights: Low/Moderate
- Mini-boss: Moderate/High
- Boss: High (with a distinct signature and unique behavior hook)

Suggested per-floor distribution:
- 2 x Low
- 2 x Moderate
- 1 x Moderate/High (mini-boss)
- 1 x High (boss)

Non-combat DCs:
- Scale DCs with tier, but keep the "best" approach achievable for the Barbarian build (STR/CON focus) by providing
  alternate skills or "pay resource instead" options.

--- Suggested CR Bands Per Floor (House Rule) ---

This is a *generator constraint* to keep fights from spiking into "swingy and unfair" territory for a solo PC.

Definitions:
- `L = expected level for the floor`
- A fight may include many creatures, but we cap the highest-CR creature in that encounter based on its role.

Solo caps (default):

Standard fight max-CR by expected level:

Expected level (L) | Max CR (standard fight)
---|---:
1 | 1/4
2 | 1/2
3 | 1/2
4 | 1
5 | 2
6 | 3
7+ | floor(L/2) (rounded down to a valid CR)

Role-based caps derived from the standard cap:
- Standard fight: highest creature CR <= `StandardMaxCR(L)`
- Mini-boss fight: highest creature CR <= `NextCR(StandardMaxCR(L))`
- Boss fight: highest creature CR <= `NextCR(NextCR(StandardMaxCR(L)))`

Where:
- `NextCR(x)` advances one step on the CR ladder: 0, 1/8, 1/4, 1/2, 1, 2, 3, 4, 5, 6, ...
- "valid CR" means one of the ladder values; for `floor(L/2)`, use the integer result as the CR.

Notes:
- These caps do not replace the encounter budget. They prevent outlier designs (e.g., a single very high-CR monster
  that either one-shots the PC or gets stun-locked).
- If the content pool is small at low levels, you can still make fights interesting by varying:
  - monster counts (within budget)
  - environment tags (cover, choke, darkness, difficult terrain)
  - objectives (survive X rounds, protect a thing, reach a door)

Pushing deeper early:
- If the player's level < L, allow entry but warn in UI ("This floor is meant for level L").
- The generator still uses floor L for budgets and CR caps; the player's choice is the risk.

Overleveling a floor:
- If the player's level > L, keep floor identity (same monster families/loot tier), but bias encounter selection toward
  the upper end of the floor budgets (Moderate/High) so it's not trivial.

--- Rewards / Rest Assumptions ---

Short rest between encounters (as in `encounter_budget.md`).
Implications:
- Per-encounter threat comes from burst damage, hazards, and attrition via limited healing/Hit Dice, not from long
  multi-encounter resource depletion in the classic 5e sense.

Treasure pacing:
- Standard fights: small drops (consumables, food, coin)
- Mini-boss: medium drop + upgrade chance
- Boss: guaranteed meaningful reward (upgrade, key item, or gold spike)

--- Boss Definition (Per Floor) ---

Each boss node should introduce ONE new rule pressure appropriate to the tier:
- L1-3: "single tough target" or "two-target coordination"
- L4-6: "hazard + enemies" (terrain effect, trap-like recurring)
- L7-9: "control pressure" (fear-like, grapples, forced movement, ranged pressure)
- L10: "multi-phase" (post frame indicates escape/second stage)

We keep visuals minimal; the "new pressure" is expressed by mechanics and clear text.

--- What We Need Next (Monster Repeat Constraint) ---

Given 40-60 combats to reach level 11, and the rule "the exact same monster or group of monsters should not be fought
twice", we will need either:
- A large pool of unique monster-group signatures, or
- A systematic way to generate "distinct signatures" (variants/templates) without feeling like cheap reskins, or
- A campaign structure where a single run is shorter (fewer combats per run) and leveling spans multiple runs.

When you're ready, pick one of these directions and we will design the encounter content system around it.
