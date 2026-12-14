// Jeu libre : on joue ce qu'on veut, l'appli écrit les notes sur la portée, nomme l'accord,
// enregistre (réécoute + fichier MIDI) et propose un métronome / une batterie.
import { useEffect, useRef, useState } from 'react'
import { audioNow, click, drumBeat, playNote } from '../music/audio'
import { describe } from '../music/chords'
import { onPedal, useNoteInput, usePressedNotes } from '../music/input'
import { toMidiFile, type RecEvent } from '../music/midifile'
import { midiToNote, type Notation } from '../music/notes'
import { Piano } from '../components/Piano'
import { useStore } from '../store'

// ---------- Portée « en direct » ----------
const LETTER_IDX: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }
const diat = (midi: number) => {
  const n = midiToNote(midi)
  return { idx: (Number(n.slice(-1)) + 1) * 7 + LETTER_IDX[n[0]] - 7, sharp: n[1] === '#' }
}
const E4 = diat(64).idx
const G2 = diat(43).idx
const yOf = (midi: number) => (midi >= 60 ? 80 - (diat(midi).idx - E4) * 5 : 170 - (diat(midi).idx - G2) * 5)

function Chord({ midis, x, current }: { midis: number[]; x: number; current?: boolean }) {
  const sorted = [...new Set(midis)].sort((a, b) => a - b)
  const ledgers: number[] = []
  for (const m of sorted) {
    const y = yOf(m)
    if (m >= 60) {
      for (let ly = 90; ly <= y; ly += 10) ledgers.push(ly) // sous la clé de sol (Do central…)
      for (let ly = 30; ly >= y; ly -= 10) ledgers.push(ly) // au-dessus
    } else {
      for (let ly = 120; ly >= y; ly -= 10) ledgers.push(ly) // au-dessus de la clé de fa
      for (let ly = 180; ly <= y; ly += 10) ledgers.push(ly) // en dessous
    }
  }
  return (
    <g className={current ? 'ls-chord current' : 'ls-chord'}>
      {[...new Set(ledgers)].map((ly) => <line key={ly} x1={x - 11} x2={x + 11} y1={ly} y2={ly} className="ls-ledger" />)}
      {sorted.map((m, i) => {
        const y = yOf(m)
        // Deux notes voisines (seconde) : la seconde est décalée pour rester lisible.
        const shift = i > 0 && Math.abs(yOf(sorted[i - 1]) - y) === 5 && (sorted[i - 1] >= 60) === (m >= 60) ? 13 : 0
        return (
          <g key={m}>
            {diat(m).sharp && <text x={x - 20 + shift} y={y + 4} className="ls-sharp">♯</text>}
            <ellipse cx={x + shift} cy={y} rx="6.5" ry="4.8" transform={`rotate(-20 ${x + shift} ${y})`} className="ls-head" />
          </g>
        )
      })}
    </g>
  )
}

function LiveStaff({ history, held }: { history: number[][]; held: number[] }) {
  const W = 560
  const slots = 9
  const items = [...history.slice(-(slots - 1))]
  return (
    <svg className="live-staff" viewBox={`0 0 ${W} 210`} role="img" aria-label="Portée : les notes que tu joues">
      {[40, 50, 60, 70, 80, 130, 140, 150, 160, 170].map((y) => <line key={y} x1="10" x2={W - 10} y1={y} y2={y} className="ls-line" />)}
      <line x1="10" x2="10" y1="40" y2="170" className="ls-line" />
      <text x="16" y="84" className="ls-clef">𝄞</text>
      <text x="18" y="160" className="ls-clef bass">𝄢</text>
      {items.map((m, i) => <Chord key={i} midis={m} x={90 + i * 52} />)}
      {held.length > 0 && <Chord midis={held} x={90 + (slots - 1) * 52} current />}
    </svg>
  )
}

// ---------- Métronome ----------
function useMetronome(bpm: number, beats: number, drums: boolean, on: boolean) {
  const cfg = useRef({ bpm, beats, drums })
  cfg.current = { bpm, beats, drums }
  const [beat, setBeat] = useState(-1)
  useEffect(() => {
    if (!on) return setBeat(-1)
    let next = audioNow() + 0.1
    let count = 0
    const id = window.setInterval(() => {
      const { bpm, beats, drums } = cfg.current
      const sec = 60 / bpm
      while (next < audioNow() + 0.15) {
        const inBar = count % beats
        if (drums) drumBeat(inBar, beats, 4, next, sec)
        else click(inBar === 0, next)
        const delay = Math.max(0, (next - audioNow()) * 1000)
        window.setTimeout(() => setBeat(inBar), delay)
        next += sec
        count++
      }
    }, 25)
    return () => clearInterval(id)
  }, [on])
  return beat
}

