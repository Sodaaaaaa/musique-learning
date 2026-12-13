// Carte « conseil » (posture, bras, mains, méthode, détente).
import { TIP_CATEGORY_LABEL, type Tip } from '../data/tips'
import { Rich } from './Rich'

export function TipCard({ tip, compact }: { tip: Tip; compact?: boolean }) {
  return (
    <div className={`tip-card ${compact ? 'compact' : ''}`}>
      <span className="tip-emoji" aria-hidden>{tip.emoji}</span>
      <div>
        <span className="tip-cat">{TIP_CATEGORY_LABEL[tip.cat]}</span>
        <h3>{tip.title}</h3>
        <p>{tip.text}</p>
        {tip.tryIt && <p className="tip-try">👉 <Rich text={tip.tryIt} inline /></p>}
      </div>
    </div>
  )
}
