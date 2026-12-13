// Sessions de travail : choix de la durée, minuteur, fin de session avec possibilité de prolonger.
import { useEffect, useState } from 'react'
import { endSession, extendSession, markEndPromptShown, startSession, useStore } from '../store'

const DURATIONS = [5, 10, 15, 20, 30, 45]

export function fmt(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function useNow(interval = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(id)
  }, [interval])
  return now
}

export function SessionStarter({ compact }: { compact?: boolean }) {
  const { settings } = useStore()
  const [min, setMin] = useState(settings.defaultSessionMin)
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
      <button className="btn primary big" onClick={() => startSession(min)}>
        Commencer la session
      </button>
    </div>
  )
}

/** Minuteur affiché dans l'en-tête. */
export function SessionTimer() {
  const { activeSession } = useStore()
  const now = useNow()
  if (!activeSession) return null
  const left = activeSession.start + activeSession.plannedMs - now
  const pct = Math.min(100, ((now - activeSession.start) / activeSession.plannedMs) * 100)
  return (
    <div className="session-timer" title="Temps restant dans la session">
      <span className="timer-bar" style={{ width: `${pct}%` }} />
      <span>⏱ {left > 0 ? fmt(left) : 'terminé'}</span>
      <button className="link" onClick={() => endSession()}>Terminer</button>
    </div>
  )
}

/** Fenêtre affichée quand le temps prévu est écoulé. */
export function SessionEndModal() {
  const { activeSession } = useStore()
  const now = useNow()
  const due = activeSession && !activeSession.endPromptShown && now >= activeSession.start + activeSession.plannedMs
  useEffect(() => {
    if (due) markEndPromptShown()
  }, [due])
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (due) setOpen(true)
  }, [due])
  if (!open || !activeSession) return null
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
        <p>Tu veux continuer encore un peu ?</p>
        <div className="chips">
          {[5, 10, 15].map((m) => (
            <button key={m} className="chip" onClick={close(() => extendSession(m))}>
              + {m} min
            </button>
          ))}
        </div>
        <button className="btn primary" onClick={close(() => endSession())}>
          Terminer la session
        </button>
      </div>
    </div>
  )
}
