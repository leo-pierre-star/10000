/* Statistiques par joueur et distinctions. */
(() => {
  const { formatNumber, plural } = App.format;

  function longestEmptyHandStreak(history) {
    let longest = 0;
    let current = 0;
    history.forEach((turn) => {
      current = turn.kind === 'zero' ? current + 1 : 0;
      longest = Math.max(longest, current);
    });
    return longest;
  }

  function computePlayerStats(game) {
    const allTurns = game.players.flatMap((player) => player.history);

    return game.players.map(({ id, name, history }) => {
      const count = (kind) => history.filter((turn) => turn.kind === kind).length;
      const stolenTurns = history.filter((turn) => turn.stolen);
      return {
        id,
        name,
        turns: history.length,
        zeros: count('zero'),
        zeroStreak: longestEmptyHandStreak(history),
        best: Math.max(0, ...history.filter((turn) => turn.kind === 'score').map((turn) => turn.points)),
        busts: count('bust'),
        fails: count('open-fail'),
        stolen: stolenTurns.length,
        lost: stolenTurns.reduce((total, turn) => total + turn.points, 0),
        steals: allTurns.filter((turn) => turn.stolen && turn.by === id).length,
      };
    });
  }

  /* Chaque distinction revient au(x) joueur(s) ayant la plus grande valeur de `stat`, à partir de `min`. */
  const AWARDS = [
    { stat: 'zeros', icon: '👑', title: 'Roi de la main vide', featured: true, describe: (n) => plural(n, 'main vide', 'mains vides') },
    { stat: 'zeroStreak', min: 2, icon: '🥶', title: 'Pire série de mains vides', describe: (n) => `${n} d’affilée` },
    { stat: 'best', icon: '🎯', title: 'Meilleur tour', describe: (n) => `${formatNumber(n)} points` },
    { stat: 'steals', icon: '⬇️', title: 'Maître de la rétrogradation', describe: (n) => plural(n, 'adversaire rétrogradé', 'adversaires rétrogradés') },
    { stat: 'lost', icon: '😭', title: 'Le plus rétrogradé', describe: (n) => `${formatNumber(n)} points perdus` },
    { stat: 'busts', icon: '💥', title: 'Roi du dépassement', describe: (n) => plural(n, 'dépassement', 'dépassements') },
    { stat: 'fails', icon: '🔒', title: 'Ouvertures ratées', describe: (n) => plural(n, 'échec', 'échecs') },
  ];

  function computeAwards(playerStats) {
    return AWARDS.flatMap(({ stat, min = 1, icon, title, featured = false, describe }) => {
      const best = Math.max(...playerStats.map((player) => player[stat]));
      if (best < min) return [];
      const winners = playerStats.filter((player) => player[stat] === best).map((player) => player.name);
      return [{ stat, icon, title, featured, names: winners.join(' & '), text: describe(best) }];
    });
  }

  App.stats = { computePlayerStats, computeAwards };
})();
