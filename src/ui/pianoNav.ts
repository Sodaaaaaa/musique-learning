// Navigation sans quitter le piano : la pédale (ou Entrée sur ordinateur) appuie sur le bouton
// principal visible, marqué `data-pedal` (Suivant, Jouer, Continuer…).
// Pendant qu'on joue (ou dans un exercice de pédale), la pédale sert à la musique : la navigation est suspendue.
import { useEffect } from 'react'
import { onPedal } from '../music/input'

let blockers = 0

/** Suspend la navigation à la pédale tant que `on` est vrai. */
export function usePedalNavBlock(on = true) {
  useEffect(() => {
    if (!on) return
    blockers++
    return () => {
      blockers--
    }
  }, [on])
}

const visible = (el: HTMLElement) => {
  if ((el as HTMLButtonElement).disabled) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0
}

/** Le bouton principal : le dernier visible dans la page (celui qui fait avancer). */
function primaryTarget(): HTMLElement | null {
  const els = [...document.querySelectorAll<HTMLElement>('[data-pedal]')].filter(visible)
  return els[els.length - 1] ?? null
}

function press() {
  if (blockers > 0) return false
  const el = primaryTarget()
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
    if (e.down) press()
  })
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    const t = document.activeElement as HTMLElement | null
    // Un bouton, un lien ou un champ qui a le focus gère déjà Entrée lui-même.
    if (t && t !== document.body && /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return
    if (press()) e.preventDefault()
  })
}
