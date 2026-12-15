// Quiz de révision : on répond en jouant au piano (ou en touchant les réponses).
import { useEffect, useMemo, useRef, useState } from 'react'
import { lessonById } from '../data/curriculum'
import { buildQuiz, type QuizQ } from '../data/quizzes'
import { audioNow, errorSound, playNote, successSound } from '../music/audio'
import { useNoteInput } from '../music/input'
import { midiLabel, noteLabel, noteToMidi, splitClef } from '../music/notes'
import { recordQuiz, useStore } from '../store'
import { AssistPiano, type KeyMark } from './Piano'
import { StaffNote } from './StaffNote'

const ANSWER_KEYS = [0, 2, 4, 5] // Do, Ré, Mi, Fa = réponses 1 à 4
const NOTE_PC: Record<string, number> = { Do: 0, Ré: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 }
/** Si toutes les réponses sont des noms de notes (« Ré », « Fa♯ »…), on répond en jouant cette note-là
 *  (sinon « joue Do pour la réponse 1 » prêterait à confusion). Renvoie la classe de hauteur de chaque réponse. */
function noteOptions(options: string[]): number[] | null {
  const pcs = options.map((o) => {
    const m = o.trim().match(/^(Do|Ré|Mi|Fa|Sol|La|Si)\s*([♯#♭b]?)$/)
    if (!m) return -1
    return (NOTE_PC[m[1]] + (m[2] === '♯' || m[2] === '#' ? 1 : m[2] ? 11 : 0)) % 12
  })
  return pcs.every((p) => p >= 0) && new Set(pcs).size === pcs.length ? pcs : null
}
const PC_FR = ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si']

type Verdict = { ok: boolean; msg: string } | null

export function Quiz({ lessonIds, count = 6, onFinish }: { lessonIds: string[]; count?: number; onFinish?: (acc: number) => void }) {
  const { settings } = useStore()
  const quiz = useMemo(() => buildQuiz(lessonIds, count), [lessonIds.join(','), count]) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const [verdict, setVerdict] = useState<Verdict>(null)
  const [answers, setAnswers] = useState<boolean[]>([])
  const [progress, setProgress] = useState(0) // mélodie : notes justes à la suite
  const [tries, setTries] = useState(0)
  const [hint, setHint] = useState(false)
  const held = useRef(new Set<number>())
  const timer = useRef(0)
  const finished = answers.length >= quiz.length && quiz.length > 0
  const cur = quiz[i]
  const q = cur?.q

  useEffect(() => () => clearTimeout(timer.current), [])

  const answer = (ok: boolean, msg: string) => {
    if (verdict) return
    setVerdict({ ok, msg })
    if (ok) successSound()
    else errorSound()
    if (ok) timer.current = window.setTimeout(next, 1300)
  }
  const answersRef = useRef<boolean[]>([])
  function next() {
    clearTimeout(timer.current)
    if (!verdictRef.current) return
    const res = [...answersRef.current, verdictRef.current.ok]
    answersRef.current = res
    setAnswers(res)
    if (res.length >= quiz.length) {
      // Bilan par leçon -> répétition espacée.
      const per: Record<string, [number, number]> = {}
      res.forEach((ok, k) => {
        const id = quiz[k].lessonId
        per[id] = [(per[id]?.[0] ?? 0) + (ok ? 1 : 0), (per[id]?.[1] ?? 0) + 1]
      })
      recordQuiz(Object.fromEntries(Object.entries(per).map(([id, [g, t]]) => [id, g / t])))
      onFinish?.(res.filter(Boolean).length / res.length)
    }
    setI((x) => x + 1)
    setVerdict(null)
    setProgress(0)
    setTries(0)
    setHint(false)
  }
  const verdictRef = useRef<Verdict>(null)
  verdictRef.current = verdict

  const correctText = (qq: QuizQ): string => {
    if (qq.kind === 'choice') return `Réponse : ${qq.options[qq.answer]}.${qq.explain ? ' ' + qq.explain : ''}`
    if (qq.kind === 'note') return `C’était ${noteLabel(splitClef(qq.note)[0], settings.notation, true)}.`
    if (qq.kind === 'key') return `C’était ${PC_FR[qq.pc]}.`
    if (qq.kind === 'chord') return `Il fallait ${qq.pcs.map((p) => PC_FR[p]).join(' + ')}.`
    return `C’était ${qq.midis.map((m) => midiLabel(m, settings.notation)).join(' – ')}.`
  }

  useNoteInput((e) => {
    if (!q || finished) return
    if (e.type === 'off') {
      held.current.delete(e.midi)
      return
    }
    held.current.add(e.midi)
    if (verdict) return
    const pc = e.midi % 12
    if (q.kind === 'choice') {
      const np = noteOptions(q.options)
      const k = np ? np.indexOf(pc) : ANSWER_KEYS.indexOf(pc)
      if (k >= 0 && k < q.options.length) answer(k === q.answer, k === q.answer ? 'Bravo !' : `Non. ${correctText(q)}`)
    } else if (q.kind === 'key') {
      answer(pc === q.pc, pc === q.pc ? `Oui, c’est un ${PC_FR[q.pc]} !` : `Non, tu as joué ${PC_FR[pc]}. ${correctText(q)}`)
    } else if (q.kind === 'note') {
      const target = noteToMidi(splitClef(q.note)[0])
      if (e.midi === target) answer(true, 'Exactement !')
      else if (pc === target % 12 && tries === 0) {
        setTries(1)
        setHintMsg('Bonne note, mais pas la bonne hauteur (octave) : réessaie.')
      } else answer(false, `Non, tu as joué ${midiLabel(e.midi, settings.notation, true)}. ${correctText(q)}`)
    } else if (q.kind === 'chord') {
      const pcs = new Set([...held.current].map((m) => m % 12))
      if ([...pcs].some((p) => !q.pcs.includes(p))) answer(false, `Une note n’est pas dans l’accord. ${correctText(q)}`)
      else if (q.pcs.every((p) => pcs.has(p))) answer(true, 'Bel accord !')
    } else if (q.kind === 'melody') {
      if (pc === q.midis[progress] % 12) {
        const p = progress + 1
        setProgress(p)
        if (p === 1) setHintMsg('')
        if (p >= q.midis.length) answer(true, 'Tu t’en souviens !')
      } else if (tries === 0) {
        setTries(1)
        setProgress(0)
        setHintMsg('Raté : recommence depuis la première note.')
      } else answer(false, `Pas tout à fait. ${correctText(q)}`)
    }
  })
  const [hintMsg, setHintMsg] = useState('')
  useEffect(() => setHintMsg(''), [i])

  if (!quiz.length) return <p className="muted">Pas encore de quiz : termine d’abord quelques leçons.</p>

  // Après une erreur, le clavier montre la bonne réponse (note, touche ou accord).
  const helpMarks: Record<number, KeyMark> = {}
  if (verdict && !verdict.ok && q) {
    if (q.kind === 'note') helpMarks[noteToMidi(splitClef(q.note)[0])] = 'hint'
    else if (q.kind === 'key') helpMarks[60 + q.pc] = 'hint'
    else if (q.kind === 'chord') q.pcs.forEach((p) => (helpMarks[60 + p] = 'hint'))
  }

  if (finished) {
    const good = answers.filter(Boolean).length
    const weak = [...new Set(quiz.filter((_, k) => !answers[k]).map((x) => x.lessonId))]
    return (
      <div className="card result-card quiz-result">
        <h2>{good === quiz.length ? 'Parfait !' : good / quiz.length >= 0.75 ? 'Bien joué !' : 'À retravailler'}</h2>
        <p className="quiz-score">{good} / {quiz.length}</p>
        {weak.length > 0 ? (
          <p className="small">
            À revoir :{' '}
            {weak.map((id, k) => (
              <span key={id}>{k > 0 && ', '}<a href={`#/lecon/${id}`}>{lessonById(id)?.title}</a></span>
            ))}
            . Ces leçons reviendront vite en révision.
          </p>
        ) : (
          <p className="small muted">Ces notions reviendront dans un quiz plus tard, pour bien les ancrer.</p>
        )}
      </div>
    )
  }

  const lesson = lessonById(cur.lessonId)
  return (
    <div className="quiz">
      <div className="quiz-head">
        <span className="pill">Question {i + 1}/{quiz.length}</span>
        <span className="muted small">Leçon : {lesson?.title}</span>
      </div>
      <div className="quiz-dots" aria-hidden>
        {quiz.map((_, k) => <span key={k} className={k < answers.length ? (answers[k] ? 'ok' : 'ko') : k === i ? 'on' : ''} />)}
      </div>
      <section className="card quiz-card">
        <h2 className="quiz-prompt">{q.prompt}</h2>
        {q.kind === 'note' && <StaffNote note={q.note} state={verdict ? (verdict.ok ? 'good' : 'bad') : null} />}
        {q.kind === 'choice' && (
          <div className="quiz-options">
            {q.options.map((o, k) => (
              <button
                key={k}
                className={`quiz-option ${verdict ? (k === q.answer ? 'right' : '') : ''}`}
                onClick={() => answer(k === q.answer, k === q.answer ? 'Bravo !' : `Non. ${correctText(q)}`)}
                disabled={!!verdict}
              >
                {!noteOptions(q.options) && <span className="quiz-key">{PC_FR[ANSWER_KEYS[k]]}</span>}
                {o}
              </button>
            ))}
          </div>
        )}
        {q.kind === 'choice' && !verdict && <p className="small muted">{noteOptions(q.options) ? 'Joue la note de ta réponse (n’importe quelle octave).' : 'Joue la note indiquée à côté de ta réponse (n’importe quelle octave), ou touche-la.'}</p>}
        {q.kind === 'melody' && (
          <div className="quiz-melody">
            <span className="melody-dots">{q.midis.map((_, k) => <span key={k} className={k < progress ? 'on' : ''} />)}</span>
            {!verdict && !hint && <button data-listen className="link" onClick={() => setHint(true)}>Indice : la première note</button>}
            {hint && !verdict && <span className="small">Ça commence par <strong>{midiLabel(q.midis[0], settings.notation)}</strong>.</span>}
          </div>
        )}
        {q.kind === 'chord' && !verdict && <p className="small muted">Appuie les notes ensemble (dans n’importe quel ordre, n’importe quelle octave).</p>}
        {hintMsg && !verdict && <p className="small warn-text">{hintMsg}</p>}
        {verdict && (
          <div className={`quiz-verdict ${verdict.ok ? 'ok' : 'ko'}`}>
            <strong>{verdict.ok ? '✓' : '✗'} {verdict.msg}</strong>
            {q.kind === 'melody' && <button data-listen className="btn small" onClick={() => { const t = audioNow(); q.midis.forEach((m, k) => playNote(m, 0.45, t + 0.05 + k * 0.5, 0.5)) }}>🔊 Écouter</button>}
            <button data-pedal className="btn primary" onClick={next}>{i + 1 >= quiz.length ? 'Voir le résultat' : 'Question suivante →'}</button>
          </div>
        )}
      </section>
      <AssistPiano from={48} to={84} marks={helpMarks} help={Object.keys(helpMarks).length > 0} />
    </div>
  )
}
