// Composition automatique d'une séance selon la durée choisie.
// Une séance contient toujours au moins une leçon et au moins un exercice, plus des conseils :
//   conseil d'installation → échauffement → leçon(s) → (conseil) → exercices de révision → conseil de fin.
import { ALL_LESSONS, lessonById, type Exercise, type Lesson } from '../data/curriculum'
import { pieceById } from '../data/pieces'
import { pickTip, type TipCategory } from '../data/tips'
import type { Letter } from '../music/notes'
import { sightLevelFor } from '../music/sightreading'
import { LEVELS, isDue, masteryLevel, nextStep, targetHands } from '../data/mastery'
import { dueLessons, type State } from '../store'
import { hasQuiz } from '../data/quizzes'
import { needsFullLesson, reviewExercises } from './review'

export type PlanItem =
  | { kind: 'tip'; tipId: string; minutes: number; label: string }
  | { kind: 'lesson'; lessonId: string; minutes: number; review?: boolean }
  | { kind: 'exercise'; ex: Exercise; minutes: number; why: string }

export const planMinutes = (plan: PlanItem[]) => plan.reduce((a, x) => a + x.minutes, 0)

// ---- Durées estimées ----
const readingMinutes = (rounds: number) => Math.max(1, Math.round((rounds * 8) / 60 * 2) / 2)
const keysMinutes = (rounds: number) => Math.max(1, Math.round((rounds * 6) / 60 * 2) / 2)
export function pieceMinutes(pieceId: string): number {
  const p = pieceById(pieceId)
  if (!p) return 2
  const measures = p.rh.split('|').length + (p.repeats ?? []).reduce((n, [x, y]) => n + y - x + 1, 0)
  const sec = (measures * (p.beats ?? 4) * 60) / p.tempo
  // écoute + 2 essais, en mode attente un peu plus lent
  return Math.max(2, Math.round(((sec * 3.2 + 20) / 60) * 2) / 2)
}
export function exerciseMinutes(ex: Exercise): number {
  if (ex.kind === 'keys') return keysMinutes(ex.rounds)
  if (ex.kind === 'reading') return ex.durationSec ? Math.ceil(ex.durationSec / 60) + 0.5 : readingMinutes(ex.rounds ?? 12)
  if (ex.kind === 'rhythm') return Math.max(1.5, Math.round(((ex.bars * (ex.beats ?? 4) * 60) / (ex.tempo ?? 70) * 2.5 + 20) / 60 * 2) / 2)
  if (ex.kind === 'ear') return Math.max(1, Math.round((ex.rounds * (6 + ex.length * 2)) / 60 * 2) / 2)
  if (ex.kind === 'sight') return ex.level >= 8 ? 3 : 2
  if (ex.kind === 'pedal') return 2
  if (ex.kind === 'quiz') return Math.max(1.5, Math.round(ex.count * 0.35 * 2) / 2)
  if (ex.kind === 'dynamics') return Math.max(1, Math.round((ex.rounds * 5) / 60 * 2) / 2)
  return pieceMinutes(ex.pieceId)
}

/** Durée d'une révision de leçon : ses exercices de révision, ou la leçon entière si elle doit être refaite. */
export function reviewMinutes(l: Lesson, s: State): number {
  if (needsFullLesson(l, s)) return l.minutes
  return Math.max(1, reviewExercises(l, s).reduce((t, e) => t + exerciseMinutes(e), 0.5))
}

