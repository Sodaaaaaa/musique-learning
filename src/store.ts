// État de l'application (progression, sessions, réglages), sauvegardé dans le navigateur.
// Toute la persistance passe par ce module ; la synchro distante (src/cloud) s'y branche via onLocalChange/replaceState.
import { useSyncExternalStore } from 'react'
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import { deleteRemoteScore, downloadScore, uploadScore } from './cloud/scores'
import { ALL_LESSONS } from './data/curriculum'
import type { Notation } from './music/notes'
import type { PlanItem } from './session/plan'
import { BADGES, todayKey } from './data/badges'
import { applyRun, type Hands, type PieceMastery, type PieceRun } from './data/mastery'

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
  if (!(s.practiceDays ?? []).includes(k)) s.practiceDays = [...(s.practiceDays ?? []), k].slice(-400)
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
  mutate((s) => {
    s.mastery = { ...s.mastery, [pieceId]: applyRun(s.mastery?.[pieceId], run, errByMeasure, target, measures) }
  })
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
  mutate((s) => {
    const stars = starsFor(accuracy)
    const prev = s.lessons[id]
    s.xp += stars * 10
    s.lessons[id] = {
      stars: Math.max(prev?.stars ?? 0, stars),
      best: Math.max(prev?.best ?? 0, accuracy),
      completedAt: Date.now(),
    }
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
