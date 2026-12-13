// Clavier à l'écran : reflète les touches jouées sur le vrai piano, affiche les indices,
// et se joue à la souris / au doigt.
import { emitNote, usePressedNotes } from '../music/input'
import { isBlackKey, midiLabel } from '../music/notes'
import { useStore } from '../store'

export type KeyMark = 'hint' | 'good' | 'bad'

interface Props {
  from?: number
  to?: number
  marks?: Record<number, KeyMark>
  labels?: boolean
}

export function Piano({ from = 48, to = 84, marks = {}, labels }: Props) {
  const pressed = usePressedNotes()
  const { settings } = useStore()
  const showLabels = labels ?? settings.keyboardLabels
  const whites: number[] = []
  for (let m = from; m <= to; m++) if (!isBlackKey(m)) whites.push(m)
  const whiteW = 100 / whites.length

  const down = (midi: number) => (e: React.PointerEvent) => {
    e.preventDefault()
    emitNote({ type: 'on', midi, velocity: 0.6, source: 'virtual' })
  }
  const up = (midi: number) => () => {
    if (pressed.has(midi)) emitNote({ type: 'off', midi, velocity: 0, source: 'virtual' })
  }
  const cls = (midi: number) => ['key', isBlackKey(midi) ? 'black' : 'white', pressed.has(midi) && 'pressed', marks[midi]].filter(Boolean).join(' ')

  return (
    <div className="piano" role="group" aria-label="Clavier">
      {whites.map((m, i) => (
        <div key={m} className={cls(m)} style={{ left: `${i * whiteW}%`, width: `${whiteW}%` }} onPointerDown={down(m)} onPointerUp={up(m)} onPointerLeave={up(m)}>
          {m === 60 && <span className="middle-c" title="Do central" />}
          {showLabels && <span className="key-label">{midiLabel(m, settings.notation)}</span>}
        </div>
      ))}
      {Array.from({ length: to - from + 1 }, (_, k) => from + k)
        .filter(isBlackKey)
        .map((m) => {
          const i = whites.filter((w) => w < m).length
          return <div key={m} className={cls(m)} style={{ left: `${i * whiteW - whiteW * 0.3}%`, width: `${whiteW * 0.6}%` }} onPointerDown={down(m)} onPointerUp={up(m)} onPointerLeave={up(m)} />
        })}
    </div>
  )
}
