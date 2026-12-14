// Synchro de la progression : une ligne par utilisateur dans la table « progress » (JSON).
// À la connexion et au retour sur l'onglet : on récupère la version distante, on fusionne, on renvoie.
// Ensuite chaque modification locale est envoyée (regroupées toutes les 3 s).
import { mergeMastery } from '../data/mastery'
import { useSyncExternalStore } from 'react'
import { getState, hasLocalScore, loadImportedScore, onLocalChange, replaceState, type State } from '../store'
import { listRemoteScores, uploadScore } from './scores'
import { getUid, supabase } from './supabase'

export type SyncStatus = { kind: 'off' | 'syncing' | 'ok' | 'error'; at?: number; message?: string }
let status: SyncStatus = { kind: 'off' }
const listeners = new Set<() => void>()
function setStatus(s: SyncStatus) {
  status = s
  listeners.forEach((l) => l())
}
export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => status,
  )

/** Fusion sans perte : on garde le meilleur des deux côtés. */
export function mergeStates(a: State, b: State): State {
  const newer = (a.updatedAt ?? 0) >= (b.updatedAt ?? 0) ? a : b
  const sessions = new Map<number, State['sessions'][number]>()
  for (const s of [...a.sessions, ...b.sessions]) sessions.set(s.start, s)

  const lessons = { ...a.lessons }
  for (const [id, l] of Object.entries(b.lessons)) {
    const p = lessons[id]
    lessons[id] = p ? { stars: Math.max(p.stars, l.stars), best: Math.max(p.best, l.best), completedAt: Math.max(p.completedAt, l.completedAt) } : l
  }
  const pieces = { ...a.pieces }
  for (const [id, x] of Object.entries(b.pieces)) {
    const p = pieces[id]
    pieces[id] = p ? { stars: Math.max(p.stars, x.stars), best: Math.max(p.best, x.best), plays: Math.max(p.plays, x.plays) } : x
  }
  const noteStats = { ...a.noteStats }
  for (const [n, x] of Object.entries(b.noteStats)) {
    const p = noteStats[n]
    noteStats[n] = !p || x.seen > p.seen ? x : p
  }
  const mastery = { ...a.mastery }
  for (const [id, x] of Object.entries(b.mastery ?? {})) mastery[id] = mastery[id] ? mergeMastery(mastery[id], x) : x
  const deleted = [...new Set([...(a.deletedScores ?? []), ...(b.deletedScores ?? [])])]
  const imported = new Map<string, State['imported'][number]>()
  for (const s of [...a.imported, ...b.imported]) if (!deleted.includes(s.id)) imported.set(s.id, s)

  return {
    ...newer,
    xp: Math.max(a.xp, b.xp),
    sessions: [...sessions.values()].sort((x, y) => x.start - y.start),
    lessons,
    pieces,
    noteStats,
    mastery,
    imported: [...imported.values()].sort((x, y) => x.addedAt - y.addedAt),
    deletedScores: deleted,
    frozenDays: [...new Set([...(a.frozenDays ?? []), ...(b.frozenDays ?? [])])].sort().slice(-60),
    practiceDays: [...new Set([...(a.practiceDays ?? []), ...(b.practiceDays ?? [])])].sort().slice(-400),
    badges: { ...b.badges, ...a.badges },
    stats: {
      notesCorrect: Math.max(a.stats?.notesCorrect ?? 0, b.stats?.notesCorrect ?? 0),
      bestChallenge: Math.max(a.stats?.bestChallenge ?? 0, b.stats?.bestChallenge ?? 0),
      exercisesByKind: Object.fromEntries(
        [...new Set([...Object.keys(a.stats?.exercisesByKind ?? {}), ...Object.keys(b.stats?.exercisesByKind ?? {})])].map((k) => [
          k,
          Math.max(a.stats?.exercisesByKind?.[k] ?? 0, b.stats?.exercisesByKind?.[k] ?? 0),
        ]),
      ),
    },
    updatedAt: Math.max(a.updatedAt ?? 0, b.updatedAt ?? 0),
  }
}

let pushTimer: ReturnType<typeof setTimeout> | undefined
let unsubscribe: (() => void) | undefined

async function push() {
  const uid = getUid()
  if (!supabase || !uid) return
  setStatus({ kind: 'syncing' })
  const s = getState()
  const { error } = await supabase.from('progress').upsert({ user_id: uid, data: s, updated_at: new Date(s.updatedAt || Date.now()).toISOString() })
  setStatus(error ? { kind: 'error', message: error.message } : { kind: 'ok', at: Date.now() })
}
function schedulePush() {
  clearTimeout(pushTimer)
  pushTimer = setTimeout(() => void push(), 3000)
}

export async function pullAndMerge() {
  const uid = getUid()
  if (!supabase || !uid) return
  setStatus({ kind: 'syncing' })
  const { data, error } = await supabase.from('progress').select('data').eq('user_id', uid).maybeSingle()
  if (error) {
    setStatus({ kind: 'error', message: error.message })
    return
  }
  const remote = data?.data as State | undefined
  if (remote?.version === 1) replaceState(mergeStates(getState(), remote))
  await push()
}

/** Envoie dans l'espace privé les partitions qui n'existent encore que sur cet ordinateur. */
async function uploadMissingScores() {
  const remote = await listRemoteScores()
  for (const s of getState().imported) {
    if (remote.has(s.id) || !(await hasLocalScore(s.id))) continue
    const content = await loadImportedScore(s.id)
    if (content) await uploadScore(s.id, content)
  }
}

const onVisible = () => {
  if (document.visibilityState === 'visible') void pullAndMerge()
}

export async function startSync() {
  stopSync()
  unsubscribe = onLocalChange(schedulePush)
  document.addEventListener('visibilitychange', onVisible)
  await pullAndMerge()
  void uploadMissingScores()
}
export function stopSync() {
  unsubscribe?.()
  unsubscribe = undefined
  clearTimeout(pushTimer)
  document.removeEventListener('visibilitychange', onVisible)
  setStatus({ kind: 'off' })
}
