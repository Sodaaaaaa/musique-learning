// Routage minimal par hash (#/...), compatible avec un hébergement statique (GitHub Pages).
import { useSyncExternalStore } from 'react'

const subscribe = (l: () => void) => {
  window.addEventListener('hashchange', l)
  return () => window.removeEventListener('hashchange', l)
}
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
}
export function go(path: string) {
  window.location.hash = path
  window.scrollTo(0, 0)
}
