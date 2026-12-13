import { useState } from 'react'
import { ALL_LESSONS, CURRICULUM, lessonById, type Exercise } from '../data/curriculum'
import { pieceById } from '../data/pieces'
import { pieceToMusicXml } from '../music/musicxml'
import { go } from '../router'
import { isLessonUnlocked, recordExercise, recordLesson, starsFor, useStore } from '../store'
import { Stars } from '../components/Stars'
import { KeyFinder } from '../components/KeyFinder'
import { NoteReading } from '../components/NoteReading'
import { ScorePlayer } from '../components/ScorePlayer'

export function PathPage() {
  const s = useStore()
  return (
    <div className="page">
      <h1>Parcours</h1>
      <p className="muted">Pas à pas, du tout premier Do jusqu’aux morceaux à deux mains. Une leçon se débloque dès que tu as 1 étoile à la précédente.</p>
      {CURRICULUM.map((u) => (
        <section key={u.id} className="unit">
          <h2>
            <span className="emoji">{u.emoji}</span> {u.title}
          </h2>
          <div className="lessons">
            {u.lessons.map((l) => {
              const unlocked = isLessonUnlocked(s, l.id)
              const res = s.lessons[l.id]
              return (
                <button key={l.id} className={`lesson-tile ${unlocked ? '' : 'locked'} ${res?.stars ? 'done' : ''}`} disabled={!unlocked} onClick={() => go(`/lecon/${l.id}`)}>
                  <span className="lesson-title">{unlocked ? '' : '🔒 '}{l.title}</span>
                  <Stars n={res?.stars ?? 0} />
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function Rich({ text }: { text: string }) {
  return <p>{text.split(/(\*\*[^*]+\*\*)/).map((part, i) => (part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part))}</p>
}

function ExerciseView({ ex, onFinish }: { ex: Exercise; onFinish: (acc: number) => void }) {
  if (ex.kind === 'keys') return <KeyFinder targets={ex.targets} rounds={ex.rounds} onFinish={onFinish} />
  if (ex.kind === 'reading') return <NoteReading pool={ex.pool} rounds={ex.rounds} onFinish={(a) => onFinish(a)} />
  const piece = pieceById(ex.pieceId)!
  return (
    <ScorePlayer
      xml={pieceToMusicXml(piece)}
      tempo={piece.tempo}
      initialMode={ex.mode}
      initialHands={ex.hands}
      initialTempoPct={ex.tempoPct ?? 100}
      lockMode
      onFinish={(r) => onFinish(r.accuracy)}
    />
  )
}

export function LessonPage({ id }: { id: string }) {
  const lesson = lessonById(id)
  const s = useStore()
  const [phase, setPhase] = useState<'intro' | number | 'done'>('intro')
  const [results, setResults] = useState<number[]>([])
  const [attempt, setAttempt] = useState(0)
  if (!lesson) return <div className="page"><p>Leçon introuvable.</p></div>

  const idx = ALL_LESSONS.findIndex((l) => l.id === id)
  const nextL = ALL_LESSONS[idx + 1]
  const exIdx = typeof phase === 'number' ? phase : -1
  const ex = exIdx >= 0 ? lesson.exercises[exIdx] : null
  const current = exIdx >= 0 ? results[exIdx] : undefined

  const handleFinish = (acc: number) => {
    const e = lesson.exercises[exIdx]
    recordExercise({ pieceId: e.kind === 'piece' ? e.pieceId : undefined, accuracy: acc })
    setResults((r) => {
      const n = [...r]
      n[exIdx] = Math.max(n[exIdx] ?? 0, acc)
      return n
    })
  }
  const nextStep = () => {
    if (exIdx + 1 < lesson.exercises.length) {
      setPhase(exIdx + 1)
      setAttempt((a) => a + 1)
    } else {
      const acc = Math.min(...results)
      recordLesson(lesson.id, acc)
      setPhase('done')
    }
  }
  const lessonAcc = results.length ? Math.min(...results) : 0

  return (
    <div className="page lesson">
      <p className="crumbs">
        <a href="#/parcours">← Parcours</a>
      </p>
      <h1>{lesson.title}</h1>

      {phase === 'intro' && (
        <section className="card intro">
          {lesson.intro.map((t, i) => <Rich key={i} text={t} />)}
          <button className="btn primary big" onClick={() => setPhase(0)}>C’est parti !</button>
        </section>
      )}

      {ex && (
        <section className="exercise">
          <h2>
            {lesson.exercises.length > 1 && <span className="muted">Exercice {exIdx + 1}/{lesson.exercises.length} · </span>}
            {ex.title}
          </h2>
          {ex.kind !== 'piece' && current !== undefined ? (
            <div className="card result-card">
              <Stars n={starsFor(current)} />
              <p><strong>{Math.round(current * 100)} %</strong> de réussite du premier coup</p>
              <div className="actions">
                <button className="btn" onClick={() => { setResults((r) => { const n = [...r]; n.splice(exIdx, 1); return n }); setAttempt((a) => a + 1) }}>Recommencer</button>
                <button className="btn primary" onClick={nextStep} disabled={starsFor(current) < 1}>Continuer →</button>
              </div>
              {starsFor(current) < 1 && <p className="muted small">Il faut au moins 50 % pour continuer. Tu vas y arriver !</p>}
            </div>
          ) : (
            <ExerciseView key={`${exIdx}-${attempt}`} ex={ex} onFinish={handleFinish} />
          )}
          {ex.kind === 'piece' && current !== undefined && (
            <div className="actions end">
              {starsFor(current) < 1 && <span className="muted small">Au moins 50 % de précision pour continuer — clique sur Rejouer.</span>}
              <button className="btn primary" onClick={nextStep} disabled={starsFor(current) < 1}>Continuer →</button>
            </div>
          )}
        </section>
      )}

      {phase === 'done' && (
        <section className="card result-card big">
          <h2>Leçon terminée ! 🎉</h2>
          <Stars n={starsFor(lessonAcc)} />
          <p>+{starsFor(lessonAcc) * 10} XP · meilleur score : {Math.round((s.lessons[lesson.id]?.best ?? lessonAcc) * 100)} %</p>
          <div className="actions">
            <button className="btn" onClick={() => { setResults([]); setPhase('intro') }}>Refaire la leçon</button>
            {nextL ? (
              <button className="btn primary" onClick={() => { setResults([]); setPhase('intro'); go(`/lecon/${nextL.id}`) }}>Leçon suivante : {nextL.title} →</button>
            ) : (
              <button className="btn primary" onClick={() => go('/bibliotheque')}>Explorer la bibliothèque →</button>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
