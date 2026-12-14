import { CURRICULUM } from '../data/curriculum'
import { go } from '../router'
import { SessionStarter } from '../components/Session'
import { level, nextLesson, sessionsInWeek, useStore, weekStart, weekStreak } from '../store'
import { useMidiStatus } from '../music/input'
import { MidiUnsupported, isTouch } from '../components/MidiHint'
import { TipCard } from '../components/TipCard'
import { tipOfTheDay } from '../data/tips'
import { planItemTitle } from '../session/plan'
import { dayStreak, practicedToday } from '../data/badges'
import { CurrentPieceCard } from '../components/Repertoire'
import { QuestsCard } from '../components/Quests'

const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Bonne nuit 🌙' : h < 12 ? 'Bonjour ☀️' : h < 18 ? 'Bon après-midi 🎵' : 'Bonsoir 🌙'
}

export function Dashboard() {
  const s = useStore()
  const midi = useMidiStatus()
  const ws = weekStart(Date.now())
  const week = sessionsInWeek(s, ws)
  const goal = s.settings.weeklyGoal
  const streak = weekStreak(s)
  const lvl = level(s.xp)
  const next = nextLesson(s)
  const unit = next && CURRICULUM.find((u) => u.lessons.some((l) => l.id === next.id))
  const daysDone = DAYS.map((_, i) => week.some((x) => new Date(x.start).getDay() === (i + 1) % 7))
  const pct = Math.min(1, week.length / goal)
  const weekMinutes = Math.round(week.reduce((a, x) => a + (x.end - x.start), 0) / 60_000)

  return (
    <div className="page dashboard">
      <div className="hello">
        <div>
          <p className="hello-date">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>{greeting()}</h1>
        </div>
        {(() => {
          const n = dayStreak(s)
          const today = practicedToday(s)
          return (
            <span className={`streak ${today ? 'on' : ''}`} title={today ? 'Tu as joué aujourd’hui' : 'Joue aujourd’hui pour garder ta série'}>
              🔥 {n} jour{n > 1 ? 's' : ''}{!today && n > 0 ? ' — joue aujourd’hui pour la garder !' : ''}
            </span>
          )
        })()}
      </div>
      {!midi.supported ? (
        <MidiUnsupported />
      ) : midi.devices.length === 0 ? (
        <p className="banner">🎹 Branche ton piano en USB (ou MIDI Bluetooth) : il sera détecté automatiquement. {isTouch ? 'En attendant, touche le clavier à l’écran.' : 'En attendant, tu peux jouer à la souris ou avec le clavier de l’ordinateur.'}</p>
      ) : (
        <p className="status-line"><span className="midi-dot on" /> Piano connecté : {midi.devices.join(', ')}</p>
      )}

      <div className="grid">
        <section className="card span2">
          {s.activeSession ? (
            <>
              <h2>Séance en cours</h2>
              {(() => {
                const a = s.activeSession
                const plan = a.plan ?? []
                const step = a.step ?? 0
                return plan.length ? (
                  <>
                    <p>{step < plan.length ? <>Étape {step + 1}/{plan.length} : <strong>{planItemTitle(plan[step])}</strong></> : 'Programme terminé, bravo !'}</p>
                    <div className="bar"><span style={{ width: `${Math.min(100, (step / plan.length) * 100)}%` }} /></div>
                  </>
                ) : (
                  <p>Tu as prévu {Math.round(a.plannedMs / 60_000)} min.</p>
                )
              })()}
              <div className="actions" style={{ marginTop: 12 }}>
                <button data-pedal className="btn primary big" onClick={() => go('/seance')}>Reprendre la séance →</button>
              </div>
              <p className="small muted">
                Ou en libre : {next && <><a href={`#/lecon/${next.id}`}>leçon suivante</a> · </>}
                <a href="#/entrainement/adaptatif">lecture</a> · <a href="#/bibliotheque">un morceau</a>
              </p>
            </>
          ) : (
            <>
              <h2>Nouvelle séance</h2>
              <SessionStarter />
            </>
          )}
        </section>

        <section className="card">
          <h2>Objectif de la semaine</h2>
          <div className="goal">
            <div className="ring" style={{ ['--p' as string]: `${pct * 360}deg` }}>
              <span>
                {week.length}/{goal}
              </span>
            </div>
            <div>
              <div className="days">
                {DAYS.map((d, i) => (
                  <span key={i} className={daysDone[i] ? 'day on' : 'day'}>{d}</span>
                ))}
              </div>
              <p className="muted small">
                {weekMinutes} min cette semaine
                <br />
                {streak > 0 ? `🔥 ${streak} semaine${streak > 1 ? 's' : ''} d’objectif atteint` : week.length >= goal ? '🎉 Objectif atteint !' : `Encore ${goal - week.length} session${goal - week.length > 1 ? 's' : ''}`}
              </p>
            </div>
          </div>
        </section>

        <QuestsCard />

        <section className="card">
          <h2>Niveau {lvl.lvl}</h2>
          <div className="bar"><span style={{ width: `${lvl.progress * 100}%` }} /></div>
          <p className="muted small">{lvl.rest} / {lvl.need} XP — chaque note juste rapporte 1 XP, chaque étoile 10 XP.</p>
        </section>

        {next && unit && (
          <section className="card span2 next-lesson" onClick={() => go(`/lecon/${next.id}`)} role="button" tabIndex={0}>
            <span className="emoji">{unit.emoji}</span>
            <div>
              <p className="muted small">Prochaine leçon · {unit.title} · ⏱ {next.minutes} min</p>
              <h2>{next.title}</h2>
              <p className="small">{next.goal}</p>
            </div>
            <span className="go">→</span>
          </section>
        )}

        <CurrentPieceCard />

        <section className="card span2">
          <h2>Conseil du jour</h2>
          <TipCard tip={tipOfTheDay()} compact />
        </section>

        <section className="card span2">
          <h2>Entraînement rapide</h2>
          <div className="actions">
            <button className="btn" onClick={() => go('/entrainement/adaptatif')}>🎯 Lecture adaptée à ton niveau</button>
            <button className="btn" onClick={() => go('/entrainement/defi')}>⏱ Défi 60 secondes</button>
          </div>
        </section>
      </div>
    </div>
  )
}
