import { useEffect } from 'react'
import { initComputerKeyboard, initMidi, useMidiStatus } from './music/input'
import { useRoute } from './router'
import { initAuth } from './cloud/auth'
import { AccountButton } from './components/Account'
import { SessionEndModal, SessionTimer } from './components/Session'
import { Dashboard } from './pages/Dashboard'
import { LessonPage, PathPage } from './pages/Path'
import { PracticePage } from './pages/Practice'
import { LibraryPage, PiecePage } from './pages/Library'
import { ProgressPage } from './pages/Progress'
import { SettingsPage } from './pages/Settings'

const NAV = [
  ['', 'Accueil'],
  ['parcours', 'Parcours'],
  ['entrainement', 'Entraînement'],
  ['bibliotheque', 'Bibliothèque'],
  ['progres', 'Progrès'],
  ['reglages', 'Réglages'],
] as const

export default function App() {
  const route = useRoute()
  const midi = useMidiStatus()
  useEffect(() => {
    void initMidi()
    initComputerKeyboard()
    initAuth()
  }, [])

  const [page, arg] = route
  const active = page === 'lecon' ? 'parcours' : page === 'morceau' ? 'bibliotheque' : (page ?? '')

  let content
  switch (page) {
    case 'parcours': content = <PathPage />; break
    case 'lecon': content = <LessonPage key={arg} id={arg} />; break
    case 'entrainement': content = <PracticePage key={arg ?? ''} sub={arg} />; break
    case 'bibliotheque': content = <LibraryPage />; break
    case 'morceau': content = <PiecePage key={arg} id={arg} />; break
    case 'progres': content = <ProgressPage />; break
    case 'reglages': content = <SettingsPage />; break
    default: content = <Dashboard />
  }

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">🎹 Partition</a>
        <nav>
          {NAV.map(([path, label]) => (
            <a key={path} href={`#/${path}`} className={active === path ? 'active' : ''}>{label}</a>
          ))}
        </nav>
        <div className="topbar-right">
          <SessionTimer />
          <AccountButton />
          <span className={midi.devices.length ? 'midi-dot on' : 'midi-dot'} title={midi.devices.length ? `MIDI : ${midi.devices.join(', ')}` : 'Aucun piano MIDI détecté'} />
        </div>
      </header>
      <main>{content}</main>
      <SessionEndModal />
    </>
  )
}
