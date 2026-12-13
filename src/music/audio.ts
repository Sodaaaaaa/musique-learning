// Son de l'appli (Web Audio) : vrai piano échantillonné (Salamander Grand Piano, CC BY 3.0),
// avec un petit synthé de secours tant que les échantillons ne sont pas chargés ; métronome.
import { useSyncExternalStore } from 'react'

let ctx: AudioContext | null = null
let master: GainNode | null = null

export function audio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    master = ctx.createGain()
    master.gain.value = 0.9
    master.connect(ctx.destination)
    void loadPiano() // premier son joué : on charge le vrai piano en arrière-plan
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}
/** Les navigateurs n'autorisent le son qu'après un geste (clic, touche) : on « déverrouille » au premier. */
export function unlockAudioOnGesture() {
  const unlock = () => {
    if (ctx && ctx.state === 'running') return
    if (ctx) void ctx.resume()
    else audio()
  }
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, unlock, { capture: true, passive: true })
}
/** Le son est-il bloqué en attente d'un clic ? */
export const audioLocked = () => !!ctx && ctx.state !== 'running'

const out = () => {
  audio()
  return master!
}

export function audioNow(): number {
  return audio().currentTime
}

/** Délai estimé entre l'appel et le son entendu (ms) — gros s'il s'agit d'écouteurs Bluetooth. */
export function outputLatencyMs(): number | null {
  const ac = audio()
  const total = (ac.baseLatency ?? 0) + (ac.outputLatency ?? 0)
  return total > 0 ? Math.round(total * 1000) : null
}

// ---------- Échantillons ----------
// Un enregistrement toutes les 3 notes (Do, Ré#, Fa#, La) ; les notes entre deux sont transposées.
const SAMPLE_NAMES: string[] = ['A0']
for (let o = 1; o <= 7; o++) SAMPLE_NAMES.push(`C${o}`, `Ds${o}`, `Fs${o}`, `A${o}`)
SAMPLE_NAMES.push('C8')
const PC: Record<string, number> = { C: 0, Ds: 3, Fs: 6, A: 9 }
const sampleMidi = (name: string) => (Number(name.slice(-1)) + 1) * 12 + PC[name.slice(0, -1)]

const buffers = new Map<number, AudioBuffer>()
export type PianoStatus = 'idle' | 'loading' | 'ready' | 'error'
let status: PianoStatus = 'idle'
const statusListeners = new Set<() => void>()
const setStatus = (s: PianoStatus) => {
  status = s
  statusListeners.forEach((l) => l())
}
export function usePianoStatus(): PianoStatus {
  return useSyncExternalStore(
    (l) => {
      statusListeners.add(l)
      return () => statusListeners.delete(l)
    },
    () => status,
  )
}

let loading: Promise<void> | null = null
export function loadPiano(): Promise<void> {
  if (loading) return loading
  setStatus('loading')
  const ac = audio()
  const base = `${import.meta.env.BASE_URL}piano/`
  loading = Promise.all(
    SAMPLE_NAMES.map(async (name) => {
      const res = await fetch(`${base}${name}.mp3`)
      if (!res.ok) throw new Error(`${name}: ${res.status}`)
      buffers.set(sampleMidi(name), await ac.decodeAudioData(await res.arrayBuffer()))
    }),
  )
    .then(() => setStatus('ready'))
    .catch(() => {
      loading = null // on retentera plus tard
      setStatus(buffers.size ? 'ready' : 'error')
    })
  return loading
}

function nearestSample(midi: number): [number, AudioBuffer] | null {
  let best: [number, AudioBuffer] | null = null
  for (const [m, b] of buffers) if (!best || Math.abs(m - midi) < Math.abs(best[0] - midi)) best = [m, b]
  return best
}

interface Voice {
  src: AudioBufferSourceNode
  gain: GainNode
}

