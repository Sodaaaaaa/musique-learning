// État de l'application (progression, sessions, réglages), sauvegardé dans le navigateur.
// Toute la persistance passe par ce module ; la synchro distante (src/cloud) s'y branche via onLocalChange/replaceState.
import { useSyncExternalStore } from 'react'
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import { deleteRemoteScore, downloadScore, uploadScore } from './cloud/scores'
import { ALL_LESSONS } from './data/curriculum'
import type { Notation } from './music/notes'
import type { PlanItem } from './session/plan'
import { BADGES, todayKey } from './data/badges'
import { LEVELS, applyRun, masteryLevel, type Hands, type PieceMastery, type PieceRun } from './data/mastery'
import { celebrate } from './ui/celebrate'
import { hasQuiz } from './data/quizzes'
import { MAX_JOKERS, emptyDaily, questById, questsFor, type Daily, type DailyMetric } from './data/quests'

export interface SessionRecord {
  start: number
  end: number
  plannedMin: number
  notesCorrect: number
  notesWrong: number
  exercises: number
}
export interface ActiveSession {
  start: number
  plannedMs: number
  notesCorrect: number
  notesWrong: number
  exercises: number
  endPromptShown: boolean
  /** Programme de la séance (généré selon la durée) et étape en cours. */
  plan?: PlanItem[]
  step?: number
  /** Réussite par étape (0..1), undefined = pas encore faite, -1 = passée. */
  stepResults?: (number | null)[]
}
export interface NoteStat {
  seen: number
  correct: number
  avgMs: number
}
export interface ImportedScore {
  id: string
  title: string
  addedAt: number
}

export interface State {
  version: 1
  settings: {
    weeklyGoal: number
    notation: Notation
    keyboardLabels: boolean
    defaultSessionMin: number
    /** Jouer dans l'appli le son des notes du piano MIDI (casque sur l'appareil). */
    appSound: boolean
    /** Apparence : suit le téléphone / l'ordinateur, ou forcée en clair / sombre. */
    theme?: 'auto' | 'light' | 'dark'
    /** Batterie d'accompagnement en mode tempo. */
    drums?: boolean
    /** Clavier à l'écran : 'auto' = seulement sans piano MIDI (ou en aide), 'always' = toujours. */
    screenPiano?: 'auto' | 'always'
  }
  xp: number
  sessions: SessionRecord[]
  activeSession: ActiveSession | null
  lessons: Record<string, { stars: number; best: number; completedAt: number }>
  pieces: Record<string, { stars: number; best: number; plays: number }>
  noteStats: Record<string, NoteStat>
  imported: ImportedScore[]
  /** Partitions supprimées (pour que la synchro ne les fasse pas revenir). */
  deletedScores?: string[]
  /** Horodatage de la dernière modification locale (sert à la synchro). */
  updatedAt: number
  /** Jours où l'élève a joué (AAAA-MM-JJ), pour la série de jours. */
  practiceDays?: string[]
  /** Autocollants obtenus : id -> date. */
  badges?: Record<string, number>
  stats?: { notesCorrect: number; bestChallenge: number; exercisesByKind: Record<string, number> }
  /** Suivi détaillé de chaque morceau (paliers, tempo, mesures difficiles, historique, révisions). */
  mastery?: Record<string, PieceMastery>
  /** « Morceaux du moment » : ceux que l'élève travaille en ce moment (épinglés). */
  currentPieces?: string[]
  /** Compteurs du jour et quêtes du jour. */
  daily?: Daily
  /** Jokers de série (gagnés avec les quêtes) et jours sauvés par un joker. */
  jokers?: number
  frozenDays?: string[]
  /** Révisions des leçons par quiz (répétition espacée) ; failed = quiz raté, leçon à revoir. */
  lessonReview?: Record<string, { interval: number; due: number; failed?: boolean }>
}

const KEY = 'musique-learning:v1'
const initial: State = {
  version: 1,
  settings: { weeklyGoal: 4, notation: 'fr', keyboardLabels: true, defaultSessionMin: 15, appSound: false },
  xp: 0,
  sessions: [],
  activeSession: null,
  lessons: {},
  pieces: {},
  noteStats: {},
  imported: [],
  updatedAt: 0,
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      return { ...initial, ...s, settings: { ...initial.settings, ...s.settings } }
    }
  } catch {
    /* stockage indisponible : on repart de zéro */
  }
  return initial
}

let state = load()
const listeners = new Set<() => void>()
const localChangeListeners = new Set<() => void>()

