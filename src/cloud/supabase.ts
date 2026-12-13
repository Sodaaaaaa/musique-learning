// Client Supabase (connexion GitHub, synchro, stockage privé des partitions).
// Sans configuration (.env.local absent), l'app fonctionne entièrement hors ligne.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        // Flux « implicit » : le lien reçu par e-mail marche dans n'importe quel navigateur
        // (le flux PKCE exige d'ouvrir le lien là où la demande a été faite).
        // Le jeton revient dans le # de l'adresse ; auth.ts le nettoie ensuite pour le routeur.
        auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
      })
    : null

export const cloudEnabled = supabase !== null

/** Identifiant de l'utilisateur connecté (null si déconnecté). */
let uid: string | null = null
export const getUid = () => uid
export const setUid = (id: string | null) => {
  uid = id
}
