// Carte « Quêtes du jour » de l'accueil.
import { MAX_JOKERS, questById } from '../data/quests'
import { dueLessons, todayDaily, useStore } from '../store'
import { hasQuiz } from '../data/quizzes'

export function QuestsCard() {
  const s = useStore()
  const d = todayDaily(s)
  const quests = d.quests.map(questById).filter((q) => !!q)
  const jokers = s.jokers ?? 0
  const allDone = quests.length > 0 && quests.every((q) => d.done.includes(q.id))
  return (
    <section className={`card quests ${allDone ? 'all-done' : ''}`}>
      <h2>
        Quêtes du jour <span className="muted small">{d.done.length}/{quests.length}</span>
      </h2>
      <ul>
        {quests.map((q) => {
          const v = Math.min(q.target, d[q.metric] ?? 0)
          const ok = d.done.includes(q.id)
          return (
            <li key={q.id} className={ok ? 'ok' : ''}>
              <span className="quest-emoji" aria-hidden>{ok ? '✓' : q.emoji}</span>
              <span className="quest-body">
                <span className="small">{q.label}</span>
                <span className="bar small-bar"><span style={{ width: `${(v / q.target) * 100}%` }} /></span>
              </span>
              <span className="muted small quest-count">{v}/{q.target}</span>
            </li>
          )
        })}
      </ul>
      {(() => {
        const n = dueLessons(s, hasQuiz).length
        return n > 0 ? (
          <a className="quiz-due" href="#/entrainement/quiz">❓ {n} leçon{n > 1 ? 's' : ''} à réviser : petit quiz →</a>
        ) : null
      })()}
      <p className="small muted jokers" title="Si tu rates un jour, un joker protège ta série de jours d’affilée">
        {Array.from({ length: MAX_JOKERS }, (_, i) => (
          <span key={i} className={i < jokers ? 'joker on' : 'joker'}>🧊</span>
        ))}{' '}
        {jokers ? `${jokers} joker${jokers > 1 ? 's' : ''} : si tu rates un jour, ta série est protégée.` : 'Réussis les 3 quêtes pour gagner un joker qui protège ta série.'}
      </p>
    </section>
  )
}
