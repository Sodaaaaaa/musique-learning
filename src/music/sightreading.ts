// Déchiffrage : génère de courtes partitions inédites, de difficulté croissante.
// Chaque niveau fixe la position des mains, les rythmes possibles et ce que fait la main gauche.
import type { PieceDef } from './musicxml'

export interface SightLevel {
  level: number
  label: string
  detail: string
  /** Leçon qui débloque ce niveau. */
  unlock: string
}

export const SIGHT_LEVELS: SightLevel[] = [
  { level: 1, label: 'Premiers pas', detail: 'Main droite, position de Do, noires et blanches', unlock: 'l-ode' },
  { level: 2, label: 'Petits sauts', detail: 'Tierces, rondes et silences', unlock: 'l-silences' },
  { level: 3, label: 'Croches', detail: 'Croches et mesure à 3 temps', unlock: 'l-valse' },
  { level: 4, label: 'Main gauche', detail: 'Main gauche seule, clé de fa', unlock: 'l-promenade' },
  { level: 5, label: 'Deux mains', detail: 'Mélodie à droite, basses longues à gauche', unlock: 'l-2m-ode-tempo' },
  { level: 6, label: 'Position de Sol', detail: 'Armure à un dièse, notes pointées et liaisons', unlock: 'l-position-sol' },
  { level: 7, label: 'Position de Fa', detail: 'Armure à un bémol, accords brisés à gauche', unlock: 'l-position-fa' },
  { level: 8, label: 'La main bouge', detail: 'Toute l’octave, basse en noires', unlock: 'l-alberti' },
  { level: 9, label: 'Mineur et syncopes', detail: 'La mineur, rythmes syncopés', unlock: 'l-syncope' },
  { level: 10, label: 'Expert', detail: '6/8 ou doubles croches, deux mains actives', unlock: 'l-doubles-croches' },
]

