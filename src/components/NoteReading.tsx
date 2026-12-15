// Exercice de lecture : une note s'affiche sur la portée, il faut la jouer au piano.
// Les notes les moins bien maîtrisées reviennent plus souvent.
import { useEffect, useRef, useState } from 'react'
import { successSound } from '../music/audio'
import { useNoteInput } from '../music/input'
import { noteLabel, noteToMidi } from '../music/notes'
import { getState, recordNote, useStore } from '../store'
import { AssistPiano, type KeyMark } from './Piano'
import { StaffNote } from './StaffNote'
import { MissFlash, useMissFlash } from './MissFlash'
import { READING_SPEED, roundCredit, speedNote, type ExerciseDetails } from '../music/speed'

interface Props {
  pool: string[]
  rounds?: number
  durationSec?: number
  onFinish: (accuracy: number, details: ExerciseDetails) => void
}

function pickNote(pool: string[], previous: string | null): string {
  const stats = getState().noteStats
  const candidates = pool.length > 1 ? pool.filter((n) => n !== previous) : pool
  const weights = candidates.map((n) => {
    const s = stats[n]
    if (!s || s.seen < 3) return 3
    const errorRate = 1 - s.correct / s.seen
    const slow = s.avgMs > 3000 ? 1 : 0
    return 1 + errorRate * 6 + slow
  })
  let r = Math.random() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i]
    if (r <= 0) return candidates[i]
  }
  return candidates[candidates.length - 1]
}

export function NoteReading({ pool, rounds = 12, durationSec, onFinish }: Props) {
  const { settings } = useStore()
  const [note, setNote] = useState(() => pickNote(pool, null))
  const [done, setDone] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const [errors, setErrors] = useState(0) // erreurs sur la note courante
  const [flash, setFlash] = useState<'good' | 'bad' | null>(null)
  const [marks, setMarks] = useState<Record<number, KeyMark>>({})
  const [timeLeft, setTimeLeft] = useState(durationSec ?? 0)
  const shownAt = useRef(performance.now())
  const finished = useRef(false)
  const lock = useRef(false)
  const { miss, flag, clear } = useMissFlash()
  const credits = useRef<number[]>([])
  const secs = useRef<number[]>([])

  const finish = (correct: number, total: number) => {
    if (finished.current) return
    finished.current = true
    // Défi chronométré : seul le nombre de notes compte. Sinon : justesse et rapidité.
    if (durationSec || !credits.current.length) return onFinish(total ? correct / total : 0, { correct, total })
    const score = credits.current.reduce((a, b) => a + b, 0) / credits.current.length
    onFinish(score, { correct, total, note: speedNote(secs.current, READING_SPEED) })
  }

  useEffect(() => {
    if (!durationSec) return
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [durationSec])

  useEffect(() => {
    if (durationSec && timeLeft === 0) finish(firstTry, Math.max(done, 1))
  }, [timeLeft]) // eslint-disable-line react-hooks/exhaustive-deps

  useNoteInput((e) => {
    if (e.type !== 'on' || lock.current || finished.current) return
    const target = noteToMidi(note)
    if (e.midi === target) {
      clear()
      const ms = performance.now() - shownAt.current
      recordNote(note, errors === 0, ms)
      credits.current.push(roundCredit(errors === 0, ms / 1000, READING_SPEED))
      secs.current.push(ms / 1000)
      const newFirst = firstTry + (errors === 0 ? 1 : 0)
      const newDone = done + 1
      setFirstTry(newFirst)
      setDone(newDone)
      setFlash('good')
      setMarks({ [target]: 'good' })
      lock.current = true
      window.setTimeout(() => {
        lock.current = false
        setFlash(null)
        setMarks({})
        setErrors(0)
        if (!durationSec && newDone >= rounds) {
          if (newFirst / newDone >= 0.8 && credits.current.reduce((a, b) => a + b, 0) / credits.current.length >= 0.8) successSound()
          finish(newFirst, newDone)
          return
        }
        setNote((prev) => pickNote(pool, prev))
        shownAt.current = performance.now()
      }, 450)
    } else {
      if (errors === 0) recordNote(note, false)
      flag(e.midi)
      setErrors((x) => x + 1)
      setFlash('bad')
      // Indice : on montre la bonne touche et celle jouée.
      setMarks({ [target]: 'hint', [e.midi]: 'bad' })
      window.setTimeout(() => setFlash(null), 300)
    }
  })

  const lo = Math.min(...pool.map(noteToMidi))
  const hi = Math.max(...pool.map(noteToMidi))
  const from = Math.min(48, Math.floor(lo / 12) * 12)
  const to = Math.max(84, Math.ceil((hi + 1) / 12) * 12)

  return (
    <div className="reading">
      <div className="reading-head">
        {durationSec ? <span className="pill big">⏱ {timeLeft}s</span> : <span className="pill">{done} / {rounds}</span>}
        <span className="pill">✅ {firstTry} du premier coup</span>
      </div>
      <div className="miss-wrap">
        <StaffNote note={note} state={flash} />
        <MissFlash miss={miss} />
      </div>
      <p className="reading-help">
        {errors > 0 ? (
          <>C’est un <strong>{noteLabel(note, settings.notation)}</strong> — la touche est en jaune sur le clavier.</>
        ) : (
          'Quelle est cette note ? Joue-la sur ton piano.'
        )}
      </p>
      <AssistPiano from={from} to={to} marks={marks} labels={errors > 0 ? true : undefined} help={errors > 0} />
      <p className="muted small">Joue la note à la bonne hauteur. Repère : le Do central est marqué d’un point sur le clavier.</p>
    </div>
  )
}
