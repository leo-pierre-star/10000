/* Sauvegarde dans localStorage. Si le stockage est indisponible (navigation privée…), on garde tout en mémoire. */
(() => {
  const KEYS = {
    game: '10000.game.v1',
    muted: '10000.muted',
    names: '10000.names',
    history: '10000.history',
  };
  const HISTORY_MAX = 50;

  const memory = new Map();

  function read(key) {
    try {
      return JSON.parse(window.localStorage.getItem(key));
    } catch {
      return memory.get(key) ?? null;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      memory.set(key, value);
    }
  }

  function remove(key) {
    memory.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch { /* rien à effacer */ }
  }

  /* ---------- Partie en cours ---------- */

  function isValidGame(game) {
    return game?.v === 1
      && Array.isArray(game.moves)
      && Array.isArray(game.players)
      && game.players.length >= 2
      && Boolean(game.players[game.active])
      && game.players.every((p) => typeof p?.name === 'string' && typeof p.score === 'number' && Array.isArray(p.history));
  }

  function loadGame() {
    const game = read(KEYS.game);
    return isValidGame(game) ? game : null;
  }

  function saveGame(game) { write(KEYS.game, game); }
  function clearGame() { remove(KEYS.game); }

  /* ---------- Préférences ---------- */

  function loadMuted() { return read(KEYS.muted) === 1; }
  function saveMuted(muted) { write(KEYS.muted, muted ? 1 : 0); }

  function loadNames() {
    const names = read(KEYS.names);
    return Array.isArray(names) ? names : null;
  }

  function saveNames(names) { write(KEYS.names, names); }

  /* ---------- Parties terminées ---------- */

  function loadHistory() {
    const history = read(KEYS.history);
    return Array.isArray(history) ? history : [];
  }

  function addToHistory(entry) {
    const others = loadHistory().filter(({ id }) => id !== entry.id);
    write(KEYS.history, [entry, ...others].slice(0, HISTORY_MAX));
  }

  function removeFromHistory(id) {
    write(KEYS.history, loadHistory().filter((entry) => entry.id !== id));
  }

  function clearHistory() { remove(KEYS.history); }

  App.storage = {
    loadGame,
    saveGame,
    clearGame,
    loadMuted,
    saveMuted,
    loadNames,
    saveNames,
    loadHistory,
    addToHistory,
    removeFromHistory,
    clearHistory,
  };
})();