export function getState() {
  return state
}
function commit(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}
export function mutate(fn: (draft: State) => void) {
  const draft = structuredClone(state)
  fn(draft)
  checkQuests(draft)
  checkBadges(draft)
  draft.updatedAt = Date.now()
  commit(draft)
  localChangeListeners.forEach((l) => l())
}

// ---------- Autocollants ----------
let newBadges: string[] = []
const badgeListeners = new Set<() => void>()
function checkBadges(s: State) {
  for (const b of BADGES) {
    if (s.badges?.[b.id]) continue
    if (b.check(s)) {
      s.badges = { ...s.badges, [b.id]: Date.now() }
      newBadges = [...newBadges, b.id]
      queueMicrotask(() => badgeListeners.forEach((l) => l()))
    }
  }
}
/** Autocollants gagnés depuis l'ouverture de l'appli et pas encore affichés. */
export function useNewBadges(): string[] {
  return useSyncExternalStore(
    (l) => {
      badgeListeners.add(l)
      return () => badgeListeners.delete(l)
    },
    () => newBadges,
  )
}
export function dismissBadge(id: string) {
  newBadges = newBadges.filter((b) => b !== id)
  badgeListeners.forEach((l) => l())
}
const markPracticeDay = (s: State) => {
  const k = todayKey()
  if ((s.practiceDays ?? []).includes(k)) return
  // Joker : des jours manqués juste avant aujourd'hui sont « sauvés » s'il reste assez de jokers.
  const known = [...(s.practiceDays ?? []), ...(s.frozenDays ?? [])].sort()
  const last = known[known.length - 1]
  if (last && (s.jokers ?? 0) > 0) {
    const missing: string[] = []
    const d = new Date()
    d.setHours(12, 0, 0, 0)
    for (let i = 1; i <= MAX_JOKERS + 1; i++) {
      d.setDate(d.getDate() - 1)
      const key = dayKeyOf(d.getTime())
      if (key <= last) break
      missing.push(key)
    }
    if (missing.length && missing.length <= (s.jokers ?? 0) && dayKeyOf(Date.now() - (missing.length + 1) * 86_400_000) === last) {
      s.frozenDays = [...(s.frozenDays ?? []), ...missing].slice(-60)
      s.jokers = (s.jokers ?? 0) - missing.length
      celebrate('small', `Joker utilisé : ta série est sauvée !`, '🧊')
    }
  }
  s.practiceDays = [...(s.practiceDays ?? []), k].slice(-400)
}
const dayKeyOf = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ---------- Quêtes du jour ----------
/** Compteurs du jour (remis à zéro chaque jour, avec 3 nouvelles quêtes). */
export function dailyOf(s: State): Daily {
  const k = todayKey()
  if (s.daily?.day !== k) s.daily = emptyDaily(k, questsFor(s, k).map((q) => q.id))
  return s.daily
}
/** Version en lecture seule, pour l'affichage. */
export function todayDaily(s: State): Daily {
  return s.daily?.day === todayKey() ? s.daily : emptyDaily(todayKey(), questsFor(s, todayKey()).map((q) => q.id))
}
const bump = (s: State, metric: DailyMetric, n = 1) => {
  const d = dailyOf(s)
  d[metric] = (d[metric] ?? 0) + n
}
function checkQuests(s: State) {
  const d = s.daily
  if (!d || d.day !== todayKey()) return
  for (const id of d.quests) {
    const q = questById(id)
    if (!q || d.done.includes(id) || (d[q.metric] ?? 0) < q.target) continue
    d.done = [...d.done, id]
    s.xp += 20
    if (d.done.length < d.quests.length) celebrate('small', `Quête accomplie : ${q.label.toLowerCase()} (+20 XP)`, q.emoji)
    else {
      const before = s.jokers ?? 0
      s.jokers = Math.min(MAX_JOKERS, before + 1)
      celebrate('big', s.jokers > before ? 'Toutes les quêtes du jour ! +1 joker 🧊' : 'Toutes les quêtes du jour réussies !', '🏅')
    }
  }
}
const statsOf = (s: State) => (s.stats ??= { notesCorrect: 0, bestChallenge: 0, exercisesByKind: {} })
/** Remplace l'état sans le signaler comme modification locale (utilisé par la synchro). */
export function replaceState(next: State) {
  commit({ ...initial, ...next, settings: { ...initial.settings, ...next.settings } })
}
/** Abonnement aux modifications faites sur cet appareil. */
export function onLocalChange(fn: () => void) {
  localChangeListeners.add(fn)
  return () => localChangeListeners.delete(fn)
}
export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

