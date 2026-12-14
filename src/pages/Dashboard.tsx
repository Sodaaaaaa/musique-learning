import { go } from '../router'
import { SessionStarter } from '../components/Session'
import { level, nextLesson, sessionsInWeek, useStore, weekStart } from '../store'
import { useMidiStatus } from '../music/input'
import { MidiUnsupported, isTouch } from '../components/MidiHint'
import { planItemTitle } from '../session/plan'
import { dayStreak, practicedToday } from '../data/badges'
import { CurrentPieceCard } from '../components/Repertoire'
import { QuestsCard } from '../components/Quests'

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Bonne nuit 🌙' : h < 12 ? 'Bonjour ☀️' : h < 18 ? 'Bon après-midi 🎵' : 'Bonsoir 🌙'
}

export function Dashboard() {
  const s = useStore()
  const midi = useMidiStatus()
  const week = sessionsInWeek(s, weekStart(Date.now()))
  const goal = s.settings.weeklyGoal
  const lvl = level(s.xp)
  const next = nextLesson(s)
  const n = dayStreak(s)
  const today = practicedToday(s)

  return (
    <div className="page dashboard">
      <div className="hello">
        <div>
          <p className="hello-date">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>{greeting()}</h1>
        </div>
      </div>
      {/* Une seule ligne de chiffres : le détail est dans Progrès. */}
      <a className="hello-stats" href="#/progres" title="Voir ma progression">
        <span className={`streak ${today ? 'on' : ''}`} title={today ? 'Tu as joué aujourd’hui' : 'Joue aujourd’hui pour garder ta série'}>🔥 {n} jour{n > 1 ? 's' : ''}</span>
        <span title={`${lvl.rest} / ${lvl.need} XP`}>⭐ Niveau {lvl.lvl} <span className="mini-bar"><span style={{ width: `${lvl.progress * 100}%` }} /></span></span>
        <span title="Séances cette semaine / objectif">📅 {week.length}/{goal} cette semaine</span>
      </a>
      {!midi.supported ? (
        <MidiUnsupported />
      ) : midi.devices.length === 0 ? (
        <p className="banner slim">🎹 Piano non détecté : branche-le en USB. {isTouch ? 'Sinon, touche le clavier à l’écran.' : 'Sinon, joue avec le clavier de l’ordinateur.'}</p>
      ) : null}

      <section className="card hero-session">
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
          </>
        ) : (
          <>
            <h2>Ta séance du jour</h2>
            <SessionStarter />
          </>
        )}
        <p className="small muted free-links">
          Ou en libre : {next && <><a href={`#/lecon/${next.id}`}>leçon suivante ({next.title})</a> · </>}
          <a href="#/libre">jouer librement</a> · <a href="#/bibliotheque">un morceau</a>
        </p>
      </section>

      <div className="grid home-side">
        <QuestsCard />
        <CurrentPieceCard />
      </div>
    </div>
  )
}