// ---- Ce que l'élève connaît ----
interface Knowledge {
  letters: Set<Letter>
  notes: Set<string>
  pieces: { pieceId: string; hands: 'both' | 'right' | 'left'; mode: 'wait' | 'tempo'; title: string; tempoPct?: number }[]
  rhythms: Map<string, Set<string>> // par mesure : « 4/4 », « 3/4 », « 6/8 »…
  sight: number
  beats3: boolean
  ear: Set<string>
  earLength: number
  /** Morceaux déjà présents dans la séance. */
  skip: Set<string>
}
function knowledgeOf(lessonIds: string[]): Knowledge {
  const k: Knowledge = { letters: new Set(), notes: new Set(), pieces: [], rhythms: new Map(), sight: sightLevelFor((id) => lessonIds.includes(id)), beats3: false, ear: new Set(), earLength: 1, skip: new Set() }
  for (const id of lessonIds) {
    const l = lessonById(id)
    if (!l) continue
    for (const ex of l.exercises) {
      if (ex.kind === 'keys') ex.targets.forEach((t) => k.letters.add(t))
      if (ex.kind === 'reading') ex.pool.forEach((n) => k.notes.add(n))
      if (ex.kind === 'rhythm') {
        const meter = `${ex.beats ?? 4}/${ex.beatType ?? 4}`
        if (!k.rhythms.has(meter)) k.rhythms.set(meter, new Set())
        ex.patterns.forEach((p) => k.rhythms.get(meter)!.add(p))
      }
      if (ex.kind === 'ear') {
        ex.pool.forEach((n) => k.ear.add(n))
        k.earLength = Math.max(k.earLength, ex.length)
      }
      if (ex.kind === 'piece' && !k.pieces.some((p) => p.pieceId === ex.pieceId && p.hands === ex.hands)) {
        k.pieces.push({ pieceId: ex.pieceId, hands: ex.hands, mode: ex.mode, title: pieceById(ex.pieceId)?.title ?? ex.title, tempoPct: ex.tempoPct })
      }
    }
  }
  return k
}

/** Leçons à faire, dans l'ordre (la suivante, puis celles qu'elle débloquera). */
function upcomingLessons(s: State): string[] {
  const firstTodo = ALL_LESSONS.findIndex((l) => !((s.lessons[l.id]?.stars ?? 0) >= 1))
  if (firstTodo < 0) return []
  return ALL_LESSONS.slice(firstTodo).filter((l) => !((s.lessons[l.id]?.stars ?? 0) >= 1)).map((l) => l.id)
}

// ---- Générateurs d'exercices ----
type ExerciseItem = Extract<PlanItem, { kind: 'exercise' }>
type ExGen = (k: Knowledge, s: State, budget: number, seed: number) => ExerciseItem | null

const genReading: ExGen = (k, s, budget) => {
  if (k.notes.size < 2) return null
  const pool = [...k.notes]
  const weak = pool
    .map((n) => ({ n, st: s.noteStats[n] }))
    .filter((x) => x.st && x.st.seen >= 3 && x.st.correct / x.st.seen < 0.8)
    .map((x) => x.n)
  const rounds = Math.min(20, Math.max(8, Math.round((budget * 60) / 8 / 2) * 2))
  const ex: Exercise = { kind: 'reading', title: 'Lecture de notes', pool, rounds, howto: 'Joue la note affichée. Les notes que tu rates le plus reviennent plus souvent.' }
  return { kind: 'exercise', ex, minutes: readingMinutes(rounds), why: weak.length ? 'Pour renforcer les notes qui te résistent.' : 'Pour lire de plus en plus vite.' }
}

const genKeys: ExGen = (k, _s, budget) => {
  // Utile au début ; une fois tout le clavier connu, la lecture et le déchiffrage prennent le relais.
  // Il faut au moins 3 notes à chercher (16 fois « Joue un Do », ça n'apprend rien).
  if (k.letters.size < 3 || k.notes.size >= 12) return null
  const rounds = Math.min(16, Math.max(6, Math.round((budget * 60) / 6)))
  const ex: Exercise = { kind: 'keys', title: 'Trouver les touches', targets: [...k.letters], rounds, howto: 'Repère les groupes de 2 et 3 touches noires pour trouver chaque note.' }
  return { kind: 'exercise', ex, minutes: keysMinutes(rounds), why: 'Pour trouver les notes sur le clavier sans réfléchir.' }
}

