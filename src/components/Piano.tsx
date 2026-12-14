// Clavier à l'écran : reflète les touches jouées sur le vrai piano, affiche les indices,
// et se joue à la souris / au doigt.
// Sur un petit écran, les touches gardent une largeur minimale jouable au doigt : le clavier
// défile alors horizontalement (flèches ◀ ▶) et se recentre tout seul sur les touches à jouer.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { KEY_OFFSETS, emitNote, keyLetters, useKeyboardBase, useMidiStatus, usePressedNotes } from '../music/input'
import { isBlackKey, midiLabel } from '../music/notes'
import { useStore } from '../store'

export type KeyMark = 'hint' | 'good' | 'bad'
const finePointer = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches

interface Props {
  from?: number
  to?: number
  marks?: Record<number, KeyMark>
  labels?: boolean
  /** Numéro du doigt à utiliser, affiché sur la touche. */
  fingers?: Record<number, string>
}

export function Piano({ from = 48, to = 84, marks = {}, labels, fingers = {} }: Props) {
  const pressed = usePressedNotes()
  const { settings } = useStore()
  const showLabels = labels ?? settings.keyboardLabels
  // Sans piano MIDI, sur ordinateur : la lettre du clavier d'ordinateur qui joue chaque touche.
  const base = useKeyboardBase()
  const midi = useMidiStatus()
  const pcKeys: Record<number, string> = {}
  if (!midi.devices.length && finePointer) for (const [code, off] of Object.entries(KEY_OFFSETS)) pcKeys[base + off] = keyLetters[code]
  const whites: number[] = []
  for (let m = from; m <= to; m++) if (!isBlackKey(m)) whites.push(m)
  const whiteW = 100 / whites.length

  const scrollRef = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)

  // Centre la vue sur une touche (si le clavier dépasse de l'écran).
  const centerOn = useCallback((midi: number, smooth: boolean) => {
    const el = scrollRef.current
    if (!el || el.scrollWidth <= el.clientWidth + 1) return
    const m = isBlackKey(midi) ? midi - 1 : midi
    const i = Math.max(0, whites.indexOf(m))
    const x = ((i + 0.5) / whites.length) * el.scrollWidth - el.clientWidth / 2
    el.scrollTo({ left: x, behavior: smooth ? 'smooth' : 'auto' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to])

  // Au montage et au redimensionnement : détecter le débordement, centrer sur le Do central.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const update = () => setOverflow(el.scrollWidth > el.clientWidth + 1)
    update()
    centerOn(Math.min(Math.max(60, from), to), false)
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [from, to, centerOn])

  // Quand une touche à jouer est hors de vue, on la ramène au centre.
  const hintKey = Object.entries(marks).find(([, v]) => v === 'hint')?.[0]
  useEffect(() => {
    const el = scrollRef.current
    if (!el || hintKey === undefined) return
    const midi = Number(hintKey)
    const m = isBlackKey(midi) ? midi - 1 : midi
    const i = whites.indexOf(m)
    if (i < 0) return
    const left = (i / whites.length) * el.scrollWidth
    const right = ((i + 1) / whites.length) * el.scrollWidth
    if (left < el.scrollLeft + 8 || right > el.scrollLeft + el.clientWidth - 8) centerOn(midi, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintKey, centerOn])

  const shift = (dir: -1 | 1) => {
    const el = scrollRef.current
    if (el) el.scrollBy({ left: dir * (el.scrollWidth / whites.length) * 7, behavior: 'smooth' })
  }

  const down = (midi: number) => (e: React.PointerEvent) => {
    e.preventDefault()
    emitNote({ type: 'on', midi, velocity: 0.6, source: 'virtual' })
  }
  const up = (midi: number) => () => {
    if (pressed.has(midi)) emitNote({ type: 'off', midi, velocity: 0, source: 'virtual' })
  }
  const handlers = (m: number) => ({ onPointerDown: down(m), onPointerUp: up(m), onPointerLeave: up(m), onPointerCancel: up(m) })
  const cls = (midi: number) => ['key', isBlackKey(midi) ? 'black' : 'white', pressed.has(midi) && 'pressed', marks[midi]].filter(Boolean).join(' ')

  return (
    <div className="piano-wrap">
      {overflow && <button className="piano-shift left" onClick={() => shift(-1)} aria-label="Octave plus grave">◀</button>}
      <div className="piano-scroll" ref={scrollRef}>
        <div className="piano" role="group" aria-label="Clavier" style={{ '--whites': whites.length } as React.CSSProperties}>
          {whites.map((m, i) => (
            <div key={m} className={cls(m)} style={{ left: `${i * whiteW}%`, width: `${whiteW}%` }} {...handlers(m)}>
              {fingers[m] && <span className="finger-badge" title={`Doigt ${fingers[m]}`}>{fingers[m]}</span>}
              {m === 60 && <span className="middle-c" title="Do central" />}
              {pcKeys[m] && <span className="pc-key">{pcKeys[m]}</span>}
              {showLabels && <span className="key-label">{midiLabel(m, settings.notation)}</span>}
            </div>
          ))}
          {Array.from({ length: to - from + 1 }, (_, k) => from + k)
            .filter(isBlackKey)
            .map((m) => {
              const i = whites.filter((w) => w < m).length
              return (
                <div key={m} className={cls(m)} style={{ left: `${i * whiteW - whiteW * 0.3}%`, width: `${whiteW * 0.6}%` }} {...handlers(m)}>
                  {fingers[m] && <span className="finger-badge" title={`Doigt ${fingers[m]}`}>{fingers[m]}</span>}
                  {pcKeys[m] && <span className="pc-key">{pcKeys[m]}</span>}
                </div>
              )
            })}
        </div>
      </div>
      {overflow && <button className="piano-shift right" onClick={() => shift(1)} aria-label="Octave plus aiguë">▶</button>}
    </div>
  )
}

/** Le clavier à l'écran est-il utile en permanence ? Oui sans piano MIDI (c'est l'instrument),
 *  ou si l'élève l'a demandé ; sinon, avec un vrai piano, on apprend sans regarder un deuxième clavier. */
export function useScreenPiano(): boolean {
  const { settings } = useStore()
  const midi = useMidiStatus()
  return settings.screenPiano === 'always' || midi.devices.length === 0
}

/** Clavier d'aide : affiché en permanence seulement s'il est utile (voir useScreenPiano),
 *  sinon uniquement quand `help` est vrai (après une erreur, pour montrer la bonne touche). */
export function AssistPiano({ help, ...props }: Props & { help?: boolean }) {
  const always = useScreenPiano()
  if (!always && !help) return null
  return (
    <div className={always ? undefined : 'piano-help'}>
      {!always && <p className="small muted">💡 Aide : la bonne touche est allumée.</p>}
      <Piano {...props} labels={props.labels ?? (always ? undefined : true)} />
    </div>
  )
}
