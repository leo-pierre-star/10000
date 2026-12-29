/* Outils de test, visibles uniquement avec ?dev=1 dans l'adresse. */
(() => {
  const { EMPTY_HAND_STAGES } = App.emptyHands;
  const { createButton, createElement } = App.dom;
  const { activePlayer, hasOpened, playTurn, setActivePlayer } = App.rules;
  const { getGame, play, replaceGame } = App.boardScreen;

  /* Place un joueur à un total donné, comme s'il l'avait marqué en un tour (son historique est remplacé). */
  function withScore(game, index, score) {
    const players = game.players.map((player, i) => (i === index
      ? { ...player, score, history: [{ kind: 'score', points: score, before: 0, after: score, stolen: false }] }
      : player));
    return { ...game, players, moves: [] }; // l'historique est réécrit : plus rien à annuler
  }

  /* Fait jouer `count` mains vides de suite au joueur actif. */
  function withEmptyHands(game, count) {
    let next = game;
    for (let i = 0; i < count; i++) next = setActivePlayer(playTurn(next, 0).game, game.active);
    return next;
  }

  /* Prépare la partie avec `prepare`, puis joue un vrai tour de `points` points. */
  function simulate(prepare, points) {
    const game = getGame();
    if (!game || game.winner) return;
    replaceGame(prepare(game));
    play(points);
  }

  const actions = {
    milestone(thousands) {
      simulate((game) => withScore(game, game.active, thousands * 1000 - 50), 100);
    },
    emptyHands(streak) {
      const startsNewStreak = (game) => withScore(game, game.active, activePlayer(game).score || 500);
      simulate((game) => withEmptyHands(startsNewStreak(game), streak - 1), 0);
    },
    demotion() {
      simulate((game) => {
        const victim = (game.active + 1) % game.players.length;
        const ready = hasOpened(activePlayer(game)) ? game : withScore(game, game.active, 500);
        return withScore(ready, victim, activePlayer(ready).score + 500);
      }, 500);
    },
    bust() { simulate((game) => withScore(game, game.active, 9800), 500); },
    win() { simulate((game) => withScore(game, game.active, 9500), 500); },
    forceScore(score) {
      const game = getGame();
      if (game && !game.winner && score > 0 && score < 10000) replaceGame(withScore(game, game.active, score));
    },
  };

  function createRow(children) {
    const row = createElement('div', 'dev-row');
    row.append(...children);
    return row;
  }

  function initDevTools() {
    if (new URLSearchParams(window.location.search).get('dev') !== '1') return;

    const scoreInput = createElement('input');
    scoreInput.inputMode = 'numeric';
    scoreInput.placeholder = 'score';

    const body = createElement('div', 'dev-body');
    body.hidden = true;
    body.append(
      createRow([scoreInput, createButton('', 'Forcer', () => actions.forceScore(Number(scoreInput.value)))]),
      createElement('span', '', 'Paliers'),
      createRow([1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => createButton('', `${k}k`, () => actions.milestone(k)))),
      createElement('span', '', 'Mains vides d’affilée'),
      createRow(EMPTY_HAND_STAGES.map(({ from }) => createButton('', `×${from}`, () => actions.emptyHands(from)))),
      createButton('', 'Simuler une rétrogradation', actions.demotion),
      createButton('', 'Simuler un dépassement', actions.bust),
      createButton('', 'Simuler la victoire', actions.win),
    );

    const box = createElement('div', 'dev');
    box.append(createButton('dev-toggle', 'DEV', () => { body.hidden = !body.hidden; }), body);
    document.body.append(box);
  }

  App.dev = { initDevTools };
})();
