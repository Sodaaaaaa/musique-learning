// Exercice "trouve la touche" : on demande un nom de note, n'importe quelle octave.
import { useRef, useState } from 'react'
import { successSound } from '../music/audio'
import { useNoteInput } from '../music/input'
import { midiLetter, noteLabel, noteToMidi, type Letter } from '../music/notes'
import { recordNote, useStore } from '../store'
import { AssistPiano, type KeyMark } from './Piano'
import { MissFlash, useMissFlash } from './MissFlash'
import { KEYS_SPEED, roundCredit, speedNote, type ExerciseDetails } from '../music/speed'

interface Props {
  targets: Letter[]
  rounds: number
  onFinish: (accuracy: number, details?: ExerciseDetails) => void
}

const pick = (targets: Letter[], prev: Letter | null) => {
  const c = targets.length > 1 ? targets.filter((t) => t !== prev) : targets
  return c[Math.floor(Math.random() * c.length)]
}

export function KeyFinder({ targets, rounds, onFinish }: Props) {
  const { settings } = useStore()
  const [target, setTarget] = useState<Letter>(() => pick(targets, null))
  const [done, setDone] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const [errors, setErrors] = useState(0)
  const [marks, setMarks] = useState<Record<number, KeyMark>>({})
  const lock = useRef(false)
  const { miss, flag, clear } = useMissFlash()
  // La touche trouvée à la manche précédente : on en demande une autre (sinon on rejoue la même sans chercher).
  const [prevKey, setPrevKey] = useState<number | null>(null)
  const [sameMsg, setSameMsg] = useState(false)
  // Chrono de chaque manche (depuis l'affichage de la consigne jusqu'à la bonne touche).
  const shownAt = useRef(performance.now())
  const credits = useRef<number[]>([])
  const secs = useRef<number[]>([])

  const allOf = (letter: Letter, mark: KeyMark) => {
    const m: Record<number, KeyMark> = {}
    for (let oct = 3; oct <= 5; oct++) m[noteToMidi(letter + oct)] = mark
    return m
  }

  useNoteInput((e) => {
    if (e.type !== 'on' || lock.current) return
    if (midiLetter(e.midi) === target && e.midi === prevKey) {
      setSameMsg(true)
      return
    }
    if (midiLetter(e.midi) === target) {
      setSameMsg(false)
      clear()
      const sec = (performance.now() - shownAt.current) / 1000
      credits.current.push(roundCredit(errors === 0, sec, KEYS_SPEED))
      secs.current.push(sec)
      recordNote(null, errors === 0)
      const nf = firstTry + (errors === 0 ? 1 : 0)
      const nd = done + 1
      setFirstTry(nf)
      setDone(nd)
      setMarks({ [e.midi]: 'good' })
      lock.current = true
      window.setTimeout(() => {
        lock.current = false
        setMarks({})
        setErrors(0)
        // La touche trouvée ne devient « la précédente » qu'au changement de consigne
        // (sinon le message « un autre que le dernier » clignotait pendant la transition).
        setPrevKey(e.midi)
        if (nd >= rounds) {
          const score = credits.current.reduce((a, b) => a + b, 0) / credits.current.length
          if (score >= 0.8) successSound()
          onFinish(score, { correct: nf, total: nd, note: speedNote(secs.current, KEYS_SPEED) })
        } else {
          setTarget((p) => pick(targets, p))
          shownAt.current = performance.now()
        }
      }, 450)
    } else {
      if (errors === 0) recordNote(null, false)
      flag(e.midi)
      setErrors((x) => x + 1)
      setMarks({ ...(errors >= 0 ? allOf(target, 'hint') : {}), [e.midi]: 'bad' })
    }
  })

  return (
    <div className="keyfinder">
      <span className="pill">{done} / {rounds}</span>
      <MissFlash miss={miss} />
      <p className="ask">
        Joue un <strong>{noteLabel(target, settings.notation)}</strong>
        {!lock.current && prevKey !== null && midiLetter(prevKey) === target && <> … <strong>un autre</strong> que le dernier</>}
      </p>
      <p className="muted">{errors > 0 ? 'Les bonnes touches sont en jaune.' : !lock.current && prevKey !== null && midiLetter(prevKey) === target ? 'Pas la même touche que tout à l’heure : cherche plus haut ou plus bas.' : 'N’importe lequel sur le clavier.'}</p>
      {sameMsg && <p className="small warn-text">C’est le même {noteLabel(target, settings.notation)} que la dernière fois : trouve-en un autre !</p>}
      <AssistPiano from={48} to={83} marks={marks} labels={errors > 0} help={errors > 0} />
    </div>
  )
}
