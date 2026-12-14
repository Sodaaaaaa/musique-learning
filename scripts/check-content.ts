// Vérifie les morceaux et le parcours : node scripts/check-content.ts
import { PIECES } from '../src/data/pieces.ts'
import { CURRICULUM } from '../src/data/curriculum.ts'
import { handDurations, measureDivisions, pieceToMusicXml } from '../src/music/musicxml.ts'

const errors: string[] = []
const ids = new Set<string>()
for (const p of PIECES) {
  if (ids.has(p.id)) errors.push(`${p.id} : identifiant en double`)
  ids.add(p.id)
  const full = measureDivisions(p.beats ?? 4, p.beatType ?? 4)
  try {
    pieceToMusicXml(p)
    const hands = [['rh', p.rh], ...(p.lh ? [['lh', p.lh]] : [])] as [string, string][]
    let pickup = 0
    for (const [h, src] of hands) {
      const d = handDurations(src)
      d.forEach((x, i) => {
        if (p.pickup && i === 0) {
          if (x >= full) errors.push(`${p.id} ${h} : anacrouse trop longue`)
          pickup = x
          return
        }
        if (x !== full && !(p.pickup && i === d.length - 1 && x === full - pickup)) errors.push(`${p.id} ${h} mesure ${i + (p.pickup ? 0 : 1)} : ${x / 12} temps au lieu de ${full / 12}`)
      })
    }
  } catch (e) {
    errors.push(`${p.id} : ${(e as Error).message}`)
  }
}
const lessonIds = new Set<string>()
for (const u of CURRICULUM)
  for (const l of u.lessons) {
    if (lessonIds.has(l.id)) errors.push(`leçon ${l.id} en double`)
    lessonIds.add(l.id)
    for (const ex of l.exercises) if (ex.kind === 'piece' && !ids.has(ex.pieceId)) errors.push(`leçon ${l.id} : morceau inconnu ${ex.pieceId}`)
  }
const used = new Set(CURRICULUM.flatMap((u) => u.lessons.flatMap((l) => l.exercises.flatMap((e) => (e.kind === 'piece' ? [e.pieceId] : [])))))
console.log(`${PIECES.length} morceaux (${PIECES.filter((p) => !used.has(p.id)).length} hors parcours), ${CURRICULUM.length} chapitres, ${lessonIds.size} leçons, ${Math.round(CURRICULUM.flatMap((u) => u.lessons).reduce((a, l) => a + l.minutes, 0) / 60)} h de leçons`)
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log('OK')
