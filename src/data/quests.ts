// Quêtes du jour : 3 petits objectifs tirés chaque jour parmi ce que l'élève sait déjà faire.
// Les réussir toutes rapporte un joker qui protège la série de jours si on rate une journée.
import type { State } from '../store'
import { sightLevelFor } from '../music/sightreading'
import { ALL_LESSONS } from './curriculum'

export interface Daily {
  day: string
  notes: number
  lessons: number
  sessions: number
  pieceRuns: number
  tempoRuns: number
  sight: number
  rhythm: number
  ear: number
  quiz: number
  /** Quêtes tirées pour ce jour (figées dès le matin). */
  quests: string[]
  done: string[]
}
export type DailyMetric = Exclude<keyof Daily, 'day' | 'done' | 'quests'>

export interface Quest {
  id: string
  emoji: string
  label: string
  metric: DailyMetric
  target: number
  available?: (s: State) => boolean
}

const done = (s: State, id: string) => (s.lessons[id]?.stars ?? 0) >= 1
const knowsKind = (s: State, kind: string) => ALL_LESSONS.some((l) => done(s, l.id) && l.exercises.some((e) => e.kind === kind))

export const QUESTS: Quest[] = [
  { id: 'notes-40', emoji: '🎯', label: 'Joue 40 notes justes', metric: 'notes', target: 40 },
  { id: 'notes-120', emoji: '🎹', label: 'Joue 120 notes justes', metric: 'notes', target: 120, available: (s) => (s.stats?.notesCorrect ?? 0) > 300 },
  { id: 'lesson-1', emoji: '📖', label: 'Termine une leçon (nouvelle ou révision)', metric: 'lessons', target: 1 },
  { id: 'session-1', emoji: '⏱', label: 'Va au bout d’une séance', metric: 'sessions', target: 1 },
  { id: 'piece-3', emoji: '🎵', label: 'Joue 3 passages de morceaux', metric: 'pieceRuns', target: 3, available: (s) => knowsKind(s, 'piece') },
  { id: 'tempo-1', emoji: '🚀', label: 'Réussis un morceau entier en mode tempo (85 % ou plus)', metric: 'tempoRuns', target: 1, available: (s) => done(s, 'l-rythme') },
  { id: 'sight-1', emoji: '👀', label: 'Fais un déchiffrage', metric: 'sight', target: 1, available: (s) => sightLevelFor((id) => done(s, id)) >= 1 },
  { id: 'rhythm-1', emoji: '🥁', label: 'Réussis un exercice de rythme', metric: 'rhythm', target: 1, available: (s) => knowsKind(s, 'rhythm') },
  { id: 'quiz-1', emoji: '❓', label: 'Fais un quiz de révision', metric: 'quiz', target: 1, available: (s) => Object.values(s.lessons).filter((l) => l.stars >= 1).length >= 3 },
  { id: 'ear-1', emoji: '👂', label: 'Réussis un exercice d’oreille', metric: 'ear', target: 1, available: (s) => knowsKind(s, 'ear') },
]

const hash = (str: string) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Les 3 quêtes du jour (toujours les mêmes pour une journée donnée). */
export function questsFor(s: State, day: string): Quest[] {
  const pool = QUESTS.filter((q) => !q.available || q.available(s))
  const picked: Quest[] = []
  const usedMetrics = new Set<string>()
  let h = hash(day)
  for (let i = 0; picked.length < 3 && i < 40; i++) {
    const q = pool[h % pool.length]
    h = hash(String(h) + i)
    if (picked.includes(q) || usedMetrics.has(q.metric)) continue
    picked.push(q)
    usedMetrics.add(q.metric)
  }
  return picked
}

export const emptyDaily = (day: string, quests: string[]): Daily => ({ day, notes: 0, lessons: 0, sessions: 0, pieceRuns: 0, tempoRuns: 0, sight: 0, rhythm: 0, ear: 0, quiz: 0, quests, done: [] })
export const questById = (id: string) => QUESTS.find((q) => q.id === id)
export const MAX_JOKERS = 2
