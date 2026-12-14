// Révision d'une leçon déjà faite : on ne relit pas l'explication, on refait seulement ses exercices.
// L'explication ne revient que si l'exercice est raté (ou si la dernière révision a échoué).
import type { Exercise, Lesson } from '../data/curriculum'
import type { State } from '../store'

const DAY = 86_400_000

/** Faut-il refaire la leçon en entier (explications comprises) ? */
export function needsFullLesson(lesson: Lesson, s: State): boolean {
  // Révision ratée la dernière fois : l'explication a déjà été revue sur le moment ;
  // on repart sur les exercices (tous), et elle revient si ça coince encore.
  if (!lesson.exercises.length) return true
  return (s.lessons[lesson.id]?.best ?? 0) < 0.6
}

/** Exercices à refaire en révision, dosés selon la leçon :
 *  - leçon fragile (meilleur score < 80 %, ou révision ratée la dernière fois) : tous ses exercices ;
 *  - 1 ou 2 exercices : un seul (le plus complet, le dernier), en alternant d'une révision à l'autre s'il y en a 2 ;
 *  - 3 ou plus : le dernier (synthèse) + un autre qui change à chaque révision. */
export function reviewExercises(lesson: Lesson, s: State, now = Date.now()): Exercise[] {
  const ex = lesson.exercises
  if (ex.length <= 1 || needsFullLesson(lesson, s)) return ex
  if ((s.lessons[lesson.id]?.best ?? 0) < 0.8 || s.lessonReview?.[lesson.id]?.failed) return ex
  const day = Math.floor(now / DAY)
  if (ex.length === 2) return [ex[day % 2]]
  const others = ex.slice(0, -1)
  return [others[day % others.length], ex[ex.length - 1]]
}
