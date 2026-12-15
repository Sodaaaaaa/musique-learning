// Bouton de compte (en-tête) et carte « Compte & synchro » (réglages).
import { useState } from 'react'
import { setPassword, signInWithEmail, signInWithGitHub, signInWithPassword, signOut, signUpWithPassword, useAuth, verifyEmailCode } from '../cloud/auth'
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
          <p className="muted small">Connecte-toi pour retrouver ta progression et tes partitions importées sur tous tes appareils.</p>
          <PasswordLogin />
          <details className="login-more">
            <summary>Sans mot de passe : recevoir un lien par e-mail</summary>
            <EmailLogin />
          </details>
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
          <ChangePassword />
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

function PasswordLogin() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [state, setState] = useState<{ kind: 'idle' | 'busy' | 'confirm' } | { kind: 'error'; message: string }>({ kind: 'idle' })
  const run = (fn: typeof signInWithPassword | typeof signUpWithPassword) => async () => {
    setState({ kind: 'busy' })
    const err = await fn(email.trim(), pw)
    setState(err === 'confirm' ? { kind: 'confirm' } : err ? { kind: 'error', message: err } : { kind: 'idle' })
  }
  if (state.kind === 'confirm')
    return <p>📬 Compte créé ! Clique sur le lien envoyé à <strong>{email}</strong> pour confirmer ton adresse, puis connecte-toi ici avec ton mot de passe.</p>
  return (
    <form
      className="login-form"
      onSubmit={(e) => {
        e.preventDefault()
        void run(signInWithPassword)()
      }}
    >
      <input type="email" required autoComplete="email" placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" required minLength={6} autoComplete="current-password" placeholder="Mot de passe" value={pw} onChange={(e) => setPw(e.target.value)} />
      <div className="actions">
        <button className="btn primary" disabled={state.kind === 'busy'}>{state.kind === 'busy' ? 'Connexion…' : 'Se connecter'}</button>
        <button type="button" className="btn" disabled={state.kind === 'busy' || !email.includes('@') || pw.length < 6} onClick={() => void run(signUpWithPassword)()}>
          Créer un compte
        </button>
      </div>
      {state.kind === 'error' && <p className="error small">{state.message}</p>}
      <p className="muted small">Déjà un compte créé avec un lien e-mail ? Connecte-toi une dernière fois par lien (ci-dessous), puis choisis ton mot de passe ici, dans Réglages.</p>
    </form>
  )
}

function ChangePassword() {
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [state, setState] = useState<{ kind: 'idle' | 'busy' | 'done' } | { kind: 'error'; message: string }>({ kind: 'idle' })
  if (!open)
    return (
      <p>
        <button className="btn small" onClick={() => setOpen(true)}>🔑 Choisir / changer mon mot de passe</button>
        {state.kind === 'done' && <span className="small"> ✅ Mot de passe enregistré : tu peux te connecter avec ton e-mail et ce mot de passe.</span>}
      </p>
    )
  return (
    <form
      className="actions"
      onSubmit={async (e) => {
        e.preventDefault()
        setState({ kind: 'busy' })
        const err = await setPassword(pw)
        if (err) setState({ kind: 'error', message: err })
        else {
          setState({ kind: 'done' })
          setPw('')
          setOpen(false)
        }
      }}
    >
      <input type="password" required minLength={6} autoComplete="new-password" placeholder="Nouveau mot de passe (6 caractères min.)" value={pw} onChange={(e) => setPw(e.target.value)} />
      <button className="btn primary" disabled={state.kind === 'busy' || pw.length < 6}>{state.kind === 'busy' ? 'Enregistrement…' : 'Enregistrer'}</button>
      <button type="button" className="btn" onClick={() => setOpen(false)}>Annuler</button>
      {state.kind === 'error' && <span className="error small">{state.message}</span>}
    </form>
  )
}
