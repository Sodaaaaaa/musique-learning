// Carte du rythme après un passage en tempo : chaque note jouée, en avance ou en retard sur le clic.
export interface Hit {
  /** Position dans le morceau (en rondes depuis le début du passage). */
  x: number
  /** Décalage en secondes (+ = en retard). */
  d: number
}

export function TimingChart({ hits, windowSec }: { hits: Hit[]; windowSec: number }) {
  if (hits.length < 4) return null
  const W = 600
  const H = 120
  const maxX = Math.max(...hits.map((h) => h.x)) || 1
  const lim = Math.max(windowSec, 0.12)
  const x = (v: number) => 30 + (v / maxX) * (W - 40)
  const y = (d: number) => H / 2 + (Math.max(-lim, Math.min(lim, d)) / lim) * (H / 2 - 10)
  const ok = hits.filter((h) => Math.abs(h.d) <= 0.06).length
  const early = hits.filter((h) => h.d < -0.06).length
  const late = hits.filter((h) => h.d > 0.06).length
  const band = y(0.06) - y(0)
  return (
    <div className="timing-chart">
      <div className="timing-legend small">
        <span><i className="dot ok" /> pile dans le temps <strong>{ok}</strong></span>
        <span><i className="dot early" /> en avance <strong>{early}</strong></span>
        <span><i className="dot late" /> en retard <strong>{late}</strong></span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Carte du rythme : décalage de chaque note par rapport au métronome">
        <rect x="30" y={H / 2 - band} width={W - 40} height={band * 2} className="tc-band" />
        <line x1="30" x2={W - 10} y1={H / 2} y2={H / 2} className="tc-axis" />
        <text x="2" y="14" className="tc-label">tôt</text>
        <text x="2" y={H - 4} className="tc-label">tard</text>
        {hits.map((h, i) => (
          <circle key={i} cx={x(h.x)} cy={y(h.d)} r="4" className={Math.abs(h.d) <= 0.06 ? 'ok' : h.d < 0 ? 'early' : 'late'}>
            <title>{`${Math.round(Math.abs(h.d) * 1000)} ms ${h.d < 0 ? 'en avance' : 'en retard'}`}</title>
          </circle>
        ))}
      </svg>
    </div>
  )
}
