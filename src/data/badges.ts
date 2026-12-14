// Autocollants à collectionner : récompenses pour la régularité et les étapes franchies.
// Fichier « pur » (aucun import de valeur depuis store.ts) pour éviter les dépendances circulaires.
import type { State } from '../store'
import { CURRICULUM } from './curriculum'

export interface Badge {
  id: string
  emoji: string
  title: string
  /** Comment l'obtenir (affiché tant qu'il est verrouillé). */
  how: string
  check: (s: State) => boolean
}

const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const todayKey = () => dayKey(Date.now())

/** Jours consécutifs de pratique (aujourd'hui compris s'il est fait, sinon jusqu'à hier). */
export function dayStreak(s: State, now = Date.now()): number {
  const days = new Set([...(s.practiceDays ?? []), ...(s.frozenDays ?? [])])
  let t = now
  if (!days.has(dayKey(t))) t -= 86_400_000
  let n = 0
  while (days.has(dayKey(t))) {
    n++
    t -= 86_400_000
  }
  return n
}
export const practicedToday = (s: State) => (s.practiceDays ?? []).includes(todayKey())

const stars = (s: State, id: string) => s.lessons[id]?.stars ?? 0
const unitDone = (s: State, unitId: string) => !!CURRICULUM.find((u) => u.id === unitId)?.lessons.every((l) => stars(s, l.id) >= 1)
const kindCount = (s: State, k: string) => s.stats?.exercisesByKind?.[k] ?? 0

export const BADGES: Badge[] = [
  { id: 'first-note', emoji: '🎵', title: 'Première note', how: 'Joue ta toute première note juste.', check: (s) => (s.stats?.notesCorrect ?? 0) >= 1 },
  { id: 'first-lesson', emoji: '🌱', title: 'C’est parti !', how: 'Termine ta première leçon.', check: (s) => Object.values(s.lessons).some((l) => l.stars >= 1) },
  { id: 'posture', emoji: '🪑', title: 'Bien installé', how: 'Réussis la leçon « S’installer au piano ».', check: (s) => stars(s, 'l-posture') >= 1 },
  { id: 'streak-3', emoji: '🔥', title: '3 jours d’affilée', how: 'Joue 3 jours de suite.', check: (s) => dayStreak(s) >= 3 },
  { id: 'streak-7', emoji: '🔥', title: 'Une semaine sans pause', how: 'Joue 7 jours de suite.', check: (s) => dayStreak(s) >= 7 },
  { id: 'streak-30', emoji: '🏆', title: 'Un mois de piano', how: 'Joue 30 jours de suite.', check: (s) => dayStreak(s) >= 30 },
  { id: 'notes-100', emoji: '💯', title: '100 notes justes', how: 'Joue 100 notes justes au total.', check: (s) => (s.stats?.notesCorrect ?? 0) >= 100 },
  { id: 'notes-1000', emoji: '🎹', title: '1 000 notes justes', how: 'Joue 1 000 notes justes au total.', check: (s) => (s.stats?.notesCorrect ?? 0) >= 1000 },
  { id: 'three-stars', emoji: '⭐', title: 'Sans faute', how: 'Obtiens 3 étoiles sur un morceau.', check: (s) => Object.values(s.pieces).some((p) => p.stars >= 3) },
  { id: 'pieces-5', emoji: '📚', title: 'Répertoire', how: 'Réussis 5 morceaux différents (1 étoile ou plus).', check: (s) => Object.values(s.pieces).filter((p) => p.stars >= 1).length >= 5 },
  { id: 'challenge-20', emoji: '⚡', title: 'Lecteur rapide', how: 'Lis 20 notes justes au défi 60 secondes.', check: (s) => (s.stats?.bestChallenge ?? 0) >= 20 },
  { id: 'rhythm', emoji: '🥁', title: 'Dans le temps', how: 'Réussis un exercice de rythme.', check: (s) => kindCount(s, 'rhythm') >= 1 },
  { id: 'sight-10', emoji: '👀', title: 'Déchiffreur', how: 'Réussis 10 déchiffrages.', check: (s) => kindCount(s, 'sight') >= 10 },
  { id: 'menuet', emoji: '🎻', title: 'Le Menuet !', how: 'Obtiens 3 ★ au Menuet en Sol.', check: (s) => (s.pieces['menuet-petzold']?.stars ?? 0) >= 3 },
  { id: 'elise', emoji: '💌', title: 'Pour Élise', how: 'Obtiens 3 ★ à la Lettre à Élise.', check: (s) => (s.pieces['fur-elise']?.stars ?? 0) >= 3 },
  { id: 'ear', emoji: '👂', title: 'Bonne oreille', how: 'Réussis un exercice d’oreille.', check: (s) => kindCount(s, 'ear') >= 1 },
  { id: 'dynamics', emoji: '🎚️', title: 'Tout en nuances', how: 'Réussis un exercice de nuances.', check: (s) => kindCount(s, 'dynamics') >= 1 },
  { id: 'sessions-10', emoji: '📅', title: '10 séances', how: 'Termine 10 séances.', check: (s) => s.sessions.length >= 10 },
  {
    id: 'weekly-goal',
    emoji: '🎯',
    title: 'Objectif tenu',
    how: 'Atteins ton objectif de séances de la semaine.',
    check: (s) => {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
      return s.sessions.filter((x) => x.start >= d.getTime()).length >= s.settings.weeklyGoal
    },
  },
  ...CURRICULUM.map((u) => ({ id: `unit-${u.id}`, emoji: u.emoji, title: u.title, how: `Termine le chapitre « ${u.title} ».`, check: (s: State) => unitDone(s, u.id) })),
]

export const badgeById = (id: string) => BADGES.find((b) => b.id === id)
