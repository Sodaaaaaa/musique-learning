// Déroulé d'une leçon : cartes d'explication (une idée par carte) → exercices avec consigne → « À retenir ».
// Utilisé seul (page Leçon) ou dans une séance (onDone appelé à la fin).
import { useState } from 'react'
import type { Lesson, LessonStep } from '../data/curriculum'
import { tipById } from '../data/tips'
import { noteLabel, noteToMidi } from '../music/notes'
import { recordExercise, recordLesson, starsFor, useStore } from '../store'
import { ExerciseView } from './ExerciseView'
import { Piano, type KeyMark } from './Piano'
import { Rich } from './Rich'
import { StaffNote } from './StaffNote'
import { Stars } from './Stars'
import { TipCard } from './TipCard'

type Phase = { t: 'step'; i: number } | { t: 'ex'; i: number } | { t: 'done' }

function StepVisual({ step }: { step: LessonStep }) {
  const { settings } = useStore()
  if (step.keys?.length) {
    const midis = step.keys.map(noteToMidi)
    const lo = Math.min(...midis)
    const hi = Math.max(...midis)
    // Du Do sous la note la plus grave jusqu'au Si (ou Do) au-dessus de la plus aiguë, au moins une octave autour du Do central.
    const from = Math.min(60, lo - (lo % 12))
    const to = Math.max(72, hi % 12 === 0 ? hi : hi + (11 - (hi % 12)))
    const marks: Record<number, KeyMark> = Object.fromEntries(midis.map((m) => [m, 'hint']))
    return <Piano from={from} to={to} marks={marks} labels />
  }
  if (step.notes?.length) {
    return (
      <div className="staff-row">
        {step.notes.map((n) => (
          <figure key={n}>
            <StaffNote note={n} />
            <figcaption>{noteLabel(n, settings.notation)}</figcaption>
          </figure>
        ))}
      </div>
    )
  }
  return null
}

export function LessonRunner({ lesson, onDone, doneLabel }: { lesson: Lesson; onDone?: (acc: number) => void; doneLabel?: string }) {
  const [phase, setPhase] = useState<Phase>({ t: 'step', i: 0 })
  const [results, setResults] = useState<number[]>([])
  const [attempt, setAttempt] = useState(0)

  const nSteps = lesson.steps.length
  const nEx = lesson.exercises.length
  const lessonAcc = results.length ? Math.min(...results) : 0

  const finishEx = (i: number) => (acc: number) => {
    const e = lesson.exercises[i]
    recordExercise({ pieceId: e.kind === 'piece' ? e.pieceId : undefined, accuracy: acc, kind: e.kind })
    setResults((r) => {
      const n = [...r]
      n[i] = Math.max(n[i] ?? 0, acc)
      return n
    })
  }
  const afterEx = (i: number) => {
    if (i + 1 < nEx) {
      setPhase({ t: 'ex', i: i + 1 })
      setAttempt((a) => a + 1)
    } else {
      recordLesson(lesson.id, Math.min(...results))
      setPhase({ t: 'done' })
    }
  }

  // Fil d'Ariane : cartes puis exercices
  const total = nSteps + nEx + 1
  const pos = phase.t === 'step' ? phase.i : phase.t === 'ex' ? nSteps + phase.i : total - 1

  return (
    <div className="lesson-runner">
      {phase.t === 'step' && phase.i === 0 && (
        <div className="lesson-meta">
          <span className="pill">⏱ {lesson.minutes} min</span>
          <span className="muted">🎯 {lesson.goal}</span>
        </div>
      )}
      <div className="lesson-progress" aria-hidden>
        {Array.from({ length: total }, (_, k) => <span key={k} className={k < pos ? 'done' : k === pos ? 'on' : ''} />)}
      </div>

      {phase.t === 'step' && (() => {
        const step = lesson.steps[phase.i]
        const last = phase.i === nSteps - 1
        return (
          <section className="card intro" key={phase.i}>
            <p className="muted small">Explication {phase.i + 1}/{nSteps}</p>
            <h2>{step.title}</h2>
            {step.text.map((t, k) => <Rich key={k} text={t} />)}
            <StepVisual step={step} />
            <div className="actions step-nav">
              {phase.i > 0 && <button data-back className="btn" onClick={() => setPhase({ t: 'step', i: phase.i - 1 })}>← Retour</button>}
              <button data-pedal className="btn primary big" onClick={() => setPhase(last ? { t: 'ex', i: 0 } : { t: 'step', i: phase.i + 1 })}>
                {last ? 'À toi de jouer ! →' : 'Suivant →'}
              </button>
            </div>
          </section>
        )
      })()}

      {phase.t === 'ex' && (() => {
        const i = phase.i
        const ex = lesson.exercises[i]
        const current = results[i]
        return (
          <section className="exercise">
            <h2>
              <span className="muted">Exercice{nEx > 1 ? ` ${i + 1}/${nEx}` : ''} · </span>
              {ex.title}
            </h2>
            {ex.howto && <div className="howto"><Rich text={ex.howto} /></div>}
            {ex.kind !== 'piece' && current !== undefined ? (
              <div className="card result-card">
                <Stars n={starsFor(current)} />
                <p><strong>{Math.round(current * 100)} %</strong> de réussite du premier coup</p>
                <div className="actions">
                  <button data-back className="btn" onClick={() => { setResults((r) => { const n = [...r]; n.splice(i, 1); return n }); setAttempt((a) => a + 1) }}>Recommencer</button>
                  <button data-pedal className="btn primary" onClick={() => afterEx(i)} disabled={starsFor(current) < 1}>Continuer →</button>
                </div>
                {starsFor(current) < 1 && <p className="muted small">Il faut au moins 50 % pour continuer. Relis la consigne et réessaie, tu vas y arriver !</p>}
              </div>
            ) : (
              <ExerciseView key={`${i}-${attempt}`} ex={ex} onFinish={finishEx(i)} />
            )}
            {ex.kind === 'piece' && current !== undefined && (
              <div className="actions end">
                {starsFor(current) < 1 && <span className="muted small">Au moins 50 % de précision pour continuer : rejoue (pédale ou touche Si tout à gauche).</span>}
                <button data-pedal className="btn primary" onClick={() => afterEx(i)} disabled={starsFor(current) < 1}>Continuer →</button>
              </div>
            )}
            <p className="small"><button className="link" onClick={() => setPhase({ t: 'step', i: 0 })}>↺ Relire les explications</button></p>
          </section>
        )
      })()}

      {phase.t === 'done' && (
        <section className="card result-card big">
          <h2>Leçon terminée ! 🎉</h2>
          <Stars n={starsFor(lessonAcc)} />
          <p>+{starsFor(lessonAcc) * 10} XP</p>
          <div className="recap">
            <h3>📌 À retenir</h3>
            <ul>{lesson.recap.map((r, k) => <li key={k}><Rich text={r} inline /></li>)}</ul>
          </div>
          {lesson.tipId && tipById(lesson.tipId) && <TipCard tip={tipById(lesson.tipId)!} compact />}
          <div className="actions">
            <button data-back className="btn" onClick={() => { setResults([]); setPhase({ t: 'step', i: 0 }) }}>Refaire la leçon</button>
            {onDone && <button data-pedal className="btn primary big" onClick={() => onDone(lessonAcc)}>{doneLabel ?? 'Continuer →'}</button>}
          </div>
        </section>
      )}
    </div>
  )
}
