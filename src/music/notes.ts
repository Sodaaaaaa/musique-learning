// Utilitaires sur les notes : conversion nom <-> numéro MIDI, noms en solfège.

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
export type Letter = (typeof LETTERS)[number]

const SEMITONES: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const SOLFEGE: Record<Letter, string> = { C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' }
const PC_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export type Notation = 'fr' | 'en'

/** Une note peut imposer sa clé d'affichage : "B3@G" = Si3 lu en clé de sol (sinon : clé de sol dès l'octave 4). */
export function splitClef(note: string): [string, 'G' | 'F'] {
  const [n, c] = note.split('@')
  return [n, c === 'G' || c === 'F' ? c : Number(n.slice(-1)) >= 4 ? 'G' : 'F']
}

/** "C4", "F#3", "Bb2" -> numéro MIDI (Do central C4 = 60). */
export function noteToMidi(note: string): number {
  const m = /^([A-G])([#b]?)(-?\d)(?:@[GF])?$/.exec(note)
  if (!m) throw new Error(`Note invalide : ${note}`)
  const [, letter, acc, oct] = m
  const alter = acc === '#' ? 1 : acc === 'b' ? -1 : 0
  return (Number(oct) + 1) * 12 + SEMITONES[letter as Letter] + alter
}

/** Numéro MIDI -> "C4" / "C#4" (dièses). */
export function midiToNote(midi: number): string {
  return PC_SHARP[midi % 12] + (Math.floor(midi / 12) - 1)
}

export function isBlackKey(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(midi % 12)
}

/** Nom lisible d'une note ("C4", "C#", "D") selon la notation choisie. */
export function noteLabel(note: string, notation: Notation = 'fr', withOctave = false): string {
  const m = /^([A-G])([#b]?)(-?\d)?(?:@[GF])?$/.exec(note)
  if (!m) return note
  const [, letter, acc, oct] = m
  const base = notation === 'fr' ? SOLFEGE[letter as Letter] : letter
  const accidental = acc === '#' ? '♯' : acc === 'b' ? '♭' : ''
  return base + accidental + (withOctave && oct !== undefined ? oct : '')
}

export function midiLabel(midi: number, notation: Notation = 'fr', withOctave = false): string {
  return noteLabel(midiToNote(midi), notation, withOctave)
}

/** Lettre (sans octave) d'un numéro MIDI pour les touches blanches, ou null. */
export function midiLetter(midi: number): Letter | null {
  const n = PC_SHARP[midi % 12]
  return n.length === 1 ? (n as Letter) : null
}