/** Exercice taillé d'après la fiche de maîtrise du morceau (son étape suivante). */
export function masteryExercise(s: State, pieceId: string, budget = 99): ExerciseItem | null {
  const p = pieceById(pieceId)
  if (!p) return null
  const m = s.mastery?.[pieceId]
  const n = nextStep(m, targetHands(p))
  const full = pieceMinutes(pieceId)
  const minutes = n.section ? Math.max(1.5, Math.round(full * 0.5 * 2) / 2) : full
  if (minutes > budget + 0.5) return null
  const lvl = masteryLevel(m)
  const ex: Exercise = {
    kind: 'piece',
    title: `${p.title} — ${n.label.charAt(0).toLowerCase()}${n.label.slice(1)}`,
    pieceId,
    mode: n.mode,
    hands: n.hands,
    tempoPct: n.mode === 'tempo' ? n.tempoPct : undefined,
    measures: n.section,
    printed: n.printed,
    howto: n.printed
      ? 'Pas de curseur ni d’aide : yeux une mesure en avance, compte avec le métronome et ne t’arrête jamais.'
      : n.section
        ? `On cible le passage qui coince (mesures ${n.section[0]} à ${n.section[1]}). Lentement et juste, plusieurs fois.`
        : n.mode === 'wait'
          ? lvl === 0
            ? 'Écoute-le d’abord (🔊), puis joue **à ton rythme** : la partition t’attend, pas de métronome. Les noms des notes sont écrits dessous. Objectif : 90 % de notes justes.'
            : '**À ton rythme**, sans métronome : la partition t’attend. On le rejoue jusqu’à 90 % de notes justes.'
          : n.tempoPct <= 60
            ? 'Tu connais les notes : maintenant **avec le métronome**, tout doucement (60 %). Compte « 1, 2, 3, 4 » et ne t’arrête pas si tu rates une note.'
            : `Avec le métronome, un peu plus vite (${n.tempoPct} %). Réussi à 90 %, on accélérera encore la prochaine fois.`,
  }
  return { kind: 'exercise', ex, minutes, why: `Ton morceau du moment (palier ${lvl}/6 · ${LEVELS[lvl].name}).` }
}

/** Révision espacée : un morceau acquis revient au bon moment, joué à son meilleur niveau. */
function reviewExercise(s: State, k: Knowledge, budget: number): ExerciseItem | null {
  const due = Object.entries(s.mastery ?? {})
    .filter(([id, m]) => isDue(m) && pieceById(id) && !k.skip.has(id) && pieceMinutes(id) <= budget + 0.5)
    .sort((a, b) => a[1].review!.due - b[1].review!.due)
  if (!due.length) return null
  const [id, m] = due[0]
  const p = pieceById(id)!
  const lvl = masteryLevel(m)
  const h = m.target ?? targetHands(p)
  // Au palier « en rythme », chaque révision vise un cran plus vite, jusqu'au vrai tempo.
  const tempoPct = lvl >= 5 ? 100 : lvl === 4 ? nextStep(m, h).tempoPct : (m.bestTempo[h] ?? 70)
  const ex: Exercise = {
    kind: 'piece',
    title: `${p.title} (révision)`,
    pieceId: id,
    mode: lvl >= 4 ? 'tempo' : 'wait',
    hands: h,
    tempoPct: lvl >= 4 ? tempoPct : undefined,
    printed: lvl >= 6 || undefined,
    howto: 'Un morceau que tu sais jouer : vérifie qu’il est toujours là. Réussi (85 % ou plus), il reviendra dans plus longtemps.',
  }
  return { kind: 'exercise', ex, minutes: pieceMinutes(id), why: 'Révision espacée : on rejoue un morceau juste avant de l’oublier.' }
}