// ---------- Sessions ----------
export function startSession(minutes: number, plan?: PlanItem[]) {
  mutate((s) => {
    s.activeSession = { start: Date.now(), plannedMs: minutes * 60_000, notesCorrect: 0, notesWrong: 0, exercises: 0, endPromptShown: false, plan, step: 0, stepResults: [] }
    s.settings.defaultSessionMin = minutes
  })
}
/** Termine l'étape en cours de la séance (result = réussite 0..1, null = passée) et passe à la suivante. */
export function completePlanStep(result: number | null) {
  mutate((s) => {
    const a = s.activeSession
    if (!a?.plan) return
    const i = a.step ?? 0
    a.stepResults = [...(a.stepResults ?? [])]
    a.stepResults[i] = result
    a.step = i + 1
  })
}
/** Ajoute des étapes à la séance (prolongation). */
export function appendPlan(items: PlanItem[]) {
  mutate((s) => {
    const a = s.activeSession
    if (!a) return
    a.plan = [...(a.plan ?? []), ...items]
  })
}
export function extendSession(minutes: number) {
  mutate((s) => {
    if (!s.activeSession) return
    const elapsed = Date.now() - s.activeSession.start
    s.activeSession.plannedMs = Math.max(s.activeSession.plannedMs, elapsed) + minutes * 60_000
    s.activeSession.endPromptShown = false
  })
}
export function markEndPromptShown() {
  mutate((s) => {
    if (s.activeSession) s.activeSession.endPromptShown = true
  })
}
export function endSession() {
  mutate((s) => {
    const a = s.activeSession
    if (!a) return
    if (a.exercises > 0) bump(s, 'sessions')
    s.sessions.push({
      start: a.start,
      end: Date.now(),
      plannedMin: Math.round(a.plannedMs / 60_000),
      notesCorrect: a.notesCorrect,
      notesWrong: a.notesWrong,
      exercises: a.exercises,
    })
    s.activeSession = null
  })
}

// ---------- Résultats ----------
export function recordNote(note: string | null, correct: boolean, ms?: number) {
  mutate((s) => {
    markPracticeDay(s)
    if (correct) {
      s.xp += 1
      statsOf(s).notesCorrect++
      bump(s, 'notes')
    }
    if (s.activeSession) {
      if (correct) s.activeSession.notesCorrect++
      else s.activeSession.notesWrong++
    }
    if (note) {
      const st = (s.noteStats[note] ??= { seen: 0, correct: 0, avgMs: 0 })
      st.seen++
      if (correct) {
        st.correct++
        if (ms !== undefined) st.avgMs = st.avgMs ? st.avgMs * 0.7 + ms * 0.3 : ms
      }
    }
  })
}

export function starsFor(accuracy: number): number {
  return accuracy >= 0.95 ? 3 : accuracy >= 0.8 ? 2 : accuracy >= 0.5 ? 1 : 0
}

export function recordExercise(opts: { pieceId?: string; accuracy: number; kind?: string; challengeScore?: number }) {
  mutate((s) => {
    markPracticeDay(s)
    if (s.activeSession) s.activeSession.exercises++
    const st = statsOf(s)
    if (opts.kind && opts.accuracy >= 0.5 && (opts.kind === 'sight' || opts.kind === 'rhythm' || opts.kind === 'ear')) bump(s, opts.kind)
    if (opts.kind && opts.accuracy >= 0.5) st.exercisesByKind = { ...st.exercisesByKind, [opts.kind]: (st.exercisesByKind[opts.kind] ?? 0) + 1 }
    if (opts.challengeScore !== undefined) st.bestChallenge = Math.max(st.bestChallenge, opts.challengeScore)
    if (opts.pieceId) {
      const p = (s.pieces[opts.pieceId] ??= { stars: 0, best: 0, plays: 0 })
      p.plays++
      p.best = Math.max(p.best, opts.accuracy)
      p.stars = Math.max(p.stars, starsFor(opts.accuracy))
    }
  })
}

