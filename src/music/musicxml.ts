// Génère du MusicXML à partir d'une notation texte compacte, pour écrire facilement
// les morceaux et exercices du parcours.
//
// Une main = des mesures séparées par "|", des notes séparées par des espaces.
// Note : <hauteur>[+<hauteur>...]<durée>[.][~][:doigté[,doigté]]
//   hauteur : C4, F#4, Bb3 ; "r" = silence
//   durée   : w (ronde), h (blanche), q (noire), e (croche), s (double croche),
//             t (croche de triolet, par groupes de 3) ; "." = pointée
//   "~"     : liée à la note suivante de même hauteur (elle n'est pas rejouée)
//   "!p", "!mf", "!f"… : nuance
//   "!ped" : enfoncer la pédale · "!*" : la relever · "!ped^" : la changer (relever puis renfoncer)
//   ex. "C4q:1 D4q:2 E4h:3 | C4+E4+G4w | rh"

export interface PieceDef {
  id: string
  title: string
  composer?: string
  level: number
  tempo: number // à la noire
  beats?: number // temps par mesure (4 par défaut)
  beatType?: number // unité de temps : 4 (noire, défaut) ou 8 (croche, ex. 6/8)
  key?: number // armure : nombre de dièses (>0) ou de bémols (<0)
  pickup?: boolean // la 1re mesure est une anacrouse (incomplète)
  /** Écriture de la pédale : « Ped. … ✱ » (défaut) ou ligne avec crochets. */
  pedal?: 'sign' | 'line'
  /** Barres de reprise : passages [de, à] (mesures comptées à partir de 1) joués deux fois. */
  repeats?: [number, number][]
  rh: string
  lh?: string
  description?: string
}

