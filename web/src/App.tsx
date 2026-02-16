import { useMemo, useState } from 'react'
import './App.css'
import { ENCOUNTERS } from './content/encounters'
import { buildRouteGraph } from './engine/route'
import { handleOption, initialRun } from './engine/run'
import type { RouteGraph, RunState } from './engine/types'

function App() {
  const [seedInput, setSeedInput] = useState(() => String((Date.now() >>> 0) % 1000000))
  const [run, setRun] = useState<RunState | null>(null)
  const [graph] = useState<RouteGraph>(() => buildRouteGraph())

  const activeCombatantId = useMemo(() => {
    if (!run?.combat) return null
    return run.combat.initiativeOrder[run.combat.activeIndex] ?? null
  }, [run])

  const isPcTurn = activeCombatantId === 'pc1'

  const encounter = useMemo(() => {
    if (!run) return null
    return ENCOUNTERS[run.encounterId] ?? null
  }, [run])

  function startNewRun() {
    const seed = Number.parseInt(seedInput, 10)
    setRun(initialRun(Number.isFinite(seed) ? seed : 1, graph))
  }

  function onOption(optionId: string) {
    if (!run || !encounter) return
    setRun((prev) => (prev ? handleOption(prev, graph, optionId) : prev))
  }

  return (
    <div className="app">
      <header className="header">
        <div className="title">Solo Dungeon (v0)</div>
        <div className="meta">3 frames per encounter, local browser app</div>
      </header>

      {!run ? (
        <div className="panel">
          <div className="row">
            <label className="label" htmlFor="seed">
              Seed
            </label>
            <input
              id="seed"
              className="input"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              inputMode="numeric"
            />
            <button className="btn" onClick={startNewRun}>
              Start Run
            </button>
          </div>
          <div className="hint">
            This is a scaffold. Next steps: more encounter content, real non-combat resolution (checks + consequences),
            reactions on triggers, and richer combat event summaries.
          </div>
        </div>
      ) : (
        <div className="grid">
          <section className="panel">
            <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div className="encTitle">{encounter?.title ?? 'Unknown Encounter'}</div>
            <div className="encSub">
              Node {run.nodeId} | phase={run.phase} | kind={encounter?.kind}
                  {run.combat ? ` | round=${run.combat.round}` : ''}
            </div>
              </div>
              <button className="btn btnSecondary" onClick={() => setRun(null)}>
                End Run
              </button>
            </div>

            <div className="frame">
              <div className="frameLabel">{run.phase.toUpperCase()} FRAME</div>
              <div className="frameBody">{encounter ? encounter.scene[run.phase] : '-'}</div>
            </div>

            <div className="text">
              {encounter ? encounter.text[run.phase] : 'Missing encounter.'}
            </div>

            <div className="row" style={{ flexWrap: 'wrap' }}>
              {run.phase !== 'post' ? (
                (() => {
                  const opts = (encounter?.options ?? []).filter((o) => o.allowedPhases.includes(run.phase))
                  const isCombatMid = run.phase === 'mid' && Boolean(run.combat)
                  const pcEco = run.combat?.economyById['pc1']
                  const isDual = run.player.loadout === 'dual_handaxe'

                  const actionOpts = opts.filter((o) => o.cost?.action)
                  const bonusOpts = opts.filter((o) => o.cost?.bonus)
                  const freeOpts = opts.filter((o) => !o.cost?.action && !o.cost?.bonus && o.id !== 'endTurn')
                  const endTurnOpt = opts.find((o) => o.id === 'endTurn') ?? null

                  const renderBtn = (o: (typeof opts)[number]) => {
                    const needsOffhandEnabled = o.id === 'attack_handaxe_off'
                    const disabledByEconomy =
                      (o.cost?.action && run.combat && !pcEco?.actionAvailable) ||
                      (o.cost?.bonus && run.combat && !pcEco?.bonusAvailable) ||
                      (needsOffhandEnabled && (!isDual || (run.combat && !run.combat.pcMadeLightWeaponAttackThisTurn)))

                    const disabledByTurn = isCombatMid && !isPcTurn && o.id !== 'endTurn'
                    const disabled = Boolean(disabledByEconomy || disabledByTurn)

                    let label = o.label
                    if (o.id === 'endTurn' && isCombatMid && !isPcTurn && activeCombatantId) {
                      const name = run.combat?.combatants[activeCombatantId]?.name ?? 'Enemy'
                      label = `Resolve ${name} Turn`
                    }

                    return (
                      <button key={o.id} className="btn" onClick={() => onOption(o.id)} disabled={disabled}>
                        {label}
                      </button>
                    )
                  }

                  return (
                    <>
                      {isCombatMid ? (
                        <div className="hint" style={{ marginTop: 0 }}>
                          On your turn you can take 1 Action and 1 Bonus Action. Reactions happen on triggers (WIP).
                        </div>
                      ) : null}

                      {actionOpts.length ? (
                        <div style={{ width: '100%' }}>
                          <div className="sectionTitle" style={{ marginTop: 12 }}>
                            Action
                          </div>
                          <div className="row" style={{ flexWrap: 'wrap' }}>
                            {actionOpts.map(renderBtn)}
                          </div>
                        </div>
                      ) : null}

                      {bonusOpts.length ? (
                        <div style={{ width: '100%' }}>
                          <div className="sectionTitle" style={{ marginTop: 12 }}>
                            Bonus Action
                          </div>
                          <div className="row" style={{ flexWrap: 'wrap' }}>
                            {bonusOpts.map(renderBtn)}
                          </div>
                        </div>
                      ) : null}

                      {freeOpts.length ? (
                        <div style={{ width: '100%' }}>
                          <div className="sectionTitle" style={{ marginTop: 12 }}>
                            Other
                          </div>
                          <div className="row" style={{ flexWrap: 'wrap' }}>
                            {freeOpts.map(renderBtn)}
                          </div>
                        </div>
                      ) : null}

                      {endTurnOpt ? (
                        <div style={{ width: '100%' }}>
                          <div className="sectionTitle" style={{ marginTop: 12 }}>
                            Turn
                          </div>
                          <div className="row" style={{ flexWrap: 'wrap' }}>
                            {renderBtn(endTurnOpt)}
                          </div>
                        </div>
                      ) : null}
                    </>
                  )
                })()
              ) : (
                graph.nodes[run.nodeId]?.edges.map((edge) => (
                  <button key={edge.id} className="btn" onClick={() => onOption(edge.id)}>
                    {edge.label}
                  </button>
                ))
              )}
            </div>
          </section>

          <aside className="panel">
            <div className="sectionTitle">Player</div>
            <div className="kv">
              <div className="k">Level</div>
              <div className="v">{run.player.level}</div>
              <div className="k">XP</div>
              <div className="v">{run.player.xp}</div>
              <div className="k">HP</div>
              <div className="v">
                {run.player.hp}/{run.player.hpMax}
              </div>
              <div className="k">Rages</div>
              <div className="v">{run.player.ragesRemaining}</div>
              <div className="k">Rage</div>
              <div className="v">{run.player.rageActive ? 'active' : 'off'}</div>
              <div className="k">Loadout</div>
              <div className="v">{run.player.loadout}</div>
              <div className="k">GP</div>
              <div className="v">{run.wallet.gp}</div>
              <div className="k">PP</div>
              <div className="v">{run.wallet.pp}</div>
            </div>

            {run.combat ? (
              <>
                <div className="sectionTitle" style={{ marginTop: 16 }}>
                  Combat
                </div>
                <div className="kv">
                  <div className="k">Turn</div>
                  <div className="v">
                    {activeCombatantId}{activeCombatantId === 'pc1' ? ' (you)' : ''}
                  </div>
                  <div className="k">Action</div>
                  <div className="v">{run.combat.economyById['pc1']?.actionAvailable ? 'ready' : 'spent'}</div>
                  <div className="k">Bonus</div>
                  <div className="v">{run.combat.economyById['pc1']?.bonusAvailable ? 'ready' : 'spent'}</div>
                  <div className="k">Reaction</div>
                  <div className="v">{run.combat.economyById['pc1']?.reactionAvailable ? 'ready' : 'spent'}</div>
                  <div className="k">Enemies</div>
                  <div className="v">
                    {Object.values(run.combat.combatants).filter((c) => c.side === 'enemy' && c.hp > 0).length}
                  </div>
                </div>
                <div className="log" style={{ marginTop: 10 }}>
                  {run.combat.initiativeOrder.map((id) => {
                    const c = run.combat!.combatants[id]
                    const active = id === run.combat!.initiativeOrder[run.combat!.activeIndex]
                    return (
                      <div key={id} className="logLine" style={{ opacity: active ? 1 : 0.75 }}>
                        {active ? '> ' : ''}
                        {id}: {c.name} (AC {c.ac}) HP {c.hp}/{c.hpMax}
                      </div>
                    )
                  })}
                </div>
              </>
            ) : null}

            <div className="sectionTitle" style={{ marginTop: 16 }}>
              Log
            </div>
            <div className="log">
              {run.log.slice(-12).map((line, idx) => (
                <div key={idx} className="logLine">
                  {line}
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

export default App
