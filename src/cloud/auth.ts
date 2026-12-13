// Connexion avec un compte GitHub (OAuth via Supabase).
import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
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
  void supabase.auth.getSession().then(({ data }) => {
    apply(data.session)
    // Nettoie le ?code=… laissé par le retour d'OAuth.
    if (location.search.includes('code=')) history.replaceState(null, '', location.pathname + location.hash)
  })
}

export async function signInWithGitHub() {
  if (!supabase) return
  await supabase.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: location.origin + location.pathname } })
}
/** Envoie un lien de connexion par e-mail (à ouvrir dans le même navigateur). */
export async function signInWithEmail(email: string): Promise<string | null> {
  if (!supabase) return 'Synchro non configurée'
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } })
  return error ? error.message : null
}
export async function signOut() {
  if (!supabase) return
  await supabase.auth.signOut()
}
