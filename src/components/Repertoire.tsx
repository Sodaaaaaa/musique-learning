// « Mon répertoire » : tous les morceaux travaillés avec leur palier, et les révisions à faire.
import { pieceById } from '../data/pieces'
import { LEVELS, dueLabel, isDue, masteryLevel, nextStep } from '../data/mastery'
import { go } from '../router'
import { currentPiece } from '../session/plan'
import { useStore } from '../store'

const mins = (sec: number) => (sec < 60 ? `${Math.round(sec)} s` : `${Math.round(sec / 60)} min`)

/** Carte d'accueil : le morceau du moment et les révisions du jour. */
export function CurrentPieceCard() {
  const s = useStore()
  const id = currentPiece(s)
  const due = Object.entries(s.mastery ?? {}).filter(([pid, m]) => isDue(m) && pid !== id && pieceById(pid))
  if (!id && !due.length) return null
  const p = id ? pieceById(id) : undefined
  const m = id ? s.mastery?.[id] : undefined
  const lvl = masteryLevel(m)
  return (
    <section className="card span2">
      {p && (
        <div className="current-piece" onClick={() => go(`/morceau/${id}`)} role="button" tabIndex={0}>
          <p className="muted small">{(s.currentPieces ?? []).includes(id!) ? '📌 Morceau du moment' : '🎵 Dernier morceau travaillé'}</p>
          <h2>{p.title}</h2>
          <div className="bar"><span style={{ width: `${(lvl / 6) * 100}%` }} /></div>
          <p className="small">Palier {lvl}/6 · {LEVELS[lvl].name} — prochaine étape : <strong>{nextStep(m).label.toLowerCase()}</strong></p>
        </div>
      )}
      {due.length > 0 && (
        <p className="small">
          🔁 À réviser aujourd’hui :{' '}
          {due.map(([pid], i) => (
            <span key={pid}>
              {i > 0 && ', '}
              <a href={`#/morceau/${pid}`}>{pieceById(pid)!.title}</a>
            </span>
          ))}{' '}
          <span className="muted">(ils reviennent aussi dans tes séances)</span>
        </p>
      )}
    </section>
  )
}

export function Repertoire() {
  const s = useStore()
  const rows = Object.entries(s.mastery ?? {})
    .map(([id, m]) => ({ id, m, lvl: masteryLevel(m), title: pieceById(id)?.title ?? s.imported.find((x) => x.id === id)?.title, tempo: pieceById(id)?.tempo }))
    .filter((r) => r.title && r.m.runs > 0)
    .sort((a, b) => Number(isDue(b.m)) - Number(isDue(a.m)) || b.lvl - a.lvl || b.m.lastPlayed - a.m.lastPlayed)
  if (!rows.length) return null
  const byLvl = (n: number) => rows.filter((r) => r.lvl >= n).length
  const total = rows.reduce((a, r) => a + r.m.totalSec, 0)
  return (
    <section className="card">
      <h2>Mon répertoire <span className="muted small">{rows.length} morceau{rows.length > 1 ? 'x' : ''} · {mins(total)} de travail</span></h2>
      <p className="small muted">
        {byLvl(6)} maîtrisé{byLvl(6) > 1 ? 's' : ''} · {byLvl(5)} au tempo · {byLvl(4)} en rythme · {byLvl(3)} dont les notes sont sues
      </p>
      <table className="mastery-table repertoire">
        <thead>
          <tr><th>Morceau</th><th>Palier</th><th className="hide-xs">Tempo</th><th className="hide-xs">Travail</th><th>Révision</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const h = r.m.target ?? 'both'
            const bt = r.m.bestTempo[h]
            return (
              <tr key={r.id} onClick={() => go(`/morceau/${r.id}`)} className="clickable">
                <td>{(s.currentPieces ?? []).includes(r.id) && '📌 '}{r.title}</td>
                <td><span className={`lvl-chip lvl-${r.lvl}`}>{r.lvl}/6</span> <span className="hide-xs small">{LEVELS[r.lvl].name}</span></td>
                <td className="hide-xs">{bt ? `${bt} %${r.tempo ? ` · ${Math.round((r.tempo * bt) / 100)} bpm` : ''}` : '—'}</td>
                <td className="hide-xs">{mins(r.m.totalSec)} · {r.m.runs}×</td>
                <td className={isDue(r.m) ? 'due-text' : 'muted'}>{dueLabel(r.m) ?? '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
