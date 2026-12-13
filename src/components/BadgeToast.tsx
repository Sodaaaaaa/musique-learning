// Notification « nouvel autocollant ».
import { useEffect } from 'react'
import { badgeById } from '../data/badges'
import { dismissBadge, useNewBadges } from '../store'

export function BadgeToast() {
  const queue = useNewBadges()
  const id = queue[0]
  useEffect(() => {
    if (!id) return
    const t = window.setTimeout(() => dismissBadge(id), 5000)
    return () => window.clearTimeout(t)
  }, [id])
  const b = id ? badgeById(id) : undefined
  if (!b) return null
  return (
    <div className="badge-toast" role="status" onClick={() => dismissBadge(b.id)}>
      <span className="badge-toast-emoji">{b.emoji}</span>
      <div>
        <span className="muted small">Nouvel autocollant !</span>
        <strong>{b.title}</strong>
      </div>
    </div>
  )
}
