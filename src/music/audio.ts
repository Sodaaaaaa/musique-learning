// Petit synthé Web Audio : son des notes (clavier virtuel, autre main, écoute) et métronome.

let ctx: AudioContext | null = null

export function audio(): AudioContext {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function audioNow(): number {
  return audio().currentTime
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

/** Joue une note façon piano simplifié. `when` en temps AudioContext (0 = maintenant). */
export function playNote(midi: number, duration = 0.6, when = 0, velocity = 0.5) {
  const ac = audio()
  const t = Math.max(when, ac.currentTime)
  const gain = ac.createGain()
  gain.connect(ac.destination)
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
  osc.connect(gain).connect(ac.destination)
  osc.start(t)
  osc.stop(t + 0.08)
}

/** Petit jingle de réussite. */
export function successSound() {
  const t = audioNow()
  ;[72, 76, 79, 84].forEach((m, i) => playNote(m, 0.25, t + i * 0.09, 0.4))
}
