// Naviguer sans quitter le piano.
//  - Pédale, ou Si tout à gauche (ou Entrée) : bouton principal `data-pedal` (Suivant, Jouer, Continuer…)
//  - La tout à gauche (ou Échap)             : `data-back` (Retour, Recommencer, Rejouer, Arrêter)
//  - La♯ tout à gauche                       : `data-listen` (Écouter, Réécouter, Indice)
//  - Do tout à gauche                        : `data-skip` (Passer)
// Pendant qu'on joue un morceau, seule « Retour / Arrêter » reste active : la pédale sert à la musique.
// Sur les pages sans ces boutons (accueil, parcours, bibliothèque, réglages…) :
//  - Do / ↓ : élément suivant, La♯ / ↑ : élément précédent (un cadre bleu le montre)
//  - Si / pédale / Entrée : ouvre l'élément encadré ; La / Échap : page précédente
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

// ---------- Parcours des éléments de la page (cadre de sélection) ----------
const FOCUSABLE = 'a[href], button:not([disabled]), [role="button"], select, input[type="checkbox"], input[type="radio"], summary'
let focused: HTMLElement | null = null

/** Éléments qu'on peut atteindre au piano : le contenu de la page d'abord, puis le menu du haut. */
function focusables(): HTMLElement[] {
  const inMain = [...document.querySelectorAll<HTMLElement>(`main ${FOCUSABLE.split(', ').join(', main ')}`)]
  const inModal = [...document.querySelectorAll<HTMLElement>(`.modal ${FOCUSABLE.split(', ').join(', .modal ')}`)]
  if (inModal.some(visible)) return inModal.filter(visible)
  const header = [...document.querySelectorAll<HTMLElement>('header.topbar a[href], header.topbar button')]
  return [...inMain, ...header].filter((el) => visible(el) && !el.closest('.piano-remote'))
}
const focusOk = () => !!focused && focused.isConnected && visible(focused)
function setFocus(el: HTMLElement | null) {
  focused?.classList.remove('piano-focus')
  focused = el
  if (!el) return
  el.classList.add('piano-focus')
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}
function moveFocus(dir: 1 | -1) {
  const list = focusables()
  if (!list.length) return false
  const i = focusOk() ? list.indexOf(focused!) : -1
  setFocus(list[i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length])
  return true
}
export const clearPianoFocus = () => setFocus(null)

/** Ce que fera une commande maintenant (pour l'aide-mémoire en bas de l'écran). */
export function navAction(c: PianoCommand): { label: string } | null {
  if (navBlocked(c)) return null
  if (c === 'main' && focusOk()) return { label: focused!.innerText || focused!.getAttribute('aria-label') || '' }
  const el = navTarget(c)
  if (el) return { label: el.innerText || el.getAttribute('aria-label') || '' }
  if (c === 'skip') return { label: 'Suivant ▸' }
  if (c === 'listen') return { label: '◂ Précédent' }
  if (c === 'back' && location.hash.replace(/^#\/?/, '') !== '') return { label: 'Page précédente' }
  return null
}

function flash(el: HTMLElement) {
  el.classList.add('pedal-pressed')
  setTimeout(() => el.classList.remove('pedal-pressed'), 250)
}

function press(c: PianoCommand) {
  if (navBlocked(c)) return false
  // Un élément choisi au piano : la touche principale l'ouvre.
  if (c === 'main' && focusOk()) {
    const el = focused!
    flash(el)
    setFocus(null)
    if (el instanceof HTMLSelectElement) {
      el.selectedIndex = (el.selectedIndex + 1) % el.options.length
      el.dispatchEvent(new Event('change', { bubbles: true }))
    } else el.click()
    return true
  }
  const el = navTarget(c)
  if (el) {
    flash(el)
    el.click()
    return true
  }
  // Pas de bouton dédié sur cette page : on se déplace d'élément en élément.
  if (c === 'skip') return moveFocus(1)
  if (c === 'listen') return moveFocus(-1)
  if (c === 'main') return moveFocus(1)
  if (c === 'back' && location.hash.replace(/^#\/?/, '') !== '') {
    history.back()
    return true
  }
  return false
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
  // Changement de page ou clic : le cadre de sélection disparaît.
  window.addEventListener('hashchange', () => setFocus(null))
  window.addEventListener('pointerdown', () => setFocus(null), { capture: true, passive: true })
  // Clavier d'ordinateur : Entrée / Espace = Suivant, Échap / ⌫ = Retour, ↑ = Écouter, ↓ = Passer.
  // (←/→ changent l'octave et les lettres jouent des notes.)
  const KEYS: Record<string, PianoCommand> = { Enter: 'main', ' ': 'main', Escape: 'back', Backspace: 'back', ArrowUp: 'listen', ArrowDown: 'skip' }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const c = KEYS[e.key]
      if (!c) return
      const t = document.activeElement as HTMLElement | null
      if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return
      // On prend la main même si un bouton a le focus (sinon Entrée recliquerait le dernier bouton cliqué).
      if (press(c)) {
        e.preventDefault()
        e.stopPropagation()
        t?.blur?.()
      }
    },
    { capture: true },
  )
}
