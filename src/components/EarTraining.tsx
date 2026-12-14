// Exercice d'oreille : l'appli joue le Do de référence puis quelques notes ; l'élève les rejoue.
// On travaille l'oreille relative (écart avec le Do), comme en cours.
import { useCallback, useEffect, useRef, useState } from 'react'
import { audioNow, playNote, successSound } from '../music/audio'
import { useNoteInput } from '../music/input'
import { midiLabel, noteToMidi } from '../music/notes'
import { recordNote, useStore } from '../store'
import { AssistPiano, type KeyMark } from './Piano'

interface Props {
  pool: string[]
  length: number
  rounds: number
  onFinish: (accuracy: number) => void
}

const REF = 60 // Do central

function makeSeq(pool: number[], length: number, prev: number[] | null): number[] {
  for (let tries = 0; tries < 10; tries++) {
    const seq = Array.from({ length }, () => pool[Math.floor(Math.random() * pool.length)])
    if (!prev || seq.join() !== prev.join()) return seq
  }
  return Array.from({ length }, () => pool[Math.floor(Math.random() * pool.length)])
}

export function EarTraining({ pool, length, rounds, onFinish }: Props) {
  const { settings } = useStore()
  const midis = pool.map(noteToMidi)
  const [round, setRound] = useState(0)
  const [seq, setSeq] = useState(() => makeSeq(midis, length, null))
  const [pos, setPos] = useState(0) // note attendue dans la séquence
  const [errors, setErrors] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const [marks, setMarks] = useState<Record<number, KeyMark>>({})
  const [reveal, setReveal] = useState(false)
  const lock = useRef(false)
  const finished = useRef(false)

  const play = useCallback((s: number[]) => {
    const t = audioNow() + 0.1
    playNote(REF, 0.7, t, 0.55)
    s.forEach((m, i) => playNote(m, 0.6, t + 1.0 + i * 0.7, 0.55))
  }, [])

  // Joue la séquence à chaque nouvelle manche
  useEffect(() => {
    const id = window.setTimeout(() => play(seq), 400)
    return () => window.clearTimeout(id)
  }, [seq, play])

  useNoteInput((e) => {
    if (e.type !== 'on' || lock.current || finished.current) return
    const target = seq[pos]
    if (e.midi === target) {
      setMarks((m) => ({ ...m, [target]: 'good' }))
      if (pos + 1 < seq.length) {
        setPos(pos + 1)
        return
      }
      // manche réussie
      const ok = errors === 0
      recordNote(null, ok)
      const ft = firstTry + (ok ? 1 : 0)
      setFirstTry(ft)
      lock.current = true
      window.setTimeout(() => {
        lock.current = false
        if (round + 1 >= rounds) {
          finished.current = true
          if (ft / rounds >= 0.8) successSound()
          onFinish(ft / rounds)
          return
        }
        setRound(round + 1)
        setSeq(makeSeq(midis, length, seq))
        setPos(0)
        setErrors(0)
        setMarks({})
        setReveal(false)
      }, 700)
    } else {
      setErrors((n) => n + 1)
      setMarks((m) => ({ ...m, [e.midi]: 'bad' }))
      window.setTimeout(() => setMarks((m) => {
        const n = { ...m }
        if (n[e.midi] === 'bad') delete n[e.midi]
        return n
      }), 350)
      // après 2 erreurs, on montre la note attendue
      if (errors + 1 >= 2) {
        setReveal(true)
        setMarks((m) => ({ ...m, [target]: 'hint' }))
      }
    }
  })

  const lo = Math.min(REF, ...midis)
  const hi = Math.max(REF, ...midis)
  return (
    <div className="reading ear">
      <div className="reading-head">
        <span className="pill">{round + 1} / {rounds}</span>
        <span className="pill">✅ {firstTry} du premier coup</span>
      </div>
      <p className="ask">👂 Écoute, puis rejoue {length > 1 ? `les ${length} notes` : 'la note'}</p>
      <p className="muted">D’abord le <strong>Do</strong> (repère), puis {length > 1 ? 'les notes à retrouver' : 'la note à retrouver'}{length > 1 ? ` · note ${pos + 1}/${length}` : ''}</p>
      <div className="actions" style={{ justifyContent: 'center' }}>
        <button data-listen className="btn" onClick={() => play(seq)}>🔊 Réécouter</button>
      </div>
      {reveal && <p className="small">Indice : c’est un <strong>{midiLabel(seq[pos], settings.notation)}</strong> (touche allumée).</p>}
      <AssistPiano from={Math.min(48, lo - (lo % 12))} to={Math.max(72, hi + (11 - (hi % 12)))} marks={marks} labels={reveal || undefined} help={reveal} />
      <p className="muted small">Astuce : chante la note dans ta tête. Plus haut que le Do ? Va vers la droite.</p>
    </div>
  )
}
