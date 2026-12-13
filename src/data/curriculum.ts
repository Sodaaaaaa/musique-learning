// Parcours pour grand débutant : on joue vite de vraies mélodies, la lecture vient pas à pas.
// Chaque leçon = un objectif, quelques cartes courtes (une idée par carte), des exercices
// avec une consigne, puis un « À retenir ». La durée indiquée inclut les exercices.
import type { Letter } from '../music/notes'

export type Exercise =
  | { kind: 'keys'; title: string; targets: Letter[]; rounds: number; howto?: string }
  | { kind: 'reading'; title: string; pool: string[]; rounds?: number; durationSec?: number; howto?: string }
  | { kind: 'piece'; title: string; pieceId: string; mode: 'wait' | 'tempo'; hands: 'both' | 'right' | 'left'; tempoPct?: number; howto?: string }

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
  title: string
  emoji: string
  lessons: Lesson[]
}

export const CURRICULUM: Unit[] = [
  {
    id: 'u0',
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
              'Assieds-toi **face au milieu du clavier** : le Do central (marqué d’un point bleu à l’écran) est à peu près devant ton nombril.',
              'Assieds-toi sur la **moitié avant du siège**, les **pieds à plat** au sol. Le dos est droit mais pas raide.',
            ],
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
        exercises: [
          {
            kind: 'piece',
            title: 'Cinq doigts, cinq touches',
            pieceId: 'cinq-doigts',
            mode: 'wait',
            hands: 'right',
            howto: 'Pose le **pouce (1) sur le Do central**, puis un doigt par touche jusqu’au petit doigt (5). Joue la touche qui s’allume, lentement, en gardant la main arrondie.',
          },
        ],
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
              'Plus tu vas vers la **gauche**, plus le son est **grave**. Vers la **droite**, il devient **aigu**. Essaie en touchant les deux bouts du clavier.',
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
        minutes: 3,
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
        exercises: [{ kind: 'keys', title: 'Do, Ré ou Mi ?', targets: ['C', 'D', 'E'], rounds: 10, howto: 'Cherche toujours le groupe de 2 noires en premier, puis choisis gauche, milieu ou droite.' }],
        recap: ['Do – Ré – Mi entourent les 2 noires.', 'Ré est entre les deux noires.'],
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
            text: ['Do Ré Mi Fa Sol La Si… puis on retombe sur un Do, et ça recommence ! Les 7 notes se répètent tout le long du clavier.'],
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
              'Clique d’abord sur **🔊 Écouter** pour entendre le morceau.',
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
        minutes: 5,
        goal: 'Lire de Do à Sol et placer tes 5 doigts.',
        steps: [
          {
            title: 'Ligne, interligne, ligne…',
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
        exercises: [{ kind: 'reading', title: 'Lire de Do à Sol', pool: ['C4', 'D4', 'E4', 'F4', 'G4'], rounds: 15, howto: 'Repère-toi depuis une note connue : « Mi est sur la 1re ligne, celle-ci est juste au-dessus… donc Fa ».' }],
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
        minutes: 6,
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
            title: 'Les mesures',
            text: [
              'Les barres verticales découpent la musique en **mesures** de 4 temps. Compte à voix haute : « **1, 2, 3, 4** », avec le métronome.',
            ],
          },
          {
            title: 'Le mode tempo',
            text: [
              'En **mode tempo**, la partition avance toute seule : il faut jouer **au bon moment** et **tenir** la note. Le tempo est ralenti pour commencer.',
            ],
          },
        ],
        exercises: [{ kind: 'piece', title: 'Le pas du marcheur', pieceId: 'pas-du-marcheur', mode: 'tempo', hands: 'right', tempoPct: 80, howto: 'Compte « 1, 2, 3, 4 » à voix haute avec le métronome. Une ronde : tu appuies sur 1 et tu tiens jusqu’à 4.' }],
        recap: ['Noire 1 temps, blanche 2, ronde 4.', 'Compter à voix haute aide énormément.'],
        tipId: 'count-aloud',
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
        ],
        exercises: [{ kind: 'piece', title: 'La gamme de Do', pieceId: 'gamme-do', mode: 'wait', hands: 'right', howto: 'Très lentement. Le passage du pouce doit être doux, sans « sauter » avec le poignet.' }],
        recap: ['Montée : 1-2-3, pouce sous la main, 1-2-3-4-5.'],
        tipId: 'elbows',
      },
      {
        id: 'l-frere-jacques',
        title: 'Frère Jacques',
        minutes: 6,
        goal: 'Jouer des croches et descendre sous le Do.',
        steps: [
          {
            title: 'Les croches',
            text: ['Deux **croches** reliées par une barre se jouent **deux fois plus vite** qu’une noire : « ti-ti » pour un temps.'],
          },
          {
            title: 'Un Sol grave',
            text: ['À la fin, la mélodie descend sur le **Sol sous le Do central**. La main se déplace : regarde bien les doigtés.'],
            keys: ['G3', 'C4'],
          },
        ],
        exercises: [{ kind: 'piece', title: 'Frère Jacques', pieceId: 'frere-jacques', mode: 'wait', hands: 'right', howto: 'Repère les changements de position (les doigtés repartent de 1). Déplace la main pendant la note longue juste avant.' }],
        recap: ['2 croches = 1 temps (« ti-ti »).', 'On déplace la main pendant une note longue.'],
        tipId: 'short-daily',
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
        minutes: 10,
        goal: 'Jouer ta première pièce complète, en mesure.',
        steps: [
          {
            title: 'Ta première pièce complète',
            text: [
              'La main droite joue la mélodie que tu connais, la gauche l’accompagne avec Do et Sol.',
              'D’abord en mode attente, puis en tempo. Bravo d’être arrivé jusqu’ici ! 🎉',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Deux mains (attente)', pieceId: 'ode-joie-2m', mode: 'wait', hands: 'both', howto: 'Prends le temps de placer les deux mains à chaque changement de note à gauche.' },
          { kind: 'piece', title: 'Deux mains (tempo)', pieceId: 'ode-joie-2m', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Compte « 1, 2, 3, 4 ». Si tu te perds, ne t’arrête pas : retrouve le temps suivant.' },
        ],
        recap: ['Tu sais lire, compter et jouer à deux mains. 🎉'],
        tipId: 'stretch',
      },
    ],
  },
]

export const ALL_LESSONS = CURRICULUM.flatMap((u) => u.lessons)
export const lessonById = (id: string) => ALL_LESSONS.find((l) => l.id === id)
export const unitOfLesson = (id: string) => CURRICULUM.find((u) => u.lessons.some((l) => l.id === id))
