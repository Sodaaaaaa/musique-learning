// Affiche un exercice du parcours ou d'une séance (touches, lecture, morceau, rythme, oreille, nuances).
import { useMemo } from 'react'
import type { Exercise } from '../data/curriculum'
import { pieceById } from '../data/pieces'
import { genSight } from '../music/sightreading'
import { pieceToMusicXml, type PieceDef } from '../music/musicxml'
import { Dynamics } from './Dynamics'
import { PedalTrainer } from './PedalTrainer'
import { EarTraining } from './EarTraining'
import { KeyFinder } from './KeyFinder'
import { NoteReading } from './NoteReading'
import { ScorePlayer } from './ScorePlayer'
import { Quiz } from './Quiz'
import type { ExerciseDetails } from '../music/speed'

/** Construit une partition de rythme : mesures tirées au hasard, toutes sur la même note (Si, ligne du milieu). */
export function rhythmPiece(patterns: string[], bars: number, tempo = 70, beats = 4, beatType = 4): PieceDef {
  const measures: string[] = []
  for (let i = 0; i < bars; i++) {
    const c = patterns.length > 1 ? patterns.filter((p) => p !== measures[i - 1]) : patterns
    measures.push(c[Math.floor(Math.random() * c.length)])
  }
  // Dernière mesure : on finit sur une valeur longue si possible
  const rh = measures.map((m) => m.split(/\s+/).map((t) => (t.startsWith('r') ? t : `B4${t}`)).join(' ')).join(' | ')
  return { id: 'rythme', title: 'Rythme', composer: 'Tape sur n’importe quelle touche', level: 1, tempo, beats, beatType, rh }
}

export function ExerciseView({ ex, onFinish, scored }: { ex: Exercise; scored?: boolean; onFinish: (acc: number, details?: ExerciseDetails) => void }) {
  // Pour le rythme : une nouvelle suite à chaque essai (le composant parent change de clé).
  // Clé stable : dans une séance, l'objet exercice est recréé à chaque note jouée (le store change) ;
  // sans ça, une nouvelle partition aléatoire était tirée à chaque note et l'exercice repartait de zéro.
  const exKey = JSON.stringify(ex)
  const sightPiece = useMemo(() => (ex.kind === 'sight' ? genSight(ex.level) : null), [exKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const sightXml = useMemo(() => (sightPiece ? pieceToMusicXml(sightPiece) : ''), [sightPiece])
  const rhythmXml = useMemo(() => (ex.kind === 'rhythm' ? pieceToMusicXml(rhythmPiece(ex.patterns, ex.bars, ex.tempo, ex.beats, ex.beatType)) : ''), [exKey]) // eslint-disable-line react-hooks/exhaustive-deps
  if (ex.kind === 'keys') return <KeyFinder targets={ex.targets} rounds={ex.rounds} onFinish={onFinish} />
  if (ex.kind === 'reading') return <NoteReading pool={ex.pool} rounds={ex.durationSec ? undefined : (ex.rounds ?? 12)} durationSec={ex.durationSec} onFinish={onFinish} />
  if (ex.kind === 'ear') return <EarTraining pool={ex.pool} length={ex.length} rounds={ex.rounds} onFinish={(a) => onFinish(a)} />
  if (ex.kind === 'quiz') return <Quiz lessonIds={ex.lessonIds} count={ex.count} onFinish={(a) => onFinish(a)} />
  if (ex.kind === 'pedal') return <PedalTrainer rounds={ex.rounds} onFinish={(a) => onFinish(a)} />
  if (ex.kind === 'dynamics') return <Dynamics levels={ex.levels} rounds={ex.rounds} onFinish={(a) => onFinish(a)} />
  if (ex.kind === 'rhythm') {
    return <ScorePlayer xml={rhythmXml} tempo={ex.tempo ?? 70} initialMode="tempo" initialHands="right" lockMode rhythmOnly onFinish={(r) => onFinish(r.accuracy)} />
  }
  if (ex.kind === 'sight' && sightPiece) {
    const hands = sightPiece.lh ? (sightPiece.rh.includes('r') && !/[A-G]/.test(sightPiece.rh) ? 'left' : 'both') : 'right'
    return <ScorePlayer xml={sightXml} tempo={sightPiece.tempo} initialMode={ex.mode ?? 'tempo'} initialHands={hands} lockMode printed={ex.printed} onFinish={(r) => onFinish(r.accuracy)} />
  }
  if (ex.kind !== 'piece') return null
  const piece = pieceById(ex.pieceId)!
  return (
    <ScorePlayer
      xml={pieceToMusicXml(piece)}
      tempo={piece.tempo}
      initialMode={ex.mode}
      initialHands={ex.hands}
      initialTempoPct={ex.tempoPct ?? 100}
      section={ex.measures}
      pieceId={ex.pieceId}
      printed={ex.printed}
      scored={scored}
      lockMode
      onFinish={(r) => onFinish(r.accuracy)}
    />
  )
}
