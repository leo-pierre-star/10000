/* Qui peut rétrograder qui ? Sert aux badges « ⚠ danger » et « 🎯 cible » des cartes. */
(() => {
  const { OPEN_MIN, TARGET, activePlayer, hasOpened, scoreIfDemoted } = App.rules;

  const DANGER_RANGE = 1000;
  const TARGET_RANGE = 2000;

  /* Points que le joueur perdrait s'il était rétrogradé maintenant. */
  function pointsAtRisk(player) {
    return player.score - scoreIfDemoted(player);
  }

  function dangerLevel(gap) {
    if (gap <= 200) return 3;
    if (gap <= 500) return 2;
    return 1;
  }

  /*
   * Joueurs menacés : un adversaire est juste derrière et peut les égaler en un tour.
   * Renvoie une Map : id du joueur → { level: 1 à 3, threats: [{ name, gap }] du plus proche au plus loin }.
   */
  function findDangers(game) {
    const dangers = new Map();
    if (game.winner) return dangers;

    game.players.forEach((player) => {
      const threats = game.players
        .filter((other) => other.score > 0)
        .map((other) => ({ name: other.name, gap: player.score - other.score }))
        .filter(({ gap }) => gap > 0 && gap <= DANGER_RANGE)
        .sort((a, b) => a.gap - b.gap);
      if (threats.length) dangers.set(player.id, { level: dangerLevel(threats[0].gap), threats });
    });
    return dangers;
  }

  /* Adversaires que le joueur actif peut rétrograder en un tour : [{ name, gap, loss, to }], du plus proche au plus loin. */
  function findTargets(game) {
    if (game.winner) return [];
    const player = activePlayer(game);
    const minGap = hasOpened(player) ? 1 : OPEN_MIN;

    return game.players
      .map((other) => ({
        name: other.name,
        score: other.score,
        gap: other.score - player.score,
        loss: pointsAtRisk(other),
        to: scoreIfDemoted(other),
      }))
      .filter(({ gap, score }) => gap >= minGap && gap <= TARGET_RANGE && score < TARGET)
      .sort((a, b) => a.gap - b.gap);
  }

  App.threats = { pointsAtRisk, findDangers, findTargets };
})();
