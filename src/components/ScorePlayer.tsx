// Lecteur de partition interactif : affiche un MusicXML avec OpenSheetMusicDisplay,
// suit le jeu au piano en mode "attente" ou "tempo", et peut jouer le morceau pour l'écouter.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { OpenSheetMusicDisplay } from 'opensheetmusicdisplay'
import { audioNow, click, drumBeat, playNote, successSound } from '../music/audio'
import { isPedalDown, onPedal, pedalDetected, usePedal, type PedalEvent } from '../music/input'
import { useMidiStatus, useNoteInput } from '../music/input'
import { extractPedalMarks } from '../music/musicxml'
import { midiLabel } from '../music/notes'
import { getState, recordNote, recordPieceRun, recordPieceRunPedal, starsFor, updateSettings, useStore } from '../store'
import { Piano, type KeyMark } from './Piano'
import { Stars } from './Stars'
import { TimingChart, type Hit } from './TimingChart'
import { celebrate } from '../ui/celebrate'
import { usePedalNavBlock } from '../ui/pianoNav'
import { JUDGES, JUDGE_LABEL, emptyCounts, fmtScore, judgeTiming, scoreCard, type Judge, type ScoreCard } from '../music/scoring'

export type Hands = 'both' | 'right' | 'left'
export type PlayMode = 'wait' | 'tempo'
export interface PlayResult {
  accuracy: number
  correct: number
  wrong: number
  missed: number
  mode: PlayMode
  /** Mains réellement jouées (« both » sur un morceau à une main = cette main). */
  hands: Hands
  tempoPct: number
  /** Joué sur partition « imprimée » (sans curseur, sans aide). */
  printed: boolean
  /** Mesures jouées si ce n'était qu'un passage. */
  section?: [number, number]
  /** Fautes par mesure (comptée à partir de 1). */
  errByMeasure: Record<number, number>
  timingMs: number | null
  sec: number
  /** Score façon osu!mania (sur 1 000 000), jugements, combo, rang. */
  card: ScoreCard
  /** Record personnel battu (null : pas de morceau suivi). */
  record: { prev: number | null; beaten: boolean } | null
}

interface StepNote {
  midi: number
  staffIdx: number
  el: SVGGElement | null
  finger?: string
}
interface RecNote {
  midi: number
  t: number
  vel: number
  dur?: number
}
interface Step {
  measure: number
  time: number // en rondes depuis le début
  notes: StepNote[]
}

interface Props {
  xml: string
  tempo?: number
  initialMode?: PlayMode
  initialHands?: Hands
  initialTempoPct?: number
  lockMode?: boolean
  /** Exercice de rythme : n'importe quelle touche compte, seul le moment de l'appui est jugé. */
  rhythmOnly?: boolean
  /** Ne jouer qu'un passage : mesures [de, à], comptées à partir de 1. */
  section?: [number, number]
  /** Identifiant du morceau : chaque passage est alors enregistré dans son suivi de maîtrise. */
  pieceId?: string
  /** Démarrer en mode « partition imprimée » : pas de curseur, pas de défilement, pas d'aide, en tempo. */
  printed?: boolean
  /** Score façon osu!mania (sur 1 000 000, records) : seulement pour un vrai morceau joué en entier,
   *  pas dans les leçons ni les exercices, où il distrairait. */
  scored?: boolean
  onFinish?: (r: PlayResult) => void
}

type Status = 'loading' | 'idle' | 'countin' | 'playing' | 'listening' | 'done' | 'error'

const GOOD = '#16a34a'
const BAD = '#dc2626'
const LATE = '#e9a21f'

function colorEl(el: SVGGElement | null, color: string) {
  if (!el) return
  el.querySelectorAll<SVGElement>('path').forEach((p) => {
    p.style.fill = color
    p.style.stroke = color
  })
}

