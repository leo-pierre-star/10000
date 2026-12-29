/*
 * Note de la partie, sur 10, calculée à la victoire.
 * Pour régler la sévérité d'un critère, changer ses bornes dans SCALES :
 * `worst` donne 0/10, `best` donne 10/10, et la note est proportionnelle entre les deux.
 */
(() => {
  const { TARGET } = App.rules;
  const { computePlayerStats } = App.stats;
  const { formatNumber, plural } = App.format;

  const SCALES = {
    turnsPerPlayer: { worst: 40, best: 12 },
    bestTurn: { worst: 500, best: 2500 },
    averageTurn: { worst: 250, best: 700 },
    runnerUpGap: { worst: 6000, best: 500 },
    stealsPerPlayer: { worst: 0, best: 1.5 },
    // Les tablées dépassent rarement 50 % de tours réussis : 50 % donne 7/10, et 10/10 reste un exploit.
    successRate: { worst: 0.15, best: 0.65 },
  };

  const LABELS = [
    { from: 8.5, label: 'Légendaire' },
    { from: 7, label: 'Excellente' },
    { from: 5.5, label: 'Bonne' },
    { from: 4, label: 'Correcte' },
    { from: 2.5, label: 'Laborieuse' },
    { from: 0, label: 'À oublier' },
  ];

  function grade(value, { worst, best }) {
    const ratio = (value - worst) / (best - worst);
    return 10 * Math.min(1, Math.max(0, ratio));
  }

  const sum = (numbers) => numbers.reduce((total, n) => total + n, 0);

  /* Renvoie null tant que la partie n'est pas terminée. */
  function rateGame(game) {
    if (!game.winner) return null;

    const stats = computePlayerStats(game);
    const total = (stat) => sum(stats.map((player) => player[stat]));

    const turns = total('turns');
    const turnsPerPlayer = turns / stats.length;
    const scoredPoints = game.players
      .flatMap((player) => player.history)
      .filter((turn) => turn.kind === 'score')
      .map((turn) => turn.points);
    const bestTurn = Math.max(...scoredPoints);
    const averageTurn = sum(scoredPoints) / scoredPoints.length;
    const runnerUpScore = Math.max(...game.players.filter((player) => player.id !== game.winner).map((player) => player.score));
    const steals = total('steals');
    const successRate = scoredPoints.length / turns;

    const criteria = [
      {
        label: 'Rythme', weight: 0.25,
        value: grade(turnsPerPlayer, SCALES.turnsPerPlayer),
        detail: `${Math.round(turnsPerPlayer)} tours par joueur`,
      },
      {
        label: 'Gros scores', weight: 0.25,
        value: (grade(bestTurn, SCALES.bestTurn) + grade(averageTurn, SCALES.averageTurn)) / 2,
        detail: `meilleur tour ${formatNumber(bestTurn)} · moyenne ${formatNumber(averageTurn)}`,
      },
      {
        label: 'Suspense', weight: 0.2,
        value: grade(TARGET - runnerUpScore, SCALES.runnerUpGap),
        detail: `le 2ᵉ finit à ${formatNumber(runnerUpScore)}`,
      },
      {
        label: 'Rebondissements', weight: 0.15,
        value: grade(steals / stats.length, SCALES.stealsPerPlayer),
        detail: plural(steals, 'rétrogradation', 'rétrogradations'),
      },
      {
        label: 'Réussite collective', weight: 0.15,
        value: grade(successRate, SCALES.successRate),
        detail: `${Math.round(successRate * 100)} % de tours réussis`,
      },
    ];

    const note = Math.round(10 * sum(criteria.map(({ value, weight }) => value * weight))) / 10;
    return {
      note,
      stars: Math.round(note / 2),
      label: LABELS.find(({ from }) => note >= from).label,
      criteria,
      turnsPerPlayer: Math.round(turnsPerPlayer),
    };
  }

  App.rating = { rateGame };
})();
