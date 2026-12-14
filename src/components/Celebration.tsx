// Confettis et bandeau de félicitations (déclenchés par celebrate()).
import { useEffect, useRef, useState } from 'react'
import { onCelebrate, type CelebrationEvent } from '../ui/celebrate'

const COLORS = ['#4a3bc7', '#8f82f5', '#e3b54a', '#f3d27a', '#1f9254', '#e85d8a', '#ffffff']

function confetti(canvas: HTMLCanvasElement, count: number) {
  const ctx = canvas.getContext('2d')!
  const dpr = window.devicePixelRatio || 1
  const W = (canvas.width = window.innerWidth * dpr)
  const H = (canvas.height = window.innerHeight * dpr)
  const parts = Array.from({ length: count }, () => {
    const fromLeft = Math.random() < 0.5
    return {
      x: fromLeft ? -10 * dpr : W + 10 * dpr,
      y: H * (0.55 + Math.random() * 0.3),
      vx: (fromLeft ? 1 : -1) * (6 + Math.random() * 9) * dpr,
      vy: -(11 + Math.random() * 10) * dpr,
      r: (4 + Math.random() * 5) * dpr,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: Math.random() < 0.25 ? 'note' : 'rect',
    }
  })
  const start = performance.now()
  let raf = 0
  const frame = (t: number) => {
    const el = (t - start) / 1000
    ctx.clearRect(0, 0, W, H)
    ctx.globalAlpha = Math.max(0, Math.min(1, 2.6 - el))
    for (const p of parts) {
      p.vy += 0.35 * dpr
      p.vx *= 0.99
      p.x += p.vx
      p.y += p.vy
      p.rot += p.vr
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.fillStyle = p.c
      if (p.shape === 'note') {
        ctx.font = `${p.r * 3}px serif`
        ctx.fillText('♪', 0, 0)
      } else ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r)
      ctx.restore()
    }
    if (el < 2.6) raf = requestAnimationFrame(frame)
    else ctx.clearRect(0, 0, W, H)
  }
  raf = requestAnimationFrame(frame)
  return () => cancelAnimationFrame(raf)
}

export function Celebration() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [msg, setMsg] = useState<CelebrationEvent | null>(null)
  useEffect(() => {
    let stop: (() => void) | undefined
    let hide = 0
    const off = onCelebrate((e) => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      stop?.()
      if (!reduce && canvasRef.current) stop = confetti(canvasRef.current, e.size === 'big' ? 160 : 70)
      if (e.message) {
        setMsg(e)
        clearTimeout(hide)
        hide = window.setTimeout(() => setMsg(null), 3200)
      }
    })
    return () => {
      off()
      stop?.()
      clearTimeout(hide)
    }
  }, [])
  return (
    <>
      <canvas ref={canvasRef} className="confetti" aria-hidden />
      {msg && (
        <div key={msg.id} className={`celebration ${msg.size}`} role="status" onClick={() => setMsg(null)}>
          <span className="celebration-emoji">{msg.emoji ?? '🎉'}</span>
          <strong>{msg.message}</strong>
        </div>
      )}
    </>
  )
}
