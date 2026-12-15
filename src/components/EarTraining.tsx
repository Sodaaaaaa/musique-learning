// Exercice d'oreille : l'appli joue le Do de référence puis quelques notes ; l'élève les rejoue.
// On travaille l'oreille relative (écart avec le Do), comme en cours.
import { useCallback, useEffect, useRef, useState } from 'react'
import { audioNow, playNote, successSound } from '../music/audio'
import { useNoteInput } from '../music/input'
import { midiLabel, noteToMidi } from '../music/notes'
import { recordNote, useStore } from '../store'
import { AssistPiano, type KeyMark } from './Piano'
import { MissFlash, useMissFlash } from './MissFlash'

interface Props {
  pool: string[]
  length: number
  rounds: number
  onFinish: (accuracy: number) => void
}

const REF = 60 // Do central

/** Toutes les manches d'avance : vraiment au hasard (une note peut revenir), mais équilibré
 *  (chaque note autant de fois, à une près) et jamais 3 fois la même suite d'affilée. */
function makeRounds(pool: number[], length: number, rounds: number): number[][] {
  const rnd = (n: number) => Math.floor(Math.random() * n)
  if (length === 1) {
    for (let tries = 0; tries < 50; tries++) {
      const off = rnd(pool.length)
      const bag = Array.from({ length: rounds }, (_, k) => pool[(k + off) % pool.length])
      // Mélange de Fisher-Yates
      for (let i = bag.length - 1; i > 0; i--) {
        const j = rnd(i + 1)
        ;[bag[i], bag[j]] = [bag[j], bag[i]]
      }
      const strictAlternation = pool.length === 2 && bag.every((m, i) => i === 0 || m !== bag[i - 1])
      const tripled = bag.some((m, i) => i >= 2 && m === bag[i - 1] && m === bag[i - 2])
      if (!tripled && !strictAlternation) return bag.map((m) => [m])
    }
  }
  const out: number[][] = []
  for (let r = 0; r < rounds; r++) {
    let seq: number[]
    do seq = Array.from({ length }, () => pool[rnd(pool.length)])
    while (out.length >= 2 && seq.join() === out[r - 1].join() && seq.join() === out[r - 2].join())
    out.push(seq)
  }
  return out
}

export function EarTraining({ pool, length, rounds, onFinish }: Props) {
  const { settings } = useStore()
  const midis = pool.map(noteToMidi)
  const [round, setRound] = useState(0)
  const [all] = useState(() => makeRounds(midis, length, rounds))
  const seq = all[round]
  const [refMsg, setRefMsg] = useState(false)
  const [pos, setPos] = useState(0) // note attendue dans la séquence
  const [errors, setErrors] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const [marks, setMarks] = useState<Record<number, KeyMark>>({})
  const [reveal, setReveal] = useState(false)
  const lock = useRef(false)
  const { miss, flag, clear } = useMissFlash()
  // Notes de l'écoute en cours : coupées avant d'en relancer une (sinon elles s'empilent).
  const playing = useRef<(() => void)[]>([])
  const finished = useRef(false)

  const play = useCallback((s: number[]) => {
    playing.current.forEach((stop) => stop())
    const t = audioNow() + 0.1
    playing.current = [playNote(REF, 0.7, t, 0.55), ...s.map((m, i) => playNote(m, 0.6, t + 1.0 + i * 0.7, 0.55))]
  }, [])
  useEffect(() => () => playing.current.forEach((stop) => stop()), [])

  // Joue la séquence à chaque nouvelle manche
  useEffect(() => {
    const id = window.setTimeout(() => play(all[round]), 400)
    return () => window.clearTimeout(id)
  }, [round, play]) // eslint-disable-line react-hooks/exhaustive-deps

  useNoteInput((e) => {
    if (e.type !== 'on' || lock.current || finished.current) return
    const target = seq[pos]
    // Le Do n'est que le repère : on ne le compte pas comme une erreur, on le rappelle.
    if (e.midi % 12 === REF % 12 && target % 12 !== REF % 12 && !midis.some((m) => m % 12 === REF % 12)) {
      setRefMsg(true)
      return
    }
    // On travaille l'oreille relative : la bonne note dans n'importe quelle octave compte.
    if (e.midi % 12 === target % 12) {
      setRefMsg(false)
      clear()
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
        setPos(0)
        setRefMsg(false)
        setErrors(0)
        setMarks({})
        setReveal(false)
      }, 700)
    } else {
      flag(e.midi)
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
      <p className="ask">👂 Do… puis {length > 1 ? `${length} notes mystère` : 'une note mystère'}</p>
      <MissFlash miss={miss} />
      <p className="ear-steps">
        <span className="ear-ref">Do <small>repère</small></span>
        {seq.map((_, k) => (
          <span key={k} className={`ear-q ${k < pos ? 'done' : k === pos ? 'on' : ''}`}>{k < pos ? midiLabel(seq[k], settings.notation) : '?'}</span>
        ))}
      </p>
      <p className="muted">{midis.some((m) => m % 12 === REF % 12) ? 'Joue la note qui suit le Do. Si c’est un autre Do, plus aigu, c’est l’octave : joue un Do !' : <>Ne rejoue pas le Do : joue seulement {length > 1 ? 'les notes qui suivent, dans l’ordre' : 'la note qui suit'}.</>}</p>
      {refMsg && <p className="small warn-text">Ça, c’est le Do de départ (le repère). Joue la note qui vient <strong>après</strong>.</p>}
      <div className="actions" style={{ justifyContent: 'center' }}>
        <button data-listen className="btn" onClick={() => play(seq)}>🔊 Réécouter</button>
      </div>
      {reveal && <p className="small">Indice : c’est un <strong>{midiLabel(seq[pos], settings.notation)}</strong> (touche allumée).</p>}
      <AssistPiano from={Math.min(48, lo - (lo % 12))} to={Math.max(72, hi + (11 - (hi % 12)))} marks={marks} labels={reveal || undefined} help={reveal} />
      <p className="muted small">Astuce : chante la note dans ta tête. Plus haut que le Do ? Va vers la droite.</p>
    </div>
  )
}
