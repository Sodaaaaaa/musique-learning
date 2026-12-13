// Conseils de posture et de méthode, glissés régulièrement dans les séances.
export type TipCategory = 'posture' | 'bras' | 'mains' | 'methode' | 'detente'

export interface Tip {
  id: string
  cat: TipCategory
  emoji: string
  title: string
  text: string
  /** Petite action à faire tout de suite. */
  tryIt?: string
}

export const TIP_CATEGORY_LABEL: Record<TipCategory, string> = {
  posture: 'Posture',
  bras: 'Bras et épaules',
  mains: 'Mains et doigts',
  methode: 'Méthode de travail',
  detente: 'Détente',
}

export const TIPS: Tip[] = [
  // ---- Posture ----
  { id: 'seat-height', cat: 'posture', emoji: '🪑', title: 'La hauteur du siège', text: 'Tes avant-bras doivent être à l’horizontale quand tes doigts sont sur les touches. Les coudes à la hauteur du clavier, ou un tout petit peu au-dessus.', tryIt: 'Pose les mains sur le clavier : si tes poignets remontent vers toi, ajoute un coussin.' },
  { id: 'seat-front', cat: 'posture', emoji: '🧍', title: 'Assis sur le bord', text: 'Assieds-toi sur la moitié avant du siège, les pieds à plat. Tu es stable et tes bras peuvent bouger librement.', tryIt: 'Avance un peu sur ton siège et pose bien les deux pieds au sol.' },
  { id: 'back', cat: 'posture', emoji: '🌳', title: 'Dos droit, pas raide', text: 'Grandis-toi comme si un fil te tirait le haut de la tête, puis relâche. Le dos est droit sans être tendu, légèrement penché vers le clavier.' },
  { id: 'distance', cat: 'posture', emoji: '📏', title: 'La bonne distance', text: 'Trop près, tes coudes se coincent contre ton ventre. Trop loin, tu tends les bras. Les coudes doivent être un peu devant ton buste.', tryIt: 'Ferme les poings et tends les bras : tes poings devraient arriver à peu près au niveau des touches noires.' },
  { id: 'center', cat: 'posture', emoji: '🎯', title: 'Au centre', text: 'Place le Do central à peu près devant toi. Pour les morceaux très graves ou très aigus, décale tout le corps plutôt que de tordre le dos.' },

  // ---- Bras et épaules ----
  { id: 'shoulders', cat: 'bras', emoji: '😌', title: 'Épaules basses', text: 'Quand on se concentre, les épaules montent vers les oreilles sans qu’on s’en rende compte. Ça fatigue et ça crispe les mains.', tryIt: 'Monte les épaules très haut, tiens 2 secondes… et laisse-les tomber d’un coup.' },
  { id: 'elbows', cat: 'bras', emoji: '💪', title: 'Coudes libres', text: 'Les coudes ne sont ni collés au corps, ni écartés comme des ailes. Ils accompagnent la main quand elle se déplace sur le clavier.' },
  { id: 'arm-weight', cat: 'bras', emoji: '🪶', title: 'Le poids du bras', text: 'Le son vient du poids du bras qui se pose dans la touche, pas d’un doigt qui tape fort. Le bras est lourd et détendu, le doigt le transmet.', tryIt: 'Laisse ton bras pendre le long du corps, puis pose-le tel quel sur le clavier, sans effort.' },
  { id: 'wrist', cat: 'bras', emoji: '〰️', title: 'Poignet souple', text: 'Le poignet est à la hauteur des touches : ni cassé vers le bas, ni relevé. Il reste souple comme un amortisseur.', tryIt: 'Joue un Do, puis fais de petits cercles avec le poignet sans lâcher la touche.' },

  // ---- Mains et doigts ----
  { id: 'bubble', cat: 'mains', emoji: '🫧', title: 'La main en bulle', text: 'Garde la main arrondie, comme si tu tenais une balle. Les doigts sont courbés, ni à plat, ni en griffe.', tryIt: 'Pose la main sur ton genou : voilà la forme naturelle à garder sur le clavier.' },
  { id: 'fingertips', cat: 'mains', emoji: '👆', title: 'Le bout des doigts', text: 'On appuie avec le bout du doigt, juste à côté de l’ongle. Pense à garder les ongles courts pour ne pas cliqueter sur les touches.' },
  { id: 'thumb', cat: 'mains', emoji: '👍', title: 'Le pouce sur le côté', text: 'Le pouce joue avec son côté, pas avec son ongle. Il reste léger et un peu arrondi, jamais raide.' },
  { id: 'pinky', cat: 'mains', emoji: '🤙', title: 'Le petit doigt debout', text: 'Le 5e doigt a tendance à se coucher sur le côté. Garde-le arrondi et debout : il est plus fort qu’il n’y paraît.' },
  { id: 'relax-hand', cat: 'mains', emoji: '🖐️', title: 'Relâcher entre les notes', text: 'Dès qu’une note est jouée, le doigt se détend tout en restant posé sur la touche. Seul le doigt qui joue travaille.' },
  { id: 'left-hand', cat: 'mains', emoji: '🤚', title: 'La main gauche aussi', text: 'La main gauche est souvent plus maladroite au début : c’est normal. Quelques minutes de main gauche seule à chaque séance font des miracles.' },
  { id: 'symmetric', cat: 'mains', emoji: '🙌', title: 'Doigtés en miroir', text: 'Les deux mains sont en miroir : le pouce droit et le pouce gauche sont tous les deux vers le centre du clavier. Do avec 1 à droite, Do avec 5 à gauche.' },

  // ---- Méthode ----
  { id: 'slow', cat: 'methode', emoji: '🐢', title: 'Lent, c’est rapide', text: 'Jouer lentement et juste fait progresser bien plus vite que jouer vite avec des fautes : le cerveau apprend ce que tu répètes.' },
  { id: 'eyes', cat: 'methode', emoji: '👀', title: 'Sentir les touches noires', text: 'Les touches noires sont tes repères tactiles. Avec le temps, tes doigts les sentent sans que tu aies besoin de regarder.' },
  { id: 'score-not-hands', cat: 'methode', emoji: '📖', title: 'Regarde la partition', text: 'Essaie de garder les yeux sur la partition plutôt que sur tes mains. Un coup d’œil rapide au clavier est permis, mais reviens vite à la partition.' },
  { id: 'small-chunks', cat: 'methode', emoji: '🧩', title: 'Par petits morceaux', text: 'Un passage difficile ? Isole 1 ou 2 mesures et répète-les lentement 3 fois de suite sans faute, puis recolle-les au reste.' },
  { id: 'count-aloud', cat: 'methode', emoji: '🗣️', title: 'Compter à voix haute', text: 'Compter « 1, 2, 3, 4 » à voix haute en jouant paraît bizarre au début, mais c’est le meilleur moyen de sentir le rythme.' },
  { id: 'mistakes', cat: 'methode', emoji: '🙂', title: 'Les fautes sont normales', text: 'Une fausse note n’est pas un échec, c’est une information. Note où elle arrive, ralentis ce passage, et continue.' },
  { id: 'short-daily', cat: 'methode', emoji: '📅', title: 'Un peu chaque jour', text: '10 minutes par jour valent mieux qu’une heure le dimanche. Ton cerveau consolide ce que tu as appris pendant le sommeil.' },
  { id: 'listen-first', cat: 'methode', emoji: '🎧', title: 'Écouter d’abord', text: 'Avant de jouer un nouveau morceau, écoute-le une ou deux fois. Si tu as la mélodie en tête, tes doigts la retrouvent plus facilement.' },

  // ---- Détente ----
  { id: 'breathe', cat: 'detente', emoji: '🌬️', title: 'Respire', text: 'On a tendance à bloquer sa respiration dans les passages difficiles. Inspire avant de commencer, et souffle doucement en jouant.', tryIt: 'Prends une grande inspiration par le nez, et souffle lentement par la bouche.' },
  { id: 'shake', cat: 'detente', emoji: '👋', title: 'Secoue les mains', text: 'Entre deux exercices, laisse pendre tes bras et secoue doucement les mains, comme pour les sécher. Ça chasse les tensions.', tryIt: 'Secoue les mains 5 secondes, bras relâchés.' },
  { id: 'stretch', cat: 'detente', emoji: '🧘', title: 'Étirement des doigts', text: 'Ouvre grand les mains en écartant les doigts, tiens 3 secondes, puis ferme doucement les poings. Recommence 3 fois.', tryIt: 'Fais-le maintenant, 3 fois.' },
  { id: 'wrist-stretch', cat: 'detente', emoji: '🙏', title: 'Étirement des poignets', text: 'Bras tendu devant toi, paume vers l’avant, tire doucement les doigts vers toi avec l’autre main pendant 10 secondes. Puis l’autre main.' },
  { id: 'pause', cat: 'detente', emoji: '☕', title: 'Fais des pauses', text: 'Au-delà de 20 à 25 minutes, une pause de 2 minutes (se lever, boire un verre d’eau) aide à rester concentré et évite les tensions.' },
]

export const tipById = (id: string) => TIPS.find((t) => t.id === id)

/** Choisit un conseil d'une catégorie, en tournant selon une graine (pas de répétition immédiate). */
export function pickTip(cats: TipCategory[], seed: number, avoid: string[] = []): Tip {
  const pool = TIPS.filter((t) => cats.includes(t.cat) && !avoid.includes(t.id))
  const list = pool.length ? pool : TIPS
  return list[Math.abs(Math.floor(seed)) % list.length]
}

/** Conseil du jour (change chaque jour). */
export function tipOfTheDay(now = Date.now()): Tip {
  const day = Math.floor(now / 86_400_000)
  return TIPS[(day * 7) % TIPS.length]
}
