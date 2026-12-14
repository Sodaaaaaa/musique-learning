// Aide-mémoire de la télécommande au piano : affiché en bas de l'écran quand un piano MIDI est branché,
// avec seulement les actions possibles à cet instant (et le texte du bouton visé).
import { useEffect, useState } from 'react'
import { audioLocked } from '../music/audio'
import { useMidiStatus, type PianoCommand } from '../music/input'
import { navBlocked, navTarget } from '../ui/pianoNav'

const KEYS: [PianoCommand, string, string][] = [
  ['back', 'La', '↩'],
  ['listen', 'La♯', '🔊'],
  ['main', 'Si', '✓'],
  ['skip', 'Do', '⏭'],
]

const clean = (t: string) => t.replace(/[→←⏭↺▶■🔊]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 26)

export function PianoRemote() {
  const midi = useMidiStatus()
  const on = midi.devices.length > 0
  const [items, setItems] = useState<{ c: PianoCommand; key: string; icon: string; label: string }[]>([])
  const [locked, setLocked] = useState(false)

  useEffect(() => {
    if (!on) return
    const tick = () => {
      setItems(
        KEYS.flatMap(([c, key, icon]) => {
          if (navBlocked(c)) return []
          const el = navTarget(c)
          return el ? [{ c, key, icon, label: clean(el.innerText || el.getAttribute('aria-label') || '') }] : []
        }),
      )
      setLocked(audioLocked())
    }
    tick()
    const id = window.setInterval(tick, 400)
    return () => clearInterval(id)
  }, [on])

  if (!on || (!items.length && !locked)) return null
  return (
    <div className="piano-remote" aria-label="Commandes au piano">
      {locked && <span className="remote-warn">🔇 Le navigateur bloque le son : clique une fois n’importe où</span>}
      {items.length > 0 && <span className="remote-title">🎹 Touches tout à gauche</span>}
      {items.map((it) => (
        <span key={it.c} className={`remote-item r-${it.c}`}>
          <kbd>{it.key}</kbd> {it.icon} {it.label}
          {it.c === 'main' && <span className="muted"> (ou 🦶)</span>}
        </span>
      ))}
    </div>
  )
}
