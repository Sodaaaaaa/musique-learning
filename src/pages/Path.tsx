import { ALL_LESSONS, CURRICULUM, lessonById } from '../data/curriculum'
import { go } from '../router'
import { isLessonUnlocked, useStore } from '../store'
import { Stars } from '../components/Stars'
import { LessonRunner } from '../components/LessonRunner'

export function PathPage() {
  const s = useStore()
  return (
    <div className="page">
      <h1>Parcours</h1>
      <p className="muted">Pas à pas, de la bonne posture jusqu’aux morceaux à deux mains. Chaque leçon dure quelques minutes ; elle se débloque dès que tu as 1 étoile à la précédente.</p>
      {CURRICULUM.map((u) => {
        const unitMin = u.lessons.reduce((a, l) => a + l.minutes, 0)
        return (
          <section key={u.id} className="unit">
            <h2>
              <span className="emoji">{u.emoji}</span> {u.title} <span className="muted small">· {unitMin} min</span>
            </h2>
            <div className="lessons">
              {u.lessons.map((l) => {
                const unlocked = isLessonUnlocked(s, l.id)
                const res = s.lessons[l.id]
                return (
                  <button key={l.id} className={`lesson-tile ${unlocked ? '' : 'locked'} ${res?.stars ? 'done' : ''}`} disabled={!unlocked} onClick={() => go(`/lecon/${l.id}`)}>
                    <span className="lesson-title">{unlocked ? '' : '🔒 '}{l.title}</span>
                    <span className="muted small">{l.goal}</span>
                    <span className="lesson-foot">
                      <Stars n={res?.stars ?? 0} />
                      <span className="muted small">⏱ {l.minutes} min</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

export function LessonPage({ id }: { id: string }) {
  const lesson = lessonById(id)
  if (!lesson) return <div className="page"><p>Leçon introuvable.</p></div>
  const idx = ALL_LESSONS.findIndex((l) => l.id === id)
  const nextL = ALL_LESSONS[idx + 1]
  return (
    <div className="page lesson">
      <p className="crumbs">
        <a href="#/parcours">← Parcours</a>
      </p>
      <h1>{lesson.title}</h1>
      <LessonRunner
        lesson={lesson}
        onDone={() => go(nextL ? `/lecon/${nextL.id}` : '/bibliotheque')}
        doneLabel={nextL ? `Leçon suivante : ${nextL.title} →` : 'Explorer la bibliothèque →'}
      />
    </div>
  )
}
