// Message affiché quand le navigateur ne gère pas le Web MIDI.
import { isIOS } from '../music/input'

export const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

export function MidiUnsupported({ className = 'banner warn' }: { className?: string }) {
  if (isIOS) {
    return (
      <div className={className}>
        <strong>📱 Sur iPhone, Safari et Brave ne savent pas lire un piano MIDI</strong> (limite imposée par Apple à tous les navigateurs iOS).
        <br />
        Pour brancher ton piano au téléphone : installe l’app gratuite <strong>« Web MIDI Browser »</strong> sur l’App Store, puis ouvre ce site dedans (tu te reconnectes une fois et ta progression suit).
        <br />
        <span className="small">En attendant, tu peux tout faire en touchant le clavier à l’écran.</span>
      </div>
    )
  }
  return (
    <p className={className}>
      Ce navigateur ne gère pas le MIDI. Utilise Chrome ou Edge (ordinateur ou Android) pour brancher ton piano.
      {isTouch && ' En attendant, touche le clavier à l’écran.'}
    </p>
  )
}
