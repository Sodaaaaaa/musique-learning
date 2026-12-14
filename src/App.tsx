import { useEffect } from 'react'
import { initComputerKeyboard, initMidi, setMidiThroughApp, useMidiStatus, usePedal } from './music/input'
import { loadPiano, unlockAudioOnGesture } from './music/audio'
import { useStore } from './store'
import { useRoute } from './router'
import { initAuth } from './cloud/auth'
import { AccountButton } from './components/Account'
import { SessionEndModal, SessionTimer } from './components/Session'
import { Dashboard } from './pages/Dashboard'
import { LessonPage, PathPage, PlacementPage } from './pages/Path'
import { PracticePage } from './pages/Practice'
import { LibraryPage, PiecePage } from './pages/Library'
import { ProgressPage } from './pages/Progress'
import { SettingsPage } from './pages/Settings'
import { SessionPage } from './pages/SessionPage'
import { BadgeToast } from './components/BadgeToast'

// [chemin, icône, libellé, libellé court (barre du bas sur téléphone)]
const NAV = [
  ['', '🏠', 'Accueil', 'Accueil'],
  ['parcours', '🗺️', 'Parcours', 'Parcours'],
  ['entrainement', '🎯', 'Entraînement', 'Exercices'],
  ['bibliotheque', '📚', 'Bibliothèque', 'Morceaux'],
  ['progres', '📈', 'Progrès', 'Progrès'],
  ['reglages', '⚙️', 'Réglages', 'Réglages'],
] as const

export default function App() {
  const route = useRoute()
  const midi = useMidiStatus()
  const pedal = usePedal()
  const appSound = useStore().settings.appSound
  useEffect(() => {
    setMidiThroughApp(appSound)
    if (appSound) void loadPiano()
  }, [appSound])
  useEffect(() => {
    void initMidi()
    initComputerKeyboard()
    unlockAudioOnGesture()
    initAuth()
  }, [])

  const [page, arg] = route
  const active = page === 'lecon' || page === 'test' ? 'parcours' : page === 'morceau' ? 'bibliotheque' : page === 'seance' ? '' : (page ?? '')

  let content
  switch (page) {
    case 'parcours': content = <PathPage />; break
    case 'lecon': content = <LessonPage key={arg} id={arg} />; break
    case 'test': content = <PlacementPage key={arg} unitId={arg} />; break
    case 'entrainement': content = <PracticePage key={arg ?? ''} sub={arg} />; break
    case 'bibliotheque': content = <LibraryPage />; break
    case 'morceau': content = <PiecePage key={arg} id={arg} />; break
    case 'progres': content = <ProgressPage />; break
    case 'reglages': content = <SettingsPage />; break
    case 'seance': content = <SessionPage />; break
    default: content = <Dashboard />
  }

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">🎹<span className="brand-name"> Partition</span></a>
        <nav className="mainnav">
          {NAV.map(([path, icon, label, short]) => (
            <a key={path} href={`#/${path}`} className={active === path ? 'active' : ''} aria-label={label}>
              <span className="nav-icon" aria-hidden>{icon}</span>
              <span className="nav-long">{label}</span>
              <span className="nav-short" aria-hidden>{short}</span>
            </a>
          ))}
        </nav>
        <div className="topbar-right">
          <SessionTimer />
          <AccountButton />
          {pedal && <span className="pedal-pill" title="Pédale de résonance enfoncée">🦶</span>}
          <span className={midi.devices.length ? 'midi-dot on' : 'midi-dot'} title={midi.devices.length ? `MIDI : ${midi.devices.join(', ')}` : 'Aucun piano MIDI détecté'} />
        </div>
      </header>
      <main>{content}</main>
      <SessionEndModal />
      <BadgeToast />
    </>
  )
}
