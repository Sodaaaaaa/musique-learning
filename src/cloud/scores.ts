// Partitions privées : bucket Supabase « scores », un dossier par utilisateur (protégé par RLS).
import { getUid, supabase } from './supabase'

const BUCKET = 'scores'
const pathFor = (uid: string, id: string) => `${uid}/${id}.musicxml`

export async function uploadScore(id: string, content: string): Promise<boolean> {
  const uid = getUid()
  if (!supabase || !uid) return false
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(pathFor(uid, id), new Blob([content], { type: 'application/vnd.recordare.musicxml+xml' }), { upsert: true })
  if (error) console.warn('Envoi de la partition impossible', error.message)
  return !error
}

export async function downloadScore(id: string): Promise<string | undefined> {
  const uid = getUid()
  if (!supabase || !uid) return undefined
  const { data, error } = await supabase.storage.from(BUCKET).download(pathFor(uid, id))
  if (error || !data) return undefined
  return data.text()
}

export async function deleteRemoteScore(id: string) {
  const uid = getUid()
  if (!supabase || !uid) return
  await supabase.storage.from(BUCKET).remove([pathFor(uid, id)])
}

/** Identifiants des partitions déjà présentes dans l'espace privé. */
export async function listRemoteScores(): Promise<Set<string>> {
  const uid = getUid()
  if (!supabase || !uid) return new Set()
  const { data } = await supabase.storage.from(BUCKET).list(uid, { limit: 1000 })
  return new Set((data ?? []).map((f) => f.name.replace(/\.musicxml$/, '')))
}