const genPiece: ExGen = (k, s, budget, seed) => {
  const review = reviewExercise(s, k, budget)
  if (review) return review
  // Les pièces techniques (« Cinq doigts », gammes…) ne reviennent que tant qu'elles ne sont pas réussies.
  k = { ...k, pieces: k.pieces.filter((p) => isRepertoire(p.pieceId) || (s.pieces[p.pieceId]?.stars ?? 0) < 2) }
  if (!k.pieces.length) return null
  // On privilégie les morceaux les moins bien réussis.
  // À égalité, les morceaux les plus récents du parcours (rejouer « Cinq doigts » n'apporte rien à un élève avancé).
  const recent = k.pieces.slice(-12)
  const age = (id: string) => recent.length - 1 - recent.findIndex((p) => p.pieceId === id)
  const ranked = [...recent].sort((a, b) => (s.pieces[a.pieceId]?.stars ?? 0) - (s.pieces[b.pieceId]?.stars ?? 0) || age(a.pieceId) - age(b.pieceId) + (((seed + a.pieceId.length) % 3) - 1) * 2)
  const pick = ranked.find((p) => pieceMinutes(p.pieceId) <= budget + 0.5) ?? null
  if (!pick) return null
  const stars = s.pieces[pick.pieceId]?.stars ?? 0
  // Passage en tempo seulement si la leçon de rythme est acquise.
  const knowsRhythm = (s.lessons['l-rythme']?.stars ?? 0) >= 1
  const mode = stars >= 3 && pick.mode === 'wait' && knowsRhythm ? 'tempo' : pick.mode
  // Déjà réussi en tempo : on vise un peu plus vite, jusqu'au vrai tempo.
  const tempoPct = mode === 'tempo' ? (pick.mode === 'tempo' && stars >= 3 ? Math.min(100, (pick.tempoPct ?? 70) + 15) : (pick.tempoPct ?? 70)) : undefined
  const ex: Exercise = {
    kind: 'piece',
    title: pick.title,
    pieceId: pick.pieceId,
    hands: pick.hands,
    mode,
    tempoPct,
    howto: mode === 'tempo' && pick.mode === 'wait' ? 'Tu le maîtrises en mode attente : cette fois, en rythme !' : 'Vise une note de plus juste que la dernière fois.',
  }
  return { kind: 'exercise', ex, minutes: pieceMinutes(pick.pieceId), why: stars >= 3 ? 'Un morceau que tu aimes, pour le plaisir.' : `Révision : ${stars} ★ pour l’instant, on vise mieux.` }
}

const genRhythm: ExGen = (k, _s, _b, seed) => {
  const meters = [...k.rhythms.entries()].filter(([, p]) => p.size >= 2)
  if (!meters.length) return null
  // Le plus souvent la mesure la plus récemment apprise, parfois une autre pour réviser.
  const [meter, set] = seed % 3 === 0 ? meters[seed % meters.length] : meters[meters.length - 1]
  const [beats, beatType] = meter.split('/').map(Number)
  // Les motifs les plus récents d'abord : on en garde une douzaine.
  const patterns = [...set].slice(-12)
  const ex: Exercise = { kind: 'rhythm', title: `Rythme ${meter}`, patterns, bars: 4, tempo: beatType === 8 ? 54 : 70, beats, beatType, howto: 'Tape le rythme sur **n’importe quelle touche**, en comptant les temps avec le métronome.' }
  return { kind: 'exercise', ex, minutes: exerciseMinutes(ex), why: 'Le rythme seul, pour qu’il devienne naturel.' }
}

const genEar: ExGen = (k) => {
  if (k.ear.size < 2) return null
  const ex: Exercise = { kind: 'ear', title: 'Oreille', pool: [...k.ear], length: k.earLength, rounds: 6, howto: 'L’appli joue le **Do** (le repère), puis une ou plusieurs **notes mystère** : joue seulement les notes mystère, pas le Do.' }
  return { kind: 'exercise', ex, minutes: exerciseMinutes(ex), why: 'Pour relier ce que tu entends à ce que tu joues.' }
}

const genSight: ExGen = (k, _s, _b, seed) => {
  if (k.sight < 1) return null
  const level = seed % 3 === 0 && k.sight > 1 ? k.sight - 1 : k.sight
  const ex: Exercise = { kind: 'sight', title: `Déchiffrage niveau ${level}`, level, mode: 'tempo', howto: 'Une partition jamais vue ! Regarde-la 20 secondes avant de jouer : la clé, l’armure, les rythmes. Puis joue sans t’arrêter.' }
  return { kind: 'exercise', ex, minutes: exerciseMinutes(ex), why: 'Lire une partition inconnue : la compétence clé pour apprendre seul de nouveaux morceaux.' }
}

