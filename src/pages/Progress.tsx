import { ALL_LESSONS } from '../data/curriculum'
import { noteLabel, noteToMidi } from '../music/notes'
import { level, sessionsInWeek, useStore, weekStart } from '../store'
import { BADGES, dayStreak } from '../data/badges'
import { Repertoire } from '../components/Repertoire'
import { PracticeCalendar, SkillRadar } from '../components/ProgressViz'

const WEEK = 7 * 24 * 3600_000

/** Nombre de leçons réussies avant d'afficher le profil de musicien. */
const PROFILE_UNLOCK = 12

export function ProgressPage() {
  const s = useStore()
  const goal = s.settings.weeklyGoal
  const now = weekStart(Date.now())
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const ws = now - (7 - i) * WEEK
    const list = sessionsInWeek(s, ws)
    return { ws, count: list.length, minutes: Math.round(list.reduce((a, x) => a + (x.end - x.start), 0) / 60_000) }
  })
  const maxCount = Math.max(goal, ...weeks.map((w) => w.count))
  const totalMin = Math.round(s.sessions.reduce((a, x) => a + (x.end - x.start), 0) / 60_000)
  const lessonsDone = ALL_LESSONS.filter((l) => (s.lessons[l.id]?.stars ?? 0) >= 1).length
  const notes = Object.entries(s.noteStats).sort((a, b) => noteToMidi(a[0]) - noteToMidi(b[0]))

  return (
    <div className="page">
      <h1>Ma progression</h1>
      <div className="grid stats">
        <div className="card stat"><span className="num">{s.sessions.length}</span>sessions</div>
        <div className="card stat"><span className="num">{totalMin}</span>minutes de pratique</div>
        <div className="card stat"><span className="num">{lessonsDone}/{ALL_LESSONS.length}</span>leçons réussies</div>
        <div className="card stat"><span className="num">{level(s.xp).lvl}</span>niveau ({s.xp} XP)</div>
        <div className="card stat"><span className="num">🔥 {dayStreak(s)}</span>jour{dayStreak(s) > 1 ? 's' : ''} d’affilée</div>
      </div>

      <section className="card">
        <h2>Mon calendrier de piano</h2>
        <PracticeCalendar s={s} />
      </section>

      <section className="card">
        <h2>Mon profil de musicien</h2>
        {(() => {
          // Trop tôt, les pourcentages ne veulent rien dire (59 % en lecture après une journée…) :
          // le profil se dévoile une fois qu'on a assez joué pour qu'il soit parlant.
          const done = Object.values(s.lessons).filter((l) => l.stars >= 1).length
          return done < PROFILE_UNLOCK ? (
            <div className="profile-locked">
              <p>🔒 Ton profil se dévoilera après <strong>{PROFILE_UNLOCK} leçons</strong> : il faut un peu de recul pour qu’il veuille dire quelque chose.</p>
              <div className="bar"><span style={{ width: `${(done / PROFILE_UNLOCK) * 100}%` }} /></div>
              <p className="small muted">{done} / {PROFILE_UNLOCK} leçons · encore {PROFILE_UNLOCK - done}</p>
            </div>
          ) : (
            <>
              <p className="small muted">Ce qui progresse et ce qui demande un peu plus d’attention. Tout grandit avec les leçons, les exercices et tes morceaux.</p>
              <SkillRadar s={s} />
            </>
          )
        })()}
      </section>

      <Repertoire />

      <section className="card">
        <h2>Mes autocollants <span className="muted small">{Object.keys(s.badges ?? {}).length}/{BADGES.length}</span></h2>
        <div className="badges">
          {BADGES.map((b) => {
            const got = s.badges?.[b.id]
            return (
              <div key={b.id} className={`badge ${got ? 'got' : ''}`} title={got ? `Obtenu le ${new Date(got).toLocaleDateString('fr-FR')}` : b.how}>
                <span className="badge-emoji">{got ? b.emoji : '🔒'}</span>
                <strong>{b.title}</strong>
                <span className="muted small">{got ? new Date(got).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : b.how}</span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card">
        <h2>Sessions par semaine</h2>
        <div className="weeks">
          {weeks.map((w) => (
            <div key={w.ws} className="week-col" title={`${w.count} sessions, ${w.minutes} min`}>
              <div className="week-bar-wrap">
                <div className="goal-line" style={{ bottom: `${(goal / maxCount) * 100}%` }} />
                <div className={w.count >= goal ? 'week-bar ok' : 'week-bar'} style={{ height: `${(w.count / maxCount) * 100}%` }} />
              </div>
              <span className="small">{w.count}</span>
              <span className="muted small">{new Date(w.ws).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
            </div>
          ))}
        </div>
        <p className="muted small">Trait pointillé : ton objectif de {goal} sessions par semaine.</p>
      </section>

      <section className="card">
        <h2>Lecture des notes</h2>
        {notes.length === 0 ? (
          <p className="muted">Fais quelques exercices de lecture pour voir tes statistiques par note.</p>
        ) : (
          <div className="note-stats">
            {notes.map(([n, st]) => {
              const rate = st.correct / st.seen
              return (
                <div key={n} className="note-stat" style={{ ['--rate' as string]: rate }}>
                  <strong>{noteLabel(n, s.settings.notation, true)}</strong>
                  <span>{Math.round(rate * 100)} %</span>
                  <span className="muted small">{st.avgMs ? `${(st.avgMs / 1000).toFixed(1)} s` : '–'}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Dernières sessions</h2>
        {s.sessions.length === 0 ? <p className="muted">Aucune session pour l’instant.</p> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Durée</th><th>Exercices</th><th>Notes justes</th></tr></thead>
            <tbody>
              {[...s.sessions].reverse().slice(0, 10).map((x) => {
                const tot = x.notesCorrect + x.notesWrong
                return (
                  <tr key={x.start}>
                    <td>{new Date(x.start).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{Math.round((x.end - x.start) / 60_000)} min</td>
                    <td>{x.exercises}</td>
                    <td>{tot ? `${Math.round((x.notesCorrect / tot) * 100)} %` : '–'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
