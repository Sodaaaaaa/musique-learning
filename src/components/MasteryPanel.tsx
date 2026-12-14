// Fiche de maîtrise d'un morceau : palier atteint, étape suivante, tempo, mesures difficiles, historique, révision.
import { LEVELS, dueLabel, masteryLevel, nextStep, type Hands, type NextStep, type PieceMastery, type PieceRun } from '../data/mastery'
import { togglePiecePin, useStore } from '../store'

const HANDS: Record<Hands, string> = { both: '2 mains', right: 'main droite', left: 'main gauche' }
const pct = (x: number) => `${Math.round(x * 100)} %`
const duration = (sec: number) => {
  const m = Math.round(sec / 60)
  return m < 1 ? `${Math.round(sec)} s` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}
const date = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
const runLabel = (r: PieceRun) => `${r.printed ? '📄 papier' : r.mode === 'wait' ? 'attente' : 'tempo'} · ${HANDS[r.hands]}${r.mode === 'tempo' ? ` · ${r.tempoPct} %` : ''}${r.section ? ` · m. ${r.section[0]}–${r.section[1]}` : ''}`

/** Courbe de précision des derniers passages (morceau entier). */
function Sparkline({ runs }: { runs: PieceRun[] }) {
  if (runs.length < 2) return null
  const W = 260
  const H = 60
  const x = (i: number) => 6 + (i * (W - 12)) / (runs.length - 1)
  const y = (a: number) => H - 6 - a * (H - 12)
  const d = runs.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r.acc).toFixed(1)}`).join(' ')
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Précision des derniers passages">
      <line x1="0" x2={W} y1={y(0.9)} y2={y(0.9)} className="spark-goal" />
      <path d={d} className="spark-line" />
      {runs.map((r, i) => (
        <circle key={r.t} cx={x(i)} cy={y(r.acc)} r="3.5" className={`spark-dot ${r.printed ? 'printed' : r.mode}`}>
          <title>{`${date(r.t)} — ${pct(r.acc)} (${runLabel(r)})`}</title>
        </circle>
      ))}
    </svg>
  )
}

export function MasteryPanel({ pieceId, target, tempo, onStart }: { pieceId: string; target: Hands; tempo?: number; onStart: (s: NextStep) => void }) {
  const s = useStore()
  const m: PieceMastery | undefined = s.mastery?.[pieceId]
  const lvl = masteryLevel(m)
  const next = nextStep(m, target)
  const pinned = (s.currentPieces ?? []).includes(pieceId)
  const whole = (m?.history ?? []).filter((r) => !r.section).slice(-20)
  const recent = (m?.history ?? []).slice(-5)
  const timings = recent.map((r) => r.timingMs).filter((x): x is number => x !== undefined)
  const timing = timings.length ? Math.round(timings.reduce((a, b) => a + b, 0) / timings.length) : null
  const pedals = (m?.history ?? []).map((r) => r.pedal).filter((x): x is number => x !== undefined).slice(-5)
  const pedal = pedals.length ? pedals.reduce((a, b) => a + b, 0) / pedals.length : null
  const weakMax = Math.max(1, ...Object.values(m?.weak ?? {}))
  const bpm = (p?: number) => (p && tempo ? ` (${Math.round((tempo * p) / 100)} bpm)` : '')
  const due = dueLabel(m)
  const handsList: Hands[] = target === 'both' ? ['right', 'left', 'both'] : [target]

  return (
    <section className="card mastery">
      <div className="mastery-head">
        <div>
          <span className="muted small">Maîtrise</span>
          <h2>
            {lvl}/6 · {LEVELS[lvl].name}
          </h2>
        </div>
        <button className={`btn small ${pinned ? 'on' : ''}`} onClick={() => togglePiecePin(pieceId)} title="Le morceau du moment revient dans chaque séance">
          📌 {pinned ? 'Morceau du moment' : 'Travailler en ce moment'}
        </button>
      </div>

      <ol className="ladder">
        {LEVELS.slice(1).map((l) => (
          <li key={l.n} className={l.n <= lvl ? 'done' : l.n === lvl + 1 ? 'next' : ''} title={l.how}>
            <span className="dot">{l.n <= lvl ? '✓' : l.n}</span>
            <span className="name">{l.name}</span>
          </li>
        ))}
      </ol>

      {lvl < 6 && <p className="small muted">Prochain palier : {LEVELS[lvl + 1].how}</p>}
      <div className="next-step">
        <span>
          👉 <strong>{next.label}</strong>
          {next.section && <span className="muted"> — mesures {next.section[0]} à {next.section[1]}</span>}
        </span>
        <button className="btn primary small" onClick={() => onStart(next)}>
          Préparer
        </button>
      </div>

      {m && m.runs > 0 && (
        <>
          <div className="mastery-stats">
            <div><strong>{duration(m.totalSec)}</strong><span>de travail</span></div>
            <div><strong>{m.runs}</strong><span>passage{m.runs > 1 ? 's' : ''}</span></div>
            <div><strong>{m.days.length}</strong><span>jour{m.days.length > 1 ? 's' : ''}</span></div>
            <div><strong>{date(m.firstPlayed)}</strong><span>découvert le</span></div>
            <div><strong>{date(m.lastPlayed)}</strong><span>dernier passage</span></div>
            {m.bestScore && Object.keys(m.bestScore).length > 0 && (() => {
              const [k, v] = Object.entries(m.bestScore).sort((a, b) => b[1] - a[1])[0]
              const [mode, hands, tempo] = k.split('|')
              return <div className="record"><strong>{v.toLocaleString('fr-FR')}</strong><span>record ({mode === 'printed' ? 'papier' : mode === 'wait' ? 'attente' : 'tempo'}, {HANDS[hands as Hands]}, {tempo} %)</span></div>
            })()}
            {due && <div className={due.startsWith('en retard') || due === 'aujourd’hui' ? 'due' : ''}><strong>{due}</strong><span>prochaine révision</span></div>}
          </div>

          <h3>Meilleurs résultats</h3>
          <table className="mastery-table">
            <thead>
              <tr><th></th><th>Attente</th><th>Tempo le + rapide à 90 %</th></tr>
            </thead>
            <tbody>
              {handsList.map((h) => (
                <tr key={h}>
                  <td>{HANDS[h]}</td>
                  <td>{m.best[`wait|${h}`] !== undefined ? pct(m.best[`wait|${h}`]) : '—'}</td>
                  <td>{m.bestTempo[h] ? `${m.bestTempo[h]} %${bpm(m.bestTempo[h])}` : m.best[`tempo|${h}`] !== undefined ? `pas encore (meilleur : ${pct(m.best[`tempo|${h}`])})` : '—'}</td>
                </tr>
              ))}
              <tr>
                <td>📄 papier</td>
                <td>—</td>
                <td>{m.printedTempo ? `${m.printedTempo} %${bpm(m.printedTempo)}` : m.best[`printed|${target}`] !== undefined ? `pas encore (meilleur : ${pct(m.best[`printed|${target}`])})` : '—'}</td>
              </tr>
            </tbody>
          </table>
          {m.tempoDays.length > 0 && <p className="small muted">Réussi au vrai tempo {m.tempoDays.length} jour{m.tempoDays.length > 1 ? 's' : ''} différent{m.tempoDays.length > 1 ? 's' : ''}.</p>}

          {whole.length >= 2 && (
            <>
              <h3>Précision des derniers passages</h3>
              <Sparkline runs={whole} />
              <p className="small muted legend">
                <span className="lg wait" /> attente <span className="lg tempo" /> tempo <span className="lg printed" /> papier · trait : objectif 90 %
              </p>
            </>
          )}

          {m.measures && m.measures > 1 && (
            <>
              <h3>Mesures difficiles</h3>
              {Object.keys(m.weak).length === 0 ? (
                <p className="small muted">Aucune mesure ne coince en ce moment 👌</p>
              ) : (
                <>
                  <div className="heat" style={{ gridTemplateColumns: `repeat(${Math.min(m.measures, 16)}, minmax(0, 44px))` }}>
                    {Array.from({ length: m.measures }, (_, k) => {
                      const w = m.weak[k + 1] ?? 0
                      return (
                        <button
                          key={k}
                          className="heat-cell"
                          style={{ ['--h' as string]: (w / weakMax).toFixed(2) }}
                          title={w ? `Mesure ${k + 1} : à travailler` : `Mesure ${k + 1}`}
                          onClick={() => w && onStart({ label: `Mesures ${Math.max(1, k)}–${Math.min(m.measures!, k + 2)}`, mode: 'wait', hands: target, tempoPct: 100, section: [Math.max(1, k), Math.min(m.measures!, k + 2)] })}
                        >
                          {k + 1}
                        </button>
                      )
                    })}
                  </div>
                  <p className="small muted">Plus la case est rouge, plus il y a eu de fautes récemment. Touche une case rouge pour travailler ce passage.</p>
                </>
              )}
            </>
          )}

          {(timing !== null || pedal !== null) && (
            <ul className="small mastery-notes">
              {timing !== null && (
                <li>
                  ⏱ Régularité (5 derniers passages en tempo) :{' '}
                  {Math.abs(timing) < 60 ? 'bien dans le temps 👌' : `${Math.abs(timing)} ms ${timing > 0 ? 'en retard : anticipe un peu' : 'en avance : ne te précipite pas'}`}
                </li>
              )}
              {pedal !== null && <li>🦶 Pédale bien placée : {pct(pedal)} en moyenne</li>}
            </ul>
          )}

          <details>
            <summary className="small">Historique ({m.history.length} derniers passages)</summary>
            <ul className="history small">
              {[...m.history].reverse().slice(0, 30).map((r) => (
                <li key={r.t}>
                  <span className="muted">{new Date(r.t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> · {runLabel(r)} · <strong>{pct(r.acc)}</strong>
                  {r.pedal !== undefined && ` · 🦶 ${pct(r.pedal)}`}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  )
}