const genChallenge: ExGen = (k) => {
  if (k.notes.size < 3) return null
  const ex: Exercise = { kind: 'reading', title: 'Défi 60 secondes', pool: [...k.notes], durationSec: 60, howto: 'Le plus de notes justes possible en une minute. Bats ton record !' }
  return { kind: 'exercise', ex, minutes: 1.5, why: 'Un petit défi de vitesse : bats ton record !' }
}

const exKey = (ex: Exercise) => (ex.kind === 'piece' ? `piece:${ex.pieceId}` : ex.kind === 'reading' && ex.durationSec ? 'defi' : ex.kind)

// ---- Composition ----
/**
 * `after` : la séance est prolongée, voici ce qui a déjà été fait. On continue simplement :
 * pas de nouvelle installation, d'échauffement, de quiz ni de révisions (déjà faits aujourd'hui),
 * et pas les mêmes exercices ni les mêmes morceaux : on avance dans le parcours et on s'exerce.
 */
export function buildPlan(s: State, minutes: number, seed = s.sessions.length, after: PlanItem[] = []): PlanItem[] {
  const plan: PlanItem[] = []
  const cont = after.length > 0
  // Conseils déjà vus dans la séance (si elle est prolongée) : on ne les répète pas.
  const usedTips: string[] = after.flatMap((p) => (p.kind === 'tip' ? [p.tipId] : []))
  const tip = (cats: TipCategory[], label: string, k: number) => {
    const t = pickTip(cats, seed * 3 + k, usedTips)
    usedTips.push(t.id)
    plan.push({ kind: 'tip', tipId: t.id, minutes: 0.5, label })
  }

  const done = ALL_LESSONS.filter((l) => (s.lessons[l.id]?.stars ?? 0) >= 1).map((l) => l.id)
  const before = knowledgeOf(done)
  let remaining = minutes

  // 1. Installation
  if (!cont) {
    tip(['posture', 'bras'], 'Avant de commencer', 0)
    remaining -= 0.5
  }

  // 2. Échauffement (seulement avec ce qui est déjà acquis)
  if (!cont && minutes >= 10 && done.length) {
    const warm = before.notes.size >= 2 ? genReading(before, s, 1.5, seed) : genKeys(before, s, 1, seed) ?? genPiece(before, s, 2.5, seed)
    if (warm) {
      plan.push({ ...warm, why: 'Échauffement : on réveille les doigts et les yeux.' })
      remaining -= warm.minutes
    }
  }

  // 2 bis. Révisions espacées des leçons dont c'est le moment (les ratées d'abord) :
  //  - quelques-unes par leurs exercices (sans réexplication, sauf si ça coince) ;
  //  - les autres par un quiz joué au piano.
  const hasEx = (id: string) => (lessonById(id)?.exercises.length ?? 0) > 0
  // Les ratées d'abord, puis les plus fragiles (moins bon score).
  const due = dueLessons(s, () => true).sort(
    (a, b) => Number(!!s.lessonReview?.[b]?.failed) - Number(!!s.lessonReview?.[a]?.failed) || (s.lessons[a]?.best ?? 0) - (s.lessons[b]?.best ?? 0),
  )
  const maxExReviews = cont || minutes < 10 ? 0 : minutes < 20 ? 1 : minutes < 45 ? 2 : 3
  const exReviews: string[] = []
  for (const id of due) {
    if (exReviews.length >= maxExReviews) break
    const l = lessonById(id)
    if (!l || !hasEx(id)) continue
    // Une vieille leçon bien réussie (loin derrière dans le parcours) passe par le quiz, pas par ses exercices.
    const pos = ALL_LESSONS.findIndex((x) => x.id === id)
    if (!s.lessonReview?.[id]?.failed && (s.lessons[id]?.best ?? 0) >= 0.8 && pos < done.length - 20) continue
    const m = reviewMinutes(l, s)
    if (m > remaining * 0.4) continue
    exReviews.push(id)
    plan.push({ kind: 'lesson', lessonId: id, minutes: m, review: true })
    remaining -= m
  }
  const reviewedKinds = exReviews.flatMap((id) => reviewExercises(lessonById(id)!, s)).filter((e) => e.kind !== 'piece')
  const dueQuiz = due.filter((id) => hasQuiz(id) && !exReviews.includes(id))
  if (!cont && dueQuiz.length && minutes >= 10) {
    const ids = dueQuiz.slice(0, minutes >= 30 ? 4 : 3)
    const ex: Exercise = { kind: 'quiz', title: 'Quiz de révision', lessonIds: ids, count: minutes >= 30 ? 8 : 6, howto: 'On répond en jouant : la note demandée, ou Do / Ré / Mi / Fa pour choisir la réponse 1 / 2 / 3 / 4.' }
    const item: PlanItem = { kind: 'exercise', ex, minutes: exerciseMinutes(ex), why: `Pour ne pas oublier : ${dueQuiz.length} leçon${dueQuiz.length > 1 ? 's' : ''} à réviser.` }
    plan.push(item)
    remaining -= item.minutes
  }

  // 3. Blocs « leçon → exercice de révision », puis exercices jusqu'à la fin du temps.
  //    Peu de nouveautés par séance (on retient mieux), et on alterne nouveau / révision.
  const maxNew = minutes <= 10 ? 1 : minutes <= 20 ? 2 : minutes <= 30 ? 3 : 4
  const endTip = minutes >= 10 ? 0.5 : 0
  const todo = upcomingLessons(s)
  // À revoir d'abord : les leçons les moins réussies ; à égalité, les plus récentes
  // (revoir « Trouver les Do » n'apporte rien à un élève qui joue à deux mains).
  const idx = (id: string) => ALL_LESSONS.findIndex((l) => l.id === id)
  const failed = (id: string) => Number(!!s.lessonReview?.[id]?.failed)
  const reviewPool = [...ALL_LESSONS].sort(
    (a, b) => failed(b.id) - failed(a.id) || (s.lessons[a.id]?.stars ?? 0) - (s.lessons[b.id]?.stars ?? 0) || (s.lessons[a.id]?.best ?? 0) - (s.lessons[b.id]?.best ?? 0) || idx(b.id) - idx(a.id),
  )
  const known = [...done]
  const gens: ExGen[] = [genReading, genPiece, genSight, genRhythm, genKeys, genEar, ...(minutes >= 20 ? [genChallenge] : [])]
  // Nombre maximum de chaque type d'exercice dans une séance (évite les répétitions),
  // en comptant ce qui a déjà été fait si la séance est prolongée.
  const total = minutes + after.reduce((t, p) => t + p.minutes, 0)
  const caps: Record<string, number> = { reading: total >= 45 ? 3 : total >= 30 ? 2 : 1, keys: before.notes.size < 2 ? 2 : 1, defi: total >= 30 ? 1 : seed % 2, rhythm: total >= 30 ? 2 : 1, ear: total >= 40 ? 2 : 1, sight: total >= 30 ? 2 : 1 }
  const counts: Record<string, number> = {}
  for (const e of reviewedKinds) counts[exKey(e)] = (counts[exKey(e)] ?? 0) + 1
  for (const p of [...after, ...plan]) if (p.kind === 'exercise') counts[exKey(p.ex)] = (counts[exKey(p.ex)] ?? 0) + 1
  let lessonsAdded = 0
  let g = seed % gens.length
  const lastEx = [...after].reverse().find((p) => p.kind === 'exercise')
  let lastType = lastEx?.kind === 'exercise' ? (exKey(lastEx.ex).startsWith('piece:') ? 'piece' : exKey(lastEx.ex)) : ''
  let pauseDone = minutes < 15

  // Prochaine leçon : la suivante du parcours, ou (parcours fini) une leçon à revoir parmi les moins réussies.
  const inPlan = (id: string) => [...after, ...plan].some((p) => p.kind === 'lesson' && p.lessonId === id)
  const reviewIds = new Set<string>()
  const nextLessonId = (): string | undefined => {
    const fresh = todo[lessonsAdded - reviewIds.size]
    if (fresh) {
      // Séance courte et leçon trop longue : on la garde pour une séance plus longue et on révise une leçon courte.
      const l = lessonById(fresh)!
      if (lessonsAdded === 0 && l.minutes > minutes - 1) {
        const short = reviewPool.filter((x) => done.includes(x.id) && x.minutes <= minutes - 2 && !inPlan(x.id))
        if (short.length) return short[seed % Math.min(3, short.length)].id
      }
      return fresh
    }
    const cands = reviewPool.filter((x) => done.includes(x.id) && !inPlan(x.id))
    return cands[seed % Math.min(3, cands.length)]?.id
  }
  const addLesson = (): boolean => {
    const id = nextLessonId()
    if (!id || inPlan(id)) return false
    const l = lessonById(id)!
    const review = !todo.includes(id)
    if (review) reviewIds.add(id)
    const m = review ? reviewMinutes(l, s) : l.minutes
    plan.push({ kind: 'lesson', lessonId: id, minutes: m, review })
    known.push(id)
    remaining -= m
    lessonsAdded++
    // Les exercices de la leçon comptent dans la séance : pas d'« Oreille » juste après un exercice d'oreille.
    const exs = review ? reviewExercises(l, s) : l.exercises
    for (const e of exs) if (e.kind !== 'piece') counts[exKey(e)] = (counts[exKey(e)] ?? 0) + 1
    const lastE = exs[exs.length - 1]
    if (lastE) lastType = lastE.kind === 'piece' ? 'piece' : exKey(lastE)
    return true
  }
  // Morceaux déjà travaillés dans une leçon de cette séance : pas besoin de les rejouer juste après.
  const inLessonPieces = () =>
    new Set([...after, ...plan].flatMap((p) => (p.kind === 'lesson' ? (lessonById(p.lessonId)?.exercises ?? []).flatMap((e) => (e.kind === 'piece' ? [e.pieceId] : [])) : [])))
  const addExercise = (force: boolean, allowLessonPieces = false): boolean => {
    const k = knowledgeOf(known)
    const skip = allowLessonPieces ? new Set<string>() : inLessonPieces()
    k.pieces = k.pieces.filter((p) => !counts[`piece:${p.pieceId}`] && !skip.has(p.pieceId))
    k.skip = new Set([...skip, ...Object.keys(counts).filter((c) => c.startsWith('piece:')).map((c) => c.slice(6))])
    const budget = remaining - endTip
    for (let tries = 0; tries < gens.length; tries++) {
      const cand = gens[(g + tries) % gens.length](k, s, Math.max(1.5, budget), seed + plan.length)
      if (!cand) continue
      const key = exKey(cand.ex)
      const type = key.startsWith('piece:') ? 'piece' : key
      if (type === lastType && !force) continue
      if ((counts[key] ?? 0) >= (caps[key] ?? 1)) continue
      if (cand.minutes > budget + 0.5 && !force) continue
      plan.push(cand)
      counts[key] = (counts[key] ?? 0) + 1
      remaining -= cand.minutes
      lastType = type
      g += tries + 1
      return true
    }
    return force && !allowLessonPieces ? addExercise(true, true) : false
  }

  // Toujours au moins une leçon et un exercice après elle.
  addLesson()
  addExercise(false)

  // Le morceau du moment : celui que l'élève a épinglé, sinon le dernier travaillé et pas encore maîtrisé.
  // Il arrive dès les premières séances, dès que l'élève connaît Do-Ré-Mi sur le clavier.
  const current = currentPiece(s, seed, known)
  const keysKnown = () => known.includes('l-do-re-mi')
  const addCurrent = (budget: number) => {
    if (!current || minutes < 10 || counts[`piece:${current}`] || inLessonPieces().has(current) || !keysKnown()) return
    const item = masteryExercise(s, current, budget)
    if (item) {
      plan.push(item)
      counts[`piece:${current}`] = 1
      remaining -= item.minutes
      lastType = 'piece'
    }
  }
  addCurrent(remaining - endTip - 1)
  let guard = 0
  while (guard++ < 30 && remaining - endTip >= 1) {
    if (!pauseDone && remaining <= minutes / 2) {
      tip(['mains', 'bras', 'detente'], 'Petite pause', 1)
      remaining -= 0.5
      pauseDone = true
      continue
    }
    const nid = nextLessonId()
    const next = nid ? lessonById(nid) : undefined
    const canLesson = next && lessonsAdded < maxNew && next.minutes <= remaining - endTip - 1.5
    if (canLesson) {
      addLesson()
      addExercise(false)
      continue
    }
    if (addExercise(false)) continue
    // Plus d'exercice possible : une leçon de plus si elle tient, sinon on s'arrête.
    if (!(next && next.minutes <= remaining - endTip + 1 && addLesson())) break
  }
  // Tout début de parcours : le morceau du moment vient après les leçons de clavier.
  addCurrent(remaining - endTip + 1.5)
  // Garantie : au moins un exercice dans la séance, même courte.
  if (!plan.some((p) => p.kind === 'exercise')) addExercise(true)
  if (!pauseDone && minutes >= 15) {
    // Pause insérée avant le dernier tiers si la boucle ne l'a pas placée.
    const at = Math.max(1, Math.round(plan.length * 0.6))
    const t = pickTip(['mains', 'bras', 'detente'], seed * 3 + 1, usedTips)
    usedTips.push(t.id)
    plan.splice(at, 0, { kind: 'tip', tipId: t.id, minutes: 0.5, label: 'Petite pause' })
  }

  // 6. Fin : étirements / détente
  if (minutes >= 10) tip(['detente'], 'Pour finir', 2)
  return plan
}

