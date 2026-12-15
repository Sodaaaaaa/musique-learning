// Maîtrise des morceaux : ce qu'on retient de chaque passage, les paliers, l'étape suivante
// et la date de la prochaine révision (répétition espacée).
import type { PieceDef } from '../music/musicxml'

export type Hands = 'both' | 'right' | 'left'
export type Mode = 'wait' | 'tempo'

/** Un passage joué (morceau entier ou extrait). */
export interface PieceRun {
  t: number
  acc: number
  mode: Mode
  hands: Hands
  tempoPct: number
  /** Mesures jouées [de, à] si ce n'était qu'un extrait. */
  section?: [number, number]
  /** Joué en mode « partition imprimée » (sans curseur ni aide). */
  printed?: boolean
  sec: number
  /** Avance (−) / retard (+) moyen, en ms (mode tempo). */
  timingMs?: number
  /** Part des indications de pédale respectées (0..1), si le morceau en a. */
  pedal?: number
  /** Score sur 1 000 000 et rang (façon osu!mania), et la catégorie de record (mode|mains|tempo). */
  score?: number
  rank?: string
  scoreKey?: string
}

export interface PieceMastery {
  /** Mains que le morceau demande (les deux s'il y a une main gauche). */
  target?: Hands
  /** Nombre de mesures du morceau. */
  measures?: number
  firstPlayed: number
  lastPlayed: number
  runs: number
  totalSec: number
  /** Jours (AAAA-MM-JJ) où le morceau a été joué. */
  days: string[]
  /** Meilleure précision par façon de jouer : « wait|right », « tempo|both », « printed|both »… */
  best: Record<string, number>
  /** Tempo le plus rapide (en %) réussi à 90 % ou plus, morceau entier, par mains. */
  bestTempo: Partial<Record<Hands, number>>
  /** Idem en mode partition imprimée. */
  printedTempo?: number
  /** Jours où le morceau a été réussi au tempo (≥ 100 %, ≥ 90 %). */
  tempoDays: string[]
  /** Fautes par mesure, lissées (les plus récentes comptent davantage). */
  weak: Record<number, number>
  history: PieceRun[]
  /** Meilleur score par catégorie « mode|mains|tempo ». */
  bestScore?: Record<string, number>
  /** Répétition espacée : intervalle actuel (jours) et date de la prochaine révision. */
  review?: { interval: number; due: number }
}

export const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const DAY = 24 * 3600_000
const INTERVALS = [1, 3, 7, 14, 30, 60, 120]

/** Mains à travailler pour ce morceau : les deux s'il y a une main gauche qui joue. */
export function targetHands(p: PieceDef | undefined): Hands {
  if (!p) return 'both'
  const playsLeft = !!p.lh && /[A-G]/.test(p.lh)
  const playsRight = /[A-G]/.test(p.rh)
  return playsLeft && playsRight ? 'both' : playsLeft ? 'left' : 'right'
}

export interface Level {
  n: number
  name: string
  how: string
}
export const LEVELS: Level[] = [
  { n: 0, name: 'Pas commencé', how: 'Écoute-le, puis joue-le une première fois.' },
  { n: 1, name: 'Découvert', how: 'Tu l’as joué au moins une fois.' },
  { n: 2, name: 'Mains séparées', how: 'Chaque main réussie seule à 90 %, en mode attente.' },
  { n: 3, name: 'Notes sues', how: 'Le morceau entier réussi à 90 % en mode attente (mains ensemble).' },
  { n: 4, name: 'En rythme', how: 'Réussi à 90 % en tempo, au moins à 70 % de la vitesse.' },
  { n: 5, name: 'Au tempo', how: 'Réussi à 90 % au vrai tempo (100 %).' },
  { n: 6, name: 'Maîtrisé', how: 'Au tempo deux jours différents, et sur partition imprimée (sans curseur) à 90 % du tempo.' },
]

const ok = (m: PieceMastery, key: string, min = 0.9) => (m.best[key] ?? 0) >= min

export function masteryLevel(m: PieceMastery | undefined): number {
  if (!m || m.runs === 0) return 0
  const h = m.target ?? 'both'
  const sepOk = h !== 'both' || (ok(m, 'wait|right') && ok(m, 'wait|left'))
  const notes = ok(m, `wait|${h}`) || (m.bestTempo[h] ?? 0) >= 70
  const rhythm = (m.bestTempo[h] ?? 0) >= 70
  const tempo = (m.bestTempo[h] ?? 0) >= 100
  const mastered = tempo && m.tempoDays.length >= 2 && (m.printedTempo ?? 0) >= 90
  if (mastered) return 6
  if (tempo) return 5
  if (rhythm) return 4
  if (notes && sepOk) return 3
  if (sepOk && h === 'both') return 2
  return 1
}

