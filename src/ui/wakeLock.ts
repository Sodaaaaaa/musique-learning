// Garde l'écran allumé tant que le site est ouvert (on joue du piano, on ne touche pas l'écran).
// Le navigateur relâche le verrou quand l'onglet passe en arrière-plan : on le reprend au retour.
// Sur iPhone, il faut parfois un premier geste (toucher l'écran, une touche) pour l'obtenir.
type Sentinel = { released: boolean; addEventListener(t: 'release', fn: () => void): void }
let sentinel: Sentinel | null = null
let asking = false

async function acquire() {
  const wl = (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<Sentinel> } }).wakeLock
  if (!wl || asking || document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
  asking = true
  try {
    sentinel = await wl.request('screen')
    sentinel.addEventListener('release', () => {
      sentinel = null
    })
  } catch {
    // Refusé (économie d'énergie, pas de geste encore) : on réessaiera au prochain geste.
  } finally {
    asking = false
  }
}

let started = false
export function initWakeLock() {
  if (started) return
  started = true
  void acquire()
  document.addEventListener('visibilitychange', () => void acquire())
  for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, () => void acquire(), { capture: true, passive: true })
  // Les notes du piano MIDI comptent aussi comme activité.
  void import('../music/input').then(({ onNote }) => onNote(() => void acquire()))
}