export function ScorePlayer({ xml, tempo, initialMode = 'wait', initialHands = 'both', initialTempoPct = 100, lockMode, rhythmOnly, section, pieceId, printed: initialPrinted = false, scored = false, onFinish }: Props) {
  const { settings } = useStore()
  const scoreRef = useRef<HTMLDivElement>(null)
  const osmdRef = useRef<OpenSheetMusicDisplay | null>(null)
  const stepsRef = useRef<Step[]>([])
  const cursorIdx = useRef(0)

  const [status, setStatus] = useState<Status>('loading')
  const [error, setError] = useState('')
  const [printed, setPrinted] = useState(initialPrinted && !rhythmOnly)
  const [mode, setMode] = useState<PlayMode>(initialPrinted ? 'tempo' : initialMode)
  const [hands, setHands] = useState<Hands>(initialHands)
  const [tempoPct, setTempoPct] = useState(initialTempoPct)
  const [metronome, setMetronome] = useState(true)
  // Batterie : accompagnement rythmique en mode tempo (réglage mémorisé).
  const drums = !!settings.drums && !rhythmOnly
  const drumsRef = useRef(drums)
  drumsRef.current = drums
  const [autoOther, setAutoOther] = useState(true)
  const [showNames, setShowNames] = useState(!rhythmOnly)
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [pianoOpen, setPianoOpen] = useState<boolean | null>(null)
  const hasMidi = useMidiStatus().devices.length > 0
  const [showHints, setShowHints] = useState(true)
  const [fingerings, setFingerings] = useState(true)
  const [loopOn, setLoopOn] = useState(false)
  const [loopFrom, setLoopFrom] = useState(1)
  const [loopTo, setLoopTo] = useState(2)
  const [measureCount, setMeasureCount] = useState(1)
  const [baseTempo, setBaseTempo] = useState(tempo ?? 80)
  const [range, setRange] = useState<[number, number]>([48, 84])
  const [, setTick] = useState(0)
  const [marks, setMarks] = useState<Record<number, KeyMark>>({})
  const [result, setResult] = useState<PlayResult | null>(null)
  const [fingerMarks, setFingerMarks] = useState<Record<number, string>>({})
  const [ramp, setRamp] = useState(false)
  const [feedback, setFeedback] = useState<{ weak: number[]; timingMs: number | null; rampMsg?: string } | null>(null)
  const [recording, setRecording] = useState<RecNote[]>([])
  const [timingLog, setTimingLog] = useState<Hit[]>([])
  const [judge, setJudge] = useState<{ j: Judge; id: number } | null>(null)
  const [pedalFb, setPedalFb] = useState<{ ok: number; total: number; misses: number[]; detected: boolean } | null>(null)
  const pedalDown = usePedal()
  // Indications de pédale de la partition (morceaux du parcours ou partitions importées).
  const pedalMarks = useMemo(() => extractPedalMarks(xml), [xml])

  // État du moteur, hors rendu React.
  const run = useRef({
    status: 'idle' as Status,
    i: 0,
    pending: new Set<number>(),
    correct: 0,
    wrong: 0,
    missed: 0,
    total: 0,
    start: 0,
    end: 0,
    t0: 0,
    secPerWhole: 3,
    beatSec: 0.75,
    beats: 4,
    beatType: 4,
    nextClick: 0,
    clickCount: 0,
    autoIdx: 0,
    missIdx: 0,
    hit: new Map<number, Set<number>>(),
    raf: 0,
    timer: 0,
    listen: false,
    errByMeasure: new Map<number, number>(),
    deltas: [] as number[],
    rec: [] as RecNote[],
    recT0: 0,
    pedalEv: [] as PedalEvent[],
    pedalInit: false,
    enterT: new Map<number, number>(),
    validT: new Map<number, number>(),
    startedAt: 0,
    hitLog: [] as Hit[],
    counts: emptyCounts(),
    combo: 0,
    maxCombo: 0,
    stepWrong: new Set<number>(),
  })
  const cfg = useRef({ mode, hands, tempoPct, metronome, autoOther, loopOn, loopFrom, loopTo, baseTempo, printed })
  cfg.current = { mode, hands, tempoPct, metronome, autoOther, loopOn, loopFrom, loopTo, baseTempo, printed }
  // Partition imprimée : les couleurs juste/faux ne sont montrées qu'à la fin.
  const deferred = useRef<[SVGGElement | null, string][]>([])
  const paint = (el: SVGGElement | null, color: string) => {
    if (cfg.current.printed && run.current.status !== 'done') deferred.current.push([el, color])
    else colorEl(el, color)
  }

  const setRunStatus = (s: Status) => {
    run.current.status = s
    setStatus(s)
  }

  const isUser = (n: StepNote) => {
    const h = cfg.current.hands
    return h === 'both' || (h === 'right' ? n.staffIdx === 0 : n.staffIdx === 1)
  }

  // ---------- Rendu de la partition ----------
  const computeSteps = useCallback(() => {
    const osmd = osmdRef.current!
    const c = osmd.cursor
    if (!c) return
    c.show()
    c.reset()
    const steps: Step[] = []
    let lo = 127
    let hi = 0
    while (!c.Iterator.EndReached) {
      const notes: StepNote[] = []
      for (const g of c.GNotesUnderCursor()) {
        const n = g.sourceNote
        if (!n || n.isRest() || n.IsGraceNote) continue
        if (n.NoteTie && n.NoteTie.StartNote !== n) continue // note liée : déjà jouée
        const staff = n.ParentStaff
        const midi = n.halfTone + 12
        lo = Math.min(lo, midi)
        hi = Math.max(hi, midi)
        let el: SVGGElement | null = null
        try {
          el = (g as unknown as { getSVGGElement(): SVGGElement }).getSVGGElement()
        } catch {
          el = null
        }
        notes.push({ midi, staffIdx: staff.ParentInstrument.Staves.indexOf(staff), el, finger: n.Fingering?.value || undefined })
      }
      steps.push({ measure: c.Iterator.CurrentMeasureIndex, time: c.Iterator.CurrentEnrolledTimestamp.RealValue, notes })
      c.next()
    }
    c.reset()
    cursorIdx.current = 0
    stepsRef.current = steps
    const measures = osmd.Sheet.SourceMeasures.length
    setMeasureCount(measures)
    setLoopTo((t) => Math.min(Math.max(t, 2), measures))
    if (hi > 0) setRange([Math.min(48, Math.floor(lo / 12) * 12), Math.max(83, Math.ceil((hi + 1) / 12) * 12 - 1)])
    addNoteNames()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const addNoteNames = () => {
    const svgRoot = scoreRef.current
    if (!svgRoot) return
    svgRoot.querySelectorAll('.note-name').forEach((e) => e.remove())
    const byEl = new Map<SVGGElement, number[]>()
    for (const s of stepsRef.current) for (const n of s.notes) if (n.el) byEl.set(n.el, [...(byEl.get(n.el) ?? []), n.midi])
    byEl.forEach((midis, el) => {
      const svg = el.ownerSVGElement
      if (!svg) return
      const heads = [...el.querySelectorAll<SVGGraphicsElement>('.vf-notehead')].map((h) => h.getBBox()).sort((a, b) => b.y - a.y)
      const sorted = [...new Set(midis)].sort((a, b) => a - b)
      sorted.forEach((midi, k) => {
        const box = heads[k] ?? heads[heads.length - 1] ?? el.getBBox()
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text')
        t.classList.add('note-name')
        const chord = sorted.length > 1
        t.setAttribute('x', String(chord ? box.x + box.width + 2 : box.x + box.width / 2))
        t.setAttribute('y', String(chord ? box.y + box.height / 2 + 3 : box.y + box.height + 10))
        t.setAttribute('text-anchor', chord ? 'start' : 'middle')
        t.textContent = midiLabel(midi, settings.notation)
        svg.appendChild(t)
      })
    })
  }

  const render = useCallback(() => {
    const osmd = osmdRef.current
    if (!osmd) return
    // Sur téléphone, on réduit la gravure pour garder plusieurs mesures par ligne.
    const w = scoreRef.current?.clientWidth ?? 1000
    osmd.zoom = w < 480 ? 0.65 : w < 760 ? 0.8 : 1
    osmd.render()
    computeSteps()
  }, [computeSteps])

  // Rotation du téléphone / redimensionnement : on regrave la partition (hors lecture).
  useEffect(() => {
    const el = scoreRef.current
    if (!el) return
    let lastW = el.clientWidth
    let t = 0
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth
      if (Math.abs(w - lastW) < 40) return
      lastW = w
      clearTimeout(t)
      t = window.setTimeout(() => {
        const st = run.current.status
        if (st === 'idle' || st === 'done') render()
      }, 250)
    })
    ro.observe(el)
    return () => { ro.disconnect(); clearTimeout(t) }
  }, [render])

  useEffect(() => {
    let cancelled = false
    const el = scoreRef.current!
    setRunStatus('loading')
    setResult(null)
    if (!osmdRef.current) {
      osmdRef.current = new OpenSheetMusicDisplay(el, {
        autoResize: false,
        backend: 'svg',
        drawTitle: false,
        drawComposer: false,
        drawPartNames: false,
        drawMeasureNumbers: true,
        autoBeam: true,
        followCursor: false,
      })
    }
    const osmd = osmdRef.current
    osmd.load(xml)
      .then(() => {
        if (cancelled) return
        if (!tempo) {
          const t = osmd.Sheet.DefaultStartTempoInBpm
          if (t && t > 20 && t < 300) setBaseTempo(Math.round(t))
        }
        osmd.EngravingRules.RenderFingerings = fingerings
        // Sans titre affiché, on resserre les marges du haut et du bas (moins de défilement).
        osmd.EngravingRules.PageTopMargin = 2
        osmd.EngravingRules.PageBottomMargin = 1
        render()
        setRunStatus('idle')
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setError(String(e))
        setRunStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [xml]) // eslint-disable-line react-hooks/exhaustive-deps

  // Doigtés : nouveau rendu
  useEffect(() => {
    const osmd = osmdRef.current
    if (!osmd || run.current.status === 'loading') return
    osmd.EngravingRules.RenderFingerings = fingerings
    stop()
    render()
  }, [fingerings]) // eslint-disable-line react-hooks/exhaustive-deps

  // Redimensionnement : nouveau rendu après une courte pause
  useEffect(() => {
    let t = 0
    let lastW = scoreRef.current?.clientWidth ?? 0
    const onResize = () => {
      window.clearTimeout(t)
      t = window.setTimeout(() => {
        const w = scoreRef.current?.clientWidth ?? 0
        if (Math.abs(w - lastW) < 40 || run.current.status === 'loading') return
        lastW = w
        stop()
        render()
      }, 300)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [render]) // eslint-disable-line react-hooks/exhaustive-deps

  // Partition imprimée : tempo obligatoire, curseur caché, on remonte en haut de la page.
  useEffect(() => {
    if (printed) setMode('tempo')
    const c = osmdRef.current?.cursor
    if (!c || run.current.status === 'loading') return
    if (printed) c.hide()
    else c.show()
  }, [printed])

  useEffect(() => () => stop(), []) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Curseur ----------
  const moveCursorTo = (i: number) => {
    const c = osmdRef.current!.cursor
    if (i === cursorIdx.current + 1) c.next()
    else if (i !== cursorIdx.current) {
      c.reset()
      for (let k = 0; k < i; k++) c.next()
    }
    cursorIdx.current = i
    if (cfg.current.printed) return c.hide()
    c.show()
    const ce = c.cursorElement as HTMLElement | undefined
    const box = scoreRef.current
    if (ce && box) {
      const top = ce.offsetTop - box.clientHeight / 3
      if (Math.abs(box.scrollTop - top) > box.clientHeight / 3) box.scrollTo({ top, behavior: 'smooth' })
    }
  }

  const resetColors = () => {
    for (const s of stepsRef.current) for (const n of s.notes) colorEl(n.el, '')
  }

  const computeRange = (): [number, number] => {
    const steps = stepsRef.current
    const { loopOn } = cfg.current
    if (!loopOn && !section) return [0, steps.length - 1]
    const [loopFrom, loopTo] = loopOn ? [cfg.current.loopFrom, cfg.current.loopTo] : section!
    let a = steps.findIndex((s) => s.measure >= loopFrom - 1)
    let b = steps.length - 1
    while (b > 0 && steps[b].measure > loopTo - 1) b--
    if (a < 0) a = 0
    return [a, Math.max(a, b)]
  }

  const stepDur = (i: number) => {
    const steps = stepsRef.current
    const r = run.current
    if (i + 1 < steps.length) return (steps[i + 1].time - steps[i].time) * r.secPerWhole
    return r.beatSec
  }

  const updateHints = () => {
    if (!showHintsRef.current || rhythmOnly || cfg.current.printed) {
      setFingerMarks({})
      return setMarks({})
    }
    const m: Record<number, KeyMark> = {}
    const f: Record<number, string> = {}
    run.current.pending.forEach((p) => (m[p] = 'hint'))
    // Doigt à utiliser, affiché sur la touche (tiré des doigtés de la partition)
    const step = stepsRef.current[run.current.i]
    if (step) for (const n of step.notes) if (run.current.pending.has(n.midi) && n.finger) f[n.midi] = n.finger
    setMarks(m)
    setFingerMarks(f)
  }
  const showHintsRef = useRef(showHints)
  showHintsRef.current = showHints
  const rampRef = useRef(ramp)
  rampRef.current = ramp
  const judgeNote = (j: Judge) => {
    const r = run.current
    r.counts[j]++
    if (j === 'miss') r.combo = 0
    else {
      r.combo++
      r.maxCombo = Math.max(r.maxCombo, r.combo)
    }
    setJudge((p) => ({ j, id: (p?.id ?? 0) + 1 }))
  }
  const breakCombo = () => {
    run.current.combo = 0
  }
  const addErr = (measure: number) => run.current.errByMeasure.set(measure, (run.current.errByMeasure.get(measure) ?? 0) + 1)

  const flashBad = (midi: number) => {
    if (cfg.current.printed) return
    setMarks((m) => ({ ...m, [midi]: 'bad' }))
    window.setTimeout(() => updateHints(), 350)
  }

  // ---------- Contrôles ----------
  function stop() {
    const r = run.current
    cancelAnimationFrame(r.raf)
    window.clearTimeout(r.timer)
    r.pending = new Set()
    setMarks({})
    setFingerMarks({})
    if (r.status !== 'loading' && r.status !== 'error') setRunStatus('idle')
  }

  const prepare = () => {
    stop()
    resetColors()
    setResult(null)
    setFeedback(null)
    const r = run.current
    r.errByMeasure = new Map()
    r.deltas = []
    r.rec = []
    r.recT0 = audioNow()
    r.pedalEv = []
    r.pedalInit = isPedalDown()
    r.enterT = new Map()
    r.validT = new Map()
    r.startedAt = performance.now()
    r.hitLog = []
    r.counts = emptyCounts()
    r.combo = 0
    r.maxCombo = 0
    r.stepWrong = new Set()
    setJudge(null)
    setTimingLog([])
    deferred.current = []
    if (cfg.current.printed) scoreRef.current?.scrollTo({ top: 0 })
    setPedalFb(null)
    const [a, b] = computeRange()
    const osmd = osmdRef.current!
    const ts = osmd.Sheet.SourceMeasures[0]?.ActiveTimeSignature
    r.beats = ts?.Numerator || 4
    const denom = ts?.Denominator || 4
    r.beatType = denom
    r.secPerWhole = 240 / (cfg.current.baseTempo * (cfg.current.tempoPct / 100))
    r.beatSec = r.secPerWhole / denom
    r.start = a
    r.end = b
    r.correct = r.wrong = r.missed = 0
    r.hit = new Map()
    r.total = 0
    for (let k = a; k <= b; k++) r.total += stepsRef.current[k].notes.filter(isUser).length
    return r
  }

  const finish = () => {
    const r = run.current
    cancelAnimationFrame(r.raf)
    window.clearTimeout(r.timer)
    r.pending = new Set()
    setMarks({})
    if (r.listen) {
      setRunStatus('idle')
      return
    }
    const denom = cfg.current.mode === 'wait' ? r.correct + r.wrong : r.total + r.wrong
    const steps = stepsRef.current
    const hasLeft = steps.some((s) => s.notes.some((n) => n.staffIdx === 1))
    const hasRight = steps.some((s) => s.notes.some((n) => n.staffIdx === 0))
    const target: Hands = hasLeft && hasRight ? 'both' : hasLeft ? 'left' : 'right'
    const playedHands: Hands = cfg.current.hands === 'both' ? target : cfg.current.hands
    const errs: Record<number, number> = {}
    r.errByMeasure.forEach((n, m) => (errs[m + 1] = n))
    const sec = (performance.now() - r.startedAt) / 1000
    const timing = r.deltas.length >= 4 ? Math.round((r.deltas.reduce((a, b) => a + b, 0) / r.deltas.length) * 1000) : null
    const lastM = steps[steps.length - 1]?.measure ?? 0
    const whole = r.start === 0 && r.end === steps.length - 1
    const sec_: [number, number] | undefined = whole ? undefined : [steps[r.start].measure + 1, steps[r.end].measure + 1]
    const card = scoreCard({ ...r.counts }, r.wrong, r.maxCombo)
    const recKey = `${cfg.current.printed ? 'printed' : cfg.current.mode}|${playedHands}|${cfg.current.tempoPct}`
    const prevBest = pieceId && whole ? (getState().mastery?.[pieceId]?.bestScore?.[recKey] ?? null) : null
    const isScored = scored && whole && !rhythmOnly && !cfg.current.loopOn
    const record = pieceId && isScored ? { prev: prevBest, beaten: card.score > (prevBest ?? 0) && card.score > 0 } : null
    const res: PlayResult = {
      card,
      record,
      accuracy: denom ? r.correct / denom : 0,
      correct: r.correct,
      wrong: r.wrong,
      missed: r.missed,
      mode: cfg.current.mode,
      hands: playedHands,
      tempoPct: cfg.current.tempoPct,
      printed: cfg.current.printed,
      section: sec_,
      errByMeasure: errs,
      timingMs: timing,
      sec,
    }
    setResult(res)
    setRunStatus('done')
    // Partition imprimée : on dévoile maintenant ce qui était juste ou faux.
    for (const [el, c] of deferred.current) colorEl(el, c)
    deferred.current = []
    const runT = Date.now()
    // Un passage trop court (abandon après quelques notes) n'est pas compté dans le suivi.
    if (pieceId && !rhythmOnly && r.correct + r.wrong + r.missed >= 4) {
      recordPieceRun(
        pieceId,
        { t: runT, acc: +res.accuracy.toFixed(3), score: isScored ? card.score : undefined, rank: isScored ? card.rank : undefined, scoreKey: isScored ? recKey : undefined, mode: res.mode, hands: res.hands, tempoPct: res.tempoPct, printed: res.printed || undefined, section: res.section, sec: Math.round(sec), timingMs: timing ?? undefined },
        errs,
        target,
        lastM + 1,
      )
    }
    if (res.accuracy >= 0.8) successSound()
    // Retour détaillé : mesures où ça coince, régularité, tempo progressif
    const weak = [...r.errByMeasure.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => m + 1)
    const timingMs = timing
    let rampMsg: string | undefined
    if (cfg.current.mode === 'tempo' && rampRef.current) {
      if (res.accuracy >= 0.9 && cfg.current.tempoPct < 120) {
        const next = Math.min(120, cfg.current.tempoPct + 5)
        setTempoPct(next)
        cfg.current.tempoPct = next
        rampMsg = `Réussi : tempo augmenté à ${next} %.`
      } else if (res.accuracy < 0.9) rampMsg = 'Encore un passage à ce tempo avant d’accélérer.'
    }
    setFeedback({ weak, timingMs, rampMsg })
    if (cfg.current.mode === 'tempo') setTimingLog([...r.hitLog])
    // Fête : toujours pour un sans-faute ; au-dessus de 95 % seulement si c'est un nouveau record.
    if (!cfg.current.loopOn && r.correct >= 6) {
      if (r.wrong === 0 && r.missed === 0) celebrate('big', isScored && card.rank === 'SS' ? 'Sans faute, rang SS !' : 'Sans faute !', '🌟')
      else if (res.accuracy >= 0.95 && record?.beaten) celebrate('small', `Nouveau record : ${fmtScore(card.score)}`, '🏆')
    }
    setRecording([...r.rec])
    // La pédale s'enfonce souvent juste après la note : on laisse le temps au dernier geste.
    if (pedalMarks.length) {
      const mode = cfg.current.mode
      window.setTimeout(() => {
        const fb = evaluatePedal(mode)
        setPedalFb(fb)
        if (pieceId && fb.total > 0 && fb.detected) recordPieceRunPedal(pieceId, runT, +(fb.ok / fb.total).toFixed(2))
      }, 700)
    }
    if (cfg.current.loopOn) {
      r.timer = window.setTimeout(() => start(), 1500)
    } else {
      onFinish?.(res)
    }
  }

  // ----- Mode attente -----
  const enterStep = (i: number) => {
    const r = run.current
    r.i = i
    moveCursorTo(i)
    const step = stepsRef.current[i]
    r.pending = new Set(step.notes.filter(isUser).map((n) => n.midi))
    r.enterT.set(i, audioNow())
    const dur = stepDur(i)
    if (cfg.current.autoOther) for (const n of step.notes) if (!isUser(n)) playNote(n.midi, dur, 0, 0.4)
    updateHints()
    if (r.pending.size === 0) r.timer = window.setTimeout(advance, Math.max(150, dur * 1000))
  }
  const advance = () => {
    const r = run.current
    if (r.status !== 'playing') return
    r.validT.set(r.i, audioNow())
    if (r.i >= r.end) finish()
    else enterStep(r.i + 1)
  }

  // ----- Mode tempo / écoute -----
  const T = (i: number) => {
    const r = run.current
    return r.t0 + (stepsRef.current[i].time - stepsRef.current[r.start].time) * r.secPerWhole
  }
  const window_ = () => Math.min(0.35, Math.max(0.12, run.current.beatSec * 0.45))

  const tick = () => {
    const r = run.current
    const now = audioNow()
    const endTime = T(r.end) + stepDur(r.end)
    const withDrums = drumsRef.current
    if ((cfg.current.metronome && !r.listen) || withDrums) {
      while (r.nextClick < now + 0.15 && r.nextClick < endTime - 0.01) {
        const inBar = r.clickCount % r.beats
        // Le décompte reste au métronome ; la batterie démarre avec la musique.
        if (withDrums && r.nextClick >= r.t0 - 0.01) drumBeat(inBar, r.beats, r.beatType, r.nextClick, r.beatSec)
        else if (!r.listen) click(inBar === 0, r.nextClick)
        r.clickCount++
        r.nextClick += r.beatSec
      }
    }
    if (r.status === 'countin' && now >= r.t0) setRunStatus('playing')
    while (cursorIdx.current < r.end && now >= T(cursorIdx.current + 1) - 0.02) moveCursorTo(cursorIdx.current + 1)
    while (r.autoIdx <= r.end && T(r.autoIdx) < now + 0.15) {
      const step = stepsRef.current[r.autoIdx]
      for (const n of step.notes) if (r.listen || (cfg.current.autoOther && !isUser(n))) playNote(n.midi, stepDur(r.autoIdx), T(r.autoIdx), 0.45)
      r.autoIdx++
    }
    if (!r.listen) {
      const w = window_()
      while (r.missIdx <= r.end && now > T(r.missIdx) + w) {
        const hit = r.hit.get(r.missIdx) ?? new Set()
        for (const n of stepsRef.current[r.missIdx].notes.filter(isUser)) {
          if (!hit.has(n.midi)) {
            r.missed++
            judgeNote('miss')
            addErr(stepsRef.current[r.missIdx].measure)
            paint(n.el, BAD)
          }
        }
        r.missIdx++
      }
      setTick((x) => x + 1)
    }
    if (now > endTime + 0.1) return finish()
    r.raf = requestAnimationFrame(tick)
  }

  const startTimed = (listen: boolean) => {
    const r = prepare()
    r.listen = listen
    const now = audioNow() + 0.1
    const countIn = listen ? 0 : r.beats
    r.t0 = now + countIn * r.beatSec
    r.nextClick = now
    r.clickCount = 0
    // Anacrouse : le temps fort tombe au début de la 1re mesure complète.
    const first = osmdRef.current?.Sheet.SourceMeasures[0]
    if (first && stepsRef.current[r.start].measure === 0) {
      const p = Math.round(first.Duration.RealValue * (first.ActiveTimeSignature?.Denominator || 4))
      if (p > 0 && p < r.beats) r.clickCount = r.beats - p
    }
    r.autoIdx = r.start
    r.missIdx = r.start
    moveCursorTo(r.start)
    setRunStatus(listen ? 'listening' : 'countin')
    r.raf = requestAnimationFrame(tick)
  }

  // Lancement : une note jouée (ou Jouer / pédale / Entrée) → 3, 2, 1 → c'est parti.
  // En tempo, le décompte du métronome fait office de 3, 2, 1.
  const [countdown, setCountdown] = useState<number | null>(null)
  const countdownRef = useRef<number | null>(null)
  countdownRef.current = countdown
  const cdTimer = useRef(0)
  const cancelCountdown = () => {
    clearTimeout(cdTimer.current)
    setCountdown(null)
  }
  useEffect(() => () => clearTimeout(cdTimer.current), [])
  function launch() {
    if (!stepsRef.current.length || countdownRef.current !== null) return
    if (cfg.current.mode === 'tempo') return start()
    const stepDown = (n: number) => {
      setCountdown(n)
      cdTimer.current = window.setTimeout(() => (n > 1 ? stepDown(n - 1) : (setCountdown(null), start())), 650)
    }
    stepDown(3)
  }

  function start() {
    if (!stepsRef.current.length) return
    if (cfg.current.mode === 'tempo') return startTimed(false)
    const r = prepare()
    r.listen = false
    setRunStatus('playing')
    enterStep(r.start)
  }

  // ---------- Pédale ----------
  useEffect(
    () =>
      onPedal((e) => {
        const r = run.current
        if (r.status === 'playing' || r.status === 'countin') r.pedalEv.push(e)
      }),
    [],
  )
  /** Étape (accord) sur laquelle tombe une indication de pédale. */
  const stepAt = (time: number) => {
    const steps = stepsRef.current
    return steps.findIndex((s) => s.time >= time - 1e-6) // -1 : après la dernière note (pédale finale relevée)
  }
  /** Ce que la pédale doit faire sur chaque étape, et son état attendu ensuite. */
  const pedalPlan = useMemo(() => {
    const at = new Map<number, 'down' | 'up' | 'change'>()
    return { at, ready: false }
  }, [pedalMarks])
  const ensurePedalPlan = () => {
    if (pedalPlan.ready || !stepsRef.current.length) return pedalPlan
    for (const m of pedalMarks) {
      const k = stepAt(m.time)
      if (k >= 0) pedalPlan.at.set(k, m.type)
    }
    pedalPlan.ready = true
    return pedalPlan
  }
  const expectedDownAt = (i: number) => {
    let down = false
    for (const [k, type] of ensurePedalPlan().at) if (k <= i) down = type !== 'up'
    return down
  }
  const evaluatePedal = (mode: PlayMode) => {
    const r = run.current
    const ev = r.pedalEv
    const stateAt = (t: number) => {
      let s = r.pedalInit
      for (const e of ev) if (e.t <= t) s = e.down
      return s
    }
    const upBetween = (a: number, b: number) => !stateAt(a) || ev.some((e) => !e.down && e.t >= a && e.t <= b)
    let ok = 0
    let total = 0
    const misses: number[] = []
    for (const [i, type] of ensurePedalPlan().at) {
      if (i < r.start || i > r.end) continue
      const anchor = mode === 'wait' ? r.validT.get(i) : T(i)
      if (anchor === undefined) continue
      const from = (mode === 'wait' ? (r.enterT.get(i) ?? anchor) : anchor) - 0.3
      total++
      const good =
        type === 'down' ? stateAt(anchor + 0.6) : type === 'up' ? upBetween(from, anchor + 0.6) : ev.some((e) => !e.down && e.t >= from && e.t <= anchor + 0.6) && stateAt(anchor + 0.9)
      if (good) ok++
      else {
        const m = stepsRef.current[i].measure + 1
        if (!misses.includes(m)) misses.push(m)
      }
    }
    return { ok, total, misses: misses.slice(0, 3), detected: pedalDetected() || ev.length > 0 }
  }

  // ---------- Entrée piano ----------
  useNoteInput((e) => {
    const r = run.current
    if (r.listen) return
    // Avant de commencer : n'importe quelle note lance le 3, 2, 1 (elle ne compte pas comme une note jouée).
    if (e.type === 'on' && r.status === 'idle' && countdownRef.current === null) {
      launch()
      return
    }
    if (countdownRef.current !== null) return
    // Enregistrement de l'interprétation (pour la réécouter)
    if (r.status === 'playing' || r.status === 'countin') {
      const t = audioNow() - r.recT0
      if (e.type === 'on') r.rec.push({ midi: e.midi, t, vel: e.velocity })
      else {
        const open = [...r.rec].reverse().find((n) => n.midi === e.midi && n.dur === undefined)
        if (open) open.dur = Math.max(0.08, t - open.t)
      }
    }
    if (e.type !== 'on') return
    if (r.status === 'playing' && cfg.current.mode === 'wait') {
      const step = stepsRef.current[r.i]
      if (r.pending.has(e.midi)) {
        r.pending.delete(e.midi)
        r.correct++
        // Mode attente : juste du premier coup = MAX, après une fausse note sur le même accord = 100.
        judgeNote(r.stepWrong.has(r.i) ? '100' : 'max')
        recordNote(null, true)
        step.notes.filter((n) => n.midi === e.midi && isUser(n)).forEach((n) => paint(n.el, GOOD))
        if (r.pending.size === 0) advance()
        else updateHints()
      } else if (!step.notes.some((n) => n.midi === e.midi)) {
        r.wrong++
        r.stepWrong.add(r.i)
        breakCombo()
        addErr(step.measure)
        recordNote(null, false)
        flashBad(e.midi)
      }
      setTick((x) => x + 1)
    } else if ((r.status === 'playing' || r.status === 'countin') && cfg.current.mode === 'tempo') {
      const now = audioNow()
      const w = window_()
      for (let j = Math.max(r.start, r.missIdx); j <= r.end && T(j) <= now + w; j++) {
        if (Math.abs(now - T(j)) > w) continue
        const hit = r.hit.get(j) ?? new Set<number>()
        const target = stepsRef.current[j].notes.find((n) => isUser(n) && (rhythmOnly || n.midi === e.midi) && !hit.has(n.midi))
        if (target) {
          hit.add(target.midi)
          r.hit.set(j, hit)
          r.correct++
          const delta = now - T(j)
          r.deltas.push(delta)
          r.hitLog.push({ x: stepsRef.current[j].time - stepsRef.current[r.start].time, d: delta })
          judgeNote(judgeTiming(delta))
          recordNote(null, true)
          // Juste mais décalé (plus de 90 ms) : orange plutôt que vert.
          const col = Math.abs(delta) > 0.09 ? LATE : GOOD
          paint(target.el, col)
          if (!rhythmOnly) stepsRef.current[j].notes.filter((n) => n.midi === e.midi).forEach((n) => paint(n.el, col))
          return
        }
      }
      r.wrong++
      breakCombo()
      // Faute rattachée à la mesure la plus proche dans le temps
      let near = Math.max(r.start, Math.min(r.end, r.missIdx))
      for (let j = r.start; j <= r.end; j++) if (Math.abs(T(j) - now) < Math.abs(T(near) - now)) near = j
      addErr(stepsRef.current[near].measure)
      recordNote(null, false)
      flashBad(e.midi)
    }
  })

  const replay = () => {
    const base = audioNow() + 0.15
    const first = recording[0]?.t ?? 0
    for (const n of recording) playNote(n.midi, n.dur ?? 0.4, base + n.t - first, Math.max(0.25, n.vel))
  }
  const workOn = (m: number) => {
    setLoopFrom(m)
    setLoopTo(Math.min(measureCount, m + 1))
    setLoopOn(true)
    setTempoPct((p) => Math.max(50, p - 15))
    setOptionsOpen(true)
    resetColors()
    setResult(null)
    setFeedback(null)
  }

  const running = status === 'playing' || status === 'countin' || status === 'listening'
  const r = run.current
  // Pastille pédale : ce que la partition demande ici, et si ton pied suit.
  const pedalHint = (() => {
    if (!pedalMarks.length || !stepsRef.current.length) return null
    const i = cursorIdx.current
    const action = running ? ensurePedalPlan().at.get(i) : undefined
    const want = expectedDownAt(i)
    const label = action === 'down' ? 'Enfonce la pédale' : action === 'up' ? 'Relève la pédale' : action === 'change' ? 'Change la pédale' : want ? 'Pédale enfoncée' : 'Pédale relevée'
    return { label, ok: !running || action === 'change' || want === pedalDown }
  })()
  const effectiveTempo = Math.round(baseTempo * (tempoPct / 100))
  const handsLabel = hands === 'both' ? 'Deux mains' : hands === 'right' ? 'Main droite' : 'Main gauche'
  const summary = rhythmOnly
    ? `Rythme · ♩ ${effectiveTempo}`
    : [printed ? '📄 Partition imprimée' : mode === 'wait' ? 'Attente' : 'Tempo', handsLabel, `♩ ${effectiveTempo}`, loopOn ? `boucle ${loopFrom}–${loopTo}` : ''].filter(Boolean).join(' · ')
  // Clavier à l'écran : indispensable sans piano MIDI ; avec un vrai piano, il n'apparaît qu'en aide
  // (une fausse note en mode attente l'affiche avec la touche à jouer et son nom).
  const pianoBase = pianoOpen ?? (settings.screenPiano === 'always' || !hasMidi)
  const helping = !pianoBase && status === 'playing' && mode === 'wait' && r.stepWrong.has(r.i)
  const busy = running || countdown !== null
  usePedalNavBlock(busy)
  const showPiano = !printed && !rhythmOnly && (pianoBase || helping)

  return (
    <div className="player">
      <div className="player-toolbar">
        <div className="group">
          {!busy ? (
            <button className="btn primary" data-pedal data-back={status === 'done' ? '' : undefined} onClick={launch} disabled={status === 'loading' || status === 'error'}>
              ▶ {status === 'done' ? 'Rejouer' : 'Jouer'}
            </button>
          ) : (
            <button className="btn" data-back onClick={() => { cancelCountdown(); stop(); resetColors() }}>
              ■ Arrêter
            </button>
          )}
          <button className="btn" data-listen onClick={() => startTimed(true)} disabled={running || status === 'loading'}>
            🔊 Écouter
          </button>
        </div>
        <span className="player-summary">{summary}</span>
        <button className={`btn small settings-toggle ${optionsOpen ? 'on' : ''}`} onClick={() => setOptionsOpen((o) => !o)} aria-expanded={optionsOpen} disabled={busy}>
          ⚙️ Réglages {optionsOpen ? '▴' : '▾'}
        </button>
      </div>
      {optionsOpen && !busy && (
        <div className="player-settings">
          <div className="row">
            {!lockMode && !printed && (
              <div className="group seg" role="radiogroup" aria-label="Mode">
                <button className={mode === 'wait' ? 'on' : ''} onClick={() => setMode('wait')}>Attente</button>
                <button className={mode === 'tempo' ? 'on' : ''} onClick={() => setMode('tempo')}>Tempo</button>
              </div>
            )}
            {!rhythmOnly && <div className="group seg" role="radiogroup" aria-label="Mains">
              <button className={hands === 'left' ? 'on' : ''} onClick={() => setHands('left')}><span className="hide-xs">Main </span>gauche</button>
              <button className={hands === 'both' ? 'on' : ''} onClick={() => setHands('both')}><span className="hide-xs">Deux mains</span><span className="show-xs">2 mains</span></button>
              <button className={hands === 'right' ? 'on' : ''} onClick={() => setHands('right')}><span className="hide-xs">Main </span>droite</button>
            </div>}
            <label className="group tempo">
              Tempo {effectiveTempo}
              <input type="range" min={30} max={120} step={5} value={tempoPct} onChange={(e) => setTempoPct(Number(e.target.value))} />
              {tempoPct}%
            </label>
          </div>
          <div className="row checks">
            {!rhythmOnly && <label title="Comme sur une partition papier : pas de curseur, pas de défilement, pas d’aide, au tempo"><input type="checkbox" checked={printed} onChange={() => { setPrinted((p) => !p); resetColors(); setResult(null); setFeedback(null) }} /> 📄 Partition imprimée</label>}
            {!rhythmOnly && <label><input type="checkbox" checked={showNames} onChange={(e) => setShowNames(e.target.checked)} /> Noms des notes</label>}
            {!rhythmOnly && <label><input type="checkbox" checked={fingerings} onChange={(e) => setFingerings(e.target.checked)} /> Doigtés</label>}
            {!rhythmOnly && !printed && <label title="Sans piano MIDI, le clavier reste toujours affiché pour pouvoir jouer"><input type="checkbox" checked={pianoBase} onChange={(e) => setPianoOpen(e.target.checked)} /> 🎹 Clavier à l’écran</label>}
            {!rhythmOnly && pianoBase && <label><input type="checkbox" checked={showHints} onChange={(e) => { setShowHints(e.target.checked); if (!e.target.checked) setMarks({}) }} /> Touches allumées</label>}
            <label><input type="checkbox" checked={metronome} onChange={(e) => setMetronome(e.target.checked)} /> Métronome</label>
            {!rhythmOnly && <label title="Une batterie t’accompagne en mode tempo et quand tu écoutes"><input type="checkbox" checked={drums} onChange={(e) => updateSettings({ drums: e.target.checked })} /> 🥁 Batterie</label>}
            <label title="Après chaque passage réussi à 90 % ou plus en mode tempo, le tempo monte de 5 %"><input type="checkbox" checked={ramp} onChange={(e) => setRamp(e.target.checked)} /> Tempo progressif</label>
            {!rhythmOnly && <label><input type="checkbox" checked={autoOther} onChange={(e) => setAutoOther(e.target.checked)} /> L’appli joue l’autre main</label>}
            <label>
              <input type="checkbox" checked={loopOn} onChange={(e) => setLoopOn(e.target.checked)} /> Boucle mesures
              <input type="number" min={1} max={measureCount} value={loopFrom} onChange={(e) => setLoopFrom(Number(e.target.value))} disabled={!loopOn} />
              à
              <input type="number" min={loopFrom} max={measureCount} value={loopTo} onChange={(e) => setLoopTo(Number(e.target.value))} disabled={!loopOn} />
            </label>
          </div>
        </div>
      )}

      {printed && status !== 'done' && (
        <p className="small muted printed-tip">
          📄 Comme sur papier : pas de curseur, la partition ne défile pas et ne t’aide pas. Écoute les {r.beats || 4} clics de décompte, garde les yeux une mesure en avance et <strong>ne t’arrête jamais</strong>, même après une fausse note. Le bilan s’affiche à la fin.{' '}
          <button className="link" onClick={() => window.print()}>🖨 Imprimer cette partition</button>
        </p>
      )}
      <div className="score-wrap">
        <div className={`score ${showNames && !printed ? 'with-names' : ''} ${printed ? 'printed' : ''}`} ref={scoreRef} />
        {status === 'idle' && countdown === null && (
          <div className="start-hint" aria-live="polite">🎹 Joue une note pour commencer</div>
        )}
        {countdown !== null && <div className="countdown" key={countdown}>{countdown}</div>}
        {status === 'countin' && <div className="countdown small">Écoute le décompte…</div>}
      </div>
      {status === 'loading' && <p className="muted">Chargement de la partition…</p>}
      {status === 'error' && <p className="error">Impossible de lire cette partition : {error}</p>}

      <div className="player-status">
        {pedalHint && !(printed && running) && <span className={`pill pedal-hint ${pedalHint.ok ? 'ok' : 'ko'} ${pedalDown ? 'down' : ''}`} title="Le pied de la pédale de résonance">🦶 {pedalHint.label}</span>}
        {status === 'countin' && <span className="pill">Prépare-toi… {Array.from({ length: r.beats }, (_, k) => k + 1).join(', ')}</span>}
        {(status === 'playing' || status === 'countin') && !printed && (
          <span className="pill">
            ✅ {r.correct} &nbsp; ❌ {r.wrong}
            {mode === 'tempo' && <> &nbsp; ⏭ {r.missed} ratées</>}
          </span>
        )}
        {(status === 'playing' || status === 'countin') && scored && !section && !loopOn && !printed && !rhythmOnly && judge && (
          <span className="live-judge" aria-hidden>
            {judge && <span key={judge.id} className={`judge j-${judge.j}`}>{JUDGE_LABEL[judge.j]}</span>}
            {r.combo >= 2 && <span className="combo">{r.combo}×</span>}
          </span>
        )}
        {status === 'playing' && printed && <span className="muted">Suis la partition des yeux, compte, continue quoi qu’il arrive.</span>}
        {status === 'playing' && mode === 'wait' && <span className="muted">Joue la note sous le curseur, la partition t’attend.</span>}
        {status === 'done' && result?.record && <ScoreResult card={result.card} record={result.record} />}
        {status === 'done' && result && (
          <div className="result">
            <Stars n={starsFor(result.accuracy)} />
            <strong>{Math.round(result.accuracy * 100)} % de précision</strong>
            <span className="muted">
              {result.correct} justes · {result.wrong} fausses{mode === 'tempo' ? ` · ${result.missed} ratées` : ''}
              {loopOn ? ' — on recommence…' : ''}
            </span>
          </div>
        )}
        {status === 'done' && feedback && (
          <div className="feedback">
            {feedback.rampMsg && <p className="small">🚀 {feedback.rampMsg}</p>}
            {feedback.timingMs !== null && Math.abs(feedback.timingMs) >= 60 && (
              <p className="small">⏱ Tu joues en moyenne <strong>{Math.abs(feedback.timingMs)} ms {feedback.timingMs > 0 ? 'en retard' : 'en avance'}</strong> : {feedback.timingMs > 0 ? 'anticipe un peu, écoute le clic du métronome.' : 'patiente jusqu’au clic, ne te précipite pas.'}</p>
            )}
            {feedback.timingMs !== null && Math.abs(feedback.timingMs) < 60 && <p className="small">⏱ Bien dans le temps 👌</p>}
            {feedback.weak.length > 0 && !loopOn && (
              <p className="small">
                🎯 Ça coince surtout mesure{feedback.weak.length > 1 ? 's' : ''} <strong>{feedback.weak.join(', ')}</strong>.{' '}
                <button className="link" onClick={() => workOn(feedback.weak[0])}>Travailler la mesure {feedback.weak[0]} en boucle, plus lentement →</button>
              </p>
            )}
            {timingLog.length >= 4 && <TimingChart hits={timingLog} windowSec={window_()} />}
            {recording.length > 0 && (
              <button className="btn small" onClick={replay}>🎧 Réécouter ma version</button>
            )}
          </div>
        )}
      </div>

      {pedalFb && pedalFb.total > 0 && (
        <div className="feedback card">
          {pedalFb.detected ? (
            <p className="small">
              🦶 Pédale : <strong>{pedalFb.ok} / {pedalFb.total}</strong> bien placée{pedalFb.ok > 1 ? 's' : ''}.
              {pedalFb.misses.length > 0 ? ` À revoir mesure${pedalFb.misses.length > 1 ? 's' : ''} ${pedalFb.misses.join(', ')} : relève et renfonce le pied juste après avoir joué l’accord.` : ' Bravo, le pied suit la partition 👌'}
            </p>
          ) : (
            <p className="small muted">🦶 Ce morceau utilise la pédale, mais elle n’a pas été détectée. Branche ton piano avec sa pédale (ou, sur ordinateur, utilise la touche Maj).</p>
          )}
        </div>
      )}
      {showPiano && (
        <div className={helping ? 'piano-help' : undefined}>
          {helping && <p className="small muted">💡 Aide : la touche à jouer est allumée.</p>}
          <Piano from={range[0]} to={range[1]} marks={marks} fingers={fingerMarks} labels={helping || undefined} />
        </div>
      )}
    </div>
  )
}

/** Score façon osu!mania, discret : une ligne (rang, score, précision, combo, record) ; le détail des jugements sur demande. */
function ScoreResult({ card, record }: { card: ScoreCard; record: PlayResult['record'] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="score-line">
      <span className={`rank rank-${card.rank}`}>{card.rank}</span>
      <span className="score-num">{fmtScore(card.score)}</span>
      <span className="muted">combo {card.maxCombo}×</span>
      {record?.beaten ? <span className="new-record">🏆 record</span> : record?.prev ? <span className="muted">record {fmtScore(record.prev)}</span> : null}
      <button className="link small" onClick={() => setOpen((o) => !o)}>{open ? 'masquer' : 'détails'}</button>
      {open && (
        <span className="judges">
          {JUDGES.map((j) => (
            <span key={j} className={`jc j-${j}`}><b>{JUDGE_LABEL[j]}</b> {card.counts[j]}</span>
          ))}
          {card.wrong > 0 && <span className="jc j-wrong"><b>Fausses</b> {card.wrong}</span>}
        </span>
      )}
    </div>
  )
}
