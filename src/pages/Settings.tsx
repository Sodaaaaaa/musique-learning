import { getState, mutate, updateSettings, useStore, type State } from '../store'
import { useMidiStatus } from '../music/input'
import { AccountCard } from '../components/Account'
import { MidiUnsupported } from '../components/MidiHint'
import { SoundSettings } from '../components/SoundSettings'

export function SettingsPage() {
  const { settings } = useStore()
  const midi = useMidiStatus()

  const exportData = () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `progression-piano-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const importData = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const data = JSON.parse(await f.text()) as State
      if (data.version !== 1) throw new Error('format inconnu')
      if (confirm('Remplacer ta progression actuelle par celle du fichier ?')) mutate((s) => Object.assign(s, data))
    } catch (ex) {
      alert(`Fichier invalide : ${ex}`)
    }
  }

  return (
    <div className="page">
      <h1>Réglages</h1>
      <section className="card">
        <h2>Apparence</h2>
        <div className="theme-picker" role="radiogroup" aria-label="Thème">
          {([['auto', '🌗', 'Automatique', 'Comme ton téléphone'], ['light', '☀️', 'Clair', 'Papier ivoire'], ['dark', '🌙', 'Sombre', 'Piano noir, pour le soir']] as const).map(([v, e, label, sub]) => (
            <button key={v} role="radio" aria-checked={(settings.theme ?? 'auto') === v} className={`theme-opt theme-${v} ${(settings.theme ?? 'auto') === v ? 'on' : ''}`} onClick={() => updateSettings({ theme: v })}>
              <span className="theme-swatch" aria-hidden><span /><span /><span /></span>
              <strong>{e} {label}</strong>
              <span className="small muted">{sub}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card form">
        <h2>Jeu</h2>
        <label>
          Objectif : sessions par semaine
          <input type="number" min={1} max={14} value={settings.weeklyGoal} onChange={(e) => updateSettings({ weeklyGoal: Math.max(1, Number(e.target.value)) })} />
        </label>
        <label>
          Noms des notes
          <select value={settings.notation} onChange={(e) => updateSettings({ notation: e.target.value as 'fr' | 'en' })}>
            <option value="fr">Do Ré Mi</option>
            <option value="en">C D E</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={settings.keyboardLabels} onChange={(e) => updateSettings({ keyboardLabels: e.target.checked })} />
          Afficher le nom des notes sur le clavier à l’écran
        </label>
        <label className="check">
          <input type="checkbox" checked={settings.screenPiano === 'always'} onChange={(e) => updateSettings({ screenPiano: e.target.checked ? 'always' : 'auto' })} />
          Toujours afficher le clavier à l’écran (sinon, avec un piano MIDI branché, il n’apparaît que pour t’aider)
        </label>
        <p className="muted small">🎹 <strong>Télécommande au piano</strong> : les 4 touches tout à gauche du clavier. <kbd>La</kbd> ↩ Retour / Recommencer / Arrêter · <kbd>La♯</kbd> 🔊 Écouter · <kbd>Si</kbd> ✓ Suivant / Jouer / Continuer (comme la <strong>pédale</strong>) · <kbd>Do</kbd> ⏭ Passer. Un aide-mémoire s’affiche en bas de l’écran. Sur ordinateur : <kbd>Entrée</kbd> et <kbd>Échap</kbd>.</p>
      </section>

      <section className="card">
        <h2>Piano MIDI</h2>
        {!midi.supported ? <MidiUnsupported className="banner warn" /> : midi.devices.length ? <p>Connecté : {midi.devices.join(', ')}</p> : <p className="muted">Aucun appareil détecté. Branche le piano puis attends quelques secondes.</p>}
        {midi.error && <p className="error">{midi.error}</p>}
        <SoundSettings />
        <p className="muted small">
          Sans piano : clique sur le clavier à l’écran, ou utilise le clavier de l’ordinateur — rangée du milieu <kbd>Q</kbd> <kbd>S</kbd> <kbd>D</kbd> <kbd>F</kbd> <kbd>G</kbd> <kbd>H</kbd> <kbd>J</kbd> <kbd>K</kbd> = Do Ré Mi Fa Sol La Si Do (AZERTY), touches noires sur la rangée du dessus, <kbd>←</kbd> <kbd>→</kbd> pour changer d’octave.
        </p>
      </section>

      <AccountCard />

      <section className="card">
        <h2>Sauvegarde</h2>
        <p className="muted small">Ta progression est enregistrée dans ce navigateur. Exporte-la pour la garder ou la transférer sur un autre ordinateur.</p>
        <div className="actions">
          <button className="btn" onClick={exportData}>⬇ Exporter ma progression</button>
          <label className="btn">
            ⬆ Importer
            <input type="file" accept=".json" hidden onChange={importData} />
          </label>
        </div>
      </section>
    </div>
  )
}
