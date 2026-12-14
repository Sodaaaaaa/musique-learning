// Bus d'entrée unique : piano MIDI, clavier virtuel à l'écran et clavier d'ordinateur
// émettent tous les mêmes événements "note jouée / relâchée".
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { audioNow, noteOff, noteOn, releaseAll, setSustain } from './audio'

export type InputSource = 'midi' | 'virtual' | 'keyboard'
export interface NoteEvent {
  type: 'on' | 'off'
  midi: number
  velocity: number
  source: InputSource
}

const subscribers = new Set<(e: NoteEvent) => void>()
const pressed = new Set<number>()
let pressedSnapshot: ReadonlySet<number> = new Set()
const pressedListeners = new Set<() => void>()

// Le piano MIDI produit son propre son ; on ne le sonorise dans l'appli que si l'option est activée
// (casque branché sur l'appareil). Les claviers « virtuels » sont toujours sonorisés.
let midiThroughApp = false
export function setMidiThroughApp(on: boolean) {
  if (midiThroughApp && !on) releaseAll()
  midiThroughApp = on
}
const audible = (e: NoteEvent) => e.source !== 'midi' || midiThroughApp

export function emitNote(e: NoteEvent) {
  if (e.type === 'on') {
    pressed.add(e.midi)
    if (audible(e)) noteOn(e.midi, e.velocity)
  } else {
    pressed.delete(e.midi)
    if (audible(e)) noteOff(e.midi)
  }
  pressedSnapshot = new Set(pressed)
  pressedListeners.forEach((l) => l())
  subscribers.forEach((s) => s(e))
}

export function onNote(fn: (e: NoteEvent) => void): () => void {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

/** Abonnement React aux notes ; le callback le plus récent est toujours utilisé. */
export function useNoteInput(fn: (e: NoteEvent) => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => onNote((e) => ref.current(e)), [])
}

export function usePressedNotes(): ReadonlySet<number> {
  return useSyncExternalStore(
    (l) => {
      pressedListeners.add(l)
      return () => pressedListeners.delete(l)
    },
    () => pressedSnapshot,
  )
}

// ---------- Pédale de résonance ----------
// Le piano envoie le contrôleur 64 (« sustain ») : 0 = relevée, 127 = enfoncée
// (certains pianos envoient des valeurs intermédiaires : on coupe à 64).
export interface PedalEvent {
  down: boolean
  /** Instant, sur l'horloge audio (comme les notes). */
  t: number
  source: InputSource
}
let pedalDown = false
let pedalSeen = false
const pedalSubscribers = new Set<(e: PedalEvent) => void>()
const pedalListeners = new Set<() => void>()
export function emitPedal(down: boolean, source: InputSource) {
  if (source === 'midi') pedalSeen = true
  if (down === pedalDown) return
  pedalDown = down
  // Le son de l'appli suit la pédale pour les claviers qu'elle sonorise.
  if (source !== 'midi' || midiThroughApp) setSustain(down)
  const e = { down, t: audioNow(), source }
  pedalSubscribers.forEach((s) => s(e))
  pedalListeners.forEach((l) => l())
}
export const isPedalDown = () => pedalDown
/** La pédale du piano MIDI a-t-elle déjà envoyé un signal ? */
export const pedalDetected = () => pedalSeen
export function onPedal(fn: (e: PedalEvent) => void): () => void {
  pedalSubscribers.add(fn)
  return () => pedalSubscribers.delete(fn)
}
export function usePedal(): boolean {
  return useSyncExternalStore(
    (l) => {
      pedalListeners.add(l)
      return () => pedalListeners.delete(l)
    },
    () => pedalDown,
  )
}

// ---------- Télécommande au piano ----------
// La0, La#0, Si0, Do1 : les 4 premières touches à gauche d'un clavier 88 touches.
export type PianoCommand = 'back' | 'listen' | 'main' | 'skip'
export const COMMAND_KEYS: Record<number, PianoCommand> = { 21: 'back', 22: 'listen', 23: 'main', 24: 'skip' }
const commandSubs = new Set<(c: PianoCommand) => void>()
export function emitCommand(c: PianoCommand) {
  commandSubs.forEach((s) => s(c))
}
export function onCommand(fn: (c: PianoCommand) => void): () => void {
  commandSubs.add(fn)
  return () => commandSubs.delete(fn)
}

// ---------- MIDI ----------
/** iPhone / iPad (iPadOS se présente comme un Mac tactile). Tous leurs navigateurs utilisent
 *  le moteur d'Apple, qui ne gère pas le Web MIDI. */
export const isIOS = typeof navigator !== 'undefined' &&
  (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1))

export interface MidiStatus {
  supported: boolean
  devices: string[]
  error?: string
}
let midiStatus: MidiStatus = { supported: typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator, devices: [] }
const midiListeners = new Set<() => void>()
const setMidiStatus = (s: MidiStatus) => {
  midiStatus = s
  midiListeners.forEach((l) => l())
}

// En développement : simuler un piano branché depuis la console (window.__setMidiStatus).
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as Record<string, unknown>).__setMidiStatus = setMidiStatus

