// Petit bus pour les célébrations (confettis + message), appelable depuis n'importe où (store compris).
export interface CelebrationEvent {
  size: 'small' | 'big'
  message?: string
  emoji?: string
  id: number
}
type Listener = (e: CelebrationEvent) => void
const listeners = new Set<Listener>()
let n = 0
export function celebrate(size: 'small' | 'big' = 'small', message?: string, emoji?: string) {
  const e = { size, message, emoji, id: ++n }
  // Laisse le rendu en cours se terminer (on peut être appelé pendant une mise à jour du store).
  queueMicrotask(() => listeners.forEach((l) => l(e)))
}
export function onCelebrate(fn: Listener) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
