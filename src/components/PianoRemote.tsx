// Aide-mémoire de la télécommande au piano : affiché en bas de l'écran quand un piano MIDI est branché,
// avec seulement les actions possibles à cet instant (et le texte du bouton visé).
import { useEffect, useState } from 'react'
import { audioLocked } from '../music/audio'
import { useMidiStatus, type PianoCommand } from '../music/input'
import { navBlocked, navTarget } from '../ui/pianoNav'

// [commande, touche du piano, touche de l'ordinateur, icône]
const KEYS: [PianoCommand, string, string, string][] = [
  ['back', 'La', 'Échap', '↩'],
  ['listen', 'La♯', '↑', '🔊'],
  ['main', 'Si', 'Entrée', '✓'],
  ['skip', 'Do', '↓', '⏭'],
]
const finePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches

const clean = (t: string) => t.replace(/[→←⏭↺▶■🔊]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 26)

export function PianoRemote() {
  const midi = useMidiStatus()
  const hasMidi = midi.devices.length > 0
  // Avec un piano : ses touches ; sans piano mais avec un clavier d'ordinateur : Entrée, Échap, flèches.
  const on = hasMidi || finePointer
  const [items, setItems] = useState<{ c: PianoCommand; key: string; icon: string; label: string }[]>([])
  const [locked, setLocked] = useState(false)

  useEffect(() => {
    if (!on) return
    const tick = () => {
      setItems(
        KEYS.flatMap(([c, pianoKey, pcKey, icon]) => {
          const key = hasMidi ? pianoKey : pcKey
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
  }, [on, hasMidi])

  if (!on || (!items.length && !locked)) return null
  return (
    <div className="piano-remote" aria-label="Commandes au piano">
      {locked && hasMidi && <span className="remote-warn">🔇 Le navigateur bloque le son : clique une fois n’importe où</span>}
      {items.length > 0 && <span className="remote-title">{hasMidi ? '🎹 Touches tout à gauche' : '⌨️'}</span>}
      {items.map((it) => (
        <span key={it.c} className={`remote-item r-${it.c}`}>
          <kbd>{it.key}</kbd> {it.icon} {it.label}
          {it.c === 'main' && hasMidi && <span className="muted"> (ou 🦶)</span>}
        </span>
      ))}
    </div>
  )
}
