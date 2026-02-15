--- Encounter Difficulty ---

These budgets are used by the encounter generator to pick a unique monster group (signature) whose total "encounter XP"
is closest to the target for the player level and desired difficulty.

Party Level | Low | Moderate | High
---|---:|---:|---:
1 | 50 | 75 | 100
2 | 100 | 150 | 200
3 | 150 | 225 | 400
4 | 250 | 375 | 500
5 | 500 | 750 | 1,100
6 | 600 | 1,000 | 1,400
7 | 750 | 1,300 | 1,700
8 | 1,000 | 1,700 | 2,100
9 | 1,300 | 2,000 | 2,600
10 | 1,600 | 2,300 | 3,100
11 | 1,900 | 2,900 | 4,100
12 | 2,200 | 3,700 | 4,700
13 | 2,600 | 4,200 | 5,400
14 | 2,900 | 4,900 | 6,200
15 | 3,300 | 5,400 | 7,800
16 | 3,800 | 6,100 | 9,800
17 | 4,500 | 7,200 | 11,700
18 | 5,000 | 8,700 | 14,200
19 | 5,500 | 10,700 | 17,200
20 | 6,400 | 13,200 | 22,000

--- Core Game Loop (Run) ---

Goal: generate a branching dungeon route, run encounters one-by-one, show 3 frames per encounter (pre/mid/post), and end
the run on victory (goal reached) or defeat.

Run state (minimum):
- `seed`: deterministic run seed
- `player`: HP/resources/inventory/status/level
- `route`: encounter graph (nodes + directed edges)
- `nodeId`: current node
- `usedEncounterSignatures`: set of monster-group signatures already fought/encountered (must prevent repeats)
- `log`: append-only event log for replay/debug

### 1) Generate Dungeon Route (Branching)
Inputs: `seed`, `player.level`, desired run length (nodes), difficulty curve.
Outputs: directed acyclic graph (DAG) or shallow tree:
- Each node references an `encounterId` (or a generator query to produce one).
- Each node contains metadata: depth, target difficulty (Low/Moderate/High), tags (combat/social/trap/etc.).

Constraints:
- Ensure enough content variety so combat encounters never reuse the same monster group signature.
- Provide at least one path to the run goal (boss/goal node).
- Branches must be meaningful: different risks/rewards (more hazards vs more fights vs more social options).

### 2) Encounter Flow (Per Node)
For each node:
1. Show Pre Frame
   - Render key: `scene.pre`
   - Display situation text and actionable options (approaches).
   - Always show current HP/resources and notable statuses.

2. Resolve Non-Combat OR Enter Combat
   - If the player chooses a non-combat approach:
     - Resolve one or more checks (skill vs DC), costs, and consequences.
     - Outcomes must be explicit and logged.
     - Failure can fail-forward into: combat, trap trigger, damage, lost supplies, worse positioning, alerted enemies, etc.
   - If combat starts (by choice or consequence), proceed to combat loop.

3. Show Mid Frame
   - Render key: `scene.mid`
   - Mid frame stays visible throughout combat rounds.

4. Combat Loop (Multiple Rounds)
Combat continues until one of the end conditions is met: victory, defeat, or successful retreat.

Round structure:
- Determine initiative at combat start.
- Repeat rounds:
  - Player turn:
    - Player chooses: Action, Bonus Action, Movement (if used), and sets Reaction policy (manual prompt or preselect).
    - Assumptions are allowed but never forced. Example: suggest `Rage` as the default bonus action in round 1 if legal,
      but allow the player to override.
    - Include an explicit Retreat/Run option during the player's turn.
  - Enemy turns:
    - Enemies act using their AI; resolve attacks/saves/effects.
  - End-of-round:
    - Apply ongoing effects, check morale rules (if any), and evaluate end conditions.

Retreat/Run rules (v1-spec):
- Retreat is an explicit player choice taken on the player's turn (typically as an Action).
- Resolve an escape check (configurable): e.g., Athletics/Acrobatics vs DC, or contested vs the fastest enemy.
- On success: end combat with `outcome = retreat` (player survives; encounter is not "cleared"; apply retreat consequences).
- On failure: the player remains engaged; enemies may get a defined advantage (e.g., one free attack, or the player loses
  movement next round). Keep this rule simple and consistent.

5. Show Post Frame
   - Render key: `scene.post`
   - Display outcome summary (victory/retreat/defeat), key rolls, and state changes.

6. Conclude Encounter: Rewards, Injuries, State Changes
- Victory:
  - Roll treasure/food per encounter definition and difficulty tier.
  - Mark encounter as cleared; for combat, add `signature` to `usedEncounterSignatures`.
- Retreat:
  - Apply retreat consequence (e.g., lose the reward, take extra damage, spend supplies, route changes).
  - Decide whether the node is:
    - Not cleared and cannot be retried (recommended for "no repeats" simplicity), or
    - Not cleared and can be retried but must generate a different encounter signature.
- Defeat:
  - End run.

### 3) Apply Assumed Short Rest (Between Encounters)
After every encounter resolution (including retreat, unless the retreat rule says otherwise):
- Apply a short rest automatically.
- Healing policy (pick one for v1 and keep it deterministic):
  - Auto-spend Hit Dice up to a target HP%, or
  - Prompt player to spend Hit Dice.
- Reset short-rest features/resources as configured.

### 4) End Run
Victory:
- Goal node cleared (boss defeated, item acquired, exit reached).
Defeat:
- Player HP hits 0 (or your death model triggers), or the run ends by scripted fail state.
Output:
- Run summary: encounters faced, outcomes, loot, seed, and a replayable log.