/** Vrai morceau (pas un échauffement, une gamme ou une étude). */
const TECHNICAL = /^(Échauffement|Exercice|Étude|Technique|C\.-L\. Hanon)/
export const isRepertoire = (pieceId: string) => {
  const p = pieceById(pieceId)
  return !!p && !TECHNICAL.test(p.composer ?? '')
}

/** Les vrais morceaux du parcours, dans l'ordre, avec la place de la leçon où ils apparaissent. */
function repertoirePath(): { pieceId: string; at: number }[] {
  const out: { pieceId: string; at: number }[] = []
  ALL_LESSONS.forEach((l, at) => {
    for (const e of l.exercises) if (e.kind === 'piece' && isRepertoire(e.pieceId) && !out.some((x) => x.pieceId === e.pieceId)) out.push({ pieceId: e.pieceId, at })
  })
  return out
}

/**
 * Morceau à faire avancer dans les séances (« morceau du moment ») : celui que l'élève a épinglé,
 * sinon le prochain vrai morceau du parcours pas encore joué en rythme (palier 4), un peu en avance
 * sur les leçons : on joue l'Ode à la joie dès les premières séances, à son rythme, puis on accélère.
 * Une fois en rythme, il revient en révision espacée (de plus en plus vite) et le suivant prend sa place.
 */