export function useMidiStatus(): MidiStatus {
  return useSyncExternalStore(
    (l) => {
      midiListeners.add(l)
      return () => midiListeners.delete(l)
    },
    () => midiStatus,
  )
}

let midiStarted = false
export async function initMidi() {
  if (midiStarted || !midiStatus.supported) return
  midiStarted = true
  try {
    const access = await navigator.requestMIDIAccess()
    const handle = (msg: MIDIMessageEvent) => {
      const data = msg.data
      if (!data || data.length < 3) return
      const cmd = data[0] & 0xf0
      const midi = data[1]
      const vel = data[2]
      // Pédale de sustain (contrôleur 64)
      if (cmd === 0xb0 && midi === 64) {
        emitPedal(vel >= 64, 'midi')
        return
      }
      // Les 4 touches tout à gauche du piano servent de télécommande (jamais utilisées dans les morceaux).
      if ((cmd === 0x90 || cmd === 0x80) && COMMAND_KEYS[midi]) {
        if (cmd === 0x90 && vel > 0) emitCommand(COMMAND_KEYS[midi])
        return
      }
      if (cmd === 0x90 && vel > 0) emitNote({ type: 'on', midi, velocity: vel / 127, source: 'midi' })
      else if (cmd === 0x80 || (cmd === 0x90 && vel === 0)) emitNote({ type: 'off', midi, velocity: 0, source: 'midi' })
    }
    const refresh = () => {
      const devices: string[] = []
      access.inputs.forEach((input) => {
        input.onmidimessage = handle
        if (input.state === 'connected') devices.push(input.name ?? 'Clavier MIDI')
      })
      setMidiStatus({ supported: true, devices })
    }
    access.onstatechange = refresh
    refresh()
  } catch (err) {
    const msg = String(err)
    const error = /add-on|permission add-on/i.test(msg)
      ? 'Firefox bloque le MIDI sans module complémentaire : ouvre plutôt le site dans Chrome ou Edge.'
      : /SecurityError|NotAllowed/i.test(msg)
        ? 'Accès au MIDI refusé. Autorise « Appareils MIDI » pour ce site (icône à gauche de l’adresse), puis recharge la page.'
        : msg
    setMidiStatus({ supported: true, devices: [], error })
  }
}

// ---------- Clavier d'ordinateur ----------
// Codes physiques (indépendants AZERTY/QWERTY). Rangée du milieu = touches blanches.
export const KEY_OFFSETS: Record<string, number> = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8,
  KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16,
}
let keyboardOctaveBase = 60
const baseListeners = new Set<() => void>()
const setKeyboardBase = (b: number) => {
  keyboardOctaveBase = b
  baseListeners.forEach((l) => l())
}
/** Note (midi) du Do joué par la touche « Q » (AZERTY) du clavier d'ordinateur ; change avec ← →. */
export function useKeyboardBase(): number {
  return useSyncExternalStore(
    (l) => {
      baseListeners.add(l)
      return () => baseListeners.delete(l)
    },
    () => keyboardOctaveBase,
  )
}
// Lettres réellement imprimées sur le clavier de l'élève (AZERTY par défaut, sinon celles du système).
const AZERTY: Record<string, string> = { KeyA: 'Q', KeyW: 'Z', KeyS: 'S', KeyE: 'E', KeyD: 'D', KeyF: 'F', KeyT: 'T', KeyG: 'G', KeyY: 'Y', KeyH: 'H', KeyU: 'U', KeyJ: 'J', KeyK: 'K', KeyO: 'O', KeyL: 'L', KeyP: 'P', Semicolon: 'M' }
export let keyLetters: Record<string, string> = { ...AZERTY }
type KbNav = { keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> } }
if (typeof navigator !== 'undefined') {
  void (navigator as unknown as KbNav).keyboard?.getLayoutMap?.().then((m) => {
    const out: Record<string, string> = {}
    for (const code of Object.keys(AZERTY)) out[code] = (m.get(code) ?? AZERTY[code]).toUpperCase()
    keyLetters = out
    baseListeners.forEach((l) => l())
  }).catch(() => {})
}
let keyboardStarted = false
export function initComputerKeyboard() {
  if (keyboardStarted) return
  keyboardStarted = true
  const active = new Map<string, number>()
  const isTyping = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null
    return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
  }
  window.addEventListener('keydown', (e) => {
    if (e.repeat || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
    // Sans piano : la touche Maj fait office de pédale.
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') return emitPedal(true, 'keyboard')
    if (e.code === 'ArrowLeft') setKeyboardBase(Math.max(36, keyboardOctaveBase - 12))
    if (e.code === 'ArrowRight') setKeyboardBase(Math.min(84, keyboardOctaveBase + 12))
    const off = KEY_OFFSETS[e.code]
    if (off === undefined || active.has(e.code)) return
    const midi = keyboardOctaveBase + off
    active.set(e.code, midi)
    emitNote({ type: 'on', midi, velocity: 0.6, source: 'keyboard' })
  })
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') return emitPedal(false, 'keyboard')
    const midi = active.get(e.code)
    if (midi === undefined) return
    active.delete(e.code)
    emitNote({ type: 'off', midi, velocity: 0, source: 'keyboard' })
  })
}