/** Ce qu'il faut travailler maintenant pour passer au palier suivant. */
export interface NextStep {
  label: string
  mode: Mode
  hands: Hands
  tempoPct: number
  printed?: boolean
  section?: [number, number]
}

export function nextStep(m: PieceMastery | undefined, target?: Hands): NextStep {
  const h = m?.target ?? target ?? 'both'
  const lvl = masteryLevel(m)
  const measures = m?.measures ?? 0
  // Un passage qui coince nettement : on le travaille en boucle d'abord.
  const worst = m ? Object.entries(m.weak).sort((a, b) => b[1] - a[1])[0] : undefined
  // (seulement sur un morceau déjà joué plusieurs fois en entier, et assez long pour qu'un extrait ait du sens)
  const wholeRuns = m ? m.history.filter((r) => !r.section).length : 0
  const section: [number, number] | undefined = worst && worst[1] >= 2 && measures > 8 && wholeRuns >= 3 ? [Math.max(1, Number(worst[0]) - 1), Math.min(measures, Number(worst[0]) + 1)] : undefined
  if (lvl <= 1 && h === 'both') {
    const hand: Hands = ok(m ?? emptyMastery(0), 'wait|right') ? 'left' : 'right'
    return { label: `Main ${hand === 'right' ? 'droite' : 'gauche'} seule, en mode attente`, mode: 'wait', hands: hand, tempoPct: 100 }
  }
  if (lvl <= 2) return { label: h === 'both' ? 'Mains ensemble, en mode attente' : 'En mode attente, jusqu’à 90 %', mode: 'wait', hands: h, tempoPct: 100, section }
  const bt = m?.bestTempo[h] ?? 0
  if (lvl === 3) return { label: 'En rythme, lentement (60 %)', mode: 'tempo', hands: h, tempoPct: 60, section }
  if (lvl === 4) {
    const next = Math.min(100, Math.max(70, bt) + 10)
    return { label: `Accélérer : ${next} % du tempo`, mode: 'tempo', hands: h, tempoPct: next, section }
  }
  if (lvl === 5) {
    if ((m?.printedTempo ?? 0) < 90) return { label: 'Sur partition imprimée (sans curseur), à 90 %', mode: 'tempo', hands: h, tempoPct: 90, printed: true }
    return { label: 'Au tempo, un autre jour, pour le consolider', mode: 'tempo', hands: h, tempoPct: 100 }
  }
  return { label: 'Révision au tempo, sur partition imprimée', mode: 'tempo', hands: h, tempoPct: 100, printed: true }
}

export function emptyMastery(t: number): PieceMastery {
  return { firstPlayed: t, lastPlayed: t, runs: 0, totalSec: 0, days: [], best: {}, bestTempo: {}, tempoDays: [], weak: {}, history: [] }
}