/** Démarre une note échantillonnée ; renvoie null si le piano n'est pas chargé. */
function startSample(midi: number, velocity: number, when: number): Voice | null {
  const s = nearestSample(midi)
  if (!s) return null
  const ac = audio()
  const src = ac.createBufferSource()
  src.buffer = s[1]
  src.playbackRate.value = Math.pow(2, (midi - s[0]) / 12)
  const v = Math.min(1, Math.max(0, velocity))
  const gain = ac.createGain()
  // Courbe de toucher : les notes douces restent audibles, les fortes sonnent plus.
  gain.gain.value = 0.15 + 0.85 * Math.pow(v, 1.4)
  // Brillance : sur un vrai piano, frapper fort ne rend pas seulement plus fort, mais plus clair.
  // Un filtre passe-bas s'ouvre avec la force de frappe (doux = feutré, fort = brillant),
  // puis se referme un peu pendant que la note s'éteint, comme les harmoniques aigus d'une corde.
  // Deux filtres en série (pente raide, sans résonance : Q = -3 dB) ; réglages mesurés pour que
  // une note douce garde ~2,5× moins d'aigus qu'une note forte, avec une progression continue.
  const fund = freq(midi)
  const nyq = ac.sampleRate / 2 - 100
  const attackCut = Math.min(nyq, fund * (1.8 + 40 * Math.pow(v, 1.7)) + 300 * v)
  const sustainCut = Math.min(attackCut, fund * (1.5 + 12 * Math.pow(v, 1.7)) + 150 * v)
  let node: AudioNode = src
  for (let k = 0; k < 2; k++) {
    const filter = ac.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = -3
    filter.frequency.setValueAtTime(attackCut, when)
    filter.frequency.setTargetAtTime(sustainCut, when + 0.05, 0.8)
    node.connect(filter)
    node = filter
  }
  node.connect(gain).connect(out())
  src.start(when)
  return { src, gain }
}
function releaseVoice(v: Voice, when: number, time = 0.12) {
  v.gain.gain.cancelScheduledValues(when)
  v.gain.gain.setValueAtTime(v.gain.gain.value, when)
  v.gain.gain.setTargetAtTime(0.0001, when, time)
  v.src.stop(when + time * 8)
}

// ---------- Notes tenues (jeu en direct) ----------
const held = new Map<number, Voice>()
const sustained = new Map<number, Voice>()
let sustainOn = false

/** Appui sur une touche : la note sonne tant qu'elle n'est pas relâchée (ou tenue par la pédale). */
export function noteOn(midi: number, velocity: number) {
  const ac = audio()
  const t = ac.currentTime
  for (const map of [held, sustained]) {
    const prev = map.get(midi)
    if (prev) {
      releaseVoice(prev, t, 0.03)
      map.delete(midi)
    }
  }
  const v = startSample(midi, velocity, t)
  if (v) held.set(midi, v)
  else playNote(midi, 0.6, 0, velocity) // piano pas encore chargé : petit synthé
}
export function noteOff(midi: number) {
  const v = held.get(midi)
  if (!v) return
  held.delete(midi)
  if (sustainOn) sustained.set(midi, v)
  else releaseVoice(v, audio().currentTime)
}
/** Pédale de sustain (forte). */
export function setSustain(on: boolean) {
  sustainOn = on
  if (!on) {
    const t = audio().currentTime
    sustained.forEach((v) => releaseVoice(v, t, 0.25))
    sustained.clear()
  }
}
export function releaseAll() {
  const t = audio().currentTime
  for (const map of [held, sustained]) {
    map.forEach((v) => releaseVoice(v, t))
    map.clear()
  }
}

// ---------- Notes programmées (écoute, autre main, jingles) ----------
/** Joue une note de durée donnée. `when` en temps AudioContext (0 = maintenant). */
export function playNote(midi: number, duration = 0.6, when = 0, velocity = 0.5) {
  const ac = audio()
  const t = Math.max(when, ac.currentTime)
  const v = startSample(midi, velocity, t)
  if (v) {
    releaseVoice(v, t + Math.max(0.15, duration), 0.15)
    return
  }
  synthNote(midi, duration, t, velocity)
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)
function synthNote(midi: number, duration: number, t: number, velocity: number) {
  const ac = audio()
  const gain = ac.createGain()
  gain.connect(out())
  const peak = 0.25 * velocity
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(peak * 0.4, t + 0.25)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.3, duration) + 0.3)
  for (const [type, mult, level] of [
    ['triangle', 1, 1],
    ['sine', 2, 0.3],
  ] as const) {
    const osc = ac.createOscillator()
    const g = ac.createGain()
    osc.type = type
    osc.frequency.value = freq(midi) * mult
    g.gain.value = level
    osc.connect(g).connect(gain)
    osc.start(t)
    osc.stop(t + Math.max(0.3, duration) + 0.4)
  }
}

/** Clic de métronome (accent = premier temps). */
export function click(accent: boolean, when = 0) {
  const ac = audio()
  const t = Math.max(when, ac.currentTime)
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.frequency.value = accent ? 1600 : 1000
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.3, t + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
  osc.connect(gain).connect(out())
  osc.start(t)
  osc.stop(t + 0.08)
}

/** Petit jingle de réussite. */
export function successSound() {
  const t = audioNow()
  ;[72, 76, 79, 84].forEach((m, i) => playNote(m, 0.25, t + i * 0.09, 0.4))
}
