// Signal bien visible d'une fausse note (grand ✗ + la note jouée) et petit son, pour les jeux de notes.
// Avec un vrai piano, le clavier à l'écran est caché : sans ce signal, on ne voyait pas qu'on s'était trompé.
import { useState } from 'react'
import { errorSound } from '../music/audio'
import { midiLabel } from '../music/notes'
import { useStore } from '../store'

export function useMissFlash() {
  const [miss, setMiss] = useState<{ midi: number; id: number } | null>(null)
  const flag = (midi: number) => {
    errorSound()
    setMiss((m) => ({ midi, id: (m?.id ?? 0) + 1 }))
  }
  const clear = () => setMiss(null)
  return { miss, flag, clear }
}

export function MissFlash({ miss }: { miss: { midi: number; id: number } | null }) {
  const { settings } = useStore()
  if (!miss) return null
  return (
    <div className="miss-flash" key={miss.id} role="status">
      ✗ <span>{midiLabel(miss.midi, settings.notation)}</span>
    </div>
  )
}
