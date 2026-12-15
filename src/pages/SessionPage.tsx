// Déroulé d'une séance : le programme généré selon la durée, étape par étape.
import type { ExerciseDetails } from '../music/speed'
import { useState } from 'react'
import { lessonById } from '../data/curriculum'
import { tipById } from '../data/tips'
import { go } from '../router'
import { completePlanStep, endSession, recordExercise, starsFor, useStore } from '../store'
import { fmtMinutes, planItemIcon, planItemTitle, type PlanItem } from '../session/plan'
import { ExerciseView } from '../components/ExerciseView'
import { LessonRunner } from '../components/LessonRunner'
import { Rich } from '../components/Rich'
import { SessionStarter, extendWithPlan, fmt, useNow } from '../components/Session'
import { Stars } from '../components/Stars'
import { TipCard } from '../components/TipCard'

function PlanExercise({ item, onDone }: { item: Extract<PlanItem, { kind: 'exercise' }>; onDone: (acc: number) => void }) {
  const [acc, setAcc] = useState<number | null>(null)
  const [details, setDetails] = useState<ExerciseDetails | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [last, setLast] = useState<number | null>(null)
  const ex = item.ex
  const finish = (a: number, d?: ExerciseDetails) => {
    recordExercise({ pieceId: ex.kind === 'piece' ? ex.pieceId : undefined, accuracy: a, kind: ex.kind, challengeScore: ex.kind === 'reading' && ex.durationSec ? d?.correct : undefined })
    setAcc((prev) => Math.max(prev ?? 0, a))
    setLast(a)
    setDetails(d ?? null)
  }
  // Morceau : on le rejoue jusqu'à le réussir (90 %), quelques essais au plus pour ne pas s'épuiser.
  const PIECE_GOAL = 0.9
  const MAX_TRIES = 4
  const pieceOk = (acc ?? 0) >= PIECE_GOAL
  const triesLeft = MAX_TRIES - (attempt + 1)
  return (
    <section className="exercise">
      <h2>{ex.title}</h2>
      <p className="muted">{item.why}</p>
      {ex.howto && <div className="howto"><Rich text={ex.howto} /></div>}
      {ex.kind !== 'piece' && acc !== null ? (
        <div className="card result-card">
          <Stars n={starsFor(acc)} />
          <p>
            <strong>{Math.round(acc * 100)} %</strong>{details?.note ? ` · ${details.correct}/${details.total} justes du premier coup` : ' du premier coup'}
            {ex.kind === 'reading' && ex.durationSec && details && <> · <strong>{details.correct}</strong> notes en {ex.durationSec} s</>}
          </p>
          {details?.note && <p className="small speed-note">{details.note}</p>}
          <div className="actions">
            <button data-back className="btn" onClick={() => { setAcc(null); setAttempt((n) => n + 1) }}>Recommencer</button>
            <button data-pedal className="btn primary big" onClick={() => onDone(acc)}>Étape suivante →</button>
          </div>
        </div>
      ) : (
        <ExerciseView key={attempt} ex={ex} onFinish={finish} scored />
      )}
      {ex.kind === 'piece' && acc !== null && last !== null && (
        <div className="card piece-retry">
          {pieceOk ? (
            <>
              <p><strong>Réussi ! 🎉</strong> {Math.round(acc * 100)} % de notes justes{attempt > 0 ? ` (essai ${attempt + 1})` : ''}.</p>
              <div className="actions">
                <button data-back className="btn" onClick={() => { setLast(null); setAttempt((n) => n + 1) }}>Rejouer</button>
                <button data-pedal className="btn primary big" onClick={() => onDone(acc)}>Étape suivante →</button>
              </div>
            </>
          ) : triesLeft > 0 ? (
            <>
              <p>
                <strong>{Math.round((last ?? acc) * 100)} %</strong> — objectif {Math.round(PIECE_GOAL * 100)} %. On le rejoue ? Ça vient à chaque essai.
                <span className="muted small"> (encore {triesLeft} essai{triesLeft > 1 ? 's' : ''} possible{triesLeft > 1 ? 's' : ''})</span>
              </p>
              <div className="actions">
                <button data-skip className="btn" onClick={() => onDone(acc)}>Passer à la suite</button>
                <button data-pedal className="btn primary big" onClick={() => { setLast(null); setAttempt((n) => n + 1) }}>↺ Encore une fois</button>
              </div>
            </>
          ) : (
            <>
              <p>Meilleur essai : <strong>{Math.round(acc * 100)} %</strong>. Pas encore 90 %, mais c’est en route : on le retravaille à la prochaine séance.</p>
              <div className="actions">
                <button data-back className="btn" onClick={() => { setLast(null); setAttempt((n) => n + 1) }}>Rejouer quand même</button>
                <button data-pedal className="btn primary big" onClick={() => onDone(acc)}>Étape suivante →</button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export function SessionPage() {
  const s = useStore()
  const a = s.activeSession
  const now = useNow(5000)

  if (!a) {
    return (
      <div className="page">
        <h1>Nouvelle séance</h1>
        <section className="card"><SessionStarter /></section>
      </div>
    )
  }

  const plan = a.plan ?? []
  const step = a.step ?? 0
  const results = a.stepResults ?? []
  const item = plan[step]
  const finished = step >= plan.length
  const elapsed = now - a.start

  let body
  if (!plan.length) {
    body = (
      <section className="card">
        <p>Cette séance a été lancée sans programme.</p>
        <div className="actions">
          <button className="btn primary" onClick={() => extendWithPlan(Math.max(5, Math.round((a.plannedMs - elapsed) / 60_000)), false)}>Préparer un programme</button>
        </div>
      </section>
    )
  } else if (finished) {
    const total = a.notesCorrect + a.notesWrong
    body = (
      <section className="card result-card big">
        <h2>Séance terminée, bravo ! 🎉</h2>
        <p>
          {fmt(elapsed)} de pratique · {a.exercises} exercice{a.exercises > 1 ? 's' : ''}
          {total ? ` · ${Math.round((a.notesCorrect / total) * 100)} % de notes justes` : ''}
        </p>
        <p>Tu as encore un peu d’énergie ?</p>
        <div className="chips">
          {[5, 10].map((m) => (
            <button key={m} className="chip" data-back={m === 10 ? '' : undefined} onClick={() => extendWithPlan(m)}>+ {m} min</button>
          ))}
        </div>
        <button data-pedal className="btn primary big" onClick={() => { endSession(); go('/') }}>Terminer la séance</button>
      </section>
    )
  } else if (item.kind === 'tip') {
    const tip = tipById(item.tipId)
    body = (
      <section className="card">
        <p className="muted small">💡 {item.label}</p>
        {tip && <TipCard tip={tip} />}
        <div className="actions end">
          <button data-pedal className="btn primary big" onClick={() => completePlanStep(1)}>C’est noté, on continue →</button>
        </div>
      </section>
    )
  } else if (item.kind === 'lesson') {
    const lesson = lessonById(item.lessonId)
    body = lesson ? (
      <>
        <h2 className="step-title">{item.review ? 'Révision · ' : 'Leçon · '}{lesson.title}</h2>
        <LessonRunner key={`${step}-${lesson.id}`} lesson={lesson} review={item.review} onDone={(acc) => completePlanStep(acc)} doneLabel="Étape suivante →" />
      </>
    ) : null
  } else {
    body = <PlanExercise key={step} item={item} onDone={(acc) => completePlanStep(acc)} />
  }

  return (
    <div className="page session-page">
      <div className="session-head">
        <h1>Ta séance</h1>
        {!finished && plan.length > 0 && <span className="pill">Étape {step + 1}/{plan.length}</span>}
      </div>
      <div className="session-layout">
        <ol className="plan-list">
          {plan.map((it, k) => {
            const r = results[k]
            const state = k < step ? (r === null ? 'skipped' : 'done') : k === step ? 'on' : ''
            return (
              <li key={k} className={state}>
                <span className="plan-icon">{k < step ? (r === null ? '⏭' : '✓') : planItemIcon(it)}</span>
                <span className="plan-title">{planItemTitle(it)}</span>
                <span className="plan-min">{fmtMinutes(it.minutes)}</span>
              </li>
            )
          })}
        </ol>
        <div className="session-main">
          {body}
          {!finished && plan.length > 0 && (
            <p className="small skip">
              <button data-skip className="link" onClick={() => completePlanStep(null)}>Passer cette étape ⏭</button>
              {' · '}
              <button className="link" onClick={() => { if (confirm('Terminer la séance maintenant ?')) { endSession(); go('/') } }}>Terminer la séance</button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
