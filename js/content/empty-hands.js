/*
 * Mise en scène des mains vides d'affilée : de plus en plus triste, et de plus en plus absurde.
 *
 * Chaque étape s'applique à partir de `from` mains vides de suite, jusqu'à l'étape suivante.
 *   title     nom de la catastrophe
 *   emojis    ce qui tombe du ciel (facultatif)
 *   messages  un message tiré au hasard ; {name} = le joueur, {count} = la longueur de la série
 *
 * Pour ajouter une étape, il suffit d'ajouter un bloc à la liste (triée par `from`).
 * Les musiques sont réglées à part, dans TUNES : chacune couvre plusieurs étapes.
 */
(() => {
  const EMPTY_HAND_STAGES = [
    {
      from: 2,
      title: 'Aïe',
      messages: ['Aïe, deux mains vides de suite…', 'Ça commence mal, {name}.', 'Les dés ne t’aiment pas, {name}.'],
    },
    {
      from: 3,
      title: 'Pas ton jour',
      messages: ['C’est vraiment pas ton jour, {name} !', 'Trois de suite… les dés t’ont lâché.', '{name}, tu soufflais sur les dés ?'],
    },
    {
      from: 4,
      title: 'Nul nul nul',
      emojis: ['🍅'],
      messages: ['T’es nul nul nul, {name} !', 'Le public commence à lancer des tomates.', 'Même un âne ferait mieux, {name}.'],
    },
    {
      from: 5,
      title: 'Petit violon',
      emojis: ['🎻', '💧'],
      messages: ['Un petit air de violon pour {name}…', 'Et si tu changeais de jeu, {name} ?', 'Une telle poisse, c’est du talent.'],
    },
    {
      from: 6,
      title: 'Avis de tempête',
      emojis: ['🌧️', '💧', '⚡'],
      messages: ['Un nuage s’est installé au-dessus de {name}.', 'Météo : risque de zéro toute la soirée.', '{name}, prends un parapluie.'],
    },
    {
      from: 7,
      title: 'Silence gênant',
      emojis: ['🦗'],
      messages: ['…', 'Plus personne n’ose regarder {name}.', 'Quelqu’un veut dire quelque chose ? Non ?'],
    },
    {
      from: 8,
      title: 'Marche funèbre',
      emojis: ['⚰️', '🥀'],
      messages: ['Ci-gît la chance de {name}.', 'Ni fleurs, ni couronnes, ni points.', 'Nous sommes réunis pour dire adieu aux dés de {name}.'],
    },
    {
      from: 9,
      title: 'On le perd !',
      emojis: ['💔', '🚑'],
      messages: ['Le score de {name} ne répond plus.', 'Heure du dernier point : il y a très longtemps.', 'Un médecin dans la salle ? {name} n’a plus de pouls.'],
    },
    {
      from: 10,
      title: 'Deuil national',
      emojis: ['🖤', '🕯️'],
      messages: ['10 zéros : il en faut 4 pour gagner, {name} exagère.', 'Une minute de silence pour {name}.', 'Les drapeaux sont en berne.'],
    },
    {
      from: 11,
      title: 'Traversée du désert',
      emojis: ['🌵', '🐪'],
      messages: ['{name} n’a pas vu un point depuis des jours.', 'Le prochain score ? Sûrement un mirage.', 'Même le chameau a abandonné {name}.'],
    },
    {
      from: 12,
      title: 'Ça déraille',
      emojis: ['🧸', '🥺'],
      messages: ['Même le doudou de {name} n’en peut plus.', 'Une douzaine de zéros, {name} ! Je te les emballe ?', 'Quelqu’un pour un câlin à {name} ?'],
    },
    {
      from: 13,
      title: 'Malédiction',
      emojis: ['🐈‍⬛', '🦇', '🕸️'],
      messages: ['Treize. Évidemment.', '{name}, qui as-tu contrarié dans une vie antérieure ?', 'Vérifiez s’il y a un chat noir sous la table.'],
    },
    {
      from: 14,
      title: 'Game over',
      emojis: ['👾', '🕹️'],
      messages: ['Insérez une pièce pour continuer.', '{name} a perdu toutes ses vies, et celles des voisins.', 'Niveau 14 atteint… dans le mauvais jeu.'],
    },
    {
      from: 15,
      title: 'Abonnés absents',
      emojis: ['📵', '☎️'],
      messages: ['La chance de {name} n’est pas joignable.', 'Toutes nos lignes de points sont occupées.', 'Laissez un message après le zéro.'],
    },
    {
      from: 16,
      title: 'Naufrage',
      emojis: ['🚢', '🧊', '🌊'],
      messages: ['Les dés et les joueurs d’abord !', 'L’orchestre continue de jouer pour {name}.', '{name} coule, mais avec élégance.'],
    },
    {
      from: 17,
      title: 'Fantôme',
      emojis: ['👻'],
      messages: ['{name} hante désormais cette partie.', 'Il paraît qu’on entend encore ses dés rouler la nuit…', 'Esprit de {name}, es-tu là ? Un point pour oui. Ah.'],
    },
    {
      from: 18,
      title: 'Chapeau l’artiste',
      emojis: ['🏅', '🤡', '👏'],
      messages: ['18 ! On n’est même plus tristes, on admire.', 'Un musée a appelé pour récupérer les dés de {name}.', 'Mesdames et messieurs, {name} : le génie du néant.'],
    },
    {
      from: 19,
      title: 'Désespoir total',
      emojis: ['😭', '💔', '🌧️'],
      messages: [
        '{count} mains vides. {name} regarde la pluie tomber par la fenêtre.',
        'Générique de fin. Tout le monde pleure. Surtout {name}.',
        'Même les dés de {name} ont les larmes aux yeux.',
        '{count} zéros… On en fera un film, et il finira mal.',
      ],
    },
  ];

  /* Musique à partir de `from` mains vides d'affilée ; pas de musique pour les deux premières. Voir audio/sad-tunes.js. */
  const TUNES = [
    { from: 3, tune: 'trombone' },
    { from: 5, tune: 'tumblingClarinet' },
    { from: 10, tune: 'lonelyPiano' },
    { from: 15, tune: 'despair' },
  ];

  /* Étape à mettre en scène pour une série donnée (undefined pour une seule main vide). */
  function stageForStreak(streak) {
    return EMPTY_HAND_STAGES.findLast(({ from }) => streak >= from);
  }

  /* Nom de la musique à jouer pour une série donnée (undefined : silence). */
  function tuneForStreak(streak) {
    return TUNES.findLast(({ from }) => streak >= from)?.tune;
  }

  App.emptyHands = { EMPTY_HAND_STAGES, stageForStreak, tuneForStreak };
})();