/** Un passage sur la partition d'un morceau (appelé par le lecteur de partition). */
export function recordPieceRun(pieceId: string, run: PieceRun, errByMeasure: Record<number, number>, target: Hands, measures: number) {
  const before = masteryLevel(state.mastery?.[pieceId])
  mutate((s) => {
    s.mastery = { ...s.mastery, [pieceId]: applyRun(s.mastery?.[pieceId], run, errByMeasure, target, measures) }
    bump(s, 'pieceRuns')
    if (run.mode === 'tempo' && run.acc >= 0.85 && !run.section) bump(s, 'tempoRuns')
  })
  const after = masteryLevel(state.mastery?.[pieceId])
  if (after > before && after >= 2) celebrate(after >= 5 ? 'big' : 'small', `Nouveau palier : ${LEVELS[after].name} !`, after === 6 ? '🏆' : '🎵')
}
/** Résultat pédale, connu un peu après la fin du passage. */
export function recordPieceRunPedal(pieceId: string, t: number, ratio: number) {
  mutate((s) => {
    const r = s.mastery?.[pieceId]?.history.find((h) => h.t === t)
    if (r) r.pedal = ratio
  })
}
export function togglePiecePin(pieceId: string) {
  mutate((s) => {
    const cur = s.currentPieces ?? []
    s.currentPieces = cur.includes(pieceId) ? cur.filter((x) => x !== pieceId) : [...cur, pieceId].slice(-3)
  })
}

export function recordLesson(id: string, accuracy: number) {
  const stars = starsFor(accuracy)
  const prevStars = state.lessons[id]?.stars ?? 0
  if (stars === 3 && prevStars < 3) celebrate('big', 'Leçon parfaite : 3 étoiles !', '🌟')
  else if (stars >= 1 && prevStars === 0) celebrate('small', 'Leçon réussie !', '✅')
  mutate((s) => {
    const prev = s.lessons[id]
    s.xp += stars * 10
    if (stars >= 1) bump(s, 'lessons')
    s.lessons[id] = {
      stars: Math.max(prev?.stars ?? 0, stars),
      best: Math.max(prev?.best ?? 0, accuracy),
      completedAt: Date.now(),
    }
  })
}

// ---------- Quiz de révision ----------
// Écarts (en jours) entre deux révisions réussies : de plus en plus longs.
const QUIZ_INTERVALS = [1, 2, 5, 12, 30, 75, 180]
const DAY_MS = 86_400_000
/** Prochaine révision d'une leçon réussie (par défaut : dès le lendemain du jour où on l'a faite). */
export function lessonReviewOf(s: State, id: string) {
  const done = s.lessons[id]
  if (!done || done.stars < 1) return null
  const d = new Date(done.completedAt)
  const nextDay = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()
  return s.lessonReview?.[id] ?? { interval: 0, due: nextDay }
}
/** Leçons dont le quiz de révision est à faire, les plus en retard d'abord. */
export function dueLessons(s: State, hasQuiz: (id: string) => boolean, now = Date.now()): string[] {
  return ALL_LESSONS.map((l) => ({ id: l.id, r: lessonReviewOf(s, l.id) }))
    .filter((x) => x.r && x.r.due <= now && hasQuiz(x.id))
    .sort((a, b) => a.r!.due - b.r!.due)
    .map((x) => x.id)
}
/** Leçons pour un quiz : celles à réviser d'abord, sinon des leçons déjà faites au hasard. */
export function quizLessonsFor(s: State, max = 3): string[] {
  const due = dueLessons(s, hasQuiz)
  if (due.length) return due.slice(0, max)
  const done = ALL_LESSONS.filter((l) => (s.lessons[l.id]?.stars ?? 0) >= 1 && hasQuiz(l.id)).map((l) => l.id)
  return [...done].sort(() => Math.random() - 0.5).slice(0, max)
}
/** Résultat d'un quiz : par leçon, la part de bonnes réponses. */
function scheduleReview(s: State, id: string, ok: boolean) {
  const cur = lessonReviewOf(s, id)
  if (!cur) return
  const idx = QUIZ_INTERVALS.indexOf(cur.interval)
  const interval = ok ? QUIZ_INTERVALS[Math.min(QUIZ_INTERVALS.length - 1, idx + 1)] : 1
  s.lessonReview = { ...s.lessonReview, [id]: { interval, due: Date.now() + interval * DAY_MS, failed: !ok || undefined } }
}
export function recordQuiz(results: Record<string, number>) {
  mutate((s) => {
    markPracticeDay(s)
    for (const [id, acc] of Object.entries(results)) scheduleReview(s, id, acc >= 0.75)
    bump(s, 'quiz')
  })
}
/** Révision d'une leçon par ses exercices (en séance) : réussie à 70 % ou plus du premier coup,
 *  elle revient plus tard ; ratée, elle revient demain, explications comprises. */