export function FreePlayPage() {
  const { settings } = useStore()
  const notation: Notation = settings.notation
  const pressed = usePressedNotes()
  const held = [...pressed]
  const [history, setHistory] = useState<number[][]>([])
  const lastOn = useRef(0)
  const [lastChord, setLastChord] = useState<number[]>([])

  // Enregistrement
  const [recState, setRecState] = useState<'idle' | 'rec' | 'done'>('idle')
  const rec = useRef<{ t0: number; ev: RecEvent[]; pedal: { t: number; down: boolean }[] }>({ t0: 0, ev: [], pedal: [] })
  const [recCount, setRecCount] = useState(0)

  useNoteInput((e) => {
    const now = performance.now()
    if (e.type === 'on') {
      // Notes jouées presque ensemble (moins de 80 ms) = un même accord.
      if (now - lastOn.current < 80) setHistory((h) => [...h.slice(0, -1), [...(h[h.length - 1] ?? []), e.midi]])
      else setHistory((h) => [...h, [e.midi]].slice(-40))
      lastOn.current = now
    }
    if (recState === 'rec') {
      rec.current.ev.push({ t: (now - rec.current.t0) / 1000, on: e.type === 'on', midi: e.midi, vel: e.velocity })
      if (e.type === 'on') setRecCount((c) => c + 1)
    }
  })
  useEffect(() => onPedal((p) => { if (recState === 'rec') rec.current.pedal.push({ t: (performance.now() - rec.current.t0) / 1000, down: p.down }) }), [recState])
  // L'accord affiché reste visible après avoir relâché les touches.
  useEffect(() => {
    if (held.length) setLastChord(held)
  }, [pressed]) // eslint-disable-line react-hooks/exhaustive-deps

  const info = describe(held.length ? held : lastChord, notation)

  const startRec = () => {
    rec.current = { t0: performance.now(), ev: [], pedal: [] }
    setRecCount(0)
    setRecState('rec')
  }
  const stopRec = () => setRecState('done')
  const replay = () => {
    const base = audioNow() + 0.15
    const ev = rec.current.ev
    const first = ev.find((e) => e.on)?.t ?? 0
    for (const e of ev) {
      if (!e.on) continue
      const off = ev.find((x) => !x.on && x.midi === e.midi && x.t > e.t)
      playNote(e.midi, off ? off.t - e.t : 0.5, base + e.t - first, Math.max(0.25, e.vel))
    }
  }
  const download = () => {
    const ev = rec.current.ev
    const first = ev.find((e) => e.on)?.t ?? 0
    const data = toMidiFile(ev.map((e) => ({ ...e, t: Math.max(0, e.t - first) })), rec.current.pedal.map((p) => ({ ...p, t: Math.max(0, p.t - first) })))
    const url = URL.createObjectURL(new Blob([data.buffer as ArrayBuffer], { type: 'audio/midi' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `mon-improvisation-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.mid`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Métronome
  const [metroOn, setMetroOn] = useState(false)
  const [bpm, setBpm] = useState(80)
  const [beats, setBeats] = useState(4)
  const [drums, setDrums] = useState(false)
  const beat = useMetronome(bpm, beats, drums, metroOn)
  const taps = useRef<number[]>([])
  const tap = () => {
    const now = performance.now()
    taps.current = [...taps.current.filter((t) => now - t < 3000), now]
    if (taps.current.length >= 3) {
      const iv = (taps.current[taps.current.length - 1] - taps.current[0]) / (taps.current.length - 1)
      setBpm(Math.max(40, Math.min(200, Math.round(60000 / iv))))
    }
  }

  return (
    <div className="page free-play">
      <p className="crumbs"><a href="#/entrainement">← Entraînement</a></p>
      <h1>Jeu libre</h1>
      <p className="muted">Joue ce que tu veux : tes notes s’écrivent sur la portée et l’appli reconnaît les accords. Pratique pour vérifier une note lue, découvrir les accords… ou improviser !</p>

      <div className="free-grid">
        <section className="card staff-card">
          <div className="chord-name" aria-live="polite">
            {info ? (
              <>
                <strong>{info.name}</strong>
                {info.detail && <span className="muted">{info.detail}</span>}
              </>
            ) : (
              <span className="muted">Joue une note ou un accord…</span>
            )}
          </div>
          <LiveStaff history={held.length ? history.slice(0, -1) : history} held={held} />
          <div className="actions">
            <button className="btn small" onClick={() => { setHistory([]); setLastChord([]) }}>Effacer</button>
          </div>
        </section>

        <section className="card">
          <h2>Enregistrer</h2>
          <div className="actions">
            {recState !== 'rec' ? (
              <button className="btn rec-btn" onClick={startRec}><span className="rec-dot" /> {recState === 'done' ? 'Nouvel enregistrement' : 'Enregistrer'}</button>
            ) : (
              <button className="btn rec-btn on" onClick={stopRec}><span className="rec-dot live" /> Arrêter ({recCount} notes)</button>
            )}
            {recState === 'done' && rec.current.ev.length > 0 && (
              <>
                <button className="btn" onClick={replay}>🎧 Réécouter</button>
                <button className="btn" onClick={download}>⬇ Fichier MIDI</button>
              </>
            )}
          </div>
          <p className="small muted">Le fichier MIDI s’ouvre dans MuseScore, GarageBand… pour voir ta musique écrite ou la retravailler.</p>

          <h2 className="metro-title">Métronome</h2>
          <div className="metro">
            <div className="metro-beats" aria-hidden>
              {Array.from({ length: beats }, (_, i) => <span key={i} className={`metro-dot ${beat === i ? 'on' : ''} ${i === 0 ? 'first' : ''}`} />)}
            </div>
            <label className="metro-bpm">
              <strong>{bpm}</strong> bpm
              <input type="range" min={40} max={200} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
            </label>
            <div className="actions">
              <button className={`btn ${metroOn ? 'primary' : ''}`} onClick={() => setMetroOn((o) => !o)}>{metroOn ? '■ Stop' : '▶ Démarrer'}</button>
              <button className="btn" onClick={tap}>👆 Tap</button>
              <div className="seg">
                {[2, 3, 4].map((b) => <button key={b} className={beats === b ? 'on' : ''} onClick={() => setBeats(b)}>{b}/4</button>)}
              </div>
              <label className="small"><input type="checkbox" checked={drums} onChange={(e) => setDrums(e.target.checked)} /> 🥁 Batterie</label>
            </div>
          </div>
        </section>
      </div>
      <Piano from={36} to={84} />
    </div>
  )
}
