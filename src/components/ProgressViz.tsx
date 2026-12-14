// Visualisations de la page Progrès : calendrier de pratique et profil de compétences.
import { ALL_LESSONS, CURRICULUM } from '../data/curriculum'
import { masteryLevel } from '../data/mastery'
import { sightLevelFor } from '../music/sightreading'
import type { State } from '../store'

const DAY = 86_400_000
const key = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

/** Calendrier façon « contributions » : une case par jour, plus foncée quand on a joué longtemps. */
export function PracticeCalendar({ s, weeks = 20 }: { s: State; weeks?: number }) {
  const minutes = new Map<string, number>()
  for (const x of s.sessions) minutes.set(key(x.start), (minutes.get(key(x.start)) ?? 0) + (x.end - x.start) / 60_000)
  const played = new Set(s.practiceDays ?? [])
  const frozen = new Set(s.frozenDays ?? [])
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  const monday = today.getTime() - ((today.getDay() + 6) % 7) * DAY
  const start = monday - (weeks - 1) * 7 * DAY
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => start + (w * 7 + d) * DAY))
  const total = [...played].filter((d) => d >= key(start)).length
  const level = (t: number) => {
    const k = key(t)
    const m = minutes.get(k) ?? 0
    if (m >= 30) return 4
    if (m >= 15) return 3
    if (m >= 5) return 2
    return played.has(k) ? 1 : 0
  }
  return (
    <div className="calendar">
      <div className="cal-months" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 18px))` }}>
        {cols.map((c, i) => {
          const d = new Date(c[0])
          const show = i === 0 || new Date(cols[i - 1][0]).getMonth() !== d.getMonth()
          return <span key={i}>{show ? MONTHS[d.getMonth()] : ''}</span>
        })}
      </div>
      <div className="cal-grid" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 18px))` }}>
        {cols.map((c, i) => (
          <div key={i} className="cal-col">
            {c.map((t) => {
              const k = key(t)
              const future = t > today.getTime()
              return (
                <span
                  key={k}
                  className={`cal-cell l${future ? 'x' : level(t)} ${frozen.has(k) ? 'frozen' : ''} ${k === key(today.getTime()) ? 'today' : ''}`}
                  title={future ? '' : `${new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} : ${frozen.has(k) ? 'sauvé par un joker 🧊' : minutes.get(k) ? `${Math.round(minutes.get(k)!)} min` : played.has(k) ? 'joué' : 'repos'}`}
                />
              )
            })}
          </div>
        ))}
      </div>
      <p className="small muted cal-legend">
        {total} jour{total > 1 ? 's' : ''} de piano sur les {weeks} dernières semaines
        <span className="cal-scale">moins <i className="cal-cell l0" /><i className="cal-cell l1" /><i className="cal-cell l2" /><i className="cal-cell l3" /><i className="cal-cell l4" /> plus</span>
      </p>
    </div>
  )
}

// ---------- Profil de compétences ----------
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const lessonsWith = (pred: (l: (typeof ALL_LESSONS)[number]) => boolean) => ALL_LESSONS.filter(pred)
const frac = (s: State, list: { id: string }[]) => (list.length ? list.filter((l) => (s.lessons[l.id]?.stars ?? 0) >= 1).length / list.length : 0)
const kind = (s: State, k: string) => s.stats?.exercisesByKind?.[k] ?? 0

export function skills(s: State): { name: string; value: number; hint: string }[] {
  const stats = Object.values(s.noteStats)
  const seen = stats.reduce((a, x) => a + x.seen, 0)
  const correct = stats.reduce((a, x) => a + x.correct, 0)
  const fast = stats.filter((x) => x.avgMs > 0)
  const avgMs = fast.length ? fast.reduce((a, x) => a + x.avgMs, 0) / fast.length : 4000
  const coverage = clamp(stats.filter((x) => x.seen >= 5).length / 25)
  const reading = seen ? 0.4 * coverage + 0.35 * (correct / seen) + 0.25 * clamp((3200 - avgMs) / 2200) : 0
  const techUnits = new Set(['u-technique', 'u-pedale', 'u-doubles', 'u-accompagner-2'])
  const tech = CURRICULUM.filter((u) => techUnits.has(u.id)).flatMap((u) => u.lessons)
  const done = (id: string) => (s.lessons[id]?.stars ?? 0) >= 1
  const rep = Object.values(s.mastery ?? {}).reduce((a, m) => a + masteryLevel(m), 0)
  return [
    { name: 'Lecture', value: reading, hint: 'Notes connues, justesse et vitesse de lecture' },
    { name: 'Rythme', value: 0.6 * frac(s, lessonsWith((l) => l.exercises.some((e) => e.kind === 'rhythm'))) + 0.4 * clamp(kind(s, 'rhythm') / 20), hint: 'Leçons et exercices de rythme' },
    { name: 'Déchiffrage', value: 0.7 * (sightLevelFor(done) / 10) + 0.3 * clamp(kind(s, 'sight') / 30), hint: 'Niveau de déchiffrage atteint' },
    { name: 'Oreille', value: 0.5 * frac(s, lessonsWith((l) => l.exercises.some((e) => e.kind === 'ear'))) + 0.5 * clamp(kind(s, 'ear') / 15), hint: 'Exercices d’oreille' },
    { name: 'Technique', value: frac(s, tech), hint: 'Gammes, arpèges, pédale, accompagnements' },
    { name: 'Répertoire', value: clamp(rep / 90), hint: 'Paliers de maîtrise de tes morceaux' },
  ]
}

export function SkillRadar({ s }: { s: State }) {
  const data = skills(s)
  const R = 92
  const C = 130
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / data.length
    return [C + Math.cos(a) * R * v, C + Math.sin(a) * R * v]
  }
  const poly = (v: (i: number) => number) => data.map((_, i) => pt(i, v(i)).map((n) => n.toFixed(1)).join(',')).join(' ')
  return (
    <div className="radar-wrap">
      <svg className="radar" viewBox="0 0 260 260" role="img" aria-label="Profil de compétences">
        {[0.25, 0.5, 0.75, 1].map((r) => <polygon key={r} points={poly(() => r)} className="radar-ring" />)}
        {data.map((_, i) => {
          const [x, y] = pt(i, 1)
          return <line key={i} x1={C} y1={C} x2={x} y2={y} className="radar-ring" />
        })}
        <polygon points={poly((i) => Math.max(0.04, data[i].value))} className="radar-area" />
        {data.map((d, i) => {
          const [x, y] = pt(i, 1.2)
          return (
            <text key={d.name} x={x} y={y} textAnchor={Math.abs(x - C) < 5 ? 'middle' : x > C ? 'start' : 'end'} dominantBaseline="middle" className="radar-label">
              {d.name}
            </text>
          )
        })}
      </svg>
      <ul className="skill-list">
        {data.map((d) => (
          <li key={d.name} title={d.hint}>
            <span>{d.name}</span>
            <span className="bar small-bar"><span style={{ width: `${Math.round(d.value * 100)}%` }} /></span>
            <span className="muted small">{Math.round(d.value * 100)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