/** Intègre un passage dans la fiche du morceau (copie modifiée). */
export function applyRun(prev: PieceMastery | undefined, run: PieceRun, errByMeasure: Record<number, number>, target: Hands, measures: number): PieceMastery {
  const m: PieceMastery = prev ? structuredClone(prev) : emptyMastery(run.t)
  m.target = target
  m.measures = measures
  const before = masteryLevel(prev)
  m.runs++
  m.lastPlayed = run.t
  m.totalSec += run.sec
  const day = dayKey(run.t)
  if (!m.days.includes(day)) m.days = [...m.days, day].slice(-120)
  const key = `${run.printed ? 'printed' : run.mode}|${run.hands}`
  const whole = !run.section
  // Un extrait ne compte pas pour les paliers « morceau entier », mais sa précision est gardée.
  if (whole) m.best[key] = Math.max(m.best[key] ?? 0, run.acc)
  if (whole && run.score !== undefined && run.scoreKey) m.bestScore = { ...m.bestScore, [run.scoreKey]: Math.max(m.bestScore?.[run.scoreKey] ?? 0, run.score) }
  if (whole && run.mode === 'tempo' && run.acc >= 0.9) {
    if (run.printed) m.printedTempo = Math.max(m.printedTempo ?? 0, run.tempoPct)
    else m.bestTempo[run.hands] = Math.max(m.bestTempo[run.hands] ?? 0, run.tempoPct)
    if (run.tempoPct >= 100 && run.hands === target && !m.tempoDays.includes(day)) m.tempoDays = [...m.tempoDays, day]
  }
  // Fautes par mesure : moyenne glissante (les vieilles fautes s'effacent peu à peu).
  const played = new Set<number>()
  if (run.section) for (let k = run.section[0]; k <= run.section[1]; k++) played.add(k)
  for (const k of Object.keys(m.weak).map(Number)) if (!run.section || played.has(k)) m.weak[k] = +(m.weak[k] * 0.6).toFixed(2)
  for (const [k, n] of Object.entries(errByMeasure)) m.weak[Number(k)] = +((m.weak[Number(k)] ?? 0) + n).toFixed(2)
  for (const k of Object.keys(m.weak)) if (m.weak[Number(k)] < 0.3) delete m.weak[Number(k)]
  m.history = [...m.history, run].slice(-60)
  // Répétition espacée, dès que les notes sont sues : réussite = intervalle suivant, échec = on revient vite.
  const lvl = masteryLevel(m)
  if (lvl >= 3 && whole) {
    const success = run.acc >= 0.85 && (lvl < 4 || run.mode === 'tempo')
    const cur = m.review?.interval ?? 0
    const idx = INTERVALS.indexOf(cur)
    const interval = success ? (m.review && run.t >= m.review.due - DAY / 2 ? INTERVALS[Math.min(INTERVALS.length - 1, idx + 1)] : cur || 1) : 1
    m.review = { interval, due: startOfDay(run.t) + interval * DAY }
  } else if (lvl > before && lvl >= 3 && !m.review) m.review = { interval: 1, due: startOfDay(run.t) + DAY }
  return m
}

const startOfDay = (t: number) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export const isDue = (m: PieceMastery | undefined, now = Date.now()) => !!m?.review && m.review.due <= now

/** « dans 3 jours », « aujourd’hui », « en retard de 2 jours ». */
export function dueLabel(m: PieceMastery | undefined, now = Date.now()): string | null {
  if (!m?.review) return null
  const d = Math.round((startOfDay(m.review.due) - startOfDay(now)) / DAY)
  if (d > 1) return `dans ${d} jours`
  if (d === 1) return 'demain'
  if (d === 0) return 'aujourd’hui'
  return `en retard de ${-d} jour${d < -1 ? 's' : ''}`
}

/** Fusion de deux fiches (synchro entre appareils). */
export function mergeMastery(a: PieceMastery, b: PieceMastery): PieceMastery {
  const hist = [...a.history, ...b.history].filter((r, i, arr) => arr.findIndex((x) => x.t === r.t) === i).sort((x, y) => x.t - y.t).slice(-60)
  const best: Record<string, number> = { ...a.best }
  for (const [k, v] of Object.entries(b.best)) best[k] = Math.max(best[k] ?? 0, v)
  const bestTempo: Partial<Record<Hands, number>> = { ...a.bestTempo }
  for (const [k, v] of Object.entries(b.bestTempo) as [Hands, number][]) bestTempo[k] = Math.max(bestTempo[k] ?? 0, v)
  const newer = a.lastPlayed >= b.lastPlayed ? a : b
  return {
    target: newer.target ?? a.target ?? b.target,
    measures: newer.measures ?? a.measures ?? b.measures,
    firstPlayed: Math.min(a.firstPlayed, b.firstPlayed),
    lastPlayed: Math.max(a.lastPlayed, b.lastPlayed),
    runs: Math.max(a.runs, b.runs, hist.length),
    totalSec: Math.max(a.totalSec, b.totalSec),
    days: [...new Set([...a.days, ...b.days])].sort().slice(-120),
    best,
    bestTempo,
    printedTempo: Math.max(a.printedTempo ?? 0, b.printedTempo ?? 0) || undefined,
    tempoDays: [...new Set([...a.tempoDays, ...b.tempoDays])].sort(),
    weak: newer.weak,
    history: hist,
    bestScore: Object.fromEntries([...new Set([...Object.keys(a.bestScore ?? {}), ...Object.keys(b.bestScore ?? {})])].map((k) => [k, Math.max(a.bestScore?.[k] ?? 0, b.bestScore?.[k] ?? 0)])),
    review: newer.review,
  }
}