const DIV = 12 // divisions par noire (divisible par 3 pour les triolets)
const DUR: Record<string, [number, string]> = {
  w: [48, 'whole'],
  h: [24, 'half'],
  q: [12, 'quarter'],
  e: [6, 'eighth'],
  s: [3, '16th'],
  t: [4, 'eighth'],
}
const TOKEN = /^((?:[A-G][#b]?\d)(?:\+[A-G][#b]?\d)*|r)([whqest])(\.?)(~?)(?::([\d,]+))?$/

/** Durée d'une mesure complète, en divisions. */
export const measureDivisions = (beats: number, beatType = 4) => (beats * 4 * DIV) / beatType

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function pitchXml(p: string): string {
  const m = /^([A-G])([#b]?)(\d)$/.exec(p)!
  const alter = m[2] === '#' ? '<alter>1</alter>' : m[2] === 'b' ? '<alter>-1</alter>' : ''
  return `<pitch><step>${m[1]}</step>${alter}<octave>${m[3]}</octave></pitch>`
}

const SHARPS = ['F', 'C', 'G', 'D', 'A', 'E', 'B']
const FLATS = ['B', 'E', 'A', 'D', 'G', 'C', 'F']
/** Altération de chaque lettre imposée par l'armure : 1, -1 ou 0. */
function keyAlters(key: number): Record<string, number> {
  const a: Record<string, number> = {}
  if (key > 0) SHARPS.slice(0, key).forEach((l) => (a[l] = 1))
  if (key < 0) FLATS.slice(0, -key).forEach((l) => (a[l] = -1))
  return a
}

/** Accidents à afficher : selon l'armure et ce qui a déjà été joué dans la mesure. */
function accidentalXml(p: string, state: Map<string, number>, key: Record<string, number>): string {
  const m = /^([A-G])([#b]?)(\d)$/.exec(p)!
  const alter = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0
  const slot = m[1] + m[3]
  const current = state.has(slot) ? state.get(slot)! : (key[m[1]] ?? 0)
  if (current === alter) return ''
  state.set(slot, alter)
  return `<accidental>${alter === 1 ? 'sharp' : alter === -1 ? 'flat' : 'natural'}</accidental>`
}

interface HandState {
  ties: Set<string> // hauteurs liées depuis la note précédente
  key: Record<string, number>
  pedalLine: boolean
}

function pedalXml(kind: 'start' | 'stop' | 'change', staff: number, line: boolean): string {
  const attrs = line ? 'line="yes" sign="no"' : 'line="no" sign="yes"'
  const one = (type: string) => `<direction placement="below"><direction-type><pedal type="${type}" ${attrs}/></direction-type><staff>${staff}</staff></direction>`
  // En écriture « Ped. ✱ », un changement s'écrit « ✱ Ped. ».
  if (kind === 'change') return line ? one('change') : one('stop') + one('start')
  return one(kind)
}

/** Convertit une mesure d'une main en XML ; renvoie aussi sa durée totale. */
function measureXml(src: string, staff: number, voice: number, full: number, hand: HandState): { xml: string; duration: number } {
  const tokens = src.trim().split(/\s+/).filter(Boolean)
  const noteCount = tokens.filter((t) => !t.startsWith('!')).length
  const acc = new Map<string, number>()
  let xml = ''
  let duration = 0
  let triplet = 0
  for (const tok of tokens) {
    // Nuance : « !p », « !mf », « !f »… s'affiche sous/au-dessus de la note suivante.
    if (tok === '!ped' || tok === '!*' || tok === '!ped^') {
      xml += pedalXml(tok === '!ped' ? 'start' : tok === '!*' ? 'stop' : 'change', staff, hand.pedalLine)
      continue
    }
    if (tok.startsWith('!')) {
      const dyn = tok.slice(1)
      if (!/^(ppp|pp|p|mp|mf|f|ff|fff)$/.test(dyn)) throw new Error(`Nuance inconnue : "${tok}"`)
      xml += `<direction placement="${staff === 1 ? 'below' : 'above'}"><direction-type><dynamics><${dyn}/></dynamics></direction-type><staff>${staff}</staff></direction>`
      continue
    }
    const m = TOKEN.exec(tok)
    if (!m) throw new Error(`Note mal écrite : "${tok}"`)
    const [, pitches, durKey, dot, tie, fingers] = m
    const [base, type] = DUR[durKey]
    const d = dot ? base * 1.5 : base
    duration += d
    const dotXml = dot ? '<dot/>' : ''
    let tuplet = ''
    let tupletN = ''
    if (durKey === 't') {
      tuplet = '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>'
      tupletN = triplet === 0 ? '<tuplet type="start" bracket="no"/>' : triplet === 2 ? '<tuplet type="stop"/>' : ''
      triplet = (triplet + 1) % 3
    } else triplet = 0
    if (pitches === 'r') {
      const whole = d === full && noteCount === 1
      hand.ties.clear()
      xml += `<note><rest${whole ? ' measure="yes"' : ''}/><duration>${d}</duration><voice>${voice}</voice>${whole ? '' : `<type>${type}</type>${dotXml}`}${tuplet}<staff>${staff}</staff>${tupletN ? `<notations>${tupletN}</notations>` : ''}</note>`
      continue
    }
    const fingerList = fingers ? fingers.split(',') : []
    const nextTies = new Set<string>()
    pitches.split('+').forEach((p, i) => {
      const stop = hand.ties.has(p)
      const start = !!tie
      if (start) nextTies.add(p)
      const tieXml = (stop ? '<tie type="stop"/>' : '') + (start ? '<tie type="start"/>' : '')
      const tiedXml = (stop ? '<tied type="stop"/>' : '') + (start ? '<tied type="start"/>' : '')
      const finger = fingerList[i] ? `<technical><fingering>${fingerList[i]}</fingering></technical>` : ''
      const notations = tiedXml + finger + (i === 0 ? tupletN : '')
      // Une note liée garde l'altération de la précédente : pas d'accident répété.
      const accXml = stop ? '' : accidentalXml(p, acc, hand.key)
      xml += `<note>${i > 0 ? '<chord/>' : ''}${pitchXml(p)}<duration>${d}</duration>${tieXml}<voice>${voice}</voice><type>${type}</type>${dotXml}${accXml}${tuplet}<staff>${staff}</staff>${notations ? `<notations>${notations}</notations>` : ''}</note>`
    })
    hand.ties = nextTies
  }
  return { xml, duration }
}

function wrap(title: string, composer: string | undefined, measures: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
<work><work-title>${esc(title)}</work-title></work>
${composer ? `<identification><creator type="composer">${esc(composer)}</creator></identification>` : ''}
<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
<part id="P1">${measures}</part>
</score-partwise>`
}

export function pieceToMusicXml(p: PieceDef): string {
  const beats = p.beats ?? 4
  const beatType = p.beatType ?? 4
  const full = measureDivisions(beats, beatType)
  const rh = p.rh.split('|')
  const lh = p.lh ? p.lh.split('|') : null
  if (lh && lh.length !== rh.length) throw new Error(`${p.id} : nombre de mesures différent entre les mains`)
  const staves = lh ? 2 : 1
  const key = keyAlters(p.key ?? 0)
  const pedalLine = p.pedal === 'line'
  const right: HandState = { ties: new Set(), key, pedalLine }
  const left: HandState = { ties: new Set(), key, pedalLine }
  let measures = ''
  rh.forEach((src, i) => {
    const num = p.pickup ? i : i + 1
    let xml = `<measure number="${num}"${p.pickup && i === 0 ? ' implicit="yes"' : ''}>`
    const repeatStart = p.repeats?.some(([a]) => a === i + 1)
    const repeatEnd = p.repeats?.some(([, b]) => b === i + 1)
    if (repeatStart) xml += `<barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward"/></barline>`
    if (i === 0) {
      xml += `<attributes><divisions>${DIV}</divisions><key><fifths>${p.key ?? 0}</fifths></key><time><beats>${beats}</beats><beat-type>${beatType}</beat-type></time>`
      xml += staves === 2 ? `<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>` : `<clef><sign>G</sign><line>2</line></clef>`
      xml += `</attributes><direction placement="above"><direction-type><words> </words></direction-type><sound tempo="${p.tempo}"/></direction>`
    }
    const r = measureXml(src, 1, 1, full, right)
    xml += r.xml
    if (lh) {
      xml += `<backup><duration>${r.duration}</duration></backup>`
      xml += measureXml(lh[i], 2, 5, full, left).xml
    }
    if (repeatEnd) xml += `<barline location="right"><bar-style>light-heavy</bar-style><repeat direction="backward"/></barline>`
    else if (i === rh.length - 1) xml += `<barline location="right"><bar-style>light-heavy</bar-style></barline>`
    measures += xml + '</measure>'
  })
  return wrap(p.title, p.composer, measures)
}

/** Durées (en divisions) de chaque mesure d'une main, pour vérifier les morceaux. */
export function handDurations(src: string): number[] {
  return src.split('|').map((m) =>
    m.trim().split(/\s+/).filter((t) => t && !t.startsWith('!')).reduce((sum, t) => {
      const x = TOKEN.exec(t)
      if (!x) throw new Error(`Note mal écrite : "${t}"`)
      const base = DUR[x[2]][0]
      return sum + (x[3] ? base * 1.5 : base)
    }, 0),
  )
}

/** Une seule note (ronde) sur une portée, pour les exercices de lecture. */
export function singleNoteXml(note: string, clef: 'G' | 'F'): string {
  const clefXml = clef === 'G' ? '<sign>G</sign><line>2</line>' : '<sign>F</sign><line>4</line>'
  const measure = `<measure number="1"><attributes><divisions>${DIV}</divisions><key><fifths>0</fifths></key><time print-object="no"><beats>4</beats><beat-type>4</beat-type></time><clef>${clefXml}</clef></attributes>
<note>${pitchXml(note)}<duration>48</duration><voice>1</voice><type>whole</type>${accidentalXml(note, new Map(), {})}</note></measure>`
  return wrap('', undefined, measure)
}

export interface PedalMark {
  /** Position dans la partition, en rondes depuis le début (comme les temps du curseur). */
  time: number
  type: 'down' | 'up' | 'change'
}

/** Repère les indications de pédale d'une partition MusicXML (y compris importée). */
export function extractPedalMarks(xml: string): PedalMark[] {
  let doc: Document
  try {
    doc = new DOMParser().parseFromString(xml, 'application/xml')
  } catch {
    return []
  }
  const part = doc.querySelector('part')
  if (!part) return []
  const marks: PedalMark[] = []
  let divisions = 1
  let measureStart = 0 // en rondes
  for (const measure of Array.from(part.children).filter((c) => c.tagName === 'measure')) {
    let pos = 0 // en divisions depuis le début de la mesure
    let maxPos = 0
    let lastDur = 0
    for (const el of Array.from(measure.children)) {
      const tag = el.tagName
      const dur = Number(el.querySelector(':scope > duration')?.textContent ?? 0)
      if (tag === 'attributes') {
        const d = el.querySelector('divisions')
        if (d) divisions = Number(d.textContent) || divisions
      } else if (tag === 'note') {
        if (el.querySelector(':scope > grace')) continue
        if (el.querySelector(':scope > chord')) {
          maxPos = Math.max(maxPos, pos - lastDur + dur)
          continue
        }
        pos += dur
        lastDur = dur
      } else if (tag === 'backup') pos -= dur
      else if (tag === 'forward') pos += dur
      else if (tag === 'direction') {
        const offset = Number(el.querySelector(':scope > offset')?.textContent ?? 0)
        for (const ped of Array.from(el.querySelectorAll('pedal'))) {
          const t = ped.getAttribute('type')
          const type = t === 'start' ? 'down' : t === 'stop' ? 'up' : t === 'change' ? 'change' : null
          if (!type) continue
          const time = measureStart + (pos + offset) / divisions / 4
          // « ✱ Ped. » au même endroit = un changement de pédale.
          const prev = marks[marks.length - 1]
          if (type === 'down' && prev && prev.type === 'up' && Math.abs(prev.time - time) < 1e-6) prev.type = 'change'
          else marks.push({ time, type })
        }
      }
      maxPos = Math.max(maxPos, pos)
    }
    measureStart += maxPos / divisions / 4
  }
  return marks
}
