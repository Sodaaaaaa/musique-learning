// Quiz de révision : quelques questions par leçon, posées quelques jours après (répétition espacée).
// On répond en jouant au piano : une note lue, une touche, un accord, le début d'un morceau,
// ou, pour les questions à choix, Do / Ré / Mi / Fa = réponse 1 / 2 / 3 / 4.
import { ALL_LESSONS, lessonById } from './curriculum'
import { pieceById } from './pieces'
import { noteToMidi } from '../music/notes'

export type QuizQ =
  | { kind: 'note'; prompt: string; note: string }
  | { kind: 'key'; prompt: string; pc: number }
  | { kind: 'chord'; prompt: string; pcs: number[] }
  | { kind: 'choice'; prompt: string; options: string[]; answer: number; explain?: string; notes?: string[] }
  | { kind: 'melody'; prompt: string; midis: number[]; pieceId: string }

const C = (prompt: string, options: string[], answer: number, explain?: string, notes?: string[]): QuizQ => ({ kind: 'choice', prompt, options, answer, explain, notes })
const K = (prompt: string, pc: number): QuizQ => ({ kind: 'key', prompt, pc })
const CH = (prompt: string, pcs: number[]): QuizQ => ({ kind: 'chord', prompt, pcs })

/** Questions de cours, écrites à la main, par leçon. */
const BANK: Record<string, QuizQ[]> = {
  'l-posture': [
    C('Quel numéro porte le pouce ?', ['1', '3', '5'], 0, 'Pouce = 1, index = 2… petit doigt = 5, pour les deux mains.'),
    C('Avec quelle partie du doigt appuie-t-on ?', ['Le plat du doigt', 'Le bout du doigt', 'L’ongle'], 1),
  ],
  'l-do': [K('Joue un Do (n’importe lequel).', 0), C('Le Do est juste à gauche…', ['d’un groupe de 2 noires', 'd’un groupe de 3 noires', 'd’une noire seule'], 0)],
  'l-do-re-mi': [K('Joue un Ré.', 2), C('Quelle note est coincée entre deux touches noires ?', ['Do', 'Ré', 'Mi'], 1)],
  'l-fa-si': [K('Joue un Fa.', 5), K('Joue un La.', 9), C('D’un Do au Do suivant, il y a…', ['une octave', 'une gamme de 5 notes', 'une tierce'], 0)],
  'l-portee': [C('Combien de lignes a une portée ?', ['4', '5', '6'], 1), C('La clé de sol s’enroule autour de quelle ligne ?', ['1re (en bas)', '2e', '3e'], 1, 'La 2e ligne en partant du bas : c’est le Sol au-dessus du Do central.')],
  'l-fa-sol-lecture': [C('Une note posée SUR une ligne a…', ['la ligne qui la traverse', 'la ligne au-dessus d’elle', 'deux lignes autour'], 0)],
  'l-intervalles': [C('Do → Mi, c’est…', ['une marche (seconde)', 'un saut (tierce)', 'une octave'], 1, 'Do-Mi saute une note (Ré) : c’est une tierce.'), C('Sur la portée, une marche va…', ['d’une ligne à l’interligne voisin', 'd’une ligne à la ligne suivante', 'toujours sur la même ligne'], 0)],
  'l-rythme': [C('Combien de temps dure une blanche ?', ['1', '2', '4'], 1), C('Combien de noires dans une ronde ?', ['2', '3', '4'], 2)],
  'l-silences': [C('Le soupir est un silence qui dure…', ['1 temps', '2 temps', '4 temps'], 0), C('La pause (rectangle sous la ligne) dure…', ['1 temps', '2 temps', 'toute la mesure'], 2)],
  'l-croches': [C('Combien de croches dans une noire ?', ['2', '3', '4'], 0), C('On compte deux croches…', ['« 1 - 2 »', '« 1 et »', '« 1 - 2 - 3 »'], 1)],
  'l-valse': [C('Combien de temps dans une mesure à 3/4 ?', ['2', '3', '4'], 1), C('Une blanche pointée dure…', ['2 temps', '3 temps', '4 temps'], 1, 'Le point ajoute la moitié : 2 + 1 = 3.')],
  'l-nuances': [C('Que veut dire « p » ?', ['piano = doux', 'pédale', 'pause'], 0), C('« f » signifie…', ['fin', 'forte = fort', 'Fa'], 1)],
  'l-gamme': [C('Dans la gamme de Do à la main droite, après le Mi (doigt 3), le pouce passe sur…', ['Fa', 'Sol', 'Ré'], 0)],
  'l-dieses': [K('Joue un Fa♯.', 6), C('Un dièse ♯ fait jouer…', ['la touche juste à droite', 'la touche juste à gauche', 'une octave plus haut'], 0)],
  'l-bemols': [K('Joue un Si♭.', 10), C('Un bémol ♭ fait jouer…', ['la touche juste à droite', 'la touche juste à gauche', 'deux touches plus bas'], 1)],
  'l-cle-fa': [C('La clé de fa désigne quelle ligne ?', ['2e', '3e', '4e'], 2, 'Les deux points entourent la 4e ligne : c’est le Fa sous le Do central.'), C('En général, la clé de fa est pour…', ['la main droite', 'la main gauche', 'la pédale'], 1)],
  'l-do-central-2-cles': [C('Le Do central s’écrit…', ['sur une petite ligne entre les deux portées', 'sur la 3e ligne', 'au-dessus de la portée du haut'], 0)],
  'l-accords': [CH('Joue l’accord de Do majeur (Do, Mi, Sol ensemble).', [0, 4, 7]), C('Un accord, c’est…', ['plusieurs notes jouées ensemble', 'une note tenue longtemps', 'une note répétée'], 0)],
  'l-oreille-impro': [CH('Joue l’accord de Sol7 (Si, Fa, Sol).', [11, 5, 7]), C('Pour que ton improvisation sonne « finie », tu termines sur…', ['Do', 'Si', 'Fa'], 0, 'Le Do est la note de repos de la position de Do.')],
  'l-quarte-octave': [C('Do → Sol, c’est…', ['une tierce', 'une quinte', 'une octave'], 1), C('Une octave, c’est…', ['la même note, 8 touches plus haut', 'deux notes voisines', 'une touche noire'], 0)],
  'l-methode': [C('Un passage difficile : que faire en premier ?', ['Le jouer plus vite', 'L’isoler et le jouer lentement', 'Passer à la suite'], 1)],
  'l-position-sol': [CH('Joue l’accord de Sol majeur (Sol, Si, Ré).', [7, 11, 2])],
  'l-armure': [C('Un ♯ en début de ligne sur la ligne du Fa : on joue…', ['seulement le premier Fa♯', 'tous les Fa en Fa♯', 'aucun Fa'], 1), K('L’armure a un dièse (Fa♯). Joue la note altérée.', 6)],
  'l-position-fa': [K('En position de Fa, joue la note avec un bémol.', 10)],
  'l-transposer': [C('Transposer, c’est…', ['jouer plus fort', 'jouer la même mélodie à partir d’une autre note', 'jouer à l’envers'], 1)],
  'l-dechiffrer': [C('Pendant un déchiffrage, en cas de fausse note…', ['on s’arrête pour corriger', 'on continue sans s’arrêter', 'on recommence au début'], 1)],
  'l-liaison': [C('Deux notes de même hauteur reliées par une liaison :', ['on les joue deux fois', 'on joue la première et on tient', 'on joue plus fort'], 1)],
  'l-anacrouse': [C('L’anacrouse, c’est…', ['une mesure incomplète au début', 'un accord brisé', 'un silence long'], 0)],
  'l-deux-temps': [C('Combien de noires dans une mesure à 2/4 ?', ['2', '3', '4'], 0)],
  'l-six-huit': [C('En 6/8, on sent combien de grands temps ?', ['2', '3', '6'], 0, '6 croches groupées par 3 : deux grands temps balancés.')],
  'l-triolets': [C('Un triolet de croches, c’est…', ['3 croches dans le temps de 2', '3 noires dans une mesure', 'une croche pointée'], 0)],
  'l-syncope': [C('Une syncope, c’est…', ['un son qui démarre à contretemps et se prolonge sur le temps', 'un silence au début', 'une note piquée'], 0)],
  'l-lire-avance': [C('En lisant sur papier, tes yeux doivent être…', ['sur tes mains', 'sur la note jouée', 'un peu en avance'], 2)],
  'l-reprises': [C('Les deux points d’une barre de reprise sont…', ['du côté du passage à rejouer', 'toujours à droite', 'sous la portée'], 0)],
  'l-papier-tempo': [C('Le métronome… ', ['t’attend si tu te trompes', 'ne t’attend pas : on continue', 's’arrête à chaque mesure'], 1)],
  'l-gamme-sol': [K('Dans la gamme de Sol majeur, joue la seule note noire.', 6)],
  'l-gamme-fa': [K('Dans la gamme de Fa majeur, joue la seule note noire.', 10)],
  'l-arpeges': [C('Un arpège, c’est…', ['les notes d’un accord jouées l’une après l’autre', 'une gamme rapide', 'deux mains en même temps'], 0)],
  'l-accords-ode': [CH('Joue l’accord de Sol majeur.', [7, 11, 2]), CH('Joue l’accord de Fa majeur (Fa, La, Do).', [5, 9, 0])],
  'l-alberti': [C('La basse d’Alberti joue un accord dans l’ordre…', ['grave – aigu – milieu – aigu', 'aigu – grave – aigu – grave', 'les trois notes ensemble'], 0)],
  'l-pedale': [C('La pédale de droite (résonance)…', ['fait durer le son quand on lève les doigts', 'rend le son plus doux', 'change d’octave'], 0)],
  'l-pedale-lire': [C('Sur la partition, « Ped. » puis ✱ veut dire…', ['enfoncer puis relever la pédale', 'jouer plus fort puis plus doux', 'répéter le passage'], 0)],
  'l-pedale-syncopee': [C('Pour lier deux accords sans mélange, on change la pédale…', ['avant de jouer l’accord', 'juste après avoir joué l’accord', 'à la fin de la mesure'], 1)],
  'l-la-mineur': [CH('Joue l’accord de La mineur (La, Do, Mi).', [9, 0, 4]), C('La gamme de La mineur naturelle a combien de touches noires ?', ['0', '1', '2'], 0)],
  'l-doubles-croches': [C('Combien de doubles croches dans une noire ?', ['2', '3', '4'], 2)],
  'l-mountain-king': [C('« Staccato » (point sur la note) veut dire…', ['piqué, détaché court', 'très lié', 'tenu longtemps'], 0)],
  'l-autonomie': [C('Pour apprendre seul un morceau, on commence par…', ['le jouer en entier au tempo', 'l’écouter et repérer les passages difficiles', 'jouer les deux mains ensemble tout de suite'], 1)],
}

