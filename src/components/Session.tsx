// Sessions de travail : choix de la durée, minuteur, fin de session avec possibilité de prolonger.
import { useEffect, useMemo, useState } from 'react'
import { appendPlan, endSession, extendSession, getState, markEndPromptShown, startSession, useStore } from '../store'
import { buildPlan, fmtMinutes, planItemIcon, planItemTitle, planMinutes } from '../session/plan'
import { go } from '../router'

const DURATIONS = [5, 10, 15, 20, 30, 45]

export function fmt(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(id)
  }, [interval])
  return now
}

/** Prolonge la séance de `minutes` et, si le programme est fini, y ajoute de nouvelles étapes. */
export function extendWithPlan(minutes: number, addTime = true) {
  const s = getState()
  const a = s.activeSession
  if (!a) return
  if (addTime) extendSession(minutes)
  if (!a.plan || (a.step ?? 0) >= a.plan.length) {
    // On continue la séance du jour : rien de ce qui a déjà été fait (révisions, échauffement, mêmes exercices).
    const extra = buildPlan(s, minutes, s.sessions.length + (a.step ?? 0) + 1, a.plan ?? [])
    appendPlan(extra)
  }
}

export function SessionStarter({ compact }: { compact?: boolean }) {
  const s = useStore()
  const [min, setMin] = useState(s.settings.defaultSessionMin)
  // Le programme dépend de la progression, pas des notes jouées : on évite de le recalculer à chaque note.
  const progressKey = JSON.stringify([s.lessons, s.pieces, s.sessions.length])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const plan = useMemo(() => buildPlan(getState(), min), [min, progressKey])
  const nLessons = plan.filter((p) => p.kind === 'lesson' && !p.review).length
  const nEx = plan.filter((p) => p.kind === 'exercise').length
  const nReviews = plan.filter((p) => p.kind === 'lesson' && p.review).length
  const [showPlan, setShowPlan] = useState(false)
  return (
    <div className={compact ? 'session-starter compact' : 'session-starter'}>
      {!compact && <p>Combien de temps veux-tu jouer aujourd’hui ?</p>}
      <div className="chips">
        {DURATIONS.map((d) => (
          <button key={d} className={d === min ? 'chip on' : 'chip'} onClick={() => setMin(d)}>
            {d} min
          </button>
        ))}
      </div>
      <div className="plan-preview">
        <button className="link plan-summary" onClick={() => setShowPlan((v) => !v)} aria-expanded={showPlan}>
          Au programme (≈ {Math.round(planMinutes(plan))} min) :{' '}
          {[nReviews && `${nReviews} révision${nReviews > 1 ? 's' : ''}`, nLessons && `${nLessons} leçon${nLessons > 1 ? 's' : ''}`, nEx && `${nEx} exercice${nEx > 1 ? 's' : ''}`].filter(Boolean).join(', ')}
          {' '}{showPlan ? '▴' : '▾ voir le détail'}
        </button>
        {showPlan && <ol>
          {plan.map((it, k) => (
            <li key={k} className={`kind-${it.kind}`}>
              <span>{planItemIcon(it)}</span>
              <span className="plan-title">{planItemTitle(it)}</span>
              <span className="plan-min">{fmtMinutes(it.minutes)}</span>
            </li>
          ))}
        </ol>}
      </div>
      <button data-pedal className="btn primary big" onClick={() => { startSession(min, plan); go('/seance') }}>
        Commencer la séance
      </button>
    </div>
  )
}

/** Avancement de la séance dans l'en-tête : les étapes faites (pas de compte à rebours, c'est stressant). */
export function SessionTimer() {
  const { activeSession } = useStore()
  const now = useNow()
  if (!activeSession) return null
  const plan = activeSession.plan
  const step = Math.min(activeSession.step ?? 0, plan?.length ?? 0)
  const pct = plan?.length ? (step / plan.length) * 100 : Math.min(100, ((now - activeSession.start) / activeSession.plannedMs) * 100)
  return (
    <div className="session-timer" title="Avancement de la séance">
      <span className="timer-bar" style={{ width: `${pct}%` }} />
      <a href="#/seance" className="timer-link">{plan?.length ? `🎯 Étape ${Math.min(step + 1, plan.length)}/${plan.length}` : `⏱ ${fmt(now - activeSession.start)}`}</a>
      <button className="link" onClick={() => endSession()}>Terminer</button>
    </div>
  )
}

/** Fenêtre affichée quand le temps prévu est écoulé — seulement pour une séance libre (sans programme) :
 *  une séance avec programme se termine à la fin de ses étapes, jamais au milieu d'un exercice. */
export function SessionEndModal() {
  const { activeSession } = useStore()
  const now = useNow()
  const due = activeSession && !activeSession.plan?.length && !activeSession.endPromptShown && now >= activeSession.start + activeSession.plannedMs
  useEffect(() => {
    if (due) markEndPromptShown()
  }, [due])
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (due) setOpen(true)
  }, [due])
  if (!open || !activeSession) return null
  const stepsLeft = (activeSession.plan?.length ?? 0) - (activeSession.step ?? 0)
  const total = activeSession.notesCorrect + activeSession.notesWrong
  const close = (fn: () => void) => () => {
    fn()
    setOpen(false)
  }
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="end-title">
        <h2 id="end-title">⏰ Temps écoulé, bien joué !</h2>
        <p>
          {fmt(now - activeSession.start)} de pratique · {activeSession.exercises} exercice{activeSession.exercises > 1 ? 's' : ''} ·{' '}
          {total ? `${Math.round((activeSession.notesCorrect / total) * 100)} % de notes justes` : 'aucune note jouée'}
        </p>
        <p>{stepsLeft > 0 ? `Il reste ${stepsLeft} étape${stepsLeft > 1 ? 's' : ''} au programme. Tu veux continuer encore un peu ?` : 'Tu veux continuer encore un peu ?'}</p>
        <div className="chips">
          {[5, 10, 15].map((m) => (
            <button key={m} className="chip" onClick={close(() => extendWithPlan(m))}>
              + {m} min
            </button>
          ))}
        </div>
        <button data-pedal className="btn primary" onClick={close(() => endSession())}>
          Terminer la session
        </button>
      </div>
    </div>
  )
}
