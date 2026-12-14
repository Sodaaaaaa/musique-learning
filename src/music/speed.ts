// Justesse ET rapidité : pour les exercices « trouve la touche » et « lis la note », chaque manche
// rapporte 1 si elle est juste du premier coup et rapide, un peu moins si elle est lente, 0 si elle est fausse.
// Les étoiles (95 % / 80 % / 50 %) récompensent donc les réflexes, pas seulement la justesse.

export interface SpeedRule {
  /** En dessous : crédit plein (secondes). */
  fast: number
  /** Au-delà : crédit minimum (secondes). */
  slow: number
}
export const KEYS_SPEED: SpeedRule = { fast: 2, slow: 6 }
export const READING_SPEED: SpeedRule = { fast: 2.5, slow: 7 }
const MIN_CREDIT = 0.6

export function roundCredit(ok: boolean, sec: number, rule: SpeedRule): number {
  if (!ok) return 0
  if (sec <= rule.fast) return 1
  if (sec >= rule.slow) return MIN_CREDIT
  return 1 - ((1 - MIN_CREDIT) * (sec - rule.fast)) / (rule.slow - rule.fast)
}

/** Phrase de bilan : temps moyen et objectif pour 3 étoiles. */
export function speedNote(secs: number[], rule: SpeedRule): string {
  if (!secs.length) return ''
  const avg = secs.reduce((a, b) => a + b, 0) / secs.length
  const fmt = (x: number) => x.toFixed(1).replace('.', ',')
  return avg <= rule.fast
    ? `⏱ ${fmt(avg)} s par note en moyenne : rapide 👌`
    : `⏱ ${fmt(avg)} s par note en moyenne. Pour 3 étoiles : juste du premier coup et moins de ${fmt(rule.fast)} s.`
}

export type ExerciseDetails = { correct?: number; total?: number; note?: string }