/** Premières notes de la main droite d'un morceau (pour « joue le début de… »). */
function melodyStart(pieceId: string, n = 5): number[] {
  const p = pieceById(pieceId)
  if (!p) return []
  const out: number[] = []
  let tied = false
  for (const tok of p.rh.replace(/\|/g, ' ').split(/\s+/)) {
    if (!tok || tok.startsWith('!')) continue
    const wasTied = tied
    tied = tok.includes('~')
    if (tok.startsWith('r') || wasTied) continue // silence, ou note liée à la précédente (pas rejouée)
    const m = /^([A-G][#b]?-?\d)/.exec(tok.split('+')[0])
    if (!m) continue
    out.push(noteToMidi(m[1]))
    if (out.length >= n) break
  }
  return out
}

const shuffle = <T,>(a: T[], seed: number) => {
  const r = [...a]
  let x = seed || 1
  for (let i = r.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) & 0x7fffffff
    const j = x % (i + 1)
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

/** Questions pour une leçon : questions de cours + questions tirées de ses exercices. */
export function questionsFor(lessonId: string, seed = Date.now()): QuizQ[] {
  const l = lessonById(lessonId)
  if (!l) return []
  const qs: QuizQ[] = [...(BANK[lessonId] ?? [])]
  for (const ex of l.exercises) {
    if (ex.kind === 'reading') for (const note of shuffle(ex.pool, seed).slice(0, 2)) qs.push({ kind: 'note', prompt: 'Joue cette note.', note })
    if (ex.kind === 'piece') {
      const p = pieceById(ex.pieceId)
      const midis = melodyStart(ex.pieceId)
      if (p && midis.length >= 4 && !qs.some((q) => q.kind === 'melody' && q.pieceId === ex.pieceId))
        qs.push({ kind: 'melody', prompt: `De mémoire : joue les ${midis.length} premières notes de « ${p.title} ».`, midis, pieceId: ex.pieceId })
    }
  }
  return shuffle(qs, seed)
}

/** Un quiz de `count` questions réparties sur plusieurs leçons. Renvoie aussi la leçon de chaque question. */
export function buildQuiz(lessonIds: string[], count = 6, seed = Date.now()): { q: QuizQ; lessonId: string }[] {
  const per = lessonIds.map((id) => questionsFor(id, seed).map((q) => ({ q, lessonId: id })))
  const out: { q: QuizQ; lessonId: string }[] = []
  for (let round = 0; out.length < count && round < 6; round++) for (const list of per) if (list[round] && out.length < count) out.push(list[round])
  return out
}

export const hasQuiz = (lessonId: string) => questionsFor(lessonId, 1).length > 0
export const QUIZ_LESSONS = () => ALL_LESSONS.filter((l) => hasQuiz(l.id)).map((l) => l.id)
