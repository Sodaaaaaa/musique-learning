import { ALL_LESSONS, CURRICULUM, lessonById } from '../data/curriculum'
import { go } from '../router'
import { useState } from 'react'
import { isLessonUnlocked, skipBefore, useStore } from '../store'
import { NoteReading } from '../components/NoteReading'
import { Stars } from '../components/Stars'
import { LessonRunner } from '../components/LessonRunner'

export function PathPage() {
  const s = useStore()
  const lockedUnits = CURRICULUM.filter((u) => !isLessonUnlocked(s, u.lessons[0].id))
  return (
    <div className="page">
      <h1>Parcours</h1>
      <p className="muted">Pas à pas, de la bonne posture jusqu’aux morceaux à deux mains. Chaque leçon dure quelques minutes ; elle se débloque dès que tu as 1 étoile à la précédente.</p>
      {lockedUnits.length > 0 && (
        <details className="banner skip-test">
          <summary>⏩ Tu sais déjà lire un peu ? Passe un petit test pour commencer plus loin.</summary>
          <div className="chips">
            {lockedUnits.map((u) => (
              <button key={u.id} className="chip" onClick={() => go(`/test/${u.id}`)}>{u.emoji} {u.title}</button>
            ))}
          </div>
        </details>
      )}
      {CURRICULUM.map((u) => {
        const unitMin = u.lessons.reduce((a, l) => a + l.minutes, 0)
        return (
          <section key={u.id} className="unit">
            {u.part && <h2 className="part-title">{u.part}</h2>}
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

/** Notes de lecture vues dans les chapitres avant `unitId`. */
function readingPoolUntil(unitId: string): string[] {
  const pool = new Set<string>()
  for (const u of CURRICULUM) {
    if (u.id === unitId) break
    for (const l of u.lessons) for (const ex of l.exercises) if (ex.kind === 'reading') ex.pool.forEach((n) => pool.add(n))
  }
  return [...pool]
}

export function PlacementPage({ unitId }: { unitId: string }) {
  const unit = CURRICULUM.find((u) => u.id === unitId)
  const [res, setRes] = useState<number | null>(null)
  const [run, setRun] = useState(0)
  if (!unit) return <div className="page"><p>Chapitre introuvable.</p></div>
  const pool = readingPoolUntil(unitId)
  const before = CURRICULUM.slice(0, CURRICULUM.indexOf(unit))
  const PASS = 0.85
  return (
    <div className="page">
      <p className="crumbs"><a href="#/parcours">← Parcours</a></p>
      <h1>Test : commencer à « {unit.title} »</h1>
      {res === null ? (
        <>
          <p className="muted">
            Lis {pool.length > 0 ? 16 : 0} notes parmi celles des chapitres précédents ({before.map((u) => u.emoji).join(' ')}). Avec {Math.round(PASS * 100)} % de bonnes réponses du premier coup, tout ce qui précède est validé : ces leçons reviendront de temps en temps en révision.
          </p>
          {pool.length > 0 ? (
            <NoteReading key={run} pool={pool} rounds={16} onFinish={(a) => setRes(a)} />
          ) : (
            <button className="btn primary" onClick={() => setRes(1)}>Commencer ici</button>
          )}
        </>
      ) : res >= PASS ? (
        <div className="card result-card">
          <p><strong>{Math.round(res * 100)} %</strong> : bravo, tu peux commencer ici ! 🎉</p>
          <div className="actions">
            <button className="btn primary" onClick={() => { skipBefore(unit.lessons[0].id); go(`/lecon/${unit.lessons[0].id}`) }}>Commencer « {unit.lessons[0].title} » →</button>
          </div>
        </div>
      ) : (
        <div className="card result-card">
          <p><strong>{Math.round(res * 100)} %</strong> : presque ! Il faut {Math.round(PASS * 100)} %. Les leçons d’avant vont vite si tu les connais déjà.</p>
          <div className="actions">
            <button className="btn primary" onClick={() => { setRes(null); setRun((r) => r + 1) }}>Réessayer</button>
            <button className="btn" onClick={() => go('/parcours')}>Retour au parcours</button>
          </div>
        </div>
      )}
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
