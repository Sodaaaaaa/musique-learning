// Connexion : e-mail + mot de passe, lien ou code reçu par e-mail, ou compte GitHub (via Supabase).
import { useSyncExternalStore } from 'react'
import type { EmailOtpType, Session } from '@supabase/supabase-js'
import { setUid, supabase } from './supabase'
import { startSync, stopSync } from './sync'

export type AuthState =
  | { status: 'disabled' }
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; userId: string; name: string; avatar?: string }

let auth: AuthState = supabase ? { status: 'loading' } : { status: 'disabled' }
const listeners = new Set<() => void>()
function set(a: AuthState) {
  auth = a
  listeners.forEach((l) => l())
}
export const useAuth = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => auth,
  )

let currentUser: string | null = null
function apply(session: Session | null) {
  const user = session?.user
  if (!user) {
    if (currentUser) stopSync()
    currentUser = null
    setUid(null)
    set({ status: 'signed-out' })
    return
  }
  const meta = user.user_metadata ?? {}
  set({ status: 'signed-in', userId: user.id, name: meta.user_name ?? meta.full_name ?? meta.name ?? user.email ?? 'Moi', avatar: meta.avatar_url })
  if (currentUser !== user.id) {
    currentUser = user.id
    setUid(user.id)
    void startSync()
  }
}

let started = false
export function initAuth() {
  if (!supabase || started) return
  started = true
  supabase.auth.onAuthStateChange((_event, session) => {
    // Ne pas appeler Supabase directement dans ce callback (recommandation de la lib).
    setTimeout(() => apply(session), 0)
  })
  void (async () => {
    // Lien reçu par e-mail (?token_hash=…&type=…) : il marche dans n'importe quel navigateur,
    // contrairement au lien PKCE qui exige le navigateur d'où la demande est partie.
    const params = new URLSearchParams(location.search)
    const tokenHash = params.get('token_hash')
    if (tokenHash) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: (params.get('type') ?? 'email') as EmailOtpType })
      if (error) console.warn('Lien de connexion invalide ou expiré', error.message)
    }
    const { data } = await supabase.auth.getSession()
    apply(data.session)
    // Nettoie l'adresse (?code=…, ?token_hash=… ou #access_token=…).
    const hash = /access_token=|error_description=/.test(location.hash) ? '#/' : location.hash
    if (location.search || hash !== location.hash) {
      history.replaceState(null, '', location.pathname + hash)
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    }
  })()
}

/** Connexion avec le code reçu par e-mail (pratique si l'e-mail est lu sur un autre appareil). */
export async function verifyEmailCode(email: string, code: string): Promise<string | null> {
  if (!supabase) return 'Synchro non configurée'
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
  return error ? error.message : null
}

export async function signInWithGitHub() {
  if (!supabase) return
  await supabase.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: location.origin + location.pathname } })
}
/** Envoie un lien de connexion par e-mail (à ouvrir dans le même navigateur). */
export async function signInWithEmail(email: string): Promise<string | null> {
  if (!supabase) return 'Synchro non configurée'
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } })
  if (!error) return null
  if (/rate limit|security purposes/i.test(error.message))
    return 'Trop d’e-mails envoyés récemment (limite de Supabase : quelques-uns par heure). Réessaie plus tard, ou connecte-toi avec GitHub.'
  return error.message
}
const frAuthError = (m: string) =>
  /invalid login credentials/i.test(m)
    ? 'E-mail ou mot de passe incorrect.'
    : /email not confirmed/i.test(m)
      ? 'Adresse pas encore confirmée : clique sur le lien reçu par e-mail.'
      : /password should be at least|weak password/i.test(m)
        ? 'Mot de passe trop court : au moins 6 caractères.'
        : /rate limit|security purposes/i.test(m)
          ? 'Trop de tentatives : réessaie dans quelques minutes.'
          : /same.*password|different from the old/i.test(m)
            ? 'C’est déjà ton mot de passe actuel.'
            : m

/** Connexion par e-mail + mot de passe. */
export async function signInWithPassword(email: string, password: string): Promise<string | null> {
  if (!supabase) return 'Synchro non configurée'
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return error ? frAuthError(error.message) : null
}
/** Création d'un compte avec mot de passe. Renvoie « confirm » si Supabase demande de confirmer l'adresse. */
export async function signUpWithPassword(email: string, password: string): Promise<string | 'confirm' | null> {
  if (!supabase) return 'Synchro non configurée'
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
  if (error) return frAuthError(error.message)
  // Adresse déjà utilisée : Supabase renvoie un utilisateur sans identité (sans le dire, par sécurité).
  if (data.user && (data.user.identities?.length ?? 0) === 0) return 'Un compte existe déjà avec cette adresse : connecte-toi (ou reçois un lien, puis choisis un mot de passe dans Réglages).'
  return data.session ? null : 'confirm'
}
/** Choisir ou changer son mot de passe (une fois connecté, par exemple après un lien e-mail). */
export async function setPassword(password: string): Promise<string | null> {
  if (!supabase) return 'Synchro non configurée'
  const { error } = await supabase.auth.updateUser({ password })
  return error ? frAuthError(error.message) : null
}
export async function signOut() {
  if (!supabase) return
  await supabase.auth.signOut()
}
