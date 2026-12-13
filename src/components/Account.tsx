// Bouton de compte (en-tête) et carte « Compte & synchro » (réglages).
import { useState } from 'react'
import { signInWithEmail, signInWithGitHub, signOut, useAuth, verifyEmailCode } from '../cloud/auth'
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
  const [code, setCode] = useState('')
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'sent' | 'checking' } | { kind: 'error'; message: string; sent: boolean }>({ kind: 'idle' })
  const sent = state.kind === 'sent' || state.kind === 'checking' || (state.kind === 'error' && state.sent)
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setState({ kind: 'sending' })
    const err = await signInWithEmail(email.trim())
    setState(err ? { kind: 'error', message: err, sent: false } : { kind: 'sent' })
  }
  const check = async (e: React.FormEvent) => {
    e.preventDefault()
    setState({ kind: 'checking' })
    const err = await verifyEmailCode(email.trim(), code.replace(/\s/g, ''))
    if (err) setState({ kind: 'error', message: 'Code incorrect ou expiré.', sent: true })
  }
  if (sent)
    return (
      <>
        <p>
          📬 E-mail envoyé à <strong>{email}</strong>. Clique sur le lien qu’il contient, depuis n’importe quel navigateur de cet appareil. Si l’e-mail contient un code, tu peux aussi le saisir ici :
        </p>
        <form className="actions" onSubmit={check}>
          <input type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn primary" disabled={state.kind === 'checking' || code.trim().length < 6}>
            {state.kind === 'checking' ? 'Vérification…' : 'Valider le code'}
          </button>
          <button type="button" className="btn" onClick={() => setState({ kind: 'idle' })}>
            Changer d’adresse
          </button>
        </form>
        {state.kind === 'error' && <p className="error small">{state.message}</p>}
      </>
    )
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
