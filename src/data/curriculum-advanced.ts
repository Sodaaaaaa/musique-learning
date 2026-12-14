// Parcours, 2e et 3e parties : après les bases, on avance vers de vrais morceaux.
// Partie 2 « Progresser » : nouvelles positions, rythme avancé, technique, accompagnements.
// Partie 3 « Jouer de vrais morceaux » : mineur, doubles croches, répertoire classique, styles,
// avec une méthode pour apprendre seul n'importe quel morceau.
import type { Unit } from './curriculum'

const SIGHT_HOWTO = 'Avant de jouer, 20 secondes pour regarder : la clé, l’armure, le chiffrage, les rythmes difficiles. Puis joue **sans t’arrêter**, même si tu rates une note.'

export const ADVANCED_UNITS: Unit[] = [
  // =====================================================================
  {
    id: 'u-positions',
    part: 'Partie 2 · Progresser',
    title: 'Nouvelles positions et armures',
    emoji: '🗝️',
    lessons: [
      {
        id: 'l-methode',
        title: 'Comment travailler un morceau',
        minutes: 6,
        goal: 'Connaître la méthode des pianistes pour apprendre n’importe quel morceau.',
        steps: [
          {
            title: 'Ce qui change maintenant',
            text: [
              'Tu connais les bases ! La suite du parcours t’emmène vers des morceaux plus longs et plus riches. On ne les apprend plus en une fois : on les **construit**, sur plusieurs jours.',
            ],
          },
          {
            title: 'La méthode en 5 étapes',
            text: [
              '**1. Écouter** le morceau (bouton 🔊) et repérer les parties qui se répètent.',
              '**2. Découper** : 2 à 4 mesures à la fois (la case « Boucle mesures »).',
              '**3. Mains séparées**, en mode attente, jusqu’à ce que ce soit facile.',
              '**4. Mains ensemble**, toujours en attente, puis en tempo **lent** (60–70 %).',
              '**5. Accélérer** petit à petit : coche « Tempo progressif », +5 % à chaque passage réussi.',
            ],
          },
          {
            title: 'La règle d’or',
            text: [
              'Une erreur répétée devient une habitude. **Lent et juste** vaut mieux que rapide et faux. Si tu rates deux fois le même endroit, ralentis ou travaille juste ces deux mesures.',
              'Et un morceau « su » un jour peut être fragile le lendemain : c’est normal, il se consolide en dormant !',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Mesures 1 à 4, main droite', pieceId: 'ode-accords', mode: 'wait', hands: 'right', measures: [1, 4], howto: 'Applique la méthode sur un morceau connu : juste les 4 premières mesures, main droite.' },
          { kind: 'piece', title: 'Mesures 1 à 4, main gauche', pieceId: 'ode-accords', mode: 'wait', hands: 'left', measures: [1, 4], howto: 'Les accords seuls : place bien les trois doigts avant d’appuyer.' },
          { kind: 'piece', title: 'Mesures 1 à 4, ensemble', pieceId: 'ode-accords', mode: 'wait', hands: 'both', measures: [1, 4], howto: 'Maintenant les deux mains. Tu verras : c’est plus facile après avoir travaillé chaque main.' },
        ],
        recap: ['Écouter, découper, mains séparées, ensemble lentement, accélérer.', 'Lent et juste avant rapide.'],
        tipId: 'small-chunks',
      },
      {
        id: 'l-dechiffrer',
        title: 'Déchiffrer une partition inconnue',
        minutes: 7,
        goal: 'Jouer une partition jamais vue sans t’arrêter.',
        steps: [
          {
            title: 'Le déchiffrage',
            text: [
              'Déchiffrer, c’est jouer une partition **à la première lecture**. C’est ce qui te permettra d’apprendre seul n’importe quel morceau.',
              'Le secret : **ne jamais s’arrêter**. Une fausse note passe ; un arrêt casse la musique.',
            ],
          },
          {
            title: 'Avant de jouer : la check-list',
            text: [
              '**Clé** (sol ou fa) · **armure** (dièses, bémols) · **chiffrage** (4/4, 3/4…) · **première note** et position de la main · **rythmes** difficiles.',
              'Pendant que tu joues, tes yeux regardent **un peu en avance**, jamais tes mains.',
            ],
          },
        ],
        exercises: [
          { kind: 'sight', title: 'Déchiffrage niveau 1', level: 1, howto: SIGHT_HOWTO },
          { kind: 'sight', title: 'Déchiffrage niveau 2', level: 2, howto: SIGHT_HOWTO },
          { kind: 'sight', title: 'Déchiffrage niveau 3', level: 3, howto: SIGHT_HOWTO },
        ],
        recap: ['Avant : clé, armure, chiffrage, position, rythmes.', 'Pendant : les yeux en avance, on ne s’arrête pas.'],
        tipId: 'eyes',
      },
      {
        id: 'l-position-sol',
        title: 'La position de Sol',
        minutes: 8,
        goal: 'Placer les deux mains en position de Sol.',
        steps: [
          {
            title: 'Main droite',
            text: [
              'Pouce sur le **Sol** au-dessus du Do central : Sol, La, Si, Do, Ré. Sur la portée, le Sol est sur la 2e ligne et le Ré sur la 4e.',
              'Tu verras un petit **♯** juste après la clé : c’est l’**armure**, on l’explique dans la leçon suivante. Ici, la mélodie n’a pas de Fa : tu peux l’ignorer.',
            ],
            keys: ['G4', 'A4', 'B4', 'C5', 'D5'],
          },
          {
            title: 'Main gauche',
            text: ['Petit doigt (5) sur le **Sol grave**, pouce (1) sur le Ré. En clé de fa, le Sol grave est sur la ligne du bas, le Ré sur la ligne du milieu.'],
            keys: ['G2', 'A2', 'B2', 'C3', 'D3'],
            notes: ['G2', 'D3'],
          },
          {
            title: 'Les notes de la position',
            text: ['Regarde : les notes de la main droite remontent ligne, espace, ligne… à partir de la 2e ligne.'],
            notes: ['G4', 'B4', 'D5'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Lire en position de Sol', pool: ['G4', 'A4', 'B4', 'C5', 'D5'], rounds: 14, howto: 'Le Sol est le repère : 2e ligne. Le Ré est sur la 4e ligne.' },
          { kind: 'piece', title: 'Ode à la joie en Sol', pieceId: 'ode-sol', mode: 'wait', hands: 'both', howto: 'Les mêmes doigts que l’Ode en Do, une position plus haut. La gauche joue Sol (5) et Ré (1).' },
        ],
        recap: ['Position de Sol : main droite Sol-Ré, main gauche Sol grave-Ré.'],
        tipId: 'relax-hand',
      },
      {
        id: 'l-armure',
        title: 'L’armure',
        minutes: 7,
        goal: 'Comprendre les dièses et bémols placés au début de la portée.',
        steps: [
          {
            title: 'Un dièse pour tout le morceau',
            text: [
              'Au début de la portée, juste après la clé, il y a parfois des ♯ ou des ♭ : c’est l’**armure**. Ils valent **pour tout le morceau**, sur toutes les octaves.',
              'Un ♯ sur la ligne du Fa = **tous les Fa sont dièse**. C’est l’armure de **Sol majeur**.',
            ],
            notes: ['F#4', 'F#5'],
          },
          {
            title: 'Toujours vérifier',
            text: [
              'Avant de jouer un morceau, regarde l’armure et dis-toi à voix haute : « Ici, les Fa sont dièse. » C’est l’erreur la plus fréquente chez les pianistes qui débutent !',
              'Un **bécarre ♮** dans la mesure annule l’armure jusqu’à la barre de mesure.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Petit menuet en Sol', pieceId: 'menuet-sol-facile', mode: 'wait', hands: 'both', howto: 'Avant-dernière mesure : le Fa est dièse grâce à l’armure. Le pouce glisse sur la touche noire.' },
          { kind: 'piece', title: 'Petit menuet en Sol (tempo)', pieceId: 'menuet-sol-facile', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'Compte « UN-deux-trois ». La gauche tient sa note toute la mesure.' },
        ],
        recap: ['L’armure vaut pour tout le morceau.', '1 dièse (Fa♯) = Sol majeur.'],
        tipId: 'eyes',
      },
      {
        id: 'l-position-fa',
        title: 'La position de Fa et le Si♭',
        minutes: 7,
        goal: 'Jouer en Fa majeur avec son armure à un bémol.',
        steps: [
          {
            title: 'Un bémol à l’armure',
            text: [
              'Un ♭ sur la ligne du Si = **tous les Si sont bémol** : c’est l’armure de **Fa majeur**.',
              'Main droite : pouce sur Fa, puis Sol, La, **Si♭** (4e doigt, touche noire), Do. Main gauche : 5 sur le Fa grave, 1 sur le Do.',
            ],
            keys: ['F4', 'G4', 'A4', 'Bb4', 'C5'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Lire en position de Fa', pool: ['F4', 'G4', 'A4', 'Bb4', 'C5'], rounds: 12, howto: 'Le Fa est dans le 1er espace, le Do dans le 3e.' },
          { kind: 'piece', title: 'Étude en Fa', pieceId: 'etude-fa', mode: 'wait', hands: 'both', howto: 'Le 4e doigt reste posé près du Si♭, un peu plus loin dans le clavier.' },
          { kind: 'sight', title: 'Déchiffrage', level: 2, howto: SIGHT_HOWTO },
        ],
        recap: ['1 bémol (Si♭) = Fa majeur.', 'Main droite Fa-Do, main gauche Fa grave-Do.'],
        tipId: 'fingertips',
      },
      {
        id: 'l-transposer',
        title: 'Transposer',
        minutes: 6,
        goal: 'Jouer la même mélodie dans une autre tonalité.',
        steps: [
          {
            title: 'La même chanson, plus haut',
            text: [
              '**Transposer**, c’est rejouer une mélodie en partant d’une autre note. Les écarts entre les notes ne changent pas : si tu gardes **les mêmes doigts**, la main fait le travail toute seule.',
              'Au clair de la lune en Do commence sur Do avec le pouce. En Sol, il commence sur Sol… avec le pouce !',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Au clair de la lune en Sol', pieceId: 'lune-sol', mode: 'wait', hands: 'both', howto: 'Mêmes doigts qu’en Do. Écoute : c’est la même chanson, juste plus aiguë.' },
          { kind: 'ear', title: 'Retrouver d’oreille', pool: ['D4', 'E4', 'F4', 'G4'], length: 3, rounds: 5, howto: 'Trois notes à retrouver après le Do. Chante-les dans ta tête avant de jouer.' },
        ],
        recap: ['Transposer = mêmes écarts, autre départ. Les mêmes doigts aident beaucoup.'],
        tipId: 'listen-first',
      },
    ],
  },
  // =====================================================================
  {
    id: 'u-rythme-2',
    title: 'Le rythme, niveau 2',
    emoji: '🥁',
    lessons: [
      {
        id: 'l-liaison',
        title: 'La liaison de prolongation',
        minutes: 6,
        goal: 'Tenir une note au-delà d’une mesure ou d’un temps.',
        steps: [
          {
            title: 'Une note + une note = une seule note',
            text: [
              'Un petit arc qui relie **deux notes de même hauteur** : on joue la première et on la **tient** pendant la durée de la seconde, sans la rejouer.',
              'Blanche liée à une noire = 3 temps. C’est souvent utilisé pour tenir une note **par-dessus la barre de mesure**.',
            ],
          },
          {
            title: 'À ne pas confondre',
            text: ['Un arc entre deux notes **différentes**, c’est un **legato** (on lie le son). Ici, mêmes notes = on ne rejoue pas.'],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Rythmes liés', patterns: ['h~ q q', 'q q h', 'q h~ q', 'h h', 'w'], bars: 4, tempo: 66, howto: 'Sur une note liée, **garde le doigt enfoncé** : tu ne rappuies pas.' },
          { kind: 'piece', title: 'Les cloches', pieceId: 'cloches', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'Compte à voix haute pendant les notes liées : « 1, 2, 3 » sans bouger le doigt.' },
        ],
        recap: ['Liaison entre deux notes identiques = on tient sans rejouer.'],
        tipId: 'count-aloud',
      },
      {
        id: 'l-deux-temps',
        title: 'La mesure à 2 temps',
        minutes: 5,
        goal: 'Jouer une marche à 2/4.',
        steps: [
          {
            title: '2/4 : gauche, droite',
            text: ['Le chiffrage **2/4** = 2 temps par mesure. C’est la mesure des **marches** : « UN-deux, UN-deux », comme des pas.'],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Rythmes à 2 temps', patterns: ['q q', 'h', 'e e q', 'q e e', 'e e e e', 'q rq'], bars: 4, tempo: 80, beats: 2, howto: 'Marche sur place si tu veux : un pas par temps.' },
          { kind: 'piece', title: 'Petite marche', pieceId: 'marche', mode: 'tempo', hands: 'both', tempoPct: 80, howto: 'Bien régulier, comme un soldat. La gauche fait « boum-tchac ».' },
        ],
        recap: ['2/4 = 2 temps par mesure (marche).'],
        tipId: 'wrist',
      },
      {
        id: 'l-doubles-croches',
        title: 'Les doubles croches',
        minutes: 6,
        goal: 'Jouer quatre notes égales dans un temps.',
        steps: [
          {
            title: 'Quatre dans un',
            text: [
              'Une **double croche** (deux barres) = ¼ de temps. Quatre doubles croches = une noire. On compte « **1**-i-et-a, **2**-i-et-a » ou on dit « **ti-ki-ti-ki** ».',
              'Pour les jouer vite et égales : doigts **près des touches**, petits mouvements, et surtout **commencer lentement**.',
            ],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Doubles croches', patterns: ['s s s s q h', 'q s s s s h', 'e s s q q q', 's s s s s s s s h', 'q q s s s s q'], bars: 4, tempo: 56, howto: '« Ti-ki-ti-ki » sur un temps, bien égal.' },
          { kind: 'piece', title: 'Le galop', pieceId: 'galop', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Doigts ronds et légers. Coche « Tempo progressif » et reviens-y plusieurs jours.' },
        ],
        recap: ['Double croche = ¼ de temps (« ti-ki-ti-ki »).', 'Vitesse = lenteur + régularité, plusieurs jours.'],
        tipId: 'slow',
      },
      {
        id: 'l-anacrouse',
        title: 'L’anacrouse',
        minutes: 6,
        goal: 'Commencer un morceau avant le premier temps.',
        steps: [
          {
            title: 'Une mesure incomplète au début',
            text: [
              'Certaines mélodies commencent par une ou deux notes **avant le premier temps fort** : c’est l’**anacrouse**. Comme quand on dit « Joyeux an-**ni**-versaire » : l’accent tombe sur « ni ».',
              'La première mesure est incomplète, et la dernière la complète.',
            ],
          },
          {
            title: 'Le rythme pointé',
            text: ['« Joy-eux » se joue **croche pointée + double croche** : la première note est longue, la deuxième très courte, comme un petit rebond.'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Joyeux anniversaire (main droite)', pieceId: 'anniversaire', mode: 'wait', hands: 'right', howto: 'Les doigtés changent souvent : suis les chiffres. Le grand saut vers le Sol aigu se prépare pendant la blanche.' },
          { kind: 'piece', title: 'Joyeux anniversaire (deux mains)', pieceId: 'anniversaire', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Le métronome compte « 1, 2, 3 » puis tu démarres sur le « 3 ». La gauche entre sur le premier temps fort.' },
        ],
        recap: ['Anacrouse = notes avant le 1er temps.', 'Croche pointée + double = long-court.'],
        tipId: 'listen-first',
      },
      {
        id: 'l-six-huit',
        title: 'La mesure à 6/8',
        minutes: 7,
        goal: 'Sentir le balancement de la mesure à 6/8.',
        steps: [
          {
            title: 'Deux grands temps en trois',
            text: [
              'En **6/8**, l’unité est la croche : 6 croches par mesure, regroupées par **3**. On compte « **UN**-deux-trois-**QUATRE**-cinq-six » : deux grands temps qui balancent, comme une barque.',
              'Une **noire pointée** = 3 croches = un grand temps. Une noire + une croche = « taaa-ti ».',
            ],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Rythmes en 6/8', patterns: ['q. q.', 'q e q e', 'e e e q.', 'q e e e e', 'h.'], bars: 4, tempo: 60, beats: 6, beatType: 8, howto: 'Le métronome clique sur chaque croche ; le 1 et le 4 sont les temps forts.' },
          { kind: 'piece', title: 'Row, row, row your boat', pieceId: 'row-boat', mode: 'tempo', hands: 'both', tempoPct: 80, howto: 'Balance-toi : UN-deux-trois, QUATRE-cinq-six. La gauche tient une note par mesure.' },
        ],
        recap: ['6/8 = 6 croches en deux groupes de 3.', 'Noire pointée = un grand temps.'],
        tipId: 'breathe',
      },
      {
        id: 'l-triolets',
        title: 'Les triolets',
        minutes: 6,
        goal: 'Jouer trois notes égales dans un temps.',
        steps: [
          {
            title: 'Trois dans un',
            text: [
              'Un **triolet** = 3 croches dans le temps d’une noire, marquées d’un petit **3**. On dit « **tri-o-let** » sur un temps, bien régulier.',
              'Alterne pour sentir la différence : « ti-ti » (2 croches) puis « tri-o-let » (3).',
            ],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Triolets', patterns: ['t t t q h', 'q t t t h', 't t t t t t h', 'q q t t t q', 'e e t t t h'], bars: 4, tempo: 60, howto: 'Dis « tri-o-let » à voix haute pendant que tu tapes. Les trois notes sont égales.' },
          { kind: 'piece', title: 'Petit swing', pieceId: 'petit-swing', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'Les triolets montent en douceur vers la note longue.' },
        ],
        recap: ['Triolet = 3 notes égales dans un temps (« tri-o-let »).'],
        tipId: 'slow',
      },
      {
        id: 'l-syncope',
        title: 'La syncope',
        minutes: 8,
        goal: 'Jouer à contretemps sans perdre la pulsation.',
        steps: [
          {
            title: 'L’accent déplacé',
            text: [
              'Une **syncope**, c’est une note qui commence **entre deux temps** et se prolonge sur le temps suivant : croche-noire-croche, « ti-**taa**-ti ».',
              'C’est le cœur du jazz, du gospel et du ragtime. Le secret : ton pied (ou ta main gauche) garde les temps bien réguliers pendant que la droite joue « à côté ».',
            ],
          },
        ],
        exercises: [
          { kind: 'rhythm', title: 'Syncopes', patterns: ['e q e h', 'q e q e q', 'e q e q q', 'q q e q e', 'h e q e'], bars: 4, tempo: 66, howto: 'Tape du pied sur chaque temps, et la main entre les temps.' },
          { kind: 'piece', title: 'Oh when the Saints', pieceId: 'saints', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'Chaque phrase commence après un silence : compte « 1 » dans ta tête, puis joue sur « 2 ».' },
          { kind: 'piece', title: 'Contretemps', pieceId: 'syncopes', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'La gauche joue bien sur les temps : écoute-la, la droite se cale autour.' },
        ],
        recap: ['Syncope = note entre les temps, prolongée (« ti-taa-ti »).', 'La pulsation reste régulière.'],
        tipId: 'count-aloud',
      },
    ],
  },
  // =====================================================================
  {
    id: 'u-papier',
    title: 'Lire sur une partition imprimée',
    emoji: '📄',
    lessons: [
      {
        id: 'l-lire-avance',
        title: 'Sans curseur : lire en avance',
        minutes: 8,
        goal: 'Suivre une partition qui ne bouge pas, sans curseur, les yeux une mesure en avance.',
        steps: [
          {
            title: 'Sur papier, rien ne t’aide',
            text: [
              'Dans l’appli, un **curseur vert** suit les notes et la partition **défile toute seule**. C’est confortable, mais une vraie partition imprimée ne fait rien de tout ça.',
              'Le bouton **📄 Partition imprimée** enlève tout : pas de curseur, pas de défilement, pas de noms de notes, pas de touches allumées, pas de couleurs pendant le jeu. Tu découvres ton résultat **à la fin**, comme avec un professeur.',
            ],
          },
          {
            title: 'Les yeux en avance',
            text: [
              'Quand tu joues une note, tes yeux doivent déjà être sur **la suivante**, puis rapidement sur **la mesure suivante**. C’est comme lire un texte à voix haute : on lit les mots d’après pendant qu’on prononce ceux-ci.',
              'Repère le chemin avant de jouer : la partition se lit **ligne par ligne** (on appelle chaque ligne un **système**). À la fin d’une ligne, l’œil saute **au début de la ligne suivante** : prépare ce saut une ou deux notes avant.',
              'Le **numéro de mesure** au début de chaque ligne t’aide à te repérer si tu te perds.',
            ],
          },
          {
            title: 'Si tu te perds',
            text: [
              'Sur papier, tu peux te perdre : c’est normal. Ne cherche pas la note manquée : retrouve **le début de la mesure suivante** et repars avec le métronome.',
              'Astuce : pose un doigt de la main libre sous la partition au début, puis fais-le de moins en moins.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Ode à la joie, sans curseur', pieceId: 'ode-joie', mode: 'tempo', hands: 'right', tempoPct: 70, printed: true, howto: 'Un morceau que tu connais : cette fois sans curseur. Suis chaque mesure du regard et compte « 1, 2, 3, 4 ».' },
          { kind: 'piece', title: 'Promenade sur deux lignes (avec curseur)', pieceId: 'lecture-papier-1', mode: 'wait', hands: 'right', howto: 'D’abord avec l’aide habituelle. Repère les endroits où on change de ligne.' },
          { kind: 'piece', title: 'Promenade sur deux lignes (papier)', pieceId: 'lecture-papier-1', mode: 'tempo', hands: 'right', tempoPct: 70, printed: true, howto: 'Maintenant sans curseur. Prépare le saut de ligne : tes yeux arrivent au bout de la ligne avant tes doigts.' },
        ],
        recap: ['Sur papier : pas de curseur, pas de défilement.', 'Les yeux une note, puis une mesure en avance.', 'Perdu ? On repart au début de la mesure suivante.'],
        tipId: 'score-not-hands',
      },
      {
        id: 'l-reprises',
        title: 'Les barres de reprise',
        minutes: 7,
        goal: 'Suivre une partition avec des barres de reprise sans te perdre.',
        steps: [
          {
            title: 'Rejouer un passage',
            text: [
              'Pour gagner de la place, les partitions imprimées n’écrivent pas deux fois un passage répété. On utilise des **barres de reprise** : une double barre épaisse avec **deux points**.',
              'Les deux points sont **du côté du passage à rejouer**. Barre **‖:** au début du passage, barre **:‖** à la fin. Arrivé à **:‖**, tes yeux **remontent** jusqu’à **‖:** (ou au tout début s’il n’y en a pas) et tu rejoues le passage, puis tu continues.',
            ],
          },
          {
            title: 'Ce que fait l’appli',
            text: [
              'L’appli suit les reprises : le curseur remonte tout seul. En mode **📄 imprimée**, c’est à toi de faire le saut avec les yeux, sans t’arrêter.',
              'Le saut est comme un changement de ligne : prépare-le une ou deux notes avant d’arriver à la barre.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Au clair de la lune avec reprise', pieceId: 'lune-reprise', mode: 'wait', hands: 'right', howto: 'Quatre mesures écrites, huit jouées : à la barre de reprise, remonte au début.' },
          { kind: 'piece', title: 'Frère Jacques en reprises', pieceId: 'frere-jacques-reprises', mode: 'wait', hands: 'both', howto: 'Chaque mesure est jouée deux fois. Suis le curseur et regarde comment il remonte.' },
          { kind: 'piece', title: 'Frère Jacques en reprises (papier)', pieceId: 'frere-jacques-reprises', mode: 'tempo', hands: 'right', tempoPct: 75, printed: true, howto: 'Sans curseur : à chaque **:‖**, rejoue la mesure une fois, puis passe à la suivante.' },
        ],
        recap: ['‖: … :‖ = on joue le passage deux fois.', 'Les deux points sont du côté du passage à rejouer.', 'Prépare le saut avant d’arriver à la barre.'],
        tipId: 'small-chunks',
      },
      {
        id: 'l-papier-tempo',
        title: 'Jouer sur papier au bon tempo',
        minutes: 9,
        goal: 'Jouer une partition imprimée du début à la fin, au tempo, sans t’arrêter.',
        steps: [
          {
            title: 'Avant de jouer',
            text: [
              'Regarde l’**indication de tempo** et le **chiffrage**. Lis la partition en entier en silence : clé, armure, rythmes, sauts de ligne, reprises.',
              'Écoute le **décompte** du métronome (une mesure de clics) en comptant dans ta tête : tu commences sur le « 1 » suivant.',
            ],
          },
          {
            title: 'Pendant',
            text: [
              'Le métronome est le chef d’orchestre : il ne t’attend pas. **Compte** les temps en jouant, à voix basse si tu peux.',
              'Une fausse note ? **Continue**. Un trou ? **Retrouve le temps suivant**. S’arrêter pour corriger est une habitude à perdre : sur scène, on ne recommence pas.',
              'Commence à **70 %** du tempo, puis monte de 10 % à chaque passage réussi : c’est ta fiche de **maîtrise** du morceau qui garde la trace du tempo atteint.',
            ],
          },
          {
            title: 'Avec une vraie feuille',
            text: [
              'Sur la page d’un morceau, en mode **📄 Partition imprimée**, le lien **🖨 Imprimer cette partition** sort la partition sur papier. Pose-la sur le pupitre et joue avec l’appli ouverte à côté : elle écoute, toi tu lis la feuille.',
              'Pour qu’un morceau soit **maîtrisé** (palier 6/6), il faut l’avoir joué au tempo deux jours différents **et** sur partition imprimée.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Promenade à deux mains (attente)', pieceId: 'lecture-papier-1', mode: 'wait', hands: 'both', howto: 'Mets les notes en place à deux mains, avec l’aide.' },
          { kind: 'piece', title: 'Promenade à deux mains (papier, 80 %)', pieceId: 'lecture-papier-1', mode: 'tempo', hands: 'both', tempoPct: 80, printed: true, howto: 'Décompte, puis on ne s’arrête plus jusqu’à la double barre finale.' },
          { kind: 'sight', title: 'Déchiffrage sur papier', level: 3, mode: 'tempo', printed: true, howto: SIGHT_HOWTO },
        ],
        recap: ['Avant : tempo, chiffrage, lecture silencieuse.', 'Pendant : on compte, on ne s’arrête jamais.', 'On commence lent et on monte de 10 % à chaque réussite.'],
        tipId: 'count-aloud',
      },
    ],
  },
  // =====================================================================
  {
    id: 'u-technique',
    title: 'Technique : gammes et arpèges',
    emoji: '🏃',
    lessons: [
      {
        id: 'l-gamme-sol',
        title: 'La gamme de Sol majeur',
        minutes: 6,
        goal: 'Jouer la gamme de Sol avec son Fa♯.',
        steps: [
          {
            title: 'Comme en Do',
            text: [
              'Les gammes sont l’échauffement des pianistes : elles rendent les doigts **rapides et égaux**. Sol majeur se joue avec **les mêmes doigts que Do** : 1-2-3, pouce dessous, 1-2-3-4-5.',
              'Le **Fa♯** (de l’armure) tombe sur le 4e doigt, juste avant le Sol final.',
            ],
            keys: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Gamme de Sol', pieceId: 'gamme-sol', mode: 'wait', hands: 'right', howto: 'Le pouce passe sous le 3 pour jouer le Do. Garde le poignet immobile.' },
          { kind: 'piece', title: 'Gamme de Sol (tempo)', pieceId: 'gamme-sol', mode: 'tempo', hands: 'right', tempoPct: 80, howto: 'Toutes les notes égales, comme un collier de perles.' },
        ],
        recap: ['Sol majeur : un Fa♯, mêmes doigtés que Do.'],
        tipId: 'thumb',
      },
      {
        id: 'l-gamme-mg',
        title: 'La gamme à la main gauche',
        minutes: 6,
        goal: 'Jouer la gamme de Do à la main gauche.',
        steps: [
          {
            title: 'Le miroir',
            text: [
              'À gauche, on monte avec **5-4-3-2-1**, puis le **3 passe par-dessus le pouce** et on termine 2-1.',
              'En redescendant : 1-2-3, le **pouce passe dessous**, puis 1-2-3-4-5.',
            ],
            keys: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Gamme de Do main gauche', pieceId: 'gamme-do-mg', mode: 'wait', hands: 'left', howto: 'Le 3 enjambe le pouce en douceur, sans lever le coude.' },
          { kind: 'piece', title: 'Gamme main gauche (tempo)', pieceId: 'gamme-do-mg', mode: 'tempo', hands: 'left', tempoPct: 80, howto: 'Écoute l’égalité des notes, surtout au passage du pouce.' },
        ],
        recap: ['Main gauche en montant : 5-4-3-2-1, 3-2-1.'],
        tipId: 'left-hand',
      },
      {
        id: 'l-arpeges',
        title: 'Les arpèges',
        minutes: 6,
        goal: 'Égrener un accord sur une octave.',
        steps: [
          {
            title: 'Un accord, note par note',
            text: [
              'Un **arpège**, c’est un accord joué une note après l’autre : Do-Mi-Sol-Do avec **1-2-3-5**. La main s’ouvre sur toute l’octave, sans se crisper.',
              'On en entend partout : en accompagnement, dans les introductions, chez Bach…',
            ],
            keys: ['C4', 'E4', 'G4', 'C5'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Arpèges', pieceId: 'arpeges-do', mode: 'wait', hands: 'both', howto: 'La main reste souple et ouverte. À la fin, les quatre notes ensemble.' },
          { kind: 'piece', title: 'Arpèges (tempo)', pieceId: 'arpeges-do', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'Laisse le poignet accompagner le mouvement, comme une vague.' },
        ],
        recap: ['Arpège = accord égrené ; Do-Mi-Sol-Do avec 1-2-3-5.'],
        tipId: 'wrist',
      },
      {
        id: 'l-hanon',
        title: 'L’exercice de Hanon',
        minutes: 6,
        goal: 'Rendre les doigts indépendants et égaux.',
        steps: [
          {
            title: 'Le « pianiste virtuose » de Hanon',
            text: [
              'Charles-Louis Hanon a écrit en 1873 des exercices que les pianistes du monde entier font encore. Le n° 1 : un motif de 8 notes qui **monte d’une note** à chaque mesure.',
              'Le but : que les doigts 4 et 5, les plus faibles, deviennent aussi réguliers que les autres. Joue lentement, en articulant bien.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Hanon n° 1, main droite', pieceId: 'hanon-1', mode: 'wait', hands: 'right', howto: 'Doigtés 1-2-3-4-5-4-3-2 à chaque mesure. Doigts ronds, poignet calme.' },
          { kind: 'piece', title: 'Hanon n° 1, deux mains', pieceId: 'hanon-1', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Main gauche 5-4-3-2-1-2-3-4. Les deux mains jouent exactement ensemble.' },
        ],
        recap: ['Hanon n° 1 : même motif, une note plus haut à chaque mesure.', '3 minutes par jour suffisent.'],
        tipId: 'fingertips',
      },
      {
        id: 'l-gamme-2m',
        title: 'La gamme à deux mains',
        minutes: 7,
        goal: 'Coordonner les deux mains dans une gamme.',
        steps: [
          {
            title: 'Deux passages de pouce décalés',
            text: [
              'En montant, la droite passe le pouce sur le **Fa**, la gauche fait passer le 3 sur le **La** : ce n’est pas au même moment !',
              'Travaille d’abord chaque main, puis ensemble, très lentement. C’est un vrai défi de coordination.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Gamme de Do à deux mains', pieceId: 'gamme-do-2m', mode: 'wait', hands: 'both', howto: 'Regarde la partition : les doigtés te disent qui passe et quand.' },
          { kind: 'piece', title: 'Gamme à deux mains (tempo)', pieceId: 'gamme-do-2m', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'Lentement mais sans t’arrêter. Coche « Tempo progressif » pour accélérer au fil des jours.' },
        ],
        recap: ['Les pouces des deux mains ne passent pas en même temps.'],
        tipId: 'symmetric',
      },
      {
        id: 'l-gamme-fa',
        title: 'La gamme de Fa majeur',
        minutes: 6,
        goal: 'Jouer la gamme de Fa et son doigté particulier.',
        steps: [
          {
            title: 'Le pouce passe après le Si♭',
            text: [
              'En Fa, on ne peut pas mettre le pouce sur le Si♭ (touche noire). Doigté : **1-2-3-4** (Fa-Sol-La-Si♭), pouce sous la main pour le **Do**, puis **1-2-3-4** jusqu’au Fa.',
            ],
            keys: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Gamme de Fa', pieceId: 'gamme-fa', mode: 'wait', hands: 'right', howto: 'Le 4e doigt sur le Si♭, puis le pouce glisse sous la main.' },
          { kind: 'piece', title: 'Gamme de Fa (tempo)', pieceId: 'gamme-fa', mode: 'tempo', hands: 'right', tempoPct: 80, howto: 'Égalité des notes avant la vitesse.' },
        ],
        recap: ['Fa majeur main droite : 1-2-3-4, 1-2-3-4.'],
        tipId: 'thumb',
      },
    ],
  },
  // =====================================================================
  {
    id: 'u-accompagner-2',
    title: 'Accompagner, niveau 2',
    emoji: '🎸',
    lessons: [
      {
        id: 'l-notes-graves',
        title: 'Les notes graves',
        minutes: 6,
        goal: 'Lire la main gauche sous la clé de fa.',
        steps: [
          {
            title: 'Descendre en clé de fa',
            text: [
              'Sous le Do grave (2e espace) : **Si** (2e ligne), **La** (1er espace), **Sol** (1re ligne), puis **Fa** (sous la portée) et **Mi** (petite ligne).',
              'Repère : le **Sol grave est sur la ligne du bas** de la clé de fa.',
            ],
            notes: ['G2', 'A2', 'B2', 'C3'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Lire les notes graves', pool: ['E2', 'F2', 'G2', 'A2', 'B2', 'C3', 'D3'], rounds: 16, howto: 'Repère le Sol sur la ligne du bas, puis compte les marches.' },
        ],
        recap: ['Clé de fa : Sol grave sur la 1re ligne.'],
        tipId: 'left-hand',
      },
      {
        id: 'l-accords-ode',
        title: 'Mélodie et accords',
        minutes: 8,
        goal: 'Jouer une mélodie complète avec des accords à gauche.',
        steps: [
          {
            title: 'Changer d’accord sans bouger la main',
            text: [
              'Tu connais Do (Do-Mi-Sol, 5-3-1) et Sol7 (Si-Fa-Sol, 5-2-1). Entre les deux, seuls **deux doigts bougent d’une touche** : on appelle ça un **enchaînement**.',
              'Le passage du milieu de l’Ode change d’accord plus souvent : prépare la main gauche **juste avant** chaque changement.',
            ],
            keys: ['C3', 'E3', 'G3', 'B2', 'F3'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Passage du milieu (mesures 9 à 12)', pieceId: 'ode-accords', mode: 'wait', hands: 'both', measures: [9, 12], howto: 'La droite descend au Sol grave à la fin : c’est le pouce qui va le chercher.' },
          { kind: 'piece', title: 'Toute l’Ode avec accords', pieceId: 'ode-accords', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Les accords tombent pile sur le premier temps, ensemble avec la mélodie.' },
        ],
        recap: ['Enchaîner les accords en bougeant le moins possible.'],
        tipId: 'relax-hand',
      },
      {
        id: 'l-accords-brises',
        title: 'Les accords brisés',
        minutes: 7,
        goal: 'Accompagner avec des accords égrenés.',
        steps: [
          {
            title: 'Trois accords qui font des milliers de chansons',
            text: [
              '**Do** (I), **Fa** (IV) et **Sol7** (V) : avec ces trois accords, tu peux accompagner une énorme quantité de chansons.',
              'Au lieu de les plaquer, on peut les **briser** : basse, puis les notes de l’accord une par une. Ça donne du mouvement.',
            ],
            keys: ['C3', 'F3', 'A3'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Accords brisés (main gauche)', pieceId: 'accords-brises', mode: 'wait', hands: 'left', howto: 'Do : 5-3-1-3. Fa (sur Do) : 5-2-1-2. Sol7 (sur Si) : 5-2-1-2.' },
          { kind: 'piece', title: 'Accords brisés (deux mains)', pieceId: 'accords-brises', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'La gauche doit devenir automatique : écoute la mélodie de la droite.' },
        ],
        recap: ['Do, Fa, Sol7 = I, IV, V.', 'Accord brisé = notes de l’accord une par une.'],
        tipId: 'arm-weight',
      },
      {
        id: 'l-valse-accomp',
        title: 'Accompagner une valse',
        minutes: 6,
        goal: 'Jouer l’accompagnement « boum-tchac-tchac ».',
        steps: [
          {
            title: 'Boum-tchac-tchac',
            text: [
              'En valse, la gauche joue une **basse** sur le 1er temps (« boum »), puis **deux petits accords** sur les temps 2 et 3 (« tchac-tchac »), plus légers.',
              'La basse est un peu plus appuyée, les accords plus doux : c’est ce qui fait tourner la valse.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Main gauche seule', pieceId: 'valse-accomp', mode: 'tempo', hands: 'left', tempoPct: 75, howto: 'Boum (fort) – tchac – tchac (doux). La main reste près des touches.' },
          { kind: 'piece', title: 'Valse à deux mains', pieceId: 'valse-accomp', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'La mélodie chante au-dessus, l’accompagnement reste léger.' },
        ],
        recap: ['Valse : basse sur 1, accords sur 2 et 3.'],
        tipId: 'shoulders',
      },
      {
        id: 'l-alberti',
        title: 'La basse d’Alberti',
        minutes: 8,
        goal: 'Maîtriser l’accompagnement des sonates classiques.',
        steps: [
          {
            title: 'Basse, quinte, tierce, quinte',
            text: [
              'La **basse d’Alberti** égrène l’accord dans l’ordre **grave-aigu-milieu-aigu** : Do-Sol-Mi-Sol (5-1-3-1). Mozart et Haydn l’utilisent partout.',
              'La main ne bouge presque pas : c’est le **poignet qui oscille** doucement de gauche à droite.',
            ],
            keys: ['C3', 'G3', 'E3'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Alberti, main gauche', pieceId: 'alberti', mode: 'wait', hands: 'left', howto: '5-1-3-1 sur Do, 5-1-2-1 sur Sol7. Le pouce reste léger.' },
          { kind: 'piece', title: 'Alberti, deux mains', pieceId: 'alberti', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Les croches de la gauche bien égales, la mélodie un peu plus forte.' },
          { kind: 'sight', title: 'Déchiffrage', level: 5, howto: SIGHT_HOWTO },
        ],
        recap: ['Alberti = grave, aigu, milieu, aigu (5-1-3-1).'],
        tipId: 'wrist',
      },
    ],
  },
  // =====================================================================
  {
    id: 'u-pedale',
    title: 'La pédale',
    emoji: '🦶',
    lessons: [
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
      {
        id: 'l-pedale-lire',
        title: 'Lire la pédale sur la partition',
        minutes: 7,
        goal: 'Reconnaître les deux façons d’écrire la pédale.',
        steps: [
          {
            title: '« Ped. » et « ✱ »',
            text: [
              'Sous la portée de la main gauche, **Ped.** (écrit en lettres stylisées) veut dire **enfonce la pédale**, et l’étoile **✱** veut dire **relève-la**.',
              '« ✱ Ped. » collés l’un à l’autre : relève et renfonce aussitôt, c’est un **changement de pédale**.',
            ],
          },
          {
            title: 'La ligne de pédale',
            text: [
              'Les partitions modernes dessinent plutôt une **ligne** sous la portée : un petit **crochet au début** (enfonce), la **ligne** pendant que tu gardes le pied enfoncé, et un **crochet à la fin** (relève).',
              'Au milieu, un petit **pic en forme de toit ∧** = **change la pédale** à cet endroit : relève et renfonce tout de suite.',
            ],
          },
          {
            title: 'Pas de signe ?',
            text: [
              'Beaucoup de partitions n’écrivent pas la pédale du tout, ou juste « **con pedale** » (avec pédale) au début : c’est au pianiste de choisir. La règle de base : **on change la pédale à chaque changement d’accord**.',
              'Et **senza pedale** = sans pédale.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Arpèges avec pédale (attente)', pieceId: 'arpeges-pedale', mode: 'wait', hands: 'both', howto: 'Suis la ligne sous la portée : un pic au début de chaque mesure = change la pédale.' },
          { kind: 'piece', title: 'Arpèges avec pédale (tempo)', pieceId: 'arpeges-pedale', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'La pastille 🦶 te dit ce que demande la partition : elle passe au rouge si ton pied ne suit pas.' },
        ],
        recap: ['Ped. = enfoncer, ✱ = relever.', 'Ligne : crochet = enfoncer/relever, pic ∧ = changer.', 'Sans indication : changer à chaque accord.'],
        tipId: 'eyes',
      },
      {
        id: 'l-pedale-syncopee',
        title: 'La pédale qui lie les accords',
        minutes: 8,
        goal: 'Changer la pédale juste après l’accord, pour un son lié sans mélange.',
        steps: [
          {
            title: 'Le secret des pianistes',
            text: [
              'Si tu relèves la pédale **en même temps** que tu joues le nouvel accord, il y a un petit trou dans le son. Si tu la relèves **trop tard**, les deux accords se mélangent.',
              'La bonne façon, la **pédale syncopée** : **1.** joue le nouvel accord, **2.** relève le pied tout de suite après, **3.** renfonce-le. Le pied est toujours **un tout petit peu en retard** sur les doigts.',
            ],
          },
          {
            title: 'Pourquoi ça marche',
            text: [
              'Pendant le court instant où le pied est relevé, le nouvel accord est tenu par **tes doigts** : il continue de sonner, tandis que l’ancien s’éteint. Puis la pédale le reprend.',
              'Dis-le à voix haute au début : « **accord… pied** », « **accord… pied** ».',
            ],
          },
        ],
        exercises: [
          { kind: 'pedal', title: 'Accord… pied', rounds: 6, howto: 'Joue l’accord, garde les doigts enfoncés, puis relève et renfonce la pédale.' },
          { kind: 'piece', title: 'La pédale qui lie (attente)', pieceId: 'pedale-legato', mode: 'wait', hands: 'both', howto: 'À chaque pic de la ligne : accord d’abord, pied ensuite.' },
          { kind: 'piece', title: 'La pédale qui lie (tempo)', pieceId: 'pedale-legato', mode: 'tempo', hands: 'both', tempoPct: 80, howto: 'La basse saute : c’est la pédale qui tient le son pendant le saut. Écoute que rien ne se mélange.' },
        ],
        recap: ['Pédale syncopée : accord, puis le pied se relève et se renfonce.', 'Le pied arrive juste après les doigts.'],
        tipId: 'relax-hand',
      },
    ],
  },
  // =====================================================================
  {
    id: 'u-mineur',
    part: 'Partie 3 · Jouer de vrais morceaux',
    title: 'Le mode mineur et l’expression',
    emoji: '🌙',
    lessons: [
      {
        id: 'l-la-mineur',
        title: 'La mineur',
        minutes: 7,
        goal: 'Reconnaître et jouer le mode mineur.',
        steps: [
          {
            title: 'Majeur, mineur',
            text: [
              'Une musique en **majeur** sonne plutôt joyeuse, en **mineur** plutôt triste ou mystérieuse. La différence tient surtout à la **tierce** : Do-**Mi** (majeur) contre La-**Do** (mineur).',
              '**La mineur** n’a ni dièse ni bémol à l’armure (comme Do majeur), mais on y croise souvent un **Sol♯** qui « tire » vers le La.',
            ],
            keys: ['A4', 'B4', 'C5', 'D5', 'E5'],
          },
        ],
        exercises: [
          { kind: 'ear', title: 'Majeur ou mineur ?', pool: ['E4', 'D#4'], length: 1, rounds: 6, howto: 'Après le Do : Mi = tierce **majeure** (lumineuse), Ré♯/Mi♭ = tierce **mineure** (sombre). Écoute la couleur.' },
          { kind: 'piece', title: 'Chanson triste en la mineur', pieceId: 'la-mineur', mode: 'wait', hands: 'both', howto: 'Position de La : pouce droit sur La. Le Sol♯ de l’avant-dernière mesure se prend avec le pouce.' },
        ],
        recap: ['Mineur = tierce mineure, couleur sombre.', 'La mineur : pas d’armure, souvent un Sol♯.'],
        tipId: 'listen-first',
      },
      {
        id: 'l-greensleeves',
        title: 'Greensleeves',
        minutes: 9,
        goal: 'Jouer une mélodie de la Renaissance en 6/8 et en mineur.',
        steps: [
          {
            title: 'Un air vieux de 450 ans',
            text: [
              'Greensleeves combine ce que tu as appris : **anacrouse**, **6/8**, rythmes **pointés** et mode **mineur**.',
              'La main droite se déplace beaucoup : suis les doigtés, ils ont été choisis pour que chaque déplacement tombe au bon moment.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Main droite, mesures 1 à 4', pieceId: 'greensleeves', mode: 'wait', hands: 'right', measures: [1, 4], howto: 'La mélodie démarre sur le La avant la barre (anacrouse).' },
          { kind: 'piece', title: 'Main droite entière', pieceId: 'greensleeves', mode: 'wait', hands: 'right', howto: 'Les rythmes pointés : long-court, comme une danse.' },
          { kind: 'piece', title: 'Deux mains (tempo)', pieceId: 'greensleeves', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'La gauche tient une quinte par mesure : pose-la et oublie-la.' },
        ],
        recap: ['Anacrouse + 6/8 + mineur : tout s’assemble.'],
        tipId: 'small-chunks',
      },
      {
        id: 'l-mountain-king',
        title: 'Staccato et crescendo',
        minutes: 8,
        goal: 'Jouer détaché et faire monter l’intensité.',
        steps: [
          {
            title: 'Le staccato',
            text: [
              '**Staccato** (un point au-dessus de la note) : la note est **courte**, le doigt rebondit comme sur une plaque chaude. Le reste du temps, c’est du silence.',
              'Le geste vient du **poignet** qui rebondit, pas du doigt qui frappe.',
            ],
          },
          {
            title: 'Le crescendo',
            text: ['**Crescendo** (le signe <) : on joue **de plus en plus fort**. Ici, le thème passe de **p** (doux) à **f** (fort), comme un troll qui se réveille !'],
          },
        ],
        exercises: [
          { kind: 'dynamics', title: 'Doux, moyen, fort', levels: ['p', 'mf', 'f'], rounds: 9, howto: 'Trois niveaux maintenant : vise la zone colorée.' },
          { kind: 'piece', title: 'Le roi de la montagne', pieceId: 'mountain-king', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Toutes les croches très courtes et détachées. Doux au début, fort à la reprise.' },
        ],
        recap: ['Staccato = court et rebondi.', 'Crescendo = de plus en plus fort.'],
        tipId: 'wrist',
      },
      {
        id: 'l-douce-nuit',
        title: 'Douce nuit',
        minutes: 8,
        goal: 'Jouer une pièce entière en 6/8, longue et chantante.',
        steps: [
          {
            title: 'Chanter au piano',
            text: [
              'Pour faire « chanter » une mélodie : jouer **legato** (sans trou entre les notes), la mélodie un peu plus fort que l’accompagnement, et **respirer** à la fin de chaque phrase, comme un chanteur.',
              'Ce morceau fait 23 mesures : travaille-le en 4 parties de 6 mesures.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Mesures 1 à 8', pieceId: 'douce-nuit', mode: 'wait', hands: 'both', measures: [1, 8], howto: 'Legato : le doigt suivant appuie au moment où le précédent se lève.' },
          { kind: 'piece', title: 'Mesures 9 à 16', pieceId: 'douce-nuit', mode: 'wait', hands: 'both', measures: [9, 16], howto: 'Deux phrases identiques : repère-les, tu apprends une fois pour deux.' },
          { kind: 'piece', title: 'Tout le morceau (tempo)', pieceId: 'douce-nuit', mode: 'tempo', hands: 'both', tempoPct: 75, howto: 'Respire à chaque fin de phrase. Doux et calme.' },
        ],
        recap: ['Legato, mélodie au-dessus, respirations entre les phrases.'],
        tipId: 'breathe',
      },
    ],
  },
  // =====================================================================
  // =====================================================================
  {
    id: 'u-classique',
    title: 'Le répertoire classique',
    emoji: '🎻',
    lessons: [
      {
        id: 'l-canon',
        title: 'Le Canon de Pachelbel',
        minutes: 8,
        goal: 'Jouer en Ré majeur sur une basse obstinée.',
        steps: [
          {
            title: 'Ré majeur : deux dièses',
            text: [
              'Deux ♯ à l’armure (**Fa♯ et Do♯**) = **Ré majeur**.',
              'La gauche joue une **basse obstinée** : 8 notes qui se répètent tout le morceau (Ré-La-Si-Fa♯-Sol-Ré-Sol-La). La droite descend par-dessus.',
            ],
            keys: ['D3', 'A2', 'B2', 'F#2', 'G2', 'D2', 'G2', 'A2'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'La basse seule', pieceId: 'canon', mode: 'tempo', hands: 'left', tempoPct: 80, howto: 'Apprends-la par cœur : elle revient sans cesse.' },
          { kind: 'piece', title: 'Deux mains', pieceId: 'canon', mode: 'tempo', hands: 'both', tempoPct: 80, howto: 'Joue legato, très chantant. Change la pédale sur chaque note de la basse (suis les pics de la ligne).' },
        ],
        recap: ['2 dièses (Fa♯, Do♯) = Ré majeur.', 'Basse obstinée = motif qui se répète.'],
        tipId: 'symmetric',
      },
      {
        id: 'l-menuet-1',
        title: 'Menuet en Sol (1) : mains séparées',
        minutes: 10,
        goal: 'Apprendre la première moitié du Menuet, chaque main.',
        steps: [
          {
            title: 'Un morceau que tous les pianistes ont joué',
            text: [
              'Ce menuet du « Petit livre d’Anna Magdalena Bach » (1725) est une étape mythique. Il est en **Sol majeur** (Fa♯ à l’armure), à **3 temps**, et la main droite parcourt toute une octave.',
              'On l’apprend en **4 étapes**, sur plusieurs jours : c’est normal, et c’est comme ça qu’on progresse.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Mesures 1 à 8, main droite', pieceId: 'menuet-petzold', mode: 'wait', hands: 'right', measures: [1, 8], howto: 'Mesure 3 : la main remonte vers le Mi aigu pendant la noire. Suis les doigtés.' },
          { kind: 'piece', title: 'Mesures 1 à 8, main gauche', pieceId: 'menuet-petzold', mode: 'wait', hands: 'left', measures: [1, 8], howto: 'Des notes longues qui descendent : Si, Do, Si, La, Sol.' },
        ],
        recap: ['Grand morceau = plusieurs jours, par sections.'],
        tipId: 'short-daily',
      },
      {
        id: 'l-menuet-2',
        title: 'Menuet en Sol (2) : assembler',
        minutes: 10,
        goal: 'Jouer tout le Menuet à deux mains en mode attente.',
        steps: [
          {
            title: 'La 2e moitié ressemble à la 1re',
            text: [
              'Les mesures 9 à 14 sont **identiques** aux mesures 1 à 6 : tu les connais déjà ! Seule la fin change, pour conclure sur Sol.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Mesures 1 à 8, deux mains', pieceId: 'menuet-petzold', mode: 'wait', hands: 'both', measures: [1, 8], howto: 'La gauche tient pendant que la droite fait ses croches.' },
          { kind: 'piece', title: 'Mesures 13 à 16, deux mains', pieceId: 'menuet-petzold', mode: 'wait', hands: 'both', measures: [13, 16], howto: 'La conclusion : le Fa♯ final remonte vers le Sol.' },
          { kind: 'piece', title: 'Tout le Menuet (attente)', pieceId: 'menuet-petzold', mode: 'wait', hands: 'both', howto: 'D’un bout à l’autre. Si tu bloques, travaille ce passage en boucle.' },
        ],
        recap: ['Repérer les répétitions divise le travail par deux.'],
        tipId: 'small-chunks',
      },
      {
        id: 'l-menuet-3',
        title: 'Menuet en Sol (3) : en mesure',
        minutes: 8,
        goal: 'Jouer le Menuet en tempo, de plus en plus vite.',
        steps: [
          {
            title: 'Un menuet, ça danse',
            text: [
              'Le menuet est une danse de cour : **élégant**, le premier temps un peu appuyé, les croches **légères et égales**.',
              'Commence à 65 %, avec « Tempo progressif ». Reviens-y chaque jour : en une ou deux semaines, tu atteindras 100 %.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Menuet à 65 %', pieceId: 'menuet-petzold', mode: 'tempo', hands: 'both', tempoPct: 65, howto: 'Ne t’arrête pas : si tu rates, rattrape le temps suivant.' },
          { kind: 'piece', title: 'Menuet à 80 %', pieceId: 'menuet-petzold', mode: 'tempo', hands: 'both', tempoPct: 80, howto: 'Si ce n’est pas encore possible, reviens demain : le cerveau travaille la nuit !' },
        ],
        recap: ['Tempo progressif, un peu chaque jour.'],
        tipId: 'mistakes',
      },
      {
        id: 'l-mozart',
        title: 'Mozart : la sonate K. 545',
        minutes: 10,
        goal: 'Jouer le début d’une vraie sonate classique.',
        steps: [
          {
            title: 'La « sonate facile »',
            text: [
              'Mozart l’a écrite en 1788 « pour les débutants ». Tu y retrouves la **basse d’Alberti**, des **doubles croches** et une **gamme rapide**.',
              'Le style classique demande de la **clarté** : chaque note nette, les croches de la gauche plus douces que la mélodie.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Mesures 1 à 4, main droite', pieceId: 'mozart-k545', mode: 'wait', hands: 'right', measures: [1, 4], howto: 'Mesure 2 : le petit groupe Do-Ré se joue léger, comme un ornement.' },
          { kind: 'piece', title: 'La gamme (mesure 5)', pieceId: 'mozart-k545', mode: 'wait', hands: 'right', measures: [5, 5], howto: 'Passages de pouce sur le Ré, en montant et en descendant.' },
          { kind: 'piece', title: 'Deux mains (tempo)', pieceId: 'mozart-k545', mode: 'tempo', hands: 'both', tempoPct: 65, howto: 'La basse d’Alberti tourne toute seule : concentre-toi sur la droite.' },
        ],
        recap: ['Style classique : clarté, Alberti douce, mélodie nette.'],
        tipId: 'fingertips',
      },
    ],
  },
  {
    id: 'u-doubles',
    title: 'Notes aiguës et Lettre à Élise',
    emoji: '⚡',
    lessons: [
      {
        id: 'l-notes-aigues',
        title: 'Les notes aiguës',
        minutes: 6,
        goal: 'Lire au-dessus de la portée en clé de sol.',
        steps: [
          {
            title: 'Au-dessus de la portée',
            text: [
              'Après le Fa (5e ligne) : **Sol** (au-dessus de la portée), **La** (1re petite ligne), **Si**, **Do** (2e petite ligne).',
              'Repère : le **Do aigu sur deux petites lignes**, deux octaves au-dessus du Do central.',
            ],
            notes: ['G5', 'A5', 'C6'],
          },
        ],
        exercises: [
          { kind: 'reading', title: 'Lire les notes aiguës', pool: ['D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'], rounds: 16, howto: 'Compte les petites lignes : La = 1, Do = 2.' },
        ],
        recap: ['La aigu = 1 petite ligne, Do aigu = 2 petites lignes.'],
        tipId: 'eyes',
      },
      {
        id: 'l-fur-elise-1',
        title: 'Lettre à Élise (1) : la main droite',
        minutes: 9,
        goal: 'Apprendre le célèbre thème à la main droite.',
        steps: [
          {
            title: 'Le morceau le plus connu du piano',
            text: [
              'Beethoven l’a écrit vers 1810. Le thème est en **la mineur**, à **3/8** (3 croches par mesure), et démarre par une anacrouse en doubles croches.',
              'Le **Mi-Ré♯** qui oscille se joue avec **5-4**, très souple. Puis les deux mains se passent le relais : c’est ce qui rend le morceau si fluide.',
            ],
            keys: ['E5', 'D#5', 'B4', 'D5', 'C5'],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Mesures 1 à 4, main droite', pieceId: 'fur-elise', mode: 'wait', hands: 'right', measures: [1, 4], howto: 'Mi-Ré♯-Mi-Ré♯-Mi, puis Si-Ré-Do et le La.' },
          { kind: 'piece', title: 'Thème entier, main droite', pieceId: 'fur-elise', mode: 'wait', hands: 'right', howto: 'Après chaque note longue, la main se replace en douceur.' },
        ],
        recap: ['3/8, la mineur, anacrouse Mi-Ré♯.'],
        tipId: 'relax-hand',
      },
      {
        id: 'l-fur-elise-2',
        title: 'Lettre à Élise (2) : les deux mains',
        minutes: 9,
        goal: 'Jouer le thème à deux mains, en mesure.',
        steps: [
          {
            title: 'Le relais entre les mains',
            text: [
              'La gauche joue **La-Mi-La** (ou Mi-Mi-Sol♯) **pendant que la droite se tait**, puis la droite reprend. Les doubles croches doivent couler d’une main à l’autre sans trou.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Main gauche seule', pieceId: 'fur-elise', mode: 'wait', hands: 'left', howto: 'La gauche : 5-2-1 sur La-Mi-La.' },
          { kind: 'piece', title: 'Deux mains (attente)', pieceId: 'fur-elise', mode: 'wait', hands: 'both', howto: 'Écoute le relais : on doit entendre une seule ligne continue.' },
          { kind: 'piece', title: 'Deux mains (tempo)', pieceId: 'fur-elise', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Le métronome clique sur chaque croche. Doux et fluide.' },
        ],
        recap: ['Les mains se passent les doubles croches comme une seule ligne.'],
        tipId: 'breathe',
      },
    ],
  },
  // =====================================================================
  {
    id: 'u-styles',
    title: 'Romantique, ragtime et Bach',
    emoji: '🎩',
    lessons: [
      {
        id: 'l-gymnopedie',
        title: 'Satie : Gymnopédie n° 1',
        minutes: 10,
        goal: 'Jouer une pièce lente avec des sauts à la main gauche.',
        steps: [
          {
            title: 'Lent et douloureux',
            text: [
              'Erik Satie, 1888. La gauche alterne une **basse grave** (sur 1) et un **accord** (sur 2), en **sautant** d’une octave et demie. La droite chante une mélodie très simple par-dessus.',
              'Pour le saut : regarde le clavier **une fraction de seconde avant**, et laisse le bras voyager tout en souplesse. La **pédale** change à chaque mesure : c’est elle qui tient la basse pendant que la main saute vers l’accord.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Main gauche seule', pieceId: 'gymnopedie', mode: 'wait', hands: 'left', measures: [1, 4], howto: 'Basse (5), puis l’accord (3-2-1). Le bras voyage, la main garde sa forme.' },
          { kind: 'piece', title: 'Deux mains', pieceId: 'gymnopedie', mode: 'tempo', hands: 'both', tempoPct: 80, howto: 'Très doux et très lent. La mélodie flotte au-dessus.' },
        ],
        recap: ['Sauts : regarder avant, bras souple.', 'Lent ne veut pas dire facile : chaque son compte.'],
        tipId: 'arm-weight',
      },
      {
        id: 'l-ragtime',
        title: 'Joplin : The Entertainer',
        minutes: 10,
        goal: 'Jouer un ragtime : syncopes et basse « stride ».',
        steps: [
          {
            title: 'Le ragtime',
            text: [
              'Scott Joplin, 1902. La droite est pleine de **syncopes** et de doubles croches, pendant que la gauche alterne **basse grave / accord** à chaque croche, comme une horloge.',
              'C’est le morceau le plus difficile du parcours pour la coordination : mains séparées longtemps, puis ensemble très lentement.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Main droite (attente)', pieceId: 'entertainer', mode: 'wait', hands: 'right', howto: 'Les deux premières notes forment l’anacrouse. Les notes liées ne se rejouent pas.' },
          { kind: 'piece', title: 'Main gauche (tempo)', pieceId: 'entertainer', mode: 'tempo', hands: 'left', tempoPct: 70, howto: 'Basse-accord, basse-accord : l’appli joue la mélodie pour toi.' },
          { kind: 'piece', title: 'Deux mains (tempo)', pieceId: 'entertainer', mode: 'tempo', hands: 'both', tempoPct: 60, howto: 'Très lent au début. Le ragtime ne se joue jamais vite : « Not fast », écrivait Joplin !' },
        ],
        recap: ['Ragtime = syncopes à droite, basse régulière à gauche.'],
        tipId: 'stretch',
      },
      {
        id: 'l-prelude-bach',
        title: 'Bach : le Prélude en Do',
        minutes: 10,
        goal: 'Jouer le célèbre prélude du Clavier bien tempéré.',
        steps: [
          {
            title: 'Un accord par mesure',
            text: [
              'Bach, 1722. Chaque mesure est **un seul accord**, égrené deux fois de la même façon. La gauche pose les deux notes graves, la droite déroule les trois notes aiguës.',
              'Astuce : avant de jouer une mesure, **plaque l’accord** de la main droite pour sentir la position. Puis égrène-le.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Mesures 1 à 4', pieceId: 'prelude-bach', mode: 'wait', hands: 'both', measures: [1, 4], howto: 'Main droite 1-2-3 sur chaque accord. La gauche tient ses deux notes.' },
          { kind: 'piece', title: 'Mesures 5 à 12', pieceId: 'prelude-bach', mode: 'wait', hands: 'both', measures: [5, 12], howto: 'Chaque accord change d’une ou deux notes seulement : cherche ce qui bouge.' },
          { kind: 'piece', title: 'Tout le prélude (tempo)', pieceId: 'prelude-bach', mode: 'tempo', hands: 'both', tempoPct: 70, howto: 'Régulier comme un ruisseau. La pédale change au début de chaque mesure (accord, puis pied).' },
        ],
        recap: ['Une mesure = un accord égrené.', 'Plaquer l’accord avant de l’égrener.'],
        tipId: 'eyes',
      },
    ],
  },
  // =====================================================================
  {
    id: 'u-maitrise',
    title: 'Objectif maîtrise',
    emoji: '🏆',
    lessons: [
      {
        id: 'l-objectif-menuet',
        title: 'Menuet en Sol à 100 %',
        minutes: 6,
        goal: 'Jouer le Menuet en entier, au vrai tempo.',
        steps: [
          {
            title: 'Le vrai tempo',
            text: [
              'Jusqu’ici tu jouais souvent à 70–80 %. Maîtriser un morceau, c’est le jouer **au tempo, sans arrêt, avec les nuances**, même un jour où tu es fatigué.',
              'Si tu n’y arrives pas encore, pas de panique : reviens à 85–90 % avec « Tempo progressif », et réessaie dans quelques jours.',
            ],
          },
        ],
        exercises: [
          { kind: 'piece', title: 'Menuet à 90 %', pieceId: 'menuet-petzold', mode: 'tempo', hands: 'both', tempoPct: 90, howto: 'L’échauffement : presque au tempo.' },
          { kind: 'piece', title: 'Menuet à 100 %', pieceId: 'menuet-petzold', mode: 'tempo', hands: 'both', tempoPct: 100, howto: 'Le vrai tempo. Respire, et joue comme si quelqu’un t’écoutait.' },
        ],
        recap: ['Maîtriser = tempo, sans arrêt, avec expression.'],
        tipId: 'breathe',
      },
      {
        id: 'l-objectif-elise',
        title: 'Lettre à Élise à 100 %',
        minutes: 6,
        goal: 'Jouer le thème de la Lettre à Élise au vrai tempo.',
        steps: [{ title: 'Fluide et doux', text: ['Le thème doit couler comme de l’eau. Garde les doigts près des touches, et le son **doux** : c’est une lettre, pas un discours !'] }],
        exercises: [
          { kind: 'piece', title: 'À 85 %', pieceId: 'fur-elise', mode: 'tempo', hands: 'both', tempoPct: 85, howto: 'Le relais entre les mains doit être invisible.' },
          { kind: 'piece', title: 'À 100 %', pieceId: 'fur-elise', mode: 'tempo', hands: 'both', tempoPct: 100, howto: 'Doux, fluide, sans t’arrêter.' },
        ],
        recap: ['La vitesse vient de la souplesse, pas de la force.'],
        tipId: 'relax-hand',
      },
      {
        id: 'l-objectif-bach',
        title: 'Prélude de Bach à 100 %',
        minutes: 6,
        goal: 'Jouer le Prélude en Do au vrai tempo.',
        steps: [{ title: 'Le flot continu', text: ['Les doubles croches ne s’arrêtent jamais. Pense **en accords**, pas en notes : ta main prépare la forme suivante pendant la fin de la mesure.'] }],
        exercises: [
          { kind: 'piece', title: 'À 85 %', pieceId: 'prelude-bach', mode: 'tempo', hands: 'both', tempoPct: 85, howto: 'Prépare chaque accord pendant la fin de la mesure précédente.' },
          { kind: 'piece', title: 'À 100 %', pieceId: 'prelude-bach', mode: 'tempo', hands: 'both', tempoPct: 100, howto: 'Régulier et calme.' },
        ],
        recap: ['Penser en accords, préparer la main à l’avance.'],
        tipId: 'eyes',
      },
      {
        id: 'l-objectif-ragtime',
        title: 'The Entertainer au tempo',
        minutes: 6,
        goal: 'Jouer le ragtime au vrai tempo, avec swing et régularité.',
        steps: [{ title: 'La gauche est le métronome', text: ['Au tempo, tout repose sur la **main gauche** : si elle reste régulière, les syncopes de la droite prennent tout leur sel.'] }],
        exercises: [
          { kind: 'piece', title: 'À 80 %', pieceId: 'entertainer', mode: 'tempo', hands: 'both', tempoPct: 80, howto: 'La gauche bien régulière.' },
          { kind: 'piece', title: 'À 100 %', pieceId: 'entertainer', mode: 'tempo', hands: 'both', tempoPct: 100, howto: 'Avec le sourire : c’est de la musique de fête !' },
        ],
        recap: ['Gauche régulière = syncopes qui sonnent.'],
        tipId: 'shoulders',
      },
      {
        id: 'l-autonomie',
        title: 'Apprendre seul un nouveau morceau',
        minutes: 8,
        goal: 'Être autonome pour la suite.',
        steps: [
          {
            title: 'Bravo, tu es pianiste !',
            text: [
              'Tu sais lire les deux clés, compter tous les rythmes courants, jouer en majeur et en mineur, accompagner, et appliquer une méthode de travail. Tu peux maintenant apprendre **n’importe quel morceau de ton niveau**.',
            ],
          },
          {
            title: 'Trouver des partitions',
            text: [
              'Des milliers de partitions gratuites existent au format **MusicXML** (par exemple sur MuseScore ou IMSLP, pour les œuvres du domaine public). Importe-les dans la **Bibliothèque** : l’appli les lit, les joue et t’évalue comme les morceaux du parcours.',
              'Pour continuer à progresser : un peu de **déchiffrage** chaque jour, une **gamme**, et un morceau un peu trop difficile pour toi.',
            ],
          },
        ],
        exercises: [
          { kind: 'sight', title: 'Déchiffrage niveau 8', level: 8, howto: SIGHT_HOWTO },
          { kind: 'sight', title: 'Déchiffrage niveau 9', level: 9, howto: SIGHT_HOWTO },
          { kind: 'sight', title: 'Déchiffrage niveau 10', level: 10, howto: SIGHT_HOWTO },
        ],
        recap: ['Chaque jour : déchiffrage, gamme, un morceau un peu trop dur.'],
        tipId: 'short-daily',
      },
    ],
  },
]
