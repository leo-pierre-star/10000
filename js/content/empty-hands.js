/*
 * Mise en scène des mains vides d'affilée : de plus en plus triste, et de plus en plus absurde.
 *
 * Chaque étape s'applique à partir de `from` mains vides de suite, jusqu'à l'étape suivante.
 *   title     nom de la catastrophe
 *   tune      musique, à choisir dans audio/sad-tunes.js (facultatif)
 *   emojis    ce qui tombe du ciel (facultatif)
 *   messages  un message tiré au hasard ; {name} = le joueur, {count} = la longueur de la série
 *
 * Pour ajouter une étape, il suffit d'ajouter un bloc à la liste (triée par `from`).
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
      tune: 'trombone',
      messages: ['C’est vraiment pas ton jour, {name} !', 'Trois de suite… les dés t’ont lâché.', '{name}, tu soufflais sur les dés ?'],
    },
    {
      from: 4,
      title: 'Nul nul nul',
      tune: 'longTrombone',
      emojis: ['🍅'],
      messages: ['T’es nul nul nul, {name} !', 'Le public commence à lancer des tomates.', 'Même un âne ferait mieux, {name}.'],
    },
    {
      from: 5,
      title: 'Petit violon',
      tune: 'violin',
      emojis: ['🎻', '💧'],
      messages: ['Un petit air de violon pour {name}…', 'Et si tu changeais de jeu, {name} ?', 'Une telle poisse, c’est du talent.'],
    },
    {
      from: 6,
      title: 'Avis de tempête',
      tune: 'rainyNurseryRhyme',
      emojis: ['🌧️', '💧', '⚡'],
      messages: ['Un nuage s’est installé au-dessus de {name}.', 'Météo : risque de zéro toute la soirée.', '{name}, prends un parapluie.'],
    },
    {
      from: 7,
      title: 'Dormez-vous ?',
      tune: 'sleepyFrereJacques',
      emojis: ['😴', '💤'],
      messages: ['Les dés de {name} font la sieste.', 'Quelqu’un peut réveiller la chance de {name} ?', 'Sonnez les matines, {name} dort encore.'],
    },
    {
      from: 8,
      title: 'Marche funèbre',
      tune: 'funeralMarch',
      emojis: ['⚰️', '🥀'],
      messages: ['Ci-gît la chance de {name}.', 'Ni fleurs, ni couronnes, ni points.', 'Nous sommes réunis pour dire adieu aux dés de {name}.'],
    },
    {
      from: 9,
      title: 'Coup du destin',
      tune: 'fate',
      emojis: ['🎼', '💔'],
      messages: ['Pom pom pom pooom.', 'Le destin frappe à la porte de {name}. Neuf fois.', 'Même Beethoven aurait préféré ne pas entendre ça.'],
    },
    {
      from: 10,
      title: 'Deuil national',
      tune: 'moonlight',
      emojis: ['🖤', '🕯️'],
      messages: ['10 zéros : il en faut 4 pour gagner, {name} exagère.', 'Une minute de silence pour {name}.', 'Les drapeaux sont en berne.'],
    },
    {
      from: 11,
      title: 'Traversée du désert',
      tune: 'snakeCharmer',
      emojis: ['🌵', '🐪', '🐍'],
      messages: ['{name} n’a pas vu un point depuis des jours.', 'Le prochain score ? Sûrement un mirage.', 'Même le chameau a abandonné {name}.'],
    },
    {
      from: 12,
      title: 'Ça déraille',
      tune: 'brokenMusicBox',
      emojis: ['🧸', '🥺'],
      messages: ['Même la boîte à musique n’en peut plus.', 'Une douzaine de zéros, {name} ! Je te les emballe ?', 'Quelqu’un pour un câlin à {name} ?'],
    },
    {
      from: 13,
      title: 'Malédiction',
      tune: 'toccata',
      emojis: ['🐈‍⬛', '🦇', '🕸️'],
      messages: ['Treize. Évidemment.', '{name}, qui as-tu contrarié dans une vie antérieure ?', 'Vérifiez s’il y a un chat noir sous la table.'],
    },
    {
      from: 14,
      title: 'Game over',
      tune: 'gameOver',
      emojis: ['👾', '🕹️'],
      messages: ['Insérez une pièce pour continuer.', '{name} a perdu toutes ses vies, et celles des voisins.', 'Niveau 14 atteint… dans le mauvais jeu.'],
    },
    {
      from: 15,
      title: 'Abonnés absents',
      tune: 'holdMusic',
      emojis: ['📵', '☎️'],
      messages: ['La chance de {name} n’est pas joignable.', 'Toutes nos lignes de points sont occupées.', 'Merci de patienter, un point va vous répondre.'],
    },
    {
      from: 16,
      title: 'Chant du cygne',
      tune: 'swanSong',
      emojis: ['🦢', '🪶', '🌊'],
      messages: ['Le dernier ballet de {name}.', 'L’orchestre continue de jouer pour {name}.', '{name} coule, mais avec élégance.'],
    },
    {
      from: 17,
      title: 'Fantôme',
      tune: 'ghostlyDiesIrae',
      emojis: ['👻'],
      messages: ['{name} hante désormais cette partie.', 'Il paraît qu’on entend encore ses dés rouler la nuit…', 'Esprit de {name}, es-tu là ? Un point pour oui. Ah.'],
    },
    {
      from: 18,
      title: 'Chapeau l’artiste',
      tune: 'offKeyOdeToJoy',
      emojis: ['🏅', '🤡', '👏'],
      messages: ['18 ! On n’est même plus tristes, on admire.', 'Un musée a appelé pour récupérer les dés de {name}.', 'Mesdames et messieurs, {name} : le génie du néant.'],
    },
    {
      from: 19,
      title: 'Désespoir total',
      tune: 'despair',
      emojis: ['😭', '💔', '🌧️'],
      messages: [
        '{count} mains vides. {name} regarde la pluie tomber par la fenêtre.',
        'Générique de fin. Tout le monde pleure. Surtout {name}.',
        'Même les dés de {name} ont les larmes aux yeux.',
        '{count} zéros… On en fera un film, et il finira mal.',
      ],
    },
  ];

  /* Étape à mettre en scène pour une série donnée (undefined pour une seule main vide). */
  function stageForStreak(streak) {
    return EMPTY_HAND_STAGES.findLast(({ from }) => streak >= from);
  }

  App.emptyHands = { EMPTY_HAND_STAGES, stageForStreak };
})();
