// Bouton de compte (en-tête) et carte « Compte & synchro » (réglages).
import { useState } from 'react'
import { signInWithEmail, signInWithGitHub, signOut, useAuth } from '../cloud/auth'
import { useSyncStatus } from '../cloud/sync'

export function AccountButton() {
  const auth = useAuth()
  if (auth.status === 'disabled' || auth.status === 'loading') return null
  if (auth.status === 'signed-out')
    return (
      <a className="btn small" href="#/reglages">
        Se connecter
      </a>
    )
  return (
    <a href="#/reglages" className="account" title={`Connecté : ${auth.name}`}>
      {auth.avatar ? <img src={auth.avatar} alt="" /> : <span>👤</span>}
    </a>
  )
}

export function AccountCard() {
  const auth = useAuth()
  const sync = useSyncStatus()
  return (
    <section className="card">
      <h2>Compte et synchronisation</h2>
      {auth.status === 'disabled' && (
        <p className="muted small">
          Mode hors ligne : la synchro n’est pas configurée sur cette installation (voir <code>SETUP.md</code>). Tout fonctionne quand même, dans ce navigateur.
        </p>
      )}
      {auth.status === 'loading' && <p className="muted">Connexion…</p>}
      {auth.status === 'signed-out' && (
        <>
          <p className="muted small">Connecte-toi pour retrouver ta progression et tes partitions importées sur tous tes ordinateurs.</p>
          <EmailLogin />
          <p className="muted small">ou</p>
          <button className="btn" onClick={() => void signInWithGitHub()}>
            Se connecter avec GitHub
          </button>
        </>
      )}
      {auth.status === 'signed-in' && (
        <>
          <p>
            Connecté en tant que <strong>{auth.name}</strong>.{' '}
            <span className="muted small">
              {sync.kind === 'syncing' && 'Synchronisation…'}
              {sync.kind === 'ok' && `Synchronisé à ${new Date(sync.at!).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`}
              {sync.kind === 'error' && <span className="error">Erreur de synchro : {sync.message}</span>}
            </span>
          </p>
          <p className="muted small">Tes partitions importées sont rangées dans ton espace privé : toi seul peux les lire.</p>
          <button className="btn" onClick={() => void signOut()}>
            Se déconnecter
          </button>
        </>
      )}
    </section>
  )
}

function EmailLogin() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'sent' } | { kind: 'error'; message: string }>({ kind: 'idle' })
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setState({ kind: 'sending' })
    const err = await signInWithEmail(email.trim())
    setState(err ? { kind: 'error', message: err } : { kind: 'sent' })
  }
  if (state.kind === 'sent')
    return <p>📬 Lien envoyé à <strong>{email}</strong>. Ouvre-le <strong>dans ce même navigateur</strong> pour te connecter.</p>
  return (
    <form className="actions" onSubmit={send}>
      <input type="email" required placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn primary" disabled={state.kind === 'sending'}>
        {state.kind === 'sending' ? 'Envoi…' : 'Recevoir un lien de connexion'}
      </button>
      {state.kind === 'error' && <span className="error small">{state.message}</span>}
    </form>
  )
}
