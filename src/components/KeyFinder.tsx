// Exercice "trouve la touche" : on demande un nom de note, n'importe quelle octave.
import { useRef, useState } from 'react'
import { successSound } from '../music/audio'
import { useNoteInput } from '../music/input'
import { midiLetter, noteLabel, noteToMidi, type Letter } from '../music/notes'
import { recordNote, useStore } from '../store'
import { AssistPiano, type KeyMark } from './Piano'

interface Props {
  targets: Letter[]
  rounds: number
  onFinish: (accuracy: number) => void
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
  // La touche trouvée à la manche précédente : on en demande une autre (sinon on rejoue la même sans chercher).
  const [prevKey, setPrevKey] = useState<number | null>(null)
  const [sameMsg, setSameMsg] = useState(false)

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
      setPrevKey(e.midi)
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
        if (nd >= rounds) {
          if (nf / nd >= 0.8) successSound()
          onFinish(nf / nd)
        } else setTarget((p) => pick(targets, p))
      }, 450)
    } else {
      if (errors === 0) recordNote(null, false)
      setErrors((x) => x + 1)
      setMarks({ ...(errors >= 0 ? allOf(target, 'hint') : {}), [e.midi]: 'bad' })
    }
  })

  return (
    <div className="keyfinder">
      <span className="pill">{done} / {rounds}</span>
      <p className="ask">
        Joue un <strong>{noteLabel(target, settings.notation)}</strong>
        {prevKey !== null && midiLetter(prevKey) === target && <> … <strong>un autre</strong> que le dernier</>}
      </p>
      <p className="muted">{errors > 0 ? 'Les bonnes touches sont en jaune.' : prevKey !== null && midiLetter(prevKey) === target ? 'Pas la même touche que tout à l’heure : cherche plus haut ou plus bas.' : 'N’importe lequel sur le clavier.'}</p>
      {sameMsg && <p className="small warn-text">C’est le même {noteLabel(target, settings.notation)} que la dernière fois : trouve-en un autre !</p>}
      <AssistPiano from={48} to={83} marks={marks} labels={errors > 0} help={errors > 0} />
    </div>
  )
}
