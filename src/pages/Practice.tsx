import { useState } from 'react'
import { go } from '../router'
import { recordExercise, starsFor, unlockedReadingPool, useStore } from '../store'
import { NoteReading } from '../components/NoteReading'
import { KeyFinder } from '../components/KeyFinder'
import { Stars } from '../components/Stars'
import { noteLabel, type Letter } from '../music/notes'
import { ExerciseView } from '../components/ExerciseView'
import type { Exercise } from '../data/curriculum'
import { SIGHT_LEVELS, sightLevelFor } from '../music/sightreading'

const EXTRA: Record<string, { title: string; ex: Exercise }> = {
  rythme: { title: 'Rythme à 4 temps', ex: { kind: 'rhythm', title: 'Rythme', patterns: ['q q q q', 'h h', 'q q h', 'h q q', 'q rq q rq', 'e e q h', 'q e e q q', 'w'], bars: 4, tempo: 70 } },
  valse: { title: 'Rythme à 3 temps', ex: { kind: 'rhythm', title: 'Valse', patterns: ['h q', 'q q q', 'h.', 'q h'], bars: 4, tempo: 80, beats: 3 } },
  oreille: { title: 'Jouer d’oreille', ex: { kind: 'ear', title: 'Oreille', pool: ['C4', 'D4', 'E4', 'F4', 'G4'], length: 3, rounds: 6 } },
  pedale: { title: 'La pédale', ex: { kind: 'pedal', title: 'Pédale', rounds: 6 } },
  nuances: { title: 'Doux, moyen, fort', ex: { kind: 'dynamics', title: 'Nuances', levels: ['p', 'mf', 'f'], rounds: 10 } },
}

const RANGES: { id: string; label: string; notes: string[] }[] = [
  { id: 'sol-1', label: 'Clé de sol : Do4 → Do5', notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] },
  { id: 'sol-2', label: 'Clé de sol étendue : La3 → Sol5', notes: ['A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'] },
  { id: 'fa-1', label: 'Clé de fa : Do3 → Do4', notes: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3'] },
  { id: 'fa-2', label: 'Clé de fa étendue : Mi2 → Do4', notes: ['E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3'] },
]

