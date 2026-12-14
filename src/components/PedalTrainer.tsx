// Exercice de pédale : la découvrir (le son continue), puis apprendre le « changement de pédale »
// des pianistes : d'abord l'accord, ENSUITE le pied qui se relève et se renfonce.
import { useEffect, useRef, useState } from 'react'
import { successSound } from '../music/audio'
import { isPedalDown, onPedal, pedalDetected, useMidiStatus, useNoteInput, usePedal } from '../music/input'
import { noteLabel, noteToMidi } from '../music/notes'
import { recordNote, useStore } from '../store'
import { Piano } from './Piano'

type Stage = 'press' | 'play' | 'release' | 'change'
const CHORDS: { name: string; notes: string[] }[] = [
  { name: 'Do', notes: ['C4', 'E4', 'G4'] },
  { name: 'Fa', notes: ['C4', 'F4', 'A4'] },
  { name: 'Sol', notes: ['B3', 'D4', 'G4'] },
  { name: 'La mineur', notes: ['C4', 'E4', 'A4'] },
]

interface Props {
  rounds: number
  onFinish: (accuracy: number) => void
}

export function PedalTrainer({ rounds, onFinish }: Props) {
  const midi = useMidiStatus()
  const { settings } = useStore()
  const down = usePedal()
  const [stage, setStage] = useState<Stage>('press')
  const [round, setRound] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const [msg, setMsg] = useState('')
  const [skipIntro, setSkipIntro] = useState(false)
  const st = useRef({ chordAt: 0, upAt: 0, failed: false, done: false })
  const chord = CHORDS[round % CHORDS.length]

  const nextRound = (ok: boolean) => {
    recordNote(null, ok)
    const ft = firstTry + (ok ? 1 : 0)
    setFirstTry(ft)
    if (round + 1 >= rounds) {
      st.current.done = true
      if (ft / rounds >= 0.8) successSound()
      onFinish(ft / rounds)
      return
    }
    setRound(round + 1)
    st.current = { chordAt: 0, upAt: 0, failed: false, done: false }
  }

  useNoteInput((e) => {
    if (st.current.done) return
    if (stage === 'play' && e.type === 'off' && isPedalDown()) {
      setMsg('Tu entends ? Le son continue alors que ton doigt est levé.')
      window.setTimeout(() => setStage('release'), 1200)
    }
    if (stage === 'change' && e.type === 'on') st.current.chordAt = performance.now()
  })

  useEffect(
    () =>
      onPedal((e) => {
        const s = st.current
        if (s.done) return
        if (stage === 'press' && e.down) setStage('play')
        else if (stage === 'release' && !e.down) {
          setMsg('Le son s’arrête : les étouffoirs sont retombés sur les cordes.')
          window.setTimeout(() => { setMsg(''); setStage('change') }, 1400)
        } else if (stage === 'change') {
          if (!e.down) {
            if (!s.chordAt || performance.now() - s.chordAt > 4000) {
              s.failed = true
              setMsg('Trop tôt : d’abord l’accord, ENSUITE le pied.')
            } else s.upAt = performance.now()
          } else if (s.upAt) {
            setMsg('Bravo : accord, puis pédale changée. Le son est lié sans mélange 👌')
            nextRound(!s.failed)
          }
        }
      }),
    [stage, round, firstTry], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const hasPedal = midi.devices.length > 0 || pedalDetected()
  if (!hasPedal && !skipIntro) {
    return (
      <div className="card">
        <p>🦶 Cet exercice a besoin de la <strong>pédale de ton piano</strong> (branchée à l’arrière, prise « Sustain » ou « Pedal »).</p>
        <p className="muted">Sans piano, sur ordinateur, la touche <strong>Maj</strong> peut faire office de pédale.</p>
        <div className="actions">
          <button className="btn primary" onClick={() => setSkipIntro(true)}>Essayer avec la touche Maj</button>
          <button data-skip className="btn" onClick={() => onFinish(1)}>Passer cet exercice</button>
        </div>
      </div>
    )
  }

  const ask =
    stage === 'press' ? 'Enfonce la pédale avec l’avant du pied (le talon reste au sol).'
      : stage === 'play' ? 'Garde la pédale enfoncée, joue un Do et lâche la touche.'
        : stage === 'release' ? 'Maintenant, relève la pédale.'
          : `Joue l’accord de ${chord.name}, puis change la pédale (relève, renfonce).`
  return (
    <div className="reading pedal">
      <div className="reading-head">
        {stage === 'change' ? <span className="pill">{round + 1} / {rounds}</span> : <span className="pill">Découverte</span>}
        {stage === 'change' && <span className="pill">✅ {firstTry} du premier coup</span>}
        <span className={`pill pedal-state ${down ? 'down' : ''}`}>🦶 {down ? 'enfoncée' : 'relevée'}</span>
      </div>
      <p className="ask">{ask}</p>
      {stage === 'change' && <p className="muted small" style={{ textAlign: 'center' }}>{chord.notes.map((n) => noteLabel(n, settings.notation)).join(' – ')}</p>}
      {msg && <p className="small" style={{ textAlign: 'center' }}>{msg}</p>}
      <Piano from={48} to={72} marks={stage === 'change' ? Object.fromEntries(chord.notes.map((n) => [noteToMidi(n), 'hint' as const])) : stage === 'play' ? { 60: 'hint' as const } : {}} />
      <p className="reading-help muted small">Astuce : le pied se relève <strong>juste après</strong> l’accord, pas avant. C’est ce qui lie les sons sans les mélanger.</p>
    </div>
  )
}
