// Parcours pour grand débutant : on joue vite de vraies mélodies, la lecture vient pas à pas.
import type { Letter } from '../music/notes'

export type Exercise =
  | { kind: 'keys'; title: string; targets: Letter[]; rounds: number }
  | { kind: 'reading'; title: string; pool: string[]; rounds: number }
  | { kind: 'piece'; title: string; pieceId: string; mode: 'wait' | 'tempo'; hands: 'both' | 'right' | 'left'; tempoPct?: number }

export interface Lesson {
  id: string
  title: string
  intro: string[] // paragraphes ; **gras** autorisé
  exercises: Exercise[]
}
export interface Unit {
  id: string
  title: string
  emoji: string
  lessons: Lesson[]
}

export const CURRICULUM: Unit[] = [
  {
    id: 'u1',
    title: 'Découvrir le clavier',
    emoji: '🎹',
    lessons: [
      {
        id: 'l-do',
        title: 'Trouver les Do',
        intro: [
          'Regarde ton clavier : les touches noires sont rangées par **groupes de 2** et **groupes de 3**. C’est ton repère principal, pas besoin de stickers !',
          'Le **Do** est la touche blanche juste **à gauche d’un groupe de 2 touches noires**. Il y a un Do à chaque octave.',
          'Le Do le plus proche du milieu du piano s’appelle le **Do central** (ou Do 4). C’est notre point de départ.',
          'Exercice : joue un Do quand on te le demande, n’importe lequel.',
        ],
        exercises: [{ kind: 'keys', title: 'Joue des Do', targets: ['C'], rounds: 6 }],
      },
      {
        id: 'l-do-re-mi',
        title: 'Do, Ré, Mi',
        intro: [
          'Juste après le Do viennent **Ré** (entre les 2 touches noires) et **Mi** (à droite du groupe de 2).',
          'Astuce : Do-Ré-Mi entourent toujours le groupe de 2 touches noires.',
        ],
        exercises: [{ kind: 'keys', title: 'Do, Ré ou Mi ?', targets: ['C', 'D', 'E'], rounds: 10 }],
      },
      {
        id: 'l-fa-si',
        title: 'Fa, Sol, La, Si',
        intro: [
          'Autour du groupe de **3 touches noires** se trouvent **Fa, Sol, La, Si**. Le Fa est juste à gauche du groupe de 3.',
          'Tu connais maintenant les 7 notes : Do Ré Mi Fa Sol La Si… puis ça recommence !',
        ],
        exercises: [{ kind: 'keys', title: 'Les 7 notes', targets: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], rounds: 14 }],
      },
    ],
  },
  {
    id: 'u2',
    title: 'Premières notes sur la portée',
    emoji: '🎼',
    lessons: [
      {
        id: 'l-portee',
        title: 'La portée et la clé de sol',
        intro: [
          'La musique s’écrit sur une **portée** : 5 lignes. Plus la note est haute sur la portée, plus le son est aigu.',
          'La **clé de sol** (le grand symbole au début) indique la main droite et les sons plutôt aigus.',
          'Le **Do central** se place juste sous la portée, barré par une petite ligne. Le **Ré** est collé sous la 1re ligne, le **Mi** est sur la 1re ligne.',
          'Exercice : une note s’affiche, joue-la sur le piano. Si tu te trompes, le clavier à l’écran te montre la bonne touche.',
        ],
        exercises: [{ kind: 'reading', title: 'Lire Do, Ré, Mi', pool: ['C4', 'D4', 'E4'], rounds: 12 }],
      },
      {
        id: 'l-mi-re-do',
        title: 'Ton premier morceau',
        intro: [
          'Pose ta main droite sur le Do central : **pouce (1) sur Do, index (2) sur Ré, majeur (3) sur Mi**. Les petits chiffres sur la partition sont les doigts.',
          'En **mode attente**, la partition t’attend : prends ton temps, joue la note sous le curseur, il avance tout seul.',
        ],
        exercises: [{ kind: 'piece', title: 'Mi, Ré, Do', pieceId: 'mi-re-do', mode: 'wait', hands: 'right' }],
      },
      {
        id: 'l-clair-lune',
        title: 'Au clair de la lune',
        intro: ['Toujours Do, Ré, Mi… et voilà une vraie chanson ! Clique sur « Écouter » pour l’entendre avant de jouer.'],
        exercises: [{ kind: 'piece', title: 'Au clair de la lune', pieceId: 'clair-de-lune', mode: 'wait', hands: 'right' }],
      },
    ],
  },
  {
    id: 'u3',
    title: 'La position de Do',
    emoji: '✋',
    lessons: [
      {
        id: 'l-fa-sol-lecture',
        title: 'Fa et Sol sur la portée',
        intro: [
          'Les notes montent en alternant **ligne, interligne, ligne…** Après Mi (1re ligne) : **Fa** (1er interligne) puis **Sol** (2e ligne).',
          'Position de Do : un doigt par note, du pouce sur Do jusqu’au petit doigt (5) sur Sol.',
        ],
        exercises: [{ kind: 'reading', title: 'Lire de Do à Sol', pool: ['C4', 'D4', 'E4', 'F4', 'G4'], rounds: 15 }],
      },
      {
        id: 'l-ode',
        title: 'Ode à la joie',
        intro: ['Le grand classique de Beethoven, entièrement dans la position de Do.'],
        exercises: [{ kind: 'piece', title: 'Ode à la joie', pieceId: 'ode-joie', mode: 'wait', hands: 'right' }],
      },
    ],
  },
  {
    id: 'u4',
    title: 'Le rythme',
    emoji: '🥁',
    lessons: [
      {
        id: 'l-rythme',
        title: 'Rondes, blanches, noires',
        intro: [
          'La forme de la note donne sa durée : **noire** = 1 temps, **blanche** (tête vide) = 2 temps, **ronde** = 4 temps.',
          'Les barres verticales découpent la musique en **mesures** de 4 temps. Compte « 1, 2, 3, 4 » avec le métronome.',
          'En **mode tempo**, la partition avance toute seule : il faut jouer au bon moment. Le tempo est ralenti pour commencer.',
        ],
        exercises: [{ kind: 'piece', title: 'Le pas du marcheur', pieceId: 'pas-du-marcheur', mode: 'tempo', hands: 'right', tempoPct: 80 }],
      },
      {
        id: 'l-ode-tempo',
        title: 'Ode à la joie en rythme',
        intro: ['Le **point** après une note la rallonge de moitié : une noire pointée dure 1 temps et demi, suivie d’une **croche** (½ temps).'],
        exercises: [{ kind: 'piece', title: 'Ode à la joie', pieceId: 'ode-joie', mode: 'tempo', hands: 'right', tempoPct: 70 }],
      },
    ],
  },
  {
    id: 'u5',
    title: 'Toute l’octave',
    emoji: '🌈',
    lessons: [
      {
        id: 'l-la-si-lecture',
        title: 'La, Si et Do aigu',
        intro: ['On continue de monter : **La** (2e interligne), **Si** (3e ligne), **Do aigu** (3e interligne).'],
        exercises: [{ kind: 'reading', title: 'Lire de Do à Do', pool: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], rounds: 16 }],
      },
      {
        id: 'l-vous-dirai-je',
        title: 'Ah ! vous dirai-je, maman',
        intro: ['Pour atteindre le La, ta main glisse d’une touche : Sol avec le 4e doigt, La avec le 5e.'],
        exercises: [{ kind: 'piece', title: 'Ah ! vous dirai-je, maman', pieceId: 'vous-dirai-je', mode: 'wait', hands: 'right' }],
      },
      {
        id: 'l-gamme',
        title: 'La gamme de Do',
        intro: ['Pour jouer 8 notes avec 5 doigts, le **pouce passe sous la main** après le Mi : Fa se joue avec le pouce.'],
        exercises: [{ kind: 'piece', title: 'La gamme de Do', pieceId: 'gamme-do', mode: 'wait', hands: 'right' }],
      },
      {
        id: 'l-frere-jacques',
        title: 'Frère Jacques',
        intro: ['Deux **croches** reliées par une barre se jouent deux fois plus vite qu’une noire.'],
        exercises: [{ kind: 'piece', title: 'Frère Jacques', pieceId: 'frere-jacques', mode: 'wait', hands: 'right' }],
      },
    ],
  },
  {
    id: 'u6',
    title: 'La main gauche',
    emoji: '🤚',
    lessons: [
      {
        id: 'l-cle-fa',
        title: 'La clé de fa',
        intro: [
          'La main gauche lit en **clé de fa** (le symbole avec deux points). Ses deux points entourent la ligne du **Fa**.',
          'Le **Do grave** (Do 3) est dans le 2e interligne. Puis Ré (3e ligne), Mi (3e interligne), Fa (4e ligne), Sol (4e interligne).',
          'Position de Do à gauche : **petit doigt (5) sur Do**, pouce (1) sur Sol.',
        ],
        exercises: [{ kind: 'reading', title: 'Lire en clé de fa', pool: ['C3', 'D3', 'E3', 'F3', 'G3'], rounds: 15 }],
      },
      {
        id: 'l-promenade',
        title: 'Promenade main gauche',
        intro: ['La partition a maintenant deux portées : en haut la main droite (qui se repose), en bas la main gauche.'],
        exercises: [
          { kind: 'piece', title: 'Promenade', pieceId: 'promenade-mg', mode: 'wait', hands: 'left' },
          { kind: 'piece', title: 'Au clair de la lune (MG)', pieceId: 'clair-de-lune-mg', mode: 'wait', hands: 'left' },
        ],
      },
    ],
  },
  {
    id: 'u7',
    title: 'Les deux mains',
    emoji: '🙌',
    lessons: [
      {
        id: 'l-2m-lune',
        title: 'Au clair de la lune à deux mains',
        intro: [
          'On travaille d’abord **chaque main séparément**, puis ensemble. Quand les deux mains jouent en même temps, appuie les deux touches ensemble.',
        ],
        exercises: [
          { kind: 'piece', title: 'Main gauche seule', pieceId: 'clair-de-lune-2m', mode: 'wait', hands: 'left' },
          { kind: 'piece', title: 'Deux mains', pieceId: 'clair-de-lune-2m', mode: 'wait', hands: 'both' },
        ],
      },
      {
        id: 'l-2m-ode',
        title: 'Ode à la joie à deux mains',
        intro: ['Ta première pièce complète. Bravo d’être arrivé jusqu’ici ! 🎉'],
        exercises: [
          { kind: 'piece', title: 'Deux mains (attente)', pieceId: 'ode-joie-2m', mode: 'wait', hands: 'both' },
          { kind: 'piece', title: 'Deux mains (tempo)', pieceId: 'ode-joie-2m', mode: 'tempo', hands: 'both', tempoPct: 70 },
        ],
      },
    ],
  },
]

export const ALL_LESSONS = CURRICULUM.flatMap((u) => u.lessons)
export const lessonById = (id: string) => ALL_LESSONS.find((l) => l.id === id)