export function PracticePage({ sub }: { sub?: string }) {
  const s = useStore()
  const sightMax = Math.max(1, sightLevelFor((id) => (s.lessons[id]?.stars ?? 0) >= 1))
  const sightLevel = sub?.startsWith('dechiffrage-') ? Number(sub.slice(12)) : 0
  const [result, setResult] = useState<{ acc: number; correct: number; total: number } | null>(null)
  const [run, setRun] = useState(0)

  const finish = (acc: number, d?: { correct: number; total: number }) => {
    recordExercise({ accuracy: acc, kind: sightLevel ? 'sight' : sub && EXTRA[sub] ? EXTRA[sub].ex.kind : sub === 'touches' ? 'keys' : 'reading', challengeScore: sub === 'defi' ? d?.correct : undefined })
    setResult({ acc, correct: d?.correct ?? 0, total: d?.total ?? 0 })
  }
  const again = () => {
    setResult(null)
    setRun((r) => r + 1)
  }

  const body = () => {
    if (result)
      return (
        <div className="card result-card">
          <Stars n={starsFor(result.acc)} />
          <p>
            <strong>{Math.round(result.acc * 100)} %</strong> du premier coup
            {sub === 'defi' && <> · <strong>{result.correct}</strong> notes en 60 secondes</>}
          </p>
          <div className="actions">
            <button className="btn primary" onClick={again}>Encore !</button>
            <button className="btn" onClick={() => go('/entrainement')}>Autre exercice</button>
          </div>
        </div>
      )
    const pool = unlockedReadingPool(s)
    if (sub === 'adaptatif') return <NoteReading key={run} pool={pool} rounds={20} onFinish={finish} />
    if (sub === 'defi') return <NoteReading key={run} pool={pool} durationSec={60} onFinish={finish} />
    if (sub === 'touches') return <KeyFinder key={run} targets={['C', 'D', 'E', 'F', 'G', 'A', 'B'] as Letter[]} rounds={20} onFinish={(a) => finish(a)} />
    if (sightLevel) return <ExerciseView key={run} ex={{ kind: 'sight', title: 'Déchiffrage', level: sightLevel }} onFinish={finish} />
    if (sub === 'dechiffrage')
      return (
        <>
          <p className="muted">Une partition nouvelle à chaque fois, jouée en mesure. Regarde-la quelques secondes avant de lancer : clé, armure, rythmes. Puis ne t’arrête pas, même si tu rates une note.</p>
          <div className="grid">
            {SIGHT_LEVELS.map((l) => (
              <button key={l.level} className={`card tile ${l.level > sightMax ? 'locked' : ''}`} disabled={l.level > sightMax} onClick={() => go(`/entrainement/dechiffrage-${l.level}`)}>
                <h3>{l.level > sightMax ? '🔒 ' : ''}Niveau {l.level} · {l.label}</h3>
                <p className="muted small">{l.detail}</p>
              </button>
            ))}
          </div>
        </>
      )
    if (sub && EXTRA[sub]) return <ExerciseView key={run} ex={EXTRA[sub].ex} onFinish={finish} />
    const range = RANGES.find((r) => r.id === sub)
    if (range) return <NoteReading key={run} pool={range.notes} rounds={20} onFinish={finish} />
    return null
  }

  if (sub) {
    const title = sightLevel ? `Déchiffrage · niveau ${sightLevel}` : sub === 'dechiffrage' ? 'Déchiffrage' : sub === 'adaptatif' ? 'Lecture adaptée à ton niveau' : sub === 'defi' ? 'Défi 60 secondes' : sub === 'touches' ? 'Trouver les touches' : EXTRA[sub]?.title ?? RANGES.find((r) => r.id === sub)?.label
    return (
      <div className="page">
        <p className="crumbs"><a href="#/entrainement">← Entraînement</a></p>
        <h1>{title}</h1>
        {body()}
      </div>
    )
  }

  const pool = unlockedReadingPool(s)
  const weak = Object.entries(s.noteStats)
    .filter(([, st]) => st.seen >= 3)
    .map(([n, st]) => ({ n, rate: st.correct / st.seen }))
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 3)

  return (
    <div className="page">
      <h1>Entraînement</h1>
      <div className="grid">
        <button className="card tile" onClick={() => go('/entrainement/adaptatif')}>
          <h2>🎯 Lecture adaptée</h2>
          <p className="muted">20 notes parmi celles que tu as apprises ({pool.map((n) => noteLabel(n, s.settings.notation)).join(', ')}). Celles que tu rates reviennent plus souvent.</p>
          {weak.length > 0 && <p className="small">À travailler : {weak.map((w) => `${noteLabel(w.n, s.settings.notation, true)} (${Math.round(w.rate * 100)} %)`).join(', ')}</p>}
        </button>
        <button className="card tile" onClick={() => go('/entrainement/defi')}>
          <h2>⏱ Défi 60 secondes</h2>
          <p className="muted">Combien de notes arriveras-tu à lire en une minute ?</p>
        </button>
        <button className="card tile" onClick={() => go('/entrainement/touches')}>
          <h2>🎹 Trouver les touches</h2>
          <p className="muted">Repérer les 7 notes sur le clavier, sans partition.</p>
        </button>
        <button className="card tile" onClick={() => go('/entrainement/dechiffrage')}>
          <h2>👀 Déchiffrage</h2>
          <p className="muted">Des partitions inédites, de plus en plus riches (10 niveaux). Pour apprendre à lire n’importe quel morceau.</p>
        </button>
        <button className="card tile" onClick={() => go('/entrainement/rythme')}>
          <h2>🥁 Rythme</h2>
          <p className="muted">Tape des rythmes sur n’importe quelle touche, avec le métronome. Une nouvelle suite à chaque fois.</p>
        </button>
        <button className="card tile" onClick={() => go('/entrainement/valse')}>
          <h2>💃 Rythme à 3 temps</h2>
          <p className="muted">Des rythmes de valse : UN-deux-trois.</p>
        </button>
        <button className="card tile" onClick={() => go('/entrainement/oreille')}>
          <h2>👂 Jouer d’oreille</h2>
          <p className="muted">Écoute 3 notes, rejoue-les. Comme un perroquet musicien !</p>
        </button>
        <button className="card tile" onClick={() => go('/entrainement/pedale')}>
          <h2>🦶 Pédale</h2>
          <p className="muted">Changer la pédale juste après l’accord, pour un son lié sans mélange.</p>
        </button>
        <button className="card tile" onClick={() => go('/entrainement/nuances')}>
          <h2>🎚️ Nuances</h2>
          <p className="muted">Joue doux, moyen ou fort : ton piano MIDI mesure ta force de frappe.</p>
        </button>
      </div>
      <h2>Lecture libre</h2>
      <div className="grid">
        {RANGES.map((r) => (
          <button key={r.id} className="card tile" onClick={() => go(`/entrainement/${r.id}`)}>
            <h3>{r.label}</h3>
          </button>
        ))}
      </div>
    </div>
  )
}
