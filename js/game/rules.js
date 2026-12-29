/*
 * Règles du 10 000 : logique pure, sans DOM ni stockage.
 * Aucune fonction ne modifie l'état reçu : elles renvoient toujours un nouvel état.
 *
 * Un tour (`turn`) est rangé dans `player.history` :
 *   { kind, points, before, after, stolen, by? }
 *   kind : 'score'     points marqués
 *          'zero'      main vide
 *          'open-fail' moins de 500 points alors que le joueur n'est pas encore ouvert
 *          'bust'      dépassement des 10 000
 *   stolen / by : ce tour a été effacé par la rétrogradation du joueur `by`
 */
(() => {
  const TARGET = 10000;
  const OPEN_MIN = 500;
  const SCORE_STEP = 50;
  const MIN_PLAYERS = 2;
  const MAX_PLAYERS = 8;
  const NAME_MAX_LENGTH = 14;

  /* ---------- Noms des joueurs ---------- */

  function normalizeName(name) {
    return String(name || '').replace(/\s+/g, ' ').trim();
  }

  /* « Zoé », « zoe » et « ZOÉ » donnent la même clé. */
  function nameKey(name) {
    return normalizeName(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  /* Valide la liste des noms. Un nom vide devient « Joueur N ». `duplicates` : positions des noms en double. */
  function validateNames(rawNames) {
    const names = rawNames.map((name, i) => normalizeName(name).slice(0, NAME_MAX_LENGTH) || `Joueur ${i + 1}`);
    const keys = names.map(nameKey);
    const duplicates = new Set(
      keys.flatMap((key, i) => (keys.indexOf(key) !== keys.lastIndexOf(key) ? [i] : [])),
    );

    let message = '';
    if (names.length < MIN_PLAYERS) message = `Il faut au moins ${MIN_PLAYERS} joueurs`;
    else if (names.length > MAX_PLAYERS) message = `Maximum ${MAX_PLAYERS} joueurs`;
    else if (duplicates.size) message = 'Les noms doivent être uniques';

    return { ok: !message, names, duplicates, message };
  }

  /* ---------- Création d'une partie ---------- */

  function createGameId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function createGame(names) {
    return {
      v: 1,
      id: createGameId(),
      startedAt: Date.now(),
      players: names.map((name, i) => ({ id: `p${i + 1}`, name, score: 0, history: [] })),
      active: 0,
      turn: 1,
      winner: null,
      moves: [],
    };
  }

  function createRematch(game) {
    return createGame(game.players.map((player) => player.name));
  }

  /* ---------- Lecture de l'état ---------- */

  function findPlayer(game, id) {
    return game.players.find((player) => player.id === id);
  }

  function activePlayer(game) {
    return game.players[game.active];
  }

  /* Un joueur « ouvert » le reste, même rétrogradé à 0. C'est déduit de l'historique, donc l'annulation le restaure. */
  function hasOpened(player) {
    return player.history.some((turn) => turn.kind === 'score');
  }

  /* Position du dernier tour marqué encore valable (non effacé par une rétrogradation), ou -1. */
  function lastValidScoreIndex(player) {
    return player.history.findLastIndex((turn) => turn.kind === 'score' && !turn.stolen);
  }

  /* Total auquel le joueur retomberait s'il était rétrogradé maintenant. */
  function scoreIfDemoted(player) {
    const lastScore = player.history[lastValidScoreIndex(player)];
    return lastScore ? lastScore.before : 0;
  }

  /* Nombre de mains vides d'affilée jusqu'au dernier tour joué. */
  function emptyHandStreak(player) {
    return player.history.length - 1 - player.history.findLastIndex((turn) => turn.kind !== 'zero');
  }

  /* Classement du meilleur au moins bon ; les ex æquo partagent le même rang. */
  function ranking(game) {
    const sorted = [...game.players].sort((a, b) => b.score - a.score);
    return sorted.map(({ id, name, score }) => ({
      id, name, score,
      rank: sorted.findIndex((other) => other.score === score) + 1,
    }));
  }

  /* ---------- Jouer un tour ---------- */

  function turnKind(player, points) {
    if (points === 0) return 'zero';
    if (!hasOpened(player) && points < OPEN_MIN) return 'open-fail';
    if (player.score + points > TARGET) return 'bust';
    return 'score';
  }

  /*
   * Rétrograde tous les adversaires qui sont exactement au total de `player`.
   * Un seul niveau : une victime qui retombe sur le total d'un tiers ne rétrograde personne.
   */
  function demoteTiedOpponents(game, player) {
    const victims = game.players.filter((other) => other !== player && other.score > 0 && other.score === player.score);
    return victims.map((victim) => {
      const from = victim.score;
      const to = scoreIfDemoted(victim);
      const entryIdx = lastValidScoreIndex(victim);
      if (entryIdx >= 0) Object.assign(victim.history[entryIdx], { stolen: true, by: player.id });
      victim.score = to;
      return { victimId: victim.id, entryIdx, from, to };
    });
  }

  /* Milliers franchis entre deux totaux, de 1 à 9 (10 000 est une victoire, pas un palier). */
  function crossedMilestones(before, after) {
    const milestones = [];
    for (let k = Math.floor(before / 1000) + 1; k <= Math.floor(after / 1000) && k <= 9; k++) milestones.push(k);
    return milestones;
  }

  /*
   * Joue le tour du joueur actif (0 point = main vide).
   * Renvoie { game, result }, avec result.type : 'win' ou l'un des `kind` décrits en haut du fichier.
   */
  function playTurn(currentGame, points) {
    if (currentGame.winner) return { game: currentGame, result: null };

    const game = structuredClone(currentGame);
    const player = activePlayer(game);
    const before = player.score;
    const kind = turnKind(player, points);
    const after = kind === 'score' ? before + points : before;

    player.score = after;
    player.history.push({ kind, points, before, after, stolen: false });

    const isWin = after === TARGET;
    const steals = kind === 'score' && !isWin ? demoteTiedOpponents(game, player) : [];

    game.moves.push({ playerId: player.id, prevActive: game.active, prevTurn: game.turn, steals });
    game.turn += 1;
    if (isWin) game.winner = player.id;
    else game.active = (game.active + 1) % game.players.length;

    return {
      game,
      result: {
        type: isWin ? 'win' : kind,
        playerId: player.id,
        points, before, after, steals,
        milestones: crossedMilestones(before, after),
      },
    };
  }

  /* Annule le dernier tour, y compris les rétrogradations qu'il avait provoquées. Renvoie null s'il n'y a rien à annuler. */
  function undoTurn(currentGame) {
    if (!currentGame.moves.length) return null;

    const game = structuredClone(currentGame);
    const move = game.moves.pop();
    const player = findPlayer(game, move.playerId);
    player.score = player.history.pop().before;

    move.steals.forEach(({ victimId, entryIdx, from }) => {
      const victim = findPlayer(game, victimId);
      victim.score = from;
      if (entryIdx >= 0) {
        victim.history[entryIdx].stolen = false;
        delete victim.history[entryIdx].by;
      }
    });

    game.active = move.prevActive;
    game.turn = move.prevTurn;
    game.winner = null;
    return { game, playerId: player.id };
  }

  /* Donne la main à un autre joueur (correction manuelle de l'ordre de jeu). */
  function setActivePlayer(game, index) {
    if (game.winner || !game.players[index]) return game;
    return { ...game, active: index };
  }

  App.rules = {
    TARGET,
    OPEN_MIN,
    SCORE_STEP,
    MIN_PLAYERS,
    MAX_PLAYERS,
    NAME_MAX_LENGTH,
    validateNames,
    createGameId,
    createGame,
    createRematch,
    findPlayer,
    activePlayer,
    hasOpened,
    scoreIfDemoted,
    emptyHandStreak,
    ranking,
    playTurn,
    undoTurn,
    setActivePlayer,
  };
})();