export function currentPiece(s: State, seed = 0, known?: string[]): string | undefined {
  const pinned = (s.currentPieces ?? []).filter((id) => pieceById(id))
  if (pinned.length) return pinned[seed % pinned.length]
  const done = known ?? ALL_LESSONS.filter((l) => (s.lessons[l.id]?.stars ?? 0) >= 1).map((l) => l.id)
  const reach = done.length + 6
  return repertoirePath().find((x) => x.at <= reach && masteryLevel(s.mastery?.[x.pieceId]) < 4)?.pieceId
}

export function planItemTitle(it: PlanItem): string {
  if (it.kind === 'tip') return it.label
  if (it.kind === 'lesson') return (it.review ? 'Révision : ' : 'Leçon : ') + (lessonById(it.lessonId)?.title ?? '')
  return it.ex.title
}
export function planItemIcon(it: PlanItem): string {
  if (it.kind === 'tip') return '💡'
  if (it.kind === 'lesson') return '📖'
  return { piece: '🎵', keys: '🎹', reading: '🎯', rhythm: '🥁', ear: '👂', dynamics: '🎚️', sight: '👀', pedal: '🦶', quiz: '❓' }[it.ex.kind]
}

/** « 30 s », « 2 min », « 1 min 30 ». */
export function fmtMinutes(m: number): string {
  if (m < 1) return `${Math.round(m * 60)} s`
  const whole = Math.floor(m)
  const sec = Math.round((m - whole) * 60)
  return sec ? `${whole} min ${sec}` : `${whole} min`
}
