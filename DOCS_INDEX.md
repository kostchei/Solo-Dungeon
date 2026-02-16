# Docs Index (Legacy -> Consolidated Prompts)

This index maps original repository docs to the new agent-ready prompt docs:
- `AGENT_PROMPT_MASTER.md` (single merged prompt)
- `AGENT_PROMPT_GAMEPLAY.md` (gameplay/content prompt)
- `AGENT_PROMPT_IMPLEMENTATION.md` (coding/implementation prompt)

## Mapping

| Legacy doc | Primary consolidated location | Notes |
|---|---|---|
| `general_description_of_play.md` | `AGENT_PROMPT_MASTER.md` (`Shared Rules`, `Core Mechanics`, `GAMEPLAY_MODE`), `AGENT_PROMPT_GAMEPLAY.md` (`Core Loop`, `D20 Resolution Kernel`) | Core 5e-style kernel and resolution flow |
| `encounter_budget.md` | `AGENT_PROMPT_MASTER.md` (`Encounter Budgets`, `GAMEPLAY_MODE`), `AGENT_PROMPT_GAMEPLAY.md` (`Encounter Difficulty Budgets`, `Run State Contract`) | Difficulty budgets, run loop assumptions |
| `leveling_plan_to_11.md` | `AGENT_PROMPT_MASTER.md` (`XP Thresholds`, `GAMEPLAY_MODE`), `AGENT_PROMPT_GAMEPLAY.md` (`XP and Progression`, `Floor Model`) | XP progression and floor pacing |
| `barbarian_details.md` | `AGENT_PROMPT_MASTER.md` (`Barbarian (Berserker) Scope`), `AGENT_PROMPT_GAMEPLAY.md` (`Player Build`) and `AGENT_PROMPT_IMPLEMENTATION.md` (`Barbarian Scope`) | Character feature requirements |
| `Intial Attitude.md` | `AGENT_PROMPT_MASTER.md` (`GAMEPLAY_MODE` -> `Social Attitude`), `AGENT_PROMPT_GAMEPLAY.md` (`Social Interaction`) | Initial attitude roll table |
| `Proficiency_Bonus.md` | `AGENT_PROMPT_MASTER.md` (`Proficiency Bonus Table`), `AGENT_PROMPT_GAMEPLAY.md` (`Proficiency Bonus Table`) | Shared level/CR proficiency reference |
| `Treasure.txt` | `AGENT_PROMPT_GAMEPLAY.md` (`Treasure Guidance`) | Treasure ranges and pacing notes |
| `implementation_plan.md` | `AGENT_PROMPT_MASTER.md` (`IMPLEMENTATION_MODE`), `AGENT_PROMPT_IMPLEMENTATION.md` (entire doc) | Function inventory, module map, milestones |
| `web/README.md` | not mapped into gameplay rules | Vite/React boilerplate, not core game design |

## Recommended Usage
1. If the agent is executing gameplay or content generation, use `AGENT_PROMPT_GAMEPLAY.md`.
2. If the agent is writing/refactoring/testing code, use `AGENT_PROMPT_IMPLEMENTATION.md`.
3. If you want one file only, use `AGENT_PROMPT_MASTER.md`.
