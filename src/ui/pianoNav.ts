// Naviguer sans quitter le piano.
//  - Pédale, ou Si tout à gauche (ou Entrée) : bouton principal `data-pedal` (Suivant, Jouer, Continuer…)
//  - La tout à gauche (ou Échap)             : `data-back` (Retour, Recommencer, Rejouer, Arrêter)
//  - La♯ tout à gauche                       : `data-listen` (Écouter, Réécouter, Indice)
//  - Do tout à gauche                        : `data-skip` (Passer)
// Pendant qu'on joue un morceau, seule « Retour / Arrêter » reste active : la pédale sert à la musique.
import { useEffect } from 'react'
import { onCommand, onPedal, type PianoCommand } from '../music/input'

let blockers = 0

/** Suspend la navigation (sauf Arrêter) tant que `on` est vrai. */
export function usePedalNavBlock(on = true) {
  useEffect(() => {
    if (!on) return
    blockers++
    return () => {
      blockers--
    }
  }, [on])
}

export const NAV_ATTR: Record<PianoCommand, string> = { main: 'data-pedal', back: 'data-back', listen: 'data-listen', skip: 'data-skip' }

const visible = (el: HTMLElement) => {
  if ((el as HTMLButtonElement).disabled) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0
}

/** Cible d'une commande : le dernier élément visible qui la porte (celui qui fait avancer). */
export function navTarget(c: PianoCommand): HTMLElement | null {
  const els = [...document.querySelectorAll<HTMLElement>(`[${NAV_ATTR[c]}]`)].filter(visible)
  return els[els.length - 1] ?? null
}

export const navBlocked = (c: PianoCommand) => blockers > 0 && c !== 'back'

function press(c: PianoCommand) {
  if (navBlocked(c)) return false
  const el = navTarget(c)
  if (!el) return false
  el.classList.add('pedal-pressed')
  setTimeout(() => el.classList.remove('pedal-pressed'), 250)
  el.click()
  return true
}

let started = false
export function initPianoNav() {
  if (started) return
  started = true
  onPedal((e) => {
    if (e.source !== 'midi') return
    document.documentElement.classList.add('pedal-nav')
    if (e.down) press('main')
  })
  onCommand((c) => press(c))
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    const c: PianoCommand | null = e.key === 'Enter' ? 'main' : e.key === 'Escape' ? 'back' : null
    if (!c) return
    const t = document.activeElement as HTMLElement | null
    // Un bouton, un lien ou un champ qui a le focus gère déjà Entrée lui-même.
    if (c === 'main' && t && t !== document.body && /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return
    if (press(c)) e.preventDefault()
  })
}
