// Exercice de nuances : jouer doux (p), moyen (mf) ou fort (f).
// Utilise la force de frappe envoyée par le piano MIDI (1 à 127).
import { useRef, useState } from 'react'
import { successSound } from '../music/audio'
import { useMidiStatus, useNoteInput } from '../music/input'
import { recordNote } from '../store'
import { Piano } from './Piano'

type Level = 'p' | 'mf' | 'f'
const LABEL: Record<Level, string> = { p: 'piano — doux', mf: 'mezzo-forte — moyen', f: 'forte — fort' }
// Zones de vélocité (0..1) ; volontairement larges pour un débutant.
const ZONE: Record<Level, [number, number]> = { p: [0, 0.42], mf: [0.36, 0.72], f: [0.62, 1.01] }

interface Props {
  levels: Level[]
  rounds: number
  onFinish: (accuracy: number) => void
}

export function Dynamics({ levels, rounds, onFinish }: Props) {
  const midi = useMidiStatus()
  const pick = (prev: Level | null): Level => {
    const c = levels.length > 1 ? levels.filter((l) => l !== prev) : levels
    return c[Math.floor(Math.random() * c.length)]
  }
  const [target, setTarget] = useState<Level>(() => pick(null))
  const [round, setRound] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const [tries, setTries] = useState(0)
  const [last, setLast] = useState<{ v: number; ok: boolean } | null>(null)
  const lock = useRef(false)
  const done = useRef(false)

  useNoteInput((e) => {
    if (e.type !== 'on' || lock.current || done.current) return
    if (e.source !== 'midi') return // la souris et le clavier d'ordinateur n'ont pas de force de frappe
    const [lo, hi] = ZONE[target]
    const ok = e.velocity >= lo && e.velocity < hi
    setLast({ v: e.velocity, ok })
    if (!ok) {
      setTries((t) => t + 1)
      return
    }
    const first = tries === 0
    recordNote(null, first)
    const ft = firstTry + (first ? 1 : 0)
    setFirstTry(ft)
    lock.current = true
    window.setTimeout(() => {
      lock.current = false
      if (round + 1 >= rounds) {
        done.current = true
        if (ft / rounds >= 0.8) successSound()
        onFinish(ft / rounds)
        return
      }
      setRound(round + 1)
      setTarget(pick(target))
      setTries(0)
      setLast(null)
    }, 600)
  })

  if (!midi.devices.length) {
    return (
      <div className="card">
        <p>🎚️ Cet exercice utilise la <strong>force de frappe de ton piano MIDI</strong> : la souris et le clavier d’ordinateur ne savent pas jouer doux ou fort.</p>
        <p className="muted">Branche ton piano pour le faire, ou passe-le pour l’instant.</p>
        <button data-skip className="btn" onClick={() => onFinish(1)}>Passer cet exercice</button>
      </div>
    )
  }

  return (
    <div className="reading dynamics">
      <div className="reading-head">
        <span className="pill">{round + 1} / {rounds}</span>
        <span className="pill">✅ {firstTry} du premier coup</span>
      </div>
      <p className="ask"><strong className="dyn-mark">{target}</strong></p>
      <p>Joue n’importe quelle touche <strong>{LABEL[target]}</strong></p>
      <div className="velocity-meter" aria-hidden>
        <span className="zone" style={{ left: `${ZONE[target][0] * 100}%`, width: `${(Math.min(1, ZONE[target][1]) - ZONE[target][0]) * 100}%` }} />
        {last && <span className={`needle ${last.ok ? 'ok' : 'ko'}`} style={{ left: `${last.v * 100}%` }} />}
      </div>
      <p className="reading-help">
        {last ? (last.ok ? '👌 Parfait !' : last.v < ZONE[target][0] ? 'Un peu plus fort…' : 'Plus doucement…') : 'Le trait montre la force de ta note ; vise la zone colorée.'}
      </p>
      <Piano from={48} to={72} />
      <p className="muted small">Doux : laisse tomber le doigt de près, sans élan. Fort : utilise le poids du bras, pas un doigt raide.</p>
    </div>
  )
}
