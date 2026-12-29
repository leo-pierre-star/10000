/* Sauvegarde dans localStorage. Si le stockage est indisponible (navigation privée…), on garde tout en mémoire. */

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

export function loadGame() {
  const game = read(KEYS.game);
  return isValidGame(game) ? game : null;
}

export function saveGame(game) { write(KEYS.game, game); }
export function clearGame() { remove(KEYS.game); }

/* ---------- Préférences ---------- */

export function loadMuted() { return read(KEYS.muted) === 1; }
export function saveMuted(muted) { write(KEYS.muted, muted ? 1 : 0); }

export function loadNames() {
  const names = read(KEYS.names);
  return Array.isArray(names) ? names : null;
}

export function saveNames(names) { write(KEYS.names, names); }

/* ---------- Parties terminées ---------- */

export function loadHistory() {
  const history = read(KEYS.history);
  return Array.isArray(history) ? history : [];
}

export function addToHistory(entry) {
  const others = loadHistory().filter(({ id }) => id !== entry.id);
  write(KEYS.history, [entry, ...others].slice(0, HISTORY_MAX));
}

export function removeFromHistory(id) {
  write(KEYS.history, loadHistory().filter((entry) => entry.id !== id));
}

export function clearHistory() { remove(KEYS.history); }
