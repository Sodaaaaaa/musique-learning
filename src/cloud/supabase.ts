// Client Supabase (connexion GitHub, synchro, stockage privé des partitions).
// Sans configuration (.env.local absent), l'app fonctionne entièrement hors ligne.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        // PKCE : le retour d'OAuth arrive en ?code=… et ne gêne pas le routeur basé sur le #.
        auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
      })
    : null

export const cloudEnabled = supabase !== null

/** Identifiant de l'utilisateur connecté (null si déconnecté). */
let uid: string | null = null
export const getUid = () => uid
export const setUid = (id: string | null) => {
  uid = id
}
