// Déroulé d'une leçon : cartes d'explication (une idée par carte) → exercices avec consigne → « À retenir ».
// Utilisé seul (page Leçon) ou dans une séance (onDone appelé à la fin).
import { useState } from 'react'
import type { Exercise, Lesson, LessonStep } from '../data/curriculum'
import { tipById } from '../data/tips'
import { noteLabel, noteToMidi } from '../music/notes'
import { getState, recordExercise, recordLesson, recordLessonReview, starsFor, useStore } from '../store'
import { needsFullLesson, reviewExercises } from '../session/review'
import type { ExerciseDetails } from '../music/speed'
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

/** Seuil sous lequel un exercice de révision est « pas encore acquis » : on réexplique. */
const REVIEW_OK = 0.7

/**
 * `review` : leçon déjà faite, revue en séance. On saute l'explication et on refait seulement
 * ses exercices (dosés par reviewExercises). Si un exercice est raté, l'explication revient,
 * puis on réessaie. Si la révision précédente avait échoué, on refait la leçon en entier.
 */
export function LessonRunner({ lesson, onDone, doneLabel, review }: { lesson: Lesson; onDone?: (acc: number) => void; doneLabel?: string; review?: boolean }) {
  const [exercises] = useState<Exercise[]>(() => (review ? reviewExercises(lesson, getState()) : lesson.exercises))
  const [quick] = useState(() => !!review && !needsFullLesson(lesson, getState()))
  const [phase, setPhase] = useState<Phase>(quick ? { t: 'ex', i: 0 } : { t: 'step', i: 0 })
  const [results, setResults] = useState<(number | undefined)[]>([])
  // Premier essai de chaque exercice (c'est lui qui dit si la leçon est retenue).
  const [firstTries, setFirstTries] = useState<number[]>([])
  const [attempt, setAttempt] = useState(0)
  const [notes, setNotes] = useState<(string | undefined)[]>([])
  // Exercice raté en révision : on relit l'explication puis on revient à cet exercice.
  const [reteach, setReteach] = useState<number | null>(null)
  const [retaught, setRetaught] = useState<Set<number>>(new Set())

  const nSteps = lesson.steps.length
  const nEx = exercises.length
  const done = results.filter((x): x is number => x !== undefined)
  // Leçon sans exercice (installation) : lue jusqu'au bout = réussie.
  const lessonAcc = nEx === 0 ? 1 : done.length ? Math.min(...done) : 0

  const finishEx = (i: number) => (acc: number, d?: ExerciseDetails) => {
    setNotes((n) => Object.assign([...n], { [i]: d?.note }))
    const e = exercises[i]
    recordExercise({ pieceId: e.kind === 'piece' ? e.pieceId : undefined, accuracy: acc, kind: e.kind })
    setFirstTries((f) => (f[i] === undefined ? Object.assign([...f], { [i]: acc }) : f))
    setResults((r) => {
      const n = [...r]
      n[i] = Math.max(n[i] ?? 0, acc)
      return n
    })
  }
  const retry = (i: number) => {
    setResults((r) => Object.assign([...r], { [i]: undefined }))
    setAttempt((a) => a + 1)
  }
  const afterEx = (i: number) => {
    if (i + 1 < nEx) {
      setPhase({ t: 'ex', i: i + 1 })
      setAttempt((a) => a + 1)
    } else {
      const acc = Math.min(...(results as number[]))
      if (review) {
        // Retenue si chaque exercice est réussi du premier coup, sans avoir eu besoin de réexplication.
        const first = Math.min(...exercises.map((_, k) => firstTries[k] ?? 0))
        recordLessonReview(lesson.id, retaught.size ? Math.min(first, REVIEW_OK - 0.01) : first)
      } else recordLesson(lesson.id, acc)
      setPhase({ t: 'done' })
    }
  }
  const startReteach = (i: number) => {
    setReteach(i)
    setRetaught((s) => new Set(s).add(i))
    setPhase({ t: 'step', i: 0 })
  }

  // Fil d'Ariane : cartes (sauf révision express) puis exercices
  const showSteps = !quick || reteach !== null
  const total = (showSteps ? nSteps : 0) + nEx + 1
  const pos = phase.t === 'step' ? phase.i : phase.t === 'ex' ? (showSteps ? nSteps : 0) + phase.i : total - 1

  return (
    <div className="lesson-runner">
      {phase.t === 'step' && phase.i === 0 && reteach === null && (
        <div className="lesson-meta">
          <span className="pill">⏱ {lesson.minutes} min</span>
          <span className="muted">🎯 {lesson.goal}</span>
        </div>
      )}
      {quick && phase.t === 'ex' && reteach === null && phase.i === 0 && results[0] === undefined && (
        <p className="review-intro">🔁 Révision express : pas d’explication, directement {nEx > 1 ? `les ${nEx} exercices` : 'l’exercice'}. Si ça coince, on revoit la leçon.</p>
      )}
      <div className="lesson-progress" aria-hidden>
        {Array.from({ length: total }, (_, k) => <span key={k} className={k < pos ? 'done' : k === pos ? 'on' : ''} />)}
      </div>

      {phase.t === 'step' && (() => {
        const step = lesson.steps[phase.i]
        const last = phase.i === nSteps - 1
        const next = () => {
          if (!last) return setPhase({ t: 'step', i: phase.i + 1 })
          if (nEx === 0) {
            if (review) recordLessonReview(lesson.id, 1)
            else recordLesson(lesson.id, 1)
            return setPhase({ t: 'done' })
          }
          if (reteach !== null) {
            const i = reteach
            setReteach(null)
            retry(i)
            return setPhase({ t: 'ex', i })
          }
          setPhase({ t: 'ex', i: 0 })
        }
        return (
          <section className="card intro" key={phase.i}>
            <p className="muted small">{reteach !== null ? '💡 Petit rappel · ' : ''}Explication {phase.i + 1}/{nSteps}</p>
            <h2>{step.title}</h2>
            {step.text.map((t, k) => <Rich key={k} text={t} />)}
            <StepVisual step={step} />
            <div className="actions step-nav">
              {phase.i > 0 && <button data-back className="btn" onClick={() => setPhase({ t: 'step', i: phase.i - 1 })}>← Retour</button>}
              <button data-pedal className="btn primary big" onClick={next}>
                {!last ? 'Suivant →' : nEx === 0 ? 'Terminer la leçon ✓' : reteach !== null ? 'Je réessaie →' : 'À toi de jouer ! →'}
              </button>
            </div>
          </section>
        )
      })()}

      {phase.t === 'ex' && (() => {
        const i = phase.i
        const ex = exercises[i]
        const current = results[i]
        // Révision : exercice raté → on propose (en action principale) de revoir l'explication.
        const shaky = !!review && current !== undefined && current < REVIEW_OK && !retaught.has(i) && nSteps > 0
        const canGo = current !== undefined && starsFor(current) >= 1
        const reteachBox = shaky && (
          <div className="reteach">
            <p>😕 <strong>Pas encore tout à fait acquis.</strong> On revoit l’explication, puis tu réessaies.</p>
            <div className="actions">
              {canGo && <button className="btn" onClick={() => afterEx(i)}>Continuer quand même</button>}
              <button data-pedal className="btn primary" onClick={() => startReteach(i)}>Revoir l’explication →</button>
            </div>
          </div>
        )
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
                <p><strong>{Math.round(current * 100)} %</strong>{notes[i] ? ' (justesse et rapidité)' : ' de réussite du premier coup'}</p>
                {notes[i] && <p className="small speed-note">{notes[i]}</p>}
                {reteachBox || (
                  <>
                    <div className="actions">
                      <button data-back className="btn" onClick={() => retry(i)}>Recommencer</button>
                      <button data-pedal className="btn primary" onClick={() => afterEx(i)} disabled={!canGo}>Continuer →</button>
                    </div>
                    {!canGo && <p className="muted small">Il faut au moins 50 % pour continuer. Relis la consigne et réessaie, tu vas y arriver !</p>}
                  </>
                )}
              </div>
            ) : (
              <ExerciseView key={`${i}-${attempt}`} ex={ex} onFinish={finishEx(i)} />
            )}
            {ex.kind === 'piece' && current !== undefined && (reteachBox || (
              <div className="actions end">
                {!canGo && <span className="muted small">Au moins 50 % de précision pour continuer : rejoue (pédale ou touche Si tout à gauche).</span>}
                <button data-pedal className="btn primary" onClick={() => afterEx(i)} disabled={!canGo}>Continuer →</button>
              </div>
            ))}
            {nSteps > 0 && <p className="small"><button className="link" onClick={() => startReteach(i)}>↺ {quick ? 'Revoir la leçon' : 'Relire les explications'}</button></p>}
          </section>
        )
      })()}

      {phase.t === 'done' && (
        <section className="card result-card big">
          <h2>{review ? (retaught.size ? 'Révision faite 💪' : 'Toujours acquis ! ✅') : 'Leçon terminée ! 🎉'}</h2>
          <Stars n={starsFor(lessonAcc)} />
          {review ? (
            <p className="muted">{retaught.size ? 'Cette leçon reviendra dès la prochaine séance pour bien l’ancrer.' : 'Elle reviendra un peu plus tard, pour ne pas l’oublier.'}</p>
          ) : (
            <p>+{starsFor(lessonAcc) * 10} XP</p>
          )}
          <div className="recap">
            <h3>📌 À retenir</h3>
            <ul>{lesson.recap.map((r, k) => <li key={k}><Rich text={r} inline /></li>)}</ul>
          </div>
          {!review && lesson.tipId && tipById(lesson.tipId) && <TipCard tip={tipById(lesson.tipId)!} compact />}
          <div className="actions">
            <button data-back className="btn" onClick={() => { setResults([]); setFirstTries([]); setPhase(quick ? { t: 'ex', i: 0 } : { t: 'step', i: 0 }) }}>{review ? 'Refaire' : 'Refaire la leçon'}</button>
            {onDone && <button data-pedal className="btn primary big" onClick={() => onDone(lessonAcc)}>{doneLabel ?? 'Continuer →'}</button>}
          </div>
        </section>
      )}
    </div>
  )
}
