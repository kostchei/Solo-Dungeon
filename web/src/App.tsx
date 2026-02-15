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
            This is a scaffold. Next steps: real encounter data, XP by CR, action/bonus/reaction rules, and uniqueness
            enforcement for combat signatures.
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
                  {run.combat ? ` | turn=${run.combat.turn} | round=${run.combat.round}` : ''}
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
              {run.phase !== 'post'
                ? encounter?.options
                    .filter((o) => o.allowedPhases.includes(run.phase))
                    .map((o) => {
                      const disabled =
                        run.combat?.turn === 'enemy' ||
                        (o.cost?.action && !run.combat?.economy.actionAvailable) ||
                        (o.cost?.bonus && !run.combat?.economy.bonusAvailable)
                      return (
                        <button key={o.id} className="btn" onClick={() => onOption(o.id)} disabled={disabled}>
                          {o.label}
                        </button>
                      )
                    })
                : graph.nodes[run.nodeId]?.edges.map((edge) => (
                    <button key={edge.id} className="btn" onClick={() => onOption(edge.id)}>
                      {edge.label}
                    </button>
                  ))}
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
              <div className="k">GP</div>
              <div className="v">{run.wallet.gp}</div>
              <div className="k">PP</div>
              <div className="v">{run.wallet.pp}</div>
            </div>

            {run.combat ? (
              <>
                <div className="sectionTitle" style={{ marginTop: 16 }}>
                  Enemy
                </div>
                <div className="kv">
                  <div className="k">Name</div>
                  <div className="v">{run.combat.enemyName}</div>
                  <div className="k">HP</div>
                  <div className="v">
                    {run.combat.enemyHp}/{run.combat.enemyHpMax}
                  </div>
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
