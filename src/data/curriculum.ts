// Parcours pour grand débutant : on joue vite de vraies mélodies, la lecture vient pas à pas.
// Chaque leçon = un objectif, quelques cartes courtes (une idée par carte), des exercices
// avec une consigne, puis un « À retenir ». La durée indiquée inclut les exercices.
import type { Letter } from '../music/notes'
import { ADVANCED_UNITS } from './curriculum-advanced.ts'

export type Exercise =
  | { kind: 'keys'; title: string; targets: Letter[]; rounds: number; howto?: string }
  | { kind: 'reading'; title: string; pool: string[]; rounds?: number; durationSec?: number; howto?: string }
  /** `measures` : ne travailler qu'un passage [de, à] (mesures comptées à partir de 1). */
  | { kind: 'piece'; title: string; pieceId: string; mode: 'wait' | 'tempo'; hands: 'both' | 'right' | 'left'; tempoPct?: number; measures?: [number, number]; printed?: boolean; howto?: string }
  /** Déchiffrage : une partition inédite générée au niveau donné (voir music/sightreading.ts). */
  | { kind: 'sight'; title: string; level: number; mode?: 'wait' | 'tempo'; printed?: boolean; howto?: string }
  /** Rythme seul : mesures tirées au hasard parmi `patterns` (« q q h », « h rq q »…), une touche au choix. */
  | { kind: 'rhythm'; title: string; patterns: string[]; bars: number; tempo?: number; beats?: number; beatType?: number; howto?: string }
  /** Oreille : l'appli joue le Do de référence puis `length` notes de `pool`, l'élève les rejoue. */
  | { kind: 'ear'; title: string; pool: string[]; length: number; rounds: number; howto?: string }
  /** Pédale : la découvrir, puis changer la pédale juste après l'accord. */
  | { kind: 'pedal'; title: string; rounds: number; howto?: string }
  /** Quiz de révision sur des leçons déjà faites (on répond en jouant). */
  | { kind: 'quiz'; title: string; lessonIds: string[]; count: number; howto?: string }
  /** Nuances : jouer doux (p), moyen (mf) ou fort (f) avec la force de frappe du piano. */
  | { kind: 'dynamics'; title: string; levels: ('p' | 'mf' | 'f')[]; rounds: number; howto?: string }

export interface LessonStep {
  title: string
  text: string[] // paragraphes ; **gras** autorisé
  /** Illustration : touches allumées sur le clavier, ou notes sur la portée. */
  keys?: string[]
  notes?: string[]
}

export interface Lesson {
  id: string
  title: string
  /** Durée estimée, exercices compris. */
  minutes: number
  /** Ce que tu sauras faire à la fin, en une phrase. */
  goal: string
  steps: LessonStep[]
  exercises: Exercise[]
  recap: string[]
  /** Conseil de posture / de travail associé (voir tips.ts). */
  tipId?: string
}
export interface Unit {
  id: string
  /** Début d'une grande partie du parcours (titre affiché au-dessus du chapitre). */
  part?: string
  title: string
  emoji: string
  lessons: Lesson[]
}

