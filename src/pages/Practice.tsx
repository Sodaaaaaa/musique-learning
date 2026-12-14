import { useMemo, useState } from 'react'
import { go } from '../router'
import { quizLessonsFor, recordExercise, starsFor, unlockedReadingPool, useStore } from '../store'
import { Quiz } from '../components/Quiz'
import { NoteReading } from '../components/NoteReading'
import { KeyFinder } from '../components/KeyFinder'
import type { ExerciseDetails } from '../music/speed'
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
  const [result, setResult] = useState<{ acc: number; correct: number; total: number; note?: string } | null>(null)
  const [run, setRun] = useState(0)
  // Leçons du quiz : tirées une fois par essai (sinon le quiz changerait à chaque mise à jour).
  const quizIds = useMemo(() => (sub === 'quiz' ? quizLessonsFor(s) : []), [run, sub]) // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (acc: number, d?: ExerciseDetails) => {
    recordExercise({ accuracy: acc, kind: sightLevel ? 'sight' : sub && EXTRA[sub] ? EXTRA[sub].ex.kind : sub === 'touches' ? 'keys' : 'reading', challengeScore: sub === 'defi' ? d?.correct : undefined })
    setResult({ acc, correct: d?.correct ?? 0, total: d?.total ?? 0, note: d?.note })
  }
  const again = () => {
    setResult(null)
    setRun((r) => r + 1)
  }

  const body = () => {
    if (sub === 'quiz') {
      return (
        <>
          <p className="muted">Quelques questions sur des leçons déjà faites. On répond en jouant au piano ! Les notions ratées reviennent plus vite.</p>
          <Quiz key={run} lessonIds={quizIds} count={6} />
          <div className="actions end"><button className="btn" onClick={() => setRun((r) => r + 1)}>Nouveau quiz</button></div>
        </>
      )
    }
    if (result)
      return (
        <div className="card result-card">
          <Stars n={starsFor(result.acc)} />
          <p>
            <strong>{Math.round(result.acc * 100)} %</strong>{result.note ? ` · ${result.correct}/${result.total} justes du premier coup` : ' du premier coup'}
            {sub === 'defi' && <> · <strong>{result.correct}</strong> notes en 60 secondes</>}
          </p>
          {result.note && <p className="small speed-note">{result.note}</p>}
          <div className="actions">
            <button data-pedal className="btn primary" onClick={again}>Encore !</button>
            <button className="btn" onClick={() => go('/entrainement')}>Autre exercice</button>
          </div>
        </div>
      )
    const pool = unlockedReadingPool(s)
    if (sub === 'adaptatif') return <NoteReading key={run} pool={pool} rounds={20} onFinish={finish} />
    if (sub === 'defi') return <NoteReading key={run} pool={pool} durationSec={60} onFinish={finish} />
    if (sub === 'touches') return <KeyFinder key={run} targets={['C', 'D', 'E', 'F', 'G', 'A', 'B'] as Letter[]} rounds={20} onFinish={finish} />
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
    const title = sightLevel ? `Déchiffrage · niveau ${sightLevel}` : sub === 'dechiffrage' ? 'Déchiffrage' : sub === 'adaptatif' ? 'Lecture adaptée à ton niveau' : sub === 'defi' ? 'Défi 60 secondes' : sub === 'touches' ? 'Trouver les touches' : sub === 'quiz' ? 'Quiz de révision' : EXTRA[sub]?.title ?? RANGES.find((r) => r.id === sub)?.label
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
      <p className="muted">Des exercices courts, à faire quand tu veux, en plus des séances.</p>
      <button className="card tile free-play-tile" onClick={() => go('/libre')}>
        <span className="tile-icon" aria-hidden>🎹</span>
        <span className="tile-body">
          <strong>Jeu libre</strong>
          <span className="muted small">Joue ce que tu veux : tes notes s’écrivent sur la portée, les accords sont reconnus. Avec enregistrement (fichier MIDI) et métronome / batterie.</span>
        </span>
        <span className="go" aria-hidden>→</span>
      </button>
      {([
        ['Lire', [
          ['adaptatif', '🎯', 'Lecture adaptée', `20 notes parmi celles que tu as apprises (${pool.map((n) => noteLabel(n, s.settings.notation)).join(', ')}). Celles que tu rates reviennent plus souvent.`, 'violet'],
          ['defi', '⏱', 'Défi 60 secondes', 'Combien de notes arriveras-tu à lire en une minute ?', 'gold'],
          ['dechiffrage', '👀', 'Déchiffrage', 'Des partitions inédites, de plus en plus riches (10 niveaux). Pour apprendre à lire n’importe quel morceau.', 'violet'],
          ['quiz', '❓', 'Quiz de révision', 'Des questions sur tes leçons, auxquelles tu réponds en jouant. Pour ne rien oublier.', 'gold'],
          ['touches', '🎹', 'Trouver les touches', 'Repérer les 7 notes sur le clavier, sans partition.', 'slate'],
        ]],
        ['Rythme', [
          ['rythme', '🥁', 'Rythme', 'Tape des rythmes sur n’importe quelle touche, avec le métronome. Une nouvelle suite à chaque fois.', 'rose'],
          ['valse', '💃', 'Rythme à 3 temps', 'Des rythmes de valse : UN-deux-trois.', 'rose'],
        ]],
        ['Oreille et toucher', [
          ['oreille', '👂', 'Jouer d’oreille', 'Écoute quelques notes, rejoue-les. Comme un perroquet musicien !', 'green'],
          ['pedale', '🦶', 'Pédale', 'Changer la pédale juste après l’accord, pour un son lié sans mélange.', 'slate'],
          ['nuances', '🎚️', 'Nuances', 'Joue doux, moyen ou fort : ton piano MIDI mesure ta force de frappe.', 'gold'],
        ]],
      ] as const).map(([group, items]) => (
        <section key={group} className="practice-group">
          <h2 className="group-title">{group}</h2>
          <div className="grid">
            {items.map(([id, emoji, title, text, hue]) => (
              <button key={id} className={`card tile practice-tile hue-${hue}`} onClick={() => go(`/entrainement/${id}`)}>
                <span className="tile-icon" aria-hidden>{emoji}</span>
                <span className="tile-body">
                  <strong>{title}</strong>
                  <span className="muted small">{text}</span>
                  {id === 'adaptatif' && weak.length > 0 && <span className="small">À travailler : {weak.map((w) => `${noteLabel(w.n, s.settings.notation, true)} (${Math.round(w.rate * 100)} %)`).join(', ')}</span>}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <h2 className="group-title">Lecture libre</h2>
      <div className="chips">
        {RANGES.map((r) => (
          <button key={r.id} className="chip" onClick={() => go(`/entrainement/${r.id}`)}>
            {r.label}
          </button>
        ))}
      </div>
    </div>
  )
}