type Rng = () => number
function mulberry(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T,>(r: Rng, xs: T[]): T => xs[Math.floor(r() * xs.length)]

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
/** Note diatonique n°i (0 = Do3), avec l'altération imposée par l'armure. */
function diatonic(i: number, key: number): string {
  const letter = LETTERS[((i % 7) + 7) % 7]
  const octave = 3 + Math.floor(i / 7)
  const sharp = key === 1 && letter === 'F'
  const flat = key === -1 && letter === 'B'
  return `${letter}${sharp ? '#' : flat ? 'b' : ''}${octave}`
}

interface Spec {
  beats: number
  beatType?: number
  key: number
  /** Position de la main droite : degré diatonique du pouce (0 = Do3, 7 = Do4). */
  rhBase: number
  rhSpan: number // nombre de notes accessibles (5 = position fixe, 8 = octave)
  maxLeap: number
  rhythms: string[] // motifs d'une mesure
  ending: string
  hands: 'right' | 'left' | 'both'
  lhStyle?: 'long' | 'broken' | 'quarters' | 'active'
  bars: number
  tempo: number
  minor?: boolean
}

const R44_1 = ['q q q q', 'h h', 'q q h', 'h q q']
const R44_2 = [...R44_1, 'w', 'q rq q q', 'h rh', 'q q q rq']
const R44_3 = [...R44_2, 'e e q q q', 'q e e q q', 'q q e e q', 'e e e e h']
const R34_3 = ['q q q', 'h q', 'q h', 'e e q q', 'q e e q', 'h.', 'q q. e', 'q. e q']
const R44_6 = [...R44_3, 'q. e q q', 'q. e h', 'h~ q q', 'q q. e q']
const R44_9 = [...R44_6, 'e q e q q', 'q e q e q', 'e q e h', 'q t t t q q']
const R68 = ['q e q e', 'q. q.', 'q e e e e', 'e e e q.', 'q. q e']
const R44_10 = [...R44_6, 's s s s q h', 'q s s s s h', 'e s s q q q']

function spec(level: number, r: Rng): Spec {
  switch (level) {
    case 1:
      return { beats: 4, key: 0, rhBase: 7, rhSpan: 5, maxLeap: 1, rhythms: R44_1, ending: 'w', hands: 'right', bars: 4, tempo: 72 }
    case 2:
      return { beats: 4, key: 0, rhBase: 7, rhSpan: 5, maxLeap: 2, rhythms: R44_2, ending: 'w', hands: 'right', bars: 4, tempo: 76 }
    case 3: {
      const three = r() < 0.4
      return { beats: three ? 3 : 4, key: 0, rhBase: 7, rhSpan: 6, maxLeap: 2, rhythms: three ? R34_3 : R44_3, ending: three ? 'h.' : 'w', hands: 'right', bars: 6, tempo: 80 }
    }
    case 4:
      return { beats: 4, key: 0, rhBase: 0, rhSpan: 5, maxLeap: 2, rhythms: R44_2, ending: 'w', hands: 'left', bars: 4, tempo: 72 }
    case 5:
      return { beats: 4, key: 0, rhBase: 7, rhSpan: 5, maxLeap: 2, rhythms: R44_2, ending: 'w', hands: 'both', lhStyle: 'long', bars: 4, tempo: 66 }
    case 6:
      return { beats: 4, key: 1, rhBase: 11, rhSpan: 5, maxLeap: 3, rhythms: R44_6, ending: 'w', hands: 'both', lhStyle: 'long', bars: 6, tempo: 72 }
    case 7:
      return { beats: r() < 0.5 ? 3 : 4, key: -1, rhBase: 10, rhSpan: 5, maxLeap: 3, rhythms: R44_6, ending: 'w', hands: 'both', lhStyle: 'broken', bars: 6, tempo: 72 }
    case 8:
      return { beats: 4, key: 0, rhBase: 7, rhSpan: 8, maxLeap: 4, rhythms: R44_6, ending: 'w', hands: 'both', lhStyle: 'quarters', bars: 8, tempo: 76 }
    case 9:
      return { beats: 4, key: 0, rhBase: 9, rhSpan: 8, maxLeap: 4, rhythms: R44_9, ending: 'w', hands: 'both', lhStyle: 'broken', bars: 8, tempo: 76, minor: true }
    default: {
      const six = r() < 0.5
      return six
        ? { beats: 6, beatType: 8, key: pick(r, [0, 1, -1]), rhBase: 7, rhSpan: 8, maxLeap: 4, rhythms: R68, ending: 'h.', hands: 'both', lhStyle: 'active', bars: 8, tempo: 60 }
        : { beats: 4, key: pick(r, [0, 1, -1]), rhBase: 7, rhSpan: 8, maxLeap: 4, rhythms: R44_10, ending: 'w', hands: 'both', lhStyle: 'active', bars: 8, tempo: 66 }
    }
  }
}

/** Durées en croches, pour adapter les motifs 3/4 dérivés des motifs 4/4. */
const UNIT: Record<string, number> = { w: 8, h: 4, q: 2, e: 1, s: 0.5, t: 2 / 3 }
const patternLen = (p: string) =>
  p.split(/\s+/).reduce((a, t) => {
    const m = /^r?([whqest])(\.?)/.exec(t)!
    return a + UNIT[m[1]] * (m[2] ? 1.5 : 1)
  }, 0)

/** Génère une partition de déchiffrage. Le `seed` permet de rejouer la même. */
export function genSight(level: number, seed = Date.now()): PieceDef {
  const r = mulberry(seed)
  const sp = spec(level, r)
  const measureLen = sp.beats * (sp.beatType === 8 ? 1 : 2)
  let rhythms = sp.rhythms.filter((p) => Math.abs(patternLen(p) - measureLen) < 1e-6)
  if (!rhythms.length) rhythms = R34_3.filter((p) => Math.abs(patternLen(p) - measureLen) < 1e-6)
  const ending = sp.beatType === 8 ? 'h.' : sp.beats === 3 ? 'h.' : 'w'
  // Tonique et accords (degrés relatifs à la tonique)
  const tonicDeg = sp.minor ? 5 : sp.key === 1 ? 4 : sp.key === -1 ? 3 : 0 // La, Sol, Fa, Do (relatif à Do)
  const melodyHand = sp.hands === 'left' ? 'left' : 'right'
  const low = sp.rhBase
  const high = low + sp.rhSpan - 1
  // Point de départ / d'arrivée : la tonique dans la position
  const tonicInRange = (() => {
    for (let i = low; i <= high; i++) if (((i - tonicDeg) % 7 + 7) % 7 === 0) return i
    return low
  })()
  let cur = tonicInRange
  const measures: string[] = []
  const progression = sp.minor ? [0, 3, 4, 0] : [0, 3, 4, 0] // I IV V I (degrés)
  const chordOf = (bar: number) => (bar === sp.bars - 1 ? 0 : bar === sp.bars - 2 ? 4 : progression[bar % progression.length])
  const stepNote = (target?: number) => {
    let next: number
    let tries = 0
    do {
      const move = Math.round((r() * 2 - 1) * sp.maxLeap) || (r() < 0.5 ? 1 : -1)
      next = target !== undefined && target !== cur && r() < 0.6 ? cur + Math.sign(target - cur) : cur + move
      tries++
    } while ((next < low || next > high || (Math.abs(next - cur) > 2 && r() < 0.5)) && tries < 20)
    if (next < low || next > high) next = cur
    cur = next
    return next
  }
  for (let bar = 0; bar < sp.bars; bar++) {
    const last = bar === sp.bars - 1
    const pattern = last ? ending : pick(r, rhythms)
    const toks = pattern.split(/\s+/)
    const out: string[] = []
    toks.forEach((t, i) => {
      if (t.startsWith('r')) return out.push(t)
      let deg: number
      if (bar === 0 && i === 0) deg = cur
      else if (last) deg = tonicInRange
      else deg = stepNote(bar === sp.bars - 2 ? tonicInRange : undefined)
      // Note liée : la suivante garde la même hauteur
      const prevTie = out.length > 0 && out[out.length - 1].includes('~')
      if (prevTie) deg = cur
      cur = deg
      const note = diatonic(deg, sp.key)
      const finger = bar === 0 && i === 0 ? `:${melodyHand === 'left' ? 5 - (deg - low) : deg - low + 1}` : ''
      out.push(`${note}${t}${sp.rhSpan > 5 ? '' : finger}`)
    })
    measures.push(out.join(' '))
  }
  const piece: PieceDef = {
    id: `sight-${level}-${seed}`,
    title: `Déchiffrage · niveau ${level}`,
    composer: SIGHT_LEVELS[level - 1]?.label,
    level,
    tempo: sp.tempo,
    beats: sp.beats,
    beatType: sp.beatType,
    key: sp.key,
    rh: measures.join(' | '),
  }
  if (sp.hands === 'left') {
    piece.lh = piece.rh
    piece.rh = measures.map(() => (sp.beatType === 8 ? 'rh. rh.' : sp.beats === 3 ? 'rh.' : 'rw')).join(' | ')
    return piece
  }
  if (sp.hands === 'both') {
    piece.lh = Array.from({ length: sp.bars }, (_, bar) => {
      const style = bar === sp.bars - 1 ? 'long' : sp.lhStyle
      // Basse : fondamentale de l'accord. Basses longues et accords brisés autour de Do3 (La2–Sol3),
      // basses plus actives une octave plus bas pour laisser de la place.
      const deg = (tonicDeg + chordOf(bar)) % 7
      const root = sp.lhStyle === 'quarters' || sp.lhStyle === 'active' ? deg - 7 : deg > 4 ? deg - 7 : deg
      const n = (d: number) => diatonic(d, sp.key)
      const fifth = root + 4
      const third = root + 2
      if (sp.beatType === 8) return style === 'long' ? `${n(root)}h.` : `${n(root)}q ${n(fifth)}e ${n(third)}q ${n(fifth)}e`
      if (style === 'long') return sp.beats === 3 ? `${n(root)}h.` : r() < 0.5 || bar === sp.bars - 1 ? `${n(root)}w` : `${n(root)}h ${n(root)}h`
      if (style === 'broken') return sp.beats === 3 ? `${n(root)}q ${n(third)}q ${n(fifth)}q` : `${n(root)}h ${n(third)}q ${n(fifth)}q`
      if (style === 'quarters') return sp.beats === 3 ? `${n(root)}q ${n(fifth)}q ${n(fifth)}q` : `${n(root)}q ${n(fifth)}q ${n(third + 7)}q ${n(fifth)}q`
      return sp.beats === 3 ? `${n(root)}e ${n(fifth)}e ${n(third + 7)}e ${n(fifth)}e ${n(third + 7)}e ${n(fifth)}e` : `${n(root)}e ${n(fifth)}e ${n(third + 7)}e ${n(fifth)}e ${n(root)}e ${n(fifth)}e ${n(third + 7)}e ${n(fifth)}e`
    }).join(' | ')
  }
  return piece
}

/** Niveau de déchiffrage le plus haut débloqué par les leçons réussies. */
export function sightLevelFor(done: (lessonId: string) => boolean): number {
  let lvl = 0
  for (const l of SIGHT_LEVELS) if (done(l.unlock)) lvl = l.level
  return lvl
}