export const CURRICULUM: Unit[] = [
  {
    id: 'u0',
    part: 'Partie 1 · Les bases',
    title: 'Bien démarrer',
    emoji: '🪑',
    lessons: [
      {
        id: 'l-posture',
        title: 'S’installer au piano',
        minutes: 4,
        goal: 'Être bien assis, la main dans la bonne forme, et connaître le numéro de tes doigts.',
        steps: [
          {
            title: 'Au centre du clavier',
            text: [
              'Assieds-toi **face au milieu du clavier** : le Do central (marqué d’un point bleu sur le clavier ci-dessous) est à peu près devant ton nombril.',
              'Assieds-toi sur la **moitié avant du siège**, les **pieds à plat** au sol. Le dos est droit mais pas raide.',
            ],
            keys: ['C4'],
          },
          {
            title: 'La bonne hauteur',
            text: [
              'Laisse tomber tes bras, puis pose les mains sur les touches : tes **avant-bras sont à l’horizontale**, les coudes à la hauteur du clavier ou un peu au-dessus.',
              'Trop bas ? Ajoute un coussin. Trop près ? Recule le siège : tes coudes doivent pouvoir bouger librement devant ton corps.',
            ],
          },
          {
            title: 'La main en « bulle »',
            text: [
              'Pose ta main sur ton genou : elle prend toute seule une **forme arrondie**, comme si tu tenais une balle. C’est cette forme qu’on garde au piano.',
              'On appuie avec le **bout des doigts**, le poignet reste **souple**, à la hauteur des touches (ni cassé vers le bas, ni relevé).',
            ],
          },
          {
            title: 'Les numéros des doigts',
            text: [
              '**1 = pouce, 2 = index, 3 = majeur, 4 = annulaire, 5 = petit doigt.** C’est pareil pour les deux mains.',
              'Sur les partitions, ces petits chiffres au-dessus des notes te disent quel doigt utiliser. Essaie : tapote sur la table 1-2-3-4-5 puis 5-4-3-2-1.',
            ],
          },
        ],
        // Leçon d'installation : pas encore de touches à trouver (le Do vient juste après).
        exercises: [],
        recap: ['Assis au centre, avant-bras à l’horizontale.', 'Main arrondie, on joue avec le bout des doigts.', 'Pouce = 1 … petit doigt = 5.'],
        tipId: 'shoulders',
      },
    ],
  },
  {
    id: 'u1',
    title: 'Découvrir le clavier',
    emoji: '🎹',
    lessons: [
      {
        id: 'l-do',
        title: 'Trouver les Do',
        minutes: 3,
        goal: 'Trouver n’importe quel Do en une seconde.',
        steps: [
          {
            title: 'Grave à gauche, aigu à droite',
            text: [
              'Plus tu vas vers la **gauche**, plus le son est **grave**. Vers la **droite**, il devient **aigu**. Essaie en touchant une note à gauche, puis une à droite. (Les 4 toutes premières touches à gauche servent de télécommande à l’appli : Retour, Écouter, Suivant, Passer.)',
            ],
          },
          {
            title: 'Les groupes de touches noires',
            text: [
              'Les touches noires sont rangées par **groupes de 2** puis **groupes de 3**, encore et encore. C’est ta carte : pas besoin de gommettes !',
            ],
            keys: ['C#4', 'D#4', 'F#4', 'G#4', 'A#4'],
          },
          {
            title: 'Le Do',
            text: [
              'Le **Do** est la touche blanche juste **à gauche d’un groupe de 2 noires**. Il y en a un à chaque « étage » du clavier.',
              'Celui du milieu s’appelle le **Do central** : c’est notre point de départ pour tout le reste.',
            ],
            keys: ['C3', 'C4', 'C5'],
          },
        ],
        exercises: [{ kind: 'keys', title: 'Joue des Do', targets: ['C'], rounds: 6, howto: 'N’importe quel Do compte. Repère d’abord un **groupe de 2 noires**, puis prends la blanche à sa gauche.' }],
        recap: ['Do = à gauche des 2 noires.', 'Le Do central est au milieu, c’est le repère.'],
        tipId: 'fingertips',
      },
      {
        id: 'l-do-re-mi',
        title: 'Do, Ré, Mi',
        minutes: 4,
        goal: 'Reconnaître Do, Ré et Mi autour des 2 touches noires.',
        steps: [
          {
            title: 'Les 3 voisines',
            text: [
              'Le groupe de 2 noires est entouré de 3 blanches : **Do** (à gauche), **Ré** (au milieu, entre les deux noires), **Mi** (à droite).',
              'Astuce : **Ré est « coincé » entre les deux noires.**',
            ],
            keys: ['C4', 'D4', 'E4'],
          },
        ],
        exercises: [
          { kind: 'keys', title: 'Do, Ré ou Mi ?', targets: ['C', 'D', 'E'], rounds: 10, howto: 'Cherche toujours le groupe de 2 noires en premier, puis choisis gauche, milieu ou droite.' },
          { kind: 'ear', title: 'À l’oreille : Ré ou Mi ?', pool: ['D4', 'E4'], length: 1, rounds: 6, howto: 'L’appli joue le **Do** (le repère), puis une **note mystère** : **Ré** (la voisine, tout près) ou **Mi** (un peu plus haut). Ne rejoue pas le Do : joue **seulement la note mystère**.' },
        ],
        recap: ['Do – Ré – Mi entourent les 2 noires.', 'Ré est entre les deux noires.', 'Plus une note est loin du Do, plus l’écart s’entend.'],
        tipId: 'eyes',
      },
      {
        id: 'l-fa-si',
        title: 'Fa, Sol, La, Si',
        minutes: 4,
        goal: 'Connaître les 7 notes du clavier.',
        steps: [
          {
            title: 'Autour des 3 noires',
            text: [
              'Le groupe de **3 noires** est entouré de 4 blanches : **Fa, Sol, La, Si**. Le **Fa** est juste à gauche du groupe de 3.',
            ],
            keys: ['F4', 'G4', 'A4', 'B4'],
          },
          {
            title: 'Les 7 notes',
            text: ['Do Ré Mi Fa Sol La Si… puis on retombe sur un Do, et ça recommence ! Les 7 notes se répètent tout le long du clavier.', 'D’un Do au Do suivant, il y a 8 touches blanches : on appelle ça une **octave**.'],
            keys: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
          },
        ],
        exercises: [{ kind: 'keys', title: 'Les 7 notes', targets: ['C', 'D', 'E', 'F', 'G', 'A', 'B'], rounds: 14, howto: '2 noires → Do Ré Mi. 3 noires → Fa Sol La Si. Prends ton temps, la vitesse viendra toute seule.' }],
        recap: ['Fa est à gauche des 3 noires.', 'Do Ré Mi Fa Sol La Si, puis on recommence.'],
        tipId: 'slow',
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
        minutes: 5,
        goal: 'Lire Do, Ré et Mi sur une partition.',
        steps: [
          {
            title: 'La portée',
            text: [
              'La musique s’écrit sur une **portée** : 5 lignes qu’on compte **de bas en haut**.',
              'Plus une note est **haute** sur la portée, plus elle sonne **aigu**. C’est tout !',
            ],
          },
          {
            title: 'La clé de sol',
            text: ['Le grand symbole au début, c’est la **clé de sol**. Elle sert surtout à la **main droite**, pour les sons du milieu et de l’aigu.'],
          },
          {
            title: 'Do, Ré, Mi sur la portée',
            text: [
              '**Do central** : sous la portée, traversé par un petit trait.',
              '**Ré** : juste sous la 1re ligne. **Mi** : sur la 1re ligne.',
            ],
            notes: ['C4', 'D4', 'E4'],
          },
        ],
        exercises: [{ kind: 'reading', title: 'Lire Do, Ré, Mi', pool: ['C4', 'D4', 'E4'], rounds: 12, howto: 'Une note s’affiche : joue-la. Si tu te trompes, le clavier te montre la bonne touche — pas de panique, regarde et rejoue.' }],
        recap: ['5 lignes, comptées de bas en haut.', 'Do = petit trait sous la portée, Ré = sous la 1re ligne, Mi = sur la 1re ligne.'],
        tipId: 'score-not-hands',
      },
      {
        id: 'l-mi-re-do',
        title: 'Ton premier morceau',
        minutes: 4,
        goal: 'Jouer un petit morceau en suivant la partition.',
        steps: [
          {
            title: 'En position',
            text: ['Main droite : **pouce (1) sur Do, index (2) sur Ré, majeur (3) sur Mi**. Tes doigts restent posés sur leurs touches, même quand ils ne jouent pas.'],
            keys: ['C4', 'D4', 'E4'],
          },
          {
            title: 'Le mode attente',
            text: [
              'En **mode attente**, la partition t’attend : joue la note sous le curseur vert, il avance tout seul. Aucune pression de temps.',
              'Commence par **🔊 Écouter** (ou la touche La♯ tout à gauche du piano) pour entendre le morceau.',
              'Les notes n’ont pas toutes la même forme : c’est leur **durée**. Tête pleine (noire) = **1 temps**, tête vide (blanche) = **2 temps**.',
              'Prends l’habitude dès maintenant de **compter à voix haute** en jouant : « 1 » sur une noire, « 1-2 » sur une blanche. Le mode attente ne te pressera pas, mais ton oreille, elle, apprend déjà le rythme.',
            ],
          },
        ],
        exercises: [{ kind: 'piece', title: 'Mi, Ré, Do', pieceId: 'mi-re-do', mode: 'wait', hands: 'right', howto: 'Écoute une fois, puis joue. Regarde la partition plutôt que tes mains : tes doigts sont déjà au bon endroit.' }],
        recap: ['Un doigt par touche : 1 = Do, 2 = Ré, 3 = Mi.', 'Écouter d’abord, jouer ensuite.'],
        tipId: 'wrist',
      },
      {
        id: 'l-clair-lune',
        title: 'Au clair de la lune',
        minutes: 5,
        goal: 'Jouer ta première vraie chanson.',
        steps: [
          {
            title: 'Toujours Do, Ré, Mi',
            text: [
              'Bonne nouvelle : cette chanson n’utilise **que Do, Ré et Mi**. Tu sais déjà tout !',
              'Garde la même position : pouce sur Do. Écoute-la d’abord pour avoir la mélodie en tête.',
              'On joue ici le début (« Au clair de la lune, mon ami Pierrot »), deux fois. La suite descend sous le Do : tu la joueras un peu plus tard dans le parcours.',
            ],
            keys: ['C4', 'D4', 'E4'],
          },
        ],
        exercises: [{ kind: 'piece', title: 'Au clair de la lune', pieceId: 'clair-de-lune', mode: 'wait', hands: 'right', howto: 'Chante la mélodie dans ta tête en jouant. Si une note est difficile, recommence juste ce passage.' }],
        recap: ['Avec 3 notes, on joue déjà de vraies chansons.'],
        tipId: 'small-chunks',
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
        minutes: 7,
        goal: 'Lire de Do à Sol et placer tes 5 doigts.',
        steps: [
          {
            title: 'Ligne, espace, ligne…',
            text: [
              'Les notes montent en alternant **ligne, espace, ligne, espace**. Après Mi (1re ligne) : **Fa** dans le 1er espace, puis **Sol** sur la 2e ligne.',
            ],
            notes: ['E4', 'F4', 'G4'],
          },
          {
            title: 'La position de Do',
            text: ['Un doigt par note : **pouce sur Do … petit doigt (5) sur Sol**. Ta main couvre 5 touches sans bouger.'],
            keys: ['C4', 'D4', 'E4', 'F4', 'G4'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Lire de Do à Sol', pool: ['C4', 'D4', 'E4', 'F4', 'G4'], rounds: 15, howto: 'Repère-toi depuis une note connue : « Mi est sur la 1re ligne, celle-ci est juste au-dessus… donc Fa ».' },
          {
            kind: 'piece',
            title: 'Cinq doigts, cinq touches',
            pieceId: 'cinq-doigts',
            mode: 'wait',
            hands: 'right',
            howto: 'Tu sais lire de Do à Sol : pose le **pouce (1) sur le Do central**, puis un doigt par touche jusqu’au petit doigt (5). Lis les notes et le **chiffre du doigt** au-dessus (les noms sont écrits dessous si tu hésites). Lentement, main arrondie.',
          },
        ],
        recap: ['On monte : ligne, espace, ligne…', 'Fa = 1er espace, Sol = 2e ligne.'],
        tipId: 'pinky',
      },
      {
        id: 'l-ode',
        title: 'Ode à la joie',
        minutes: 6,
        goal: 'Jouer un grand classique avec tes 5 doigts.',
        steps: [
          {
            title: 'Beethoven en position de Do',
            text: [
              'L’**Ode à la joie** tient entièrement dans la position de Do : tes 5 doigts ne bougent pas de leurs touches.',
              'Les notes vont surtout **de voisine en voisine** : c’est plus facile qu’il n’y paraît.',
            ],
            keys: ['C4', 'D4', 'E4', 'F4', 'G4'],
          },
        ],
        exercises: [{ kind: 'piece', title: 'Ode à la joie', pieceId: 'ode-joie', mode: 'wait', hands: 'right', howto: 'Commence le pouce sur Do mais la mélodie démarre sur **Mi (doigt 3)**. Suis les chiffres de doigtés.' }],
        recap: ['5 doigts = 5 notes, la main ne bouge pas.'],
        tipId: 'breathe',
      },
      {
        id: 'l-intervalles',
        title: 'Marches et sauts',
        minutes: 7,
        goal: 'Lire plus vite en regardant l’écart entre les notes.',
        steps: [
          {
            title: 'Lire comme un pianiste',
            text: [
              'Les pianistes ne nomment pas chaque note : ils regardent **si ça monte ou si ça descend**, et **de combien**. C’est beaucoup plus rapide !',
            ],
          },
          {
            title: 'La marche (seconde)',
            text: ['D’une ligne à l’espace juste au-dessus (ou l’inverse) : c’est la note **voisine**. Au clavier, le doigt d’à côté.'],
            notes: ['C4', 'D4'],
          },
          {
            title: 'Le petit saut (tierce)',
            text: ['D’une ligne à la ligne suivante (ou d’un espace à l’espace suivant) : on **saute une note**. Au clavier, on saute un doigt : 1 → 3, 3 → 5.'],
            notes: ['E4', 'G4'],
          },
          {
            title: 'Le grand saut (quinte)',
            text: ['Du pouce au petit doigt en position de Do : Do → Sol. Sur la portée, ça fait **ligne → ligne → ligne** (deux lignes plus haut).'],
            notes: ['C4', 'G4'],
          },
        ],
        exercises: [
          { kind: 'ear', title: 'Marche, petit ou grand saut ?', pool: ['D4', 'E4', 'G4'], length: 1, rounds: 6, howto: 'Après le Do : **Ré** = marche, **Mi** = petit saut, **Sol** = grand saut. Écoute l’écart, puis joue.' },
          { kind: 'piece', title: 'Hänschen klein', pieceId: 'hanschen-klein', mode: 'wait', hands: 'right', howto: 'Avant chaque note, demande-toi : marche ou saut ? Le premier saut (Sol → Mi) est une tierce, doigts 5 → 3.' },
        ],
        recap: ['Marche = note voisine, tierce = on saute une note, quinte = du pouce au 5.', 'On lit l’écart, pas chaque nom.'],
        tipId: 'score-not-hands',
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
        minutes: 8,
        goal: 'Tenir chaque note le bon nombre de temps.',
        steps: [
          {
            title: 'La forme donne la durée',
            text: [
              '**Noire** (tête pleine) = 1 temps. **Blanche** (tête vide, avec une queue) = 2 temps. **Ronde** (tête vide, sans queue) = 4 temps.',
              'Un « temps », c’est un battement régulier, comme un pas quand tu marches.',
            ],
          },
          {
            title: 'Les mesures et le chiffrage',
            text: [
              'Les barres verticales découpent la musique en **mesures**. Le chiffre **4/4** au début veut dire : **4 temps par mesure**.',
              'Le **métronome** est un clic régulier qui donne les temps (le 1er clic de chaque mesure est plus aigu). Compte à voix haute : « **1, 2, 3, 4** ».',
            ],
          },
          {
            title: 'Le mode tempo',
            text: [
              'En **mode tempo**, la partition avance toute seule : il faut jouer **au bon moment** et **tenir** la note. Le tempo est ralenti pour commencer.',
            ],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Le rythme seul', patterns: ['q q q q', 'h h', 'w', 'q q h', 'h q q'], bars: 4, tempo: 60, howto: 'Pas de notes à lire : tape le rythme sur **n’importe quelle touche**. Appuie pile sur le clic, et **tiens** les blanches et les rondes.' },
          { kind: 'piece', title: 'Le pas du marcheur', pieceId: 'pas-du-marcheur', mode: 'tempo', hands: 'right', tempoPct: 80, howto: 'Compte « 1, 2, 3, 4 » à voix haute avec le métronome. Une ronde : tu appuies sur 1 et tu tiens jusqu’à 4.' },
        ],
        recap: ['Noire 1 temps, blanche 2, ronde 4.', '4/4 = 4 temps par mesure.', 'Compter à voix haute aide énormément.'],
        tipId: 'count-aloud',
      },
      {
        id: 'l-silences',
        title: 'Les silences',
        minutes: 6,
        goal: 'Compter les temps même quand on ne joue pas.',
        steps: [
          {
            title: 'Le silence se compte aussi',
            text: [
              'En musique, les silences ont une durée précise, comme les notes. Pendant un silence, on **lève le doigt** et on **continue de compter**.',
              '**Soupir** (petit éclair) = 1 temps. **Demi-pause** (petit rectangle posé sur la ligne) = 2 temps. **Pause** (rectangle accroché sous la ligne) = 4 temps, ou toute la mesure.',
            ],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Rythme avec silences', patterns: ['q rq q rq', 'h rh', 'q q h', 'rq q q q', 'h q rq'], bars: 4, tempo: 60, howto: 'Tape les notes, **lève la main** sur les silences. Compte à voix haute : le silence prend sa place dans le « 1, 2, 3, 4 ».' },
          { kind: 'piece', title: 'Chut… les silences', pieceId: 'silences', mode: 'tempo', hands: 'right', tempoPct: 80, howto: 'Sur chaque soupir, lève le doigt pile sur le temps. Ne te précipite pas sur la note suivante.' },
        ],
        recap: ['Soupir 1 temps, demi-pause 2, pause 4.', 'Pendant un silence : doigt levé, on compte.'],
        tipId: 'count-aloud',
      },
      {
        id: 'l-croches',
        title: 'Les croches',
        minutes: 6,
        goal: 'Jouer deux notes par temps, bien régulières.',
        steps: [
          {
            title: 'Deux notes dans un temps',
            text: [
              'Une **croche** dure **½ temps**. Deux croches reliées par une barre = 1 temps : on dit « **ti-ti** » (et « **ta** » pour une noire).',
              'Pour compter : « **1 et 2 et 3 et 4 et** ». Les croches tombent sur le chiffre et sur le « et ».',
            ],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Ta et ti-ti', patterns: ['q q e e q', 'e e q h', 'q e e q q', 'e e e e h', 'h e e q'], bars: 4, tempo: 60, howto: 'Dis « ta » sur les noires et « ti-ti » sur les croches en tapant. Les deux croches doivent être bien égales.' },
          { kind: 'piece', title: 'Les croches qui courent', pieceId: 'croches', mode: 'tempo', hands: 'right', tempoPct: 75, howto: 'Position de Do. Garde les croches régulières, comme un petit trot.' },
        ],
        recap: ['Croche = ½ temps ; 2 croches = 1 temps (« ti-ti »).', 'On compte « 1 et 2 et… ».'],
        tipId: 'slow',
      },
      {
        id: 'l-ode-tempo',
        title: 'Ode à la joie en rythme',
        minutes: 5,
        goal: 'Jouer l’Ode à la joie en mesure.',
        steps: [
          {
            title: 'Le point et la croche',
            text: [
              'Un **point** après une note la rallonge de moitié : une **noire pointée** dure 1 temps et demi.',
              'Elle est suivie d’une **croche** (½ temps, avec un petit crochet). Ensemble, elles font 2 temps : « taaa-ti ».',
            ],
          },
        ],
        exercises: [{ kind: 'piece', title: 'Ode à la joie', pieceId: 'ode-joie', mode: 'tempo', hands: 'right', tempoPct: 70, howto: 'Tu connais déjà les notes : concentre-toi sur la régularité. Mieux vaut lent et régulier que rapide et hésitant.' }],
        recap: ['Noire pointée + croche = 2 temps (« taaa-ti »).'],
        tipId: 'mistakes',
      },
      {
        id: 'l-valse',
        title: 'La valse à 3 temps',
        minutes: 6,
        goal: 'Jouer dans une mesure à 3 temps.',
        steps: [
          {
            title: 'Le chiffrage 3/4',
            text: [
              'Toutes les musiques ne marchent pas par 4. La **valse** se compte « **UN**-deux-trois, **UN**-deux-trois » : c’est le chiffrage **3/4**.',
              'Une **blanche pointée** dure 3 temps (2 + la moitié de 2) : elle remplit toute une mesure de valse.',
            ],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Rythme à 3 temps', patterns: ['h q', 'q q q', 'h.', 'q h'], bars: 4, tempo: 72, beats: 3, howto: 'Compte « UN-deux-trois » en appuyant un peu plus sur le UN. Tiens la blanche pointée sur les 3 temps.' },
          { kind: 'piece', title: 'Petite valse', pieceId: 'valse', mode: 'tempo', hands: 'right', tempoPct: 80, howto: 'Position de Do. Balance-toi un peu : UN-deux-trois.' },
        ],
        recap: ['3/4 = 3 temps par mesure (valse).', 'Blanche pointée = 3 temps.'],
        tipId: 'arm-weight',
      },
      {
        id: 'l-nuances',
        title: 'Doux, fort, lié, détaché',
        minutes: 6,
        goal: 'Donner de l’expression : jouer doux ou fort, lié ou détaché.',
        steps: [
          {
            title: 'Les nuances',
            text: [
              '**p** (*piano*) = doux. **mf** (*mezzo-forte*) = moyennement fort. **f** (*forte*) = fort. Ces lettres s’écrivent sous la portée.',
              'Doux : le doigt part **tout près** de la touche. Fort : on laisse tomber le **poids du bras**, sans raidir le doigt.',
            ],
          },
          {
            title: 'Lié ou détaché',
            text: [
              '**Lié** (*legato*) : on enchaîne les notes sans trou, le doigt suivant appuie au moment où le précédent se lève. C’est le toucher normal.',
              '**Détaché** (*staccato*, un point sur la note) : la note est courte, le doigt rebondit.',
            ],
          },
        ],
        exercises: [
          { kind: 'dynamics', title: 'Doux ou fort ?', levels: ['p', 'f'], rounds: 8, howto: 'Vise la zone colorée. Ton piano envoie la force de chaque note : l’appli la mesure.' },
          { kind: 'piece', title: 'L’écho', pieceId: 'echo', mode: 'wait', hands: 'right', howto: 'Joue les mesures **f** fort et les mesures **p** très doux, comme un écho. Garde un toucher lié.' },
        ],
        recap: ['p = doux, mf = moyen, f = fort.', 'Lié = sans trou, détaché = court.'],
        tipId: 'arm-weight',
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
        minutes: 6,
        goal: 'Lire les notes de la main gauche.',
        steps: [
          {
            title: 'Une autre clé',
            text: [
              'La main gauche lit en **clé de fa** (le symbole avec deux points). Ses deux points entourent la ligne du **Fa**.',
              'Les mêmes règles s’appliquent : ligne, espace, ligne… plus c’est haut, plus c’est aigu.',
            ],
          },
          {
            title: 'De Do à Sol',
            text: ['**Do grave** dans le 2e espace, puis Ré (3e ligne), Mi (3e espace), Fa (4e ligne), Sol (4e espace).'],
            notes: ['C3', 'E3', 'G3'],
          },
          {
            title: 'Position de Do à gauche',
            text: ['Attention, c’est inversé : **petit doigt (5) sur Do**, pouce (1) sur Sol.'],
            keys: ['C3', 'D3', 'E3', 'F3', 'G3'],
          },
        ],
        exercises: [{ kind: 'reading', title: 'Lire en clé de fa', pool: ['C3', 'D3', 'E3', 'F3', 'G3'], rounds: 15, howto: 'Repère le Fa : il est sur la ligne entre les deux points de la clé. Compte à partir de lui.' }],
        recap: ['Clé de fa : ses 2 points entourent le Fa.', 'Main gauche : 5 sur Do, 1 sur Sol.'],
        tipId: 'left-hand',
      },
      {
        id: 'l-do-central-2-cles',
        title: 'Le Do central, des deux côtés',
        minutes: 6,
        goal: 'Relier les deux portées autour du Do central.',
        steps: [
          {
            title: 'Le même Do, deux écritures',
            text: [
              'Le Do central peut s’écrire **sous la clé de sol** (avec sa petite ligne) ou **au-dessus de la clé de fa** (avec une petite ligne aussi). C’est **la même touche** !',
              'Le grand piano est une seule échelle : la clé de fa pour le bas, la clé de sol pour le haut, le Do central au milieu.',
            ],
            notes: ['C4@G', 'C4@F'],
          },
          {
            title: 'Juste en dessous',
            text: ['En clé de fa, sous le Do central : **Si** (dans l’espace au-dessus de la 5e ligne), **La** (sur la 5e ligne), puis Sol (4e espace).'],
            notes: ['A3', 'B3', 'C4@F'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Autour du Do central (clé de fa)', pool: ['F3', 'G3', 'A3', 'B3', 'C4@F'], rounds: 14, howto: 'Repère le Do central avec sa petite ligne au-dessus de la portée, et descends.' },
        ],
        recap: ['Do central = même touche, sous la clé de sol ou au-dessus de la clé de fa.'],
        tipId: 'center',
      },
      {
        id: 'l-promenade',
        title: 'Promenade main gauche',
        minutes: 7,
        goal: 'Jouer de petites mélodies à la main gauche.',
        steps: [
          {
            title: 'Deux portées',
            text: [
              'La partition a maintenant **deux portées** reliées : en haut la main droite (qui se repose ici), en bas la main gauche.',
              'Joue sans regarder ta main : elle est déjà en position de Do.',
              'Les **pauses** dans la portée du haut veulent dire : la main droite ne joue pas. Elle se repose sur tes genoux ou au bord du clavier.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Promenade', pieceId: 'promenade-mg', mode: 'wait', hands: 'left', howto: 'Petit doigt (5) sur le Do grave. Monte jusqu’au Sol avec le pouce, puis redescends.' },
          { kind: 'piece', title: 'Au clair de la lune (main gauche)', pieceId: 'clair-de-lune-mg', mode: 'wait', hands: 'left', howto: 'La même chanson qu’à droite, mais avec les doigts inversés : Do = 5, Ré = 4, Mi = 3.' },
        ],
        recap: ['Portée du haut = main droite, portée du bas = main gauche.'],
        tipId: 'relax-hand',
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
        minutes: 8,
        goal: 'Coordonner tes deux mains pour la première fois.',
        steps: [
          {
            title: 'Chaque main d’abord',
            text: ['La méthode des pianistes : on travaille **chaque main séparément**, puis on assemble. Ce n’est pas de la triche, c’est la bonne façon !'],
          },
          {
            title: 'Ensemble',
            text: [
              'Quand les deux mains jouent en même temps, **appuie les deux touches ensemble**. La gauche joue ici des notes longues : elle tient pendant que la droite chante.',
            ],
            keys: ['C3', 'G3', 'C4'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Main gauche seule', pieceId: 'clair-de-lune-2m', mode: 'wait', hands: 'left', howto: 'Juste la main gauche : Do et Sol graves, des notes longues.' },
          { kind: 'piece', title: 'Deux mains', pieceId: 'clair-de-lune-2m', mode: 'wait', hands: 'both', howto: 'Lentement. Au début de chaque mesure, les deux mains appuient ensemble.' },
        ],
        recap: ['Mains séparées d’abord, ensemble ensuite.'],
        tipId: 'symmetric',
      },
      {
        id: 'l-2m-ode',
        title: 'Ode à la joie à deux mains',
        minutes: 8,
        goal: 'Assembler l’Ode à la joie à deux mains.',
        steps: [
          {
            title: 'Ta première pièce complète',
            text: [
              'La main droite joue la mélodie que tu connais, la gauche l’accompagne avec Do et Sol.',
              'D’abord les deux mains en mode attente. Puis la main droite en tempo pendant que **l’appli joue la main gauche** pour toi : tu entends le résultat final.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Deux mains (attente)', pieceId: 'ode-joie-2m', mode: 'wait', hands: 'both', howto: 'Prends le temps de placer les deux mains à chaque changement de note à gauche.' },
          { kind: 'piece', title: 'Main droite en tempo', pieceId: 'ode-joie-2m', mode: 'tempo', hands: 'right', tempoPct: 70, howto: 'L’appli joue la main gauche. Toi, garde la mélodie bien en place avec le métronome.' },
        ],
        recap: ['Assembler : mains ensemble lentement, puis chaque main en tempo.'],
        tipId: 'listen-first',
      },
      {
        id: 'l-2m-ode-tempo',
        title: 'Ode à la joie : en mesure !',
        minutes: 8,
        goal: 'Jouer ta première pièce à deux mains, en mesure.',
        steps: [
          {
            title: 'Le grand final',
            text: [
              'D’abord la main gauche seule en tempo (l’appli joue la mélodie), puis **les deux mains ensemble**, lentement.',
              'Si tu te perds, **ne t’arrête pas** : retrouve le temps suivant. Les pianistes appellent ça « garder le fil ». Bravo d’être arrivé jusqu’ici ! 🎉',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Main gauche en tempo', pieceId: 'ode-joie-2m', mode: 'tempo', hands: 'left', tempoPct: 70, howto: 'L’appli joue la mélodie. Garde tes notes longues bien tenues.' },
          { kind: 'piece', title: 'Deux mains en tempo', pieceId: 'ode-joie-2m', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Compte « 1, 2, 3, 4 ». Si tu te perds, ne t’arrête pas : retrouve le temps suivant.' },
        ],
        recap: ['Tu sais lire, compter et jouer à deux mains. 🎉'],
        tipId: 'stretch',
      },
    ],
  },
  {
    id: 'u-accords',
    title: 'Accords, oreille et pédale',
    emoji: '🎹',
    lessons: [
      {
        id: 'l-accords',
        title: 'Tes premiers accords',
        minutes: 8,
        goal: 'Jouer plusieurs notes en même temps pour accompagner une mélodie.',
        steps: [
          {
            title: 'Un accord',
            text: [
              'Un **accord**, c’est plusieurs notes jouées **ensemble**. Sur la partition, elles sont empilées les unes sur les autres.',
              'L’accord de **Do** : Do-Mi-Sol, une note sur deux. Main gauche : **5-3-1**.',
            ],
            keys: ['C3', 'E3', 'G3'],
          },
          {
            title: 'L’accord de Sol 7',
            text: ['Pour changer d’accord sans bouger la main : **Si-Fa-Sol**, doigts **5-2-1**. Seul le 5 descend d’une touche, le 3 devient 2 et monte d’une touche.'],
            keys: ['B2', 'F3', 'G3'],
          },
          {
            title: 'Accompagner',
            text: ['La plupart des chansons se jouent avec la mélodie à droite et des accords à gauche. Tu viens d’apprendre les deux accords d’« Au clair de la lune » !'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Accords main gauche', pieceId: 'accords-mg', mode: 'wait', hands: 'left', howto: 'Appuie les trois notes pile ensemble, comme un seul geste du bras.' },
          { kind: 'piece', title: 'Au clair de la lune avec accords', pieceId: 'clair-de-lune-accords', mode: 'wait', hands: 'both', howto: 'La gauche pose l’accord au début de la mesure et le tient pendant que la droite chante.' },
        ],
        recap: ['Accord = notes jouées ensemble.', 'Do = Do-Mi-Sol (5-3-1), Sol7 = Si-Fa-Sol (5-2-1).'],
        tipId: 'arm-weight',
      },
      {
        id: 'l-oreille-impro',
        title: 'Jouer d’oreille et improviser',
        minutes: 7,
        goal: 'Retrouver une petite mélodie à l’oreille et inventer la tienne sur deux accords.',
        steps: [
          {
            title: 'Pourquoi jouer sans partition ?',
            text: [
              'Les professeurs font jouer d’oreille et improviser **dès les premiers mois** : ça relie ce que tu entends à tes doigts, et ça rend la lecture plus musicale.',
              'Pas de fausse note ici : on essaie, on écoute, on corrige.',
            ],
          },
          {
            title: 'Retrouver une mélodie',
            text: [
              'Main droite en position de Do (Do à Sol). L’appli joue le Do puis une **petite mélodie de 3 notes** : chante-la dans ta tête, puis cherche-la.',
              'Astuce : demande-toi d’abord **si ça monte ou si ça descend**, puis **marche ou saut**, comme quand tu lis.',
            ],
            keys: ['C4', 'D4', 'E4', 'F4', 'G4'],
          },
          {
            title: 'Improviser sur Do et Sol7',
            text: [
              'Main gauche : l’accord de **Do** pendant 4 temps, puis **Sol7** pendant 4 temps, en boucle.',
              'Main droite : invente une mélodie avec Do, Ré, Mi, Fa, Sol. Une seule règle : **finis sur Do** quand la gauche revient sur l’accord de Do. Ça sonne « fini » !',
              'Pour t’exercer librement : **Entraînement → Jeu libre**. L’appli écrit ce que tu joues et nomme tes accords.',
            ],
            keys: ['C3', 'E3', 'G3', 'C4', 'D4', 'E4', 'F4', 'G4'],
          },
          {
            title: 'Accompagner d’oreille',
            text: [
              'Prends une chanson que tu connais (Frère Jacques, Au clair de la lune) : joue la mélodie à droite et essaie à gauche **Do** ou **Sol7**. Si ça « frotte », change d’accord.',
              'C’est comme ça qu’on accompagne une chanson à partir d’une grille d’accords.',
            ],
          },
        ],
        exercises: [
          { kind: 'ear', title: 'Retrouve la mélodie', pool: ['D4', 'E4', 'F4', 'G4'], length: 3, rounds: 5, howto: 'L’appli joue le Do (repère) puis **3 notes** : rejoue-les dans l’ordre. Monte ou descend ? Marche ou saut ?' },
          { kind: 'piece', title: 'Au clair de la lune avec accords', pieceId: 'clair-de-lune-accords', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'En rythme cette fois : la gauche pose Do ou Sol7, la droite chante. Écoute comme l’accord change avec la mélodie.' },
        ],
        recap: ['D’oreille : sens (monte/descend), puis écart (marche/saut).', 'Improviser : Do / Sol7 à gauche, 5 notes à droite, finir sur Do.'],
        tipId: 'listen-first',
      },
      {
        id: 'l-pedale',
        title: 'La pédale de résonance',
        minutes: 7,
        goal: 'Comprendre et utiliser la pédale de ton piano.',
        steps: [
          {
            title: 'Ta pédale',
            text: [
              'Un piano à queue a trois pédales, mais la seule vraiment indispensable est celle **de droite** : la **pédale de résonance** (on dit aussi « pédale forte » ou *sustain*). Sur un piano numérique avec **une seule pédale**, c’est elle.',
              'Elle se branche à l’arrière du piano, sur la prise **Sustain** (ou *Pedal*). Quand tu l’enfonces, l’appli la voit : la pastille 🦶 s’affiche en haut de l’écran.',
            ],
          },
          {
            title: 'Ce qu’elle fait',
            text: [
              'Sur un piano acoustique, chaque corde a un **étouffoir** en feutre qui l’arrête quand tu lâches la touche. La pédale **soulève tous les étouffoirs** : les notes continuent de sonner, même doigts levés, et les cordes vibrent ensemble. Le son devient plus riche, plus « rond ».',
              'Revers de la médaille : si tu la gardes trop longtemps, les accords se **mélangent** et ça devient flou. Tout l’art est de la **changer au bon moment**.',
            ],
          },
          {
            title: 'La position du pied',
            text: [
              '**Talon posé au sol**, juste devant la pédale. C’est l’avant du pied qui appuie, comme sur l’accélérateur d’une voiture, sans lever la jambe.',
              'Le pied gauche reste à plat, un peu en arrière : il t’aide à garder l’équilibre.',
            ],
          },
        ],
        exercises: [
          { kind: 'pedal', title: 'Découvrir la pédale', rounds: 4, howto: 'Suis les consignes : enfonce, joue, relève… puis change la pédale après chaque accord.' },
          { kind: 'piece', title: 'Premiers pas avec la pédale', pieceId: 'pedale-simple', mode: 'wait', hands: 'both', howto: '« Ped. » : enfonce. « ✱ » : relève. Ici, à chaque nouvel accord, relève et renfonce aussitôt.' },
        ],
        recap: ['Une seule pédale = la pédale de résonance (droite).', 'Talon au sol, l’avant du pied appuie.', 'Pédale = les notes continuent de sonner.'],
        tipId: 'back',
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
        minutes: 5,
        goal: 'Lire toutes les notes de Do à Do.',
        steps: [
          {
            title: 'On continue de monter',
            text: ['**La** dans le 2e espace, **Si** sur la 3e ligne (celle du milieu), **Do aigu** dans le 3e espace.'],
            notes: ['A4', 'B4', 'C5'],
          },
          {
            title: 'Deux repères',
            text: ['Retiens deux phares : **Sol = 2e ligne** (la clé de sol s’enroule autour) et **Si = ligne du milieu**. Les autres se trouvent à partir d’eux.'],
            notes: ['G4', 'B4'],
          },
        ],
        exercises: [{ kind: 'reading', title: 'Lire de Do à Do', pool: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], rounds: 16, howto: 'Utilise les phares : Sol (2e ligne) et Si (ligne du milieu). Compte les marches à partir d’eux.' }],
        recap: ['Sol = 2e ligne, Si = ligne du milieu.', 'Do aigu = 3e espace.'],
        tipId: 'arm-weight',
      },
      {
        id: 'l-vous-dirai-je',
        title: 'Ah ! vous dirai-je, maman',
        minutes: 6,
        goal: 'Étirer la main pour atteindre une 6e note.',
        steps: [
          {
            title: 'Le La fait son entrée',
            text: [
              'Cette mélodie monte jusqu’au **La**, une touche de plus que ta position de Do.',
              'Solution : **Sol avec le 4e doigt, La avec le 5e**. La main s’ouvre un tout petit peu, sans se crisper.',
            ],
            keys: ['C4', 'G4', 'A4'],
          },
          {
            title: 'Retour à la maison',
            text: ['Après le La, la mélodie redescend (Sol, Fa, Fa, Mi…) : la main **reprend sa position de Do**, Fa = 4 et Sol = 5. Suis les petits chiffres, ils changent exprès.'],
            keys: ['F4', 'G4'],
          },
        ],
        exercises: [{ kind: 'piece', title: 'Ah ! vous dirai-je, maman', pieceId: 'vous-dirai-je', mode: 'wait', hands: 'right', howto: 'Le saut Do → Sol au début : regarde les doigtés (1 puis 4). Garde le poignet souple.' }],
        recap: ['Quand la mélodie sort des 5 doigts, on adapte les doigtés.'],
        tipId: 'thumb',
      },
      {
        id: 'l-gamme',
        title: 'La gamme de Do',
        minutes: 5,
        goal: 'Jouer 8 notes d’affilée grâce au passage du pouce.',
        steps: [
          {
            title: '8 notes, 5 doigts ?',
            text: [
              'Pour monter de Do à Do, on fait passer le **pouce sous la main** : Do-Ré-Mi avec 1-2-3, puis le **pouce glisse sous** et joue le Fa.',
              'On termine avec 2-3-4-5 sur Sol-La-Si-Do.',
            ],
            keys: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
          },
          {
            title: 'Le secret',
            text: ['Prépare le pouce **pendant** que tu joues Ré et Mi : il avance déjà sous la main. Le coude reste souple et suit le mouvement.'],
          },
          {
            title: 'Et pour redescendre ?',
            text: ['C’est le chemin inverse : 5-4-3-2-1 de Do aigu à Fa, puis le **3e doigt passe par-dessus le pouce** pour jouer le Mi, et on finit 2-1 sur Ré-Do.'],
          },
        ],
        exercises: [{ kind: 'piece', title: 'La gamme de Do', pieceId: 'gamme-do', mode: 'wait', hands: 'right', howto: 'Très lentement. Le passage du pouce doit être doux, sans « sauter » avec le poignet.' }],
        recap: ['Montée : 1-2-3, pouce sous la main, 1-2-3-4-5.', 'Descente : 5-4-3-2-1, le 3 passe par-dessus le pouce, 2-1.'],
        tipId: 'elbows',
      },
      {
        id: 'l-quarte-octave',
        title: 'Quarte, quinte, octave',
        minutes: 6,
        goal: 'Lire les grands sauts d’un coup d’œil grâce aux notes repères.',
        steps: [
          {
            title: 'Les notes repères',
            text: [
              'Les pianistes ne déchiffrent pas chaque note depuis le Do : ils ont quelques **repères** qu’ils reconnaissent instantanément, et lisent le reste par écart.',
              'En clé de sol : le **Do central** (petite ligne), le **Sol** (2e ligne, là où s’enroule la clé) et le **Do aigu** (3e espace). En clé de fa : le **Fa** (entre les deux points) et le **Do grave** (2e espace).',
            ],
            notes: ['C4', 'G4', 'C5'],
          },
          {
            title: 'La quarte',
            text: ['Do → Fa : on saute **deux notes**. Sur la portée, d’une ligne à un espace (ou l’inverse), assez loin. Au clavier : du pouce au 4e doigt.'],
            notes: ['C4', 'F4'],
          },
          {
            title: 'La quinte, rappel',
            text: ['Do → Sol : **ligne → ligne → ligne**. Le son est « vide », ouvert : c’est le saut le plus utilisé dans les basses.'],
            notes: ['C4', 'G4'],
          },
          {
            title: 'L’octave',
            text: [
              'Do → Do aigu : **la même note, 8 touches plus haut**. Sur la portée, une ligne d’un côté et un espace de l’autre, très loin. Au clavier : main ouverte, pouce et petit doigt.',
              'À l’oreille, une octave sonne comme la même note, en plus clair.',
            ],
            notes: ['C4', 'C5'],
          },
        ],
        exercises: [
          { kind: 'ear', title: 'Quarte, quinte ou octave ?', pool: ['F4', 'G4', 'C5'], length: 1, rounds: 6, howto: 'Après le Do : **Fa** = quarte, **Sol** = quinte (son ouvert), **Do aigu** = octave (la même note, plus haut).' },
          { kind: 'reading', title: 'Lire par les repères', pool: ['C4', 'E4', 'F4', 'G4', 'A4', 'C5'], rounds: 14, howto: 'Trouve d’abord le repère le plus proche (Do, Sol ou Do aigu), puis compte l’écart.' },
        ],
        recap: ['Repères : Do central, Sol (2e ligne), Do aigu ; Fa et Do grave en clé de fa.', 'Quarte = 2 notes sautées, quinte = 3, octave = la même note plus haut.'],
        tipId: 'score-not-hands',
      },
      {
        id: 'l-frere-jacques',
        title: 'Frère Jacques',
        minutes: 9,
        goal: 'Lire sous le Do central et changer de position en jouant.',
        steps: [
          {
            title: 'Sous le Do central',
            text: [
              'Le Do central a sa petite ligne. Juste en dessous : **Si**, accroché sous cette petite ligne, puis **La**, sur une **2e petite ligne**, et **Sol**, accroché sous celle-ci.',
              'On descend toujours ligne, espace, ligne… même en dehors de la portée.',
            ],
            notes: ['B3@G', 'A3@G', 'G3@G'],
          },
          {
            title: 'La main voyage',
            text: ['Frère Jacques change trois fois de position. On **déplace la main pendant une note longue** (la blanche juste avant), jamais au milieu d’un passage rapide. Les croches (« ti-ti ») sont celles que tu connais.'],
            keys: ['G3', 'C4'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Lire autour du Do central', pool: ['G3@G', 'A3@G', 'B3@G', 'C4', 'D4'], rounds: 12, howto: 'Repère d’abord le Do avec sa petite ligne, puis descends marche par marche.' },
          { kind: 'piece', title: 'Frère Jacques (attente)', pieceId: 'frere-jacques', mode: 'wait', hands: 'right', howto: 'Repère les changements de position (les doigtés repartent de 1). Déplace la main pendant la note longue juste avant.' },
          { kind: 'piece', title: 'Frère Jacques (tempo)', pieceId: 'frere-jacques', mode: 'tempo', hands: 'right', tempoPct: 70, howto: 'Compte « 1 et 2 et » pour les croches. Si tu rates un déplacement, continue : le prochain temps t’attend.' },
        ],
        recap: ['Sous le Do : Si, La, Sol (avec des petites lignes).', 'On déplace la main pendant une note longue.'],
        tipId: 'short-daily',
      },
      {
        id: 'l-clair-lune-complet',
        title: 'Au clair de la lune, en entier',
        minutes: 7,
        goal: 'Jouer une chanson complète avec son couplet du milieu.',
        steps: [
          {
            title: 'Le passage du milieu',
            text: [
              'Au milieu de la chanson (« Ma chandelle est morte… »), la mélodie descend sous le Do : **Ré, La, Sol** graves.',
              'La main se pose plus bas pour ce passage : **5 sur Ré, 2 sur La, 1 sur Sol**, puis elle revient en position de Do.',
            ],
            keys: ['G3', 'A3', 'D4'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Au clair de la lune (complet)', pieceId: 'clair-de-lune-complet', mode: 'wait', hands: 'right', howto: 'Repère le passage du milieu avant de commencer. Déplace la main sur la note longue qui le précède.' },
        ],
        recap: ['Une chanson = des parties qui reviennent. Repère-les avant de jouer.'],
        tipId: 'small-chunks',
      },
    ],
  },
  {
    id: 'u-noires',
    title: 'Les touches noires',
    emoji: '🎼',
    lessons: [
      {
        id: 'l-dieses',
        title: 'Le dièse ♯',
        minutes: 7,
        goal: 'Jouer et lire une touche noire.',
        steps: [
          {
            title: 'Les touches noires',
            text: [
              'Une touche noire est juste à côté d’une blanche. Le **dièse ♯** veut dire : la touche **juste à droite** (un peu plus aiguë).',
              'Fa♯ = la touche noire entre Fa et Sol.',
            ],
            keys: ['F4', 'F#4', 'G4'],
          },
          {
            title: 'Sur la partition',
            text: [
              'Le ♯ s’écrit **devant** la note, sur sa ligne ou son espace. Il reste valable **jusqu’à la fin de la mesure**.',
              'Le **bécarre ♮** annule le dièse : on revient à la touche blanche.',
            ],
            notes: ['F#4', 'F4'],
          },
          {
            title: 'La position de Ré',
            text: ['Pose le pouce sur Ré : Ré, Mi, **Fa♯**, Sol, La. Le 3e doigt joue la touche noire, un peu plus loin dans le clavier.'],
            keys: ['D4', 'E4', 'F#4', 'G4', 'A4'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Lire avec un dièse', pool: ['D4', 'E4', 'F#4', 'G4', 'A4'], rounds: 14, howto: 'Regarde s’il y a un ♯ devant la note avant de jouer.' },
          { kind: 'piece', title: 'En position de Ré', pieceId: 'position-re', mode: 'wait', hands: 'right', howto: 'Pouce sur Ré. Le 3e doigt avance un peu pour attraper le Fa♯.' },
        ],
        recap: ['♯ = la touche juste à droite.', '♮ annule l’altération ; elle vaut toute la mesure.'],
        tipId: 'fingertips',
      },
      {
        id: 'l-bemols',
        title: 'Le bémol ♭',
        minutes: 6,
        goal: 'Comprendre le bémol et la position de Fa.',
        steps: [
          {
            title: 'Le bémol',
            text: [
              'Le **bémol ♭** veut dire : la touche **juste à gauche** (un peu plus grave).',
              'Si♭ = la touche noire entre La et Si. Chaque touche noire a donc deux noms : La♯ = Si♭.',
            ],
            keys: ['A4', 'Bb4', 'B4'],
          },
          {
            title: 'La position de Fa',
            text: ['Pouce sur Fa : Fa, Sol, La, **Si♭**, Do. Le 4e doigt joue la touche noire.'],
            keys: ['F4', 'G4', 'A4', 'Bb4', 'C5'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Lire avec un bémol', pool: ['F4', 'G4', 'A4', 'Bb4', 'C5'], rounds: 14, howto: 'Le ♭ ressemble à un petit b : touche juste à gauche.' },
          { kind: 'piece', title: 'En position de Fa', pieceId: 'position-fa', mode: 'wait', hands: 'right', howto: 'Pouce sur Fa. Le 4e doigt se pose sur le Si♭, la main reste ronde.' },
        ],
        recap: ['♭ = la touche juste à gauche.', 'Une touche noire a deux noms (La♯ = Si♭).'],
        tipId: 'relax-hand',
      },
    ],
  },
]

CURRICULUM.push(...ADVANCED_UNITS)

export const ALL_LESSONS = CURRICULUM.flatMap((u) => u.lessons)
export const lessonById = (id: string) => ALL_LESSONS.find((l) => l.id === id)
export const unitOfLesson = (id: string) => CURRICULUM.find((u) => u.lessons.some((l) => l.id === id))
