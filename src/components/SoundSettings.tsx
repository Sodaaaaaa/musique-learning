// Réglage « son de mes notes dans l'appli » : pour jouer au casque branché sur l'appareil.
import { useState } from 'react'
import { audioNow, loadPiano, outputLatencyMs, playNote, usePianoStatus } from '../music/audio'
import { updateSettings, useStore } from '../store'

export function SoundSettings() {
  const { settings } = useStore()
  const piano = usePianoStatus()
  const [latency, setLatency] = useState<number | null>(() => (settings.appSound ? outputLatencyMs() : null))

  const test = async () => {
    await loadPiano()
    const t = audioNow() + 0.05
    ;[60, 64, 67, 72].forEach((m, i) => playNote(m, 0.6, t + i * 0.2, 0.6))
    setLatency(outputLatencyMs())
  }
  const toggle = (on: boolean) => {
    updateSettings({ appSound: on })
    if (on) {
      void loadPiano()
      setLatency(outputLatencyMs())
    }
  }

  return (
    <div className="sound-settings">
      <label className="check big-check">
        <input type="checkbox" checked={settings.appSound} onChange={(e) => toggle(e.target.checked)} />
        <span>
          <strong>🎧 Jouer le son de mes notes dans l’appli</strong>
          <span className="muted small"> — à activer si tu mets un casque ou des écouteurs sur cet appareil. Baisse alors le volume du piano pour ne pas entendre deux fois.</span>
        </span>
      </label>
      {settings.appSound && (
        <div className="sound-status">
          {piano === 'loading' && <p className="small">⏳ Chargement du son de piano (≈ 2 Mo, une seule fois)…</p>}
          {piano === 'ready' && <p className="small">✅ Son de piano à queue prêt. Tes notes sont tenues tant que tu gardes la touche, et la pédale de sustain fonctionne.</p>}
          {piano === 'error' && <p className="small error">Impossible de charger le son de piano (connexion ?). Un son simplifié est utilisé en attendant.</p>}
          {latency !== null && (
            latency > 100 ? (
              <p className="banner warn small">
                ⚠️ Délai audio estimé : <strong>{latency} ms</strong>. C’est typique des <strong>écouteurs Bluetooth</strong> : tu entendras tes notes en retard, ce qui gêne pour jouer. Préfère des écouteurs filaires (ou USB‑C), ou laisse le son au piano.
              </p>
            ) : (
              <p className="small muted">Délai audio estimé : {latency} ms {latency <= 50 ? '— imperceptible 👍' : '— correct'}.</p>
            )
          )}
          <p className="small muted">Son de piano : Salamander Grand Piano, par Alexander Holm (licence CC BY 3.0).</p>
          <p className="small muted">Le son ne peut démarrer qu’après un premier clic ou une touche sur la page (règle des navigateurs).</p>
        </div>
      )}
      <button className="btn small" onClick={() => void test()}>🔊 Tester le son</button>
    </div>
  )
}