export function recordLessonReview(id: string, accuracy: number) {
  mutate((s) => {
    markPracticeDay(s)
    const prev = s.lessons[id]
    if (prev) s.lessons[id] = { ...prev, best: Math.max(prev.best, accuracy), stars: Math.max(prev.stars, starsFor(accuracy)) }
    s.xp += 5
    scheduleReview(s, id, accuracy >= 0.7)
  })
}

/** Test de niveau réussi : les leçons avant `lessonId` sont validées (1 ★, elles reviendront en révision). */
export function skipBefore(lessonId: string) {
  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId)
  mutate((s) => {
    for (const l of ALL_LESSONS.slice(0, Math.max(0, idx))) {
      if ((s.lessons[l.id]?.stars ?? 0) < 1) s.lessons[l.id] = { stars: 1, best: 0.5, completedAt: Date.now() }
    }
  })
}

export function updateSettings(patch: Partial<State['settings']>) {
  mutate((s) => {
    s.settings = { ...s.settings, ...patch }
  })
}

// ---------- Dérivés ----------
/** Une leçon est débloquée si elle a déjà été réussie, ou si la précédente a au moins une étoile. */
export function isLessonUnlocked(s: State, lessonId: string): boolean {
  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId)
  if (idx <= 0) return true
  if ((s.lessons[lessonId]?.stars ?? 0) >= 1) return true
  return (s.lessons[ALL_LESSONS[idx - 1].id]?.stars ?? 0) >= 1
}
export function nextLesson(s: State) {
  return ALL_LESSONS.find((l) => isLessonUnlocked(s, l.id) && !(s.lessons[l.id]?.stars >= 1)) ?? null
}

export function weekStart(t: number): number {
  const d = new Date(t)
  const day = (d.getDay() + 6) % 7 // lundi = 0
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - day)
  return d.getTime()
}
const WEEK = 7 * 24 * 3600_000
export function sessionsInWeek(s: State, start: number): SessionRecord[] {
  return s.sessions.filter((x) => x.start >= start && x.start < start + WEEK)
}
/** Nombre de semaines consécutives (en remontant depuis la semaine dernière, + celle-ci si atteinte) où l'objectif est atteint. */
export function weekStreak(s: State): number {
  const goal = s.settings.weeklyGoal
  let ws = weekStart(Date.now())
  let streak = sessionsInWeek(s, ws).length >= goal ? 1 : 0
  ws -= WEEK
  while (sessionsInWeek(s, ws).length >= goal) {
    streak++
    ws -= WEEK
  }
  return streak
}
export function level(xp: number) {
  // Niveaux de plus en plus longs : 100, 150, 200, …
  let lvl = 1
  let need = 100
  let rest = xp
  while (rest >= need) {
    rest -= need
    lvl++
    need += 50
  }
  return { lvl, progress: rest / need, rest, need }
}

/** Notes de lecture débloquées par le parcours (pour l'entraînement personnalisé). */
export function unlockedReadingPool(s: State): string[] {
  const pool = new Set<string>()
  for (const l of ALL_LESSONS) {
    if (!isLessonUnlocked(s, l.id)) break
    for (const ex of l.exercises) if (ex.kind === 'reading') ex.pool.forEach((n) => pool.add(n))
  }
  return pool.size ? [...pool] : ['C4', 'D4', 'E4']
}

// ---------- Partitions importées ----------
// Copie locale dans IndexedDB ; si on est connecté, copie aussi dans l'espace privé du compte.
export async function importScore(title: string, content: string) {
  const id = `imp-${Date.now().toString(36)}`
  await idbSet(id, content)
  mutate((s) => {
    s.imported.push({ id, title, addedAt: Date.now() })
  })
  void uploadScore(id, content)
  return id
}
export async function loadImportedScore(id: string): Promise<string | undefined> {
  const local = await idbGet<string>(id)
  if (local !== undefined) return local
  const remote = await downloadScore(id)
  if (remote !== undefined) await idbSet(id, remote)
  return remote
}
export async function deleteImportedScore(id: string) {
  await idbDel(id)
  mutate((s) => {
    s.imported = s.imported.filter((x) => x.id !== id)
    s.deletedScores = [...(s.deletedScores ?? []), id]
  })
  void deleteRemoteScore(id)
}
export const hasLocalScore = async (id: string) => (await idbGet<string>(id)) !== undefined
