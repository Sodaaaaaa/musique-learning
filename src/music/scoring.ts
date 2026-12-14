// Score façon osu!mania : chaque note reçoit un jugement selon sa précision rythmique,
// le total est ramené sur 1 000 000, avec combo et rang (SS, S, A, B, C, D).
export type Judge = 'max' | '300' | '200' | '100' | '50' | 'miss'
export const JUDGES: Judge[] = ['max', '300', '200', '100', '50', 'miss']
export const JUDGE_POINTS: Record<Judge, number> = { max: 320, '300': 300, '200': 200, '100': 100, '50': 50, miss: 0 }
export const JUDGE_LABEL: Record<Judge, string> = { max: 'MAX', '300': '300', '200': '200', '100': '100', '50': '50', miss: 'Raté' }

/** Jugement d'une note jouée `delta` secondes après (ou avant, si négatif) le moment prévu. */
export function judgeTiming(delta: number): Judge {
  const d = Math.abs(delta)
  // Fenêtres un peu plus larges que dans le jeu : un piano MIDI et le son ajoutent quelques ms.
  if (d <= 0.04) return 'max'
  if (d <= 0.075) return '300'
  if (d <= 0.115) return '200'
  if (d <= 0.165) return '100'
  return '50'
}

export type Rank = 'SS' | 'S' | 'A' | 'B' | 'C' | 'D'
export interface ScoreCard {
  counts: Record<Judge, number>
  wrong: number
  maxCombo: number
  score: number
  /** Précision « mania » (MAX et 300 valent 100 %). */
  acc: number
  rank: Rank
}

export const emptyCounts = (): Record<Judge, number> => ({ max: 0, '300': 0, '200': 0, '100': 0, '50': 0, miss: 0 })

export function scoreCard(counts: Record<Judge, number>, wrong: number, maxCombo: number): ScoreCard {
  const notes = JUDGES.reduce((a, j) => a + counts[j], 0)
  // Une fausse note compte comme une note ratée de plus.
  const denom = notes + wrong
  const pts = JUDGES.reduce((a, j) => a + counts[j] * JUDGE_POINTS[j], 0)
  const score = denom ? Math.round((1_000_000 * pts) / (320 * denom)) : 0
  const accPts = (counts.max + counts['300']) * 300 + counts['200'] * 200 + counts['100'] * 100 + counts['50'] * 50
  const acc = denom ? accPts / (300 * denom) : 0
  const rank: Rank = acc >= 0.9999 ? 'SS' : acc >= 0.95 ? 'S' : acc >= 0.9 ? 'A' : acc >= 0.8 ? 'B' : acc >= 0.7 ? 'C' : 'D'
  return { counts, wrong, maxCombo, score, acc, rank }
}

export const fmtScore = (n: number) => n.toLocaleString('fr-FR')
