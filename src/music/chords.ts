// Reconnaissance d'accords et d'intervalles à partir des notes enfoncées (mode jeu libre).
import { midiLabel, type Notation } from './notes'

const TEMPLATES: [number[], string, string][] = [
  // [intervalles depuis la fondamentale, nom français, suffixe anglais]
  [[0, 4, 7, 11], 'majeur 7', 'maj7'],
  [[0, 3, 7, 10], 'mineur 7', 'm7'],
  [[0, 4, 7, 10], '7', '7'],
  [[0, 3, 6, 10], 'demi-diminué', 'm7♭5'],
  [[0, 3, 6, 9], 'diminué 7', 'dim7'],
  [[0, 4, 7, 9], '6', '6'],
  [[0, 3, 7, 9], 'mineur 6', 'm6'],
  [[0, 4, 7, 2], 'add9', 'add9'],
  [[0, 4, 10], '7 (sans quinte)', '7'],
  [[0, 4, 7], 'majeur', ''],
  [[0, 3, 7], 'mineur', 'm'],
  [[0, 3, 6], 'diminué', 'dim'],
  [[0, 4, 8], 'augmenté', 'aug'],
  [[0, 5, 7], 'sus4', 'sus4'],
  [[0, 2, 7], 'sus2', 'sus2'],
]

const INTERVALS = ['unisson', 'seconde mineure', 'seconde majeure', 'tierce mineure', 'tierce majeure', 'quarte', 'triton', 'quinte', 'sixte mineure', 'sixte majeure', 'septième mineure', 'septième majeure', 'octave']

export interface ChordInfo {
  name: string
  detail?: string
}

export function describe(midis: number[], notation: Notation): ChordInfo | null {
  const notes = [...new Set(midis)].sort((a, b) => a - b)
  if (!notes.length) return null
  const label = (m: number) => midiLabel(m, notation)
  if (notes.length === 1) return { name: midiLabel(notes[0], notation, true) }
  const pcs = [...new Set(notes.map((m) => m % 12))]
  if (pcs.length === 1) return { name: label(notes[0]), detail: notes.length === 2 && notes[1] - notes[0] === 12 ? 'octave' : 'octaves' }
  if (notes.length === 2) {
    const iv = notes[1] - notes[0]
    const simple = iv % 12
    return { name: `${label(notes[0])} – ${label(notes[1])}`, detail: iv > 12 ? `${INTERVALS[simple]} (+ octave)` : INTERVALS[iv] }
  }
  const bass = notes[0] % 12
  // Plusieurs lectures possibles (Sol 6 = Mi mineur 7) : on préfère celle dont la fondamentale est à la basse.
  const matches: { root: number; fr: string; en: string }[] = []
  for (const [tpl, fr, en] of TEMPLATES) {
    for (const root of pcs) {
      const rel = new Set(pcs.map((p) => (p - root + 12) % 12))
      if (rel.size === tpl.length && tpl.every((i) => rel.has(i))) matches.push({ root, fr, en })
    }
  }
  const best = matches.find((m) => m.root === bass) ?? matches[0]
  if (best) {
    const rootName = label(notes.find((m) => m % 12 === best.root)!)
    const name = notation === 'fr' ? `${rootName} ${best.fr}` : `${rootName}${best.en}`
    return { name, detail: best.root === bass ? undefined : `renversé, ${label(notes[0])} à la basse` }
  }
  return { name: notes.map(label).join(' · '), detail: 'accord non répertorié' }
}
