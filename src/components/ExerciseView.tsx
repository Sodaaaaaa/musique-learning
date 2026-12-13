// Affiche un exercice du parcours ou d'une séance (touches, lecture, morceau).
import type { Exercise } from '../data/curriculum'
import { pieceById } from '../data/pieces'
import { pieceToMusicXml } from '../music/musicxml'
import { KeyFinder } from './KeyFinder'
import { NoteReading } from './NoteReading'
import { ScorePlayer } from './ScorePlayer'

export function ExerciseView({ ex, onFinish }: { ex: Exercise; onFinish: (acc: number, details?: { correct: number; total: number }) => void }) {
  if (ex.kind === 'keys') return <KeyFinder targets={ex.targets} rounds={ex.rounds} onFinish={(a) => onFinish(a)} />
  if (ex.kind === 'reading') return <NoteReading pool={ex.pool} rounds={ex.durationSec ? undefined : (ex.rounds ?? 12)} durationSec={ex.durationSec} onFinish={onFinish} />
  const piece = pieceById(ex.pieceId)!
  return (
    <ScorePlayer
      xml={pieceToMusicXml(piece)}
      tempo={piece.tempo}
      initialMode={ex.mode}
      initialHands={ex.hands}
      initialTempoPct={ex.tempoPct ?? 100}
      lockMode
      onFinish={(r) => onFinish(r.accuracy)}
    />
  )
}
