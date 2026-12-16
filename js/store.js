/* Persistance localStorage (avec repli mémoire si le stockage est indisponible). */
var Store = (function () {
  'use strict';
  var KEY_GAME = '10000.game.v1';
  var KEY_MUTED = '10000.muted';
  var KEY_NAMES = '10000.names';
  var KEY_HISTORY = '10000.history';
  var mem = {};

  function get(k) {
    try { return window.localStorage.getItem(k); } catch (e) { return mem[k] === undefined ? null : mem[k]; }
  }
  function set(k, v) {
    try { window.localStorage.setItem(k, v); } catch (e) { mem[k] = v; }
  }
  function del(k) {
    try { window.localStorage.removeItem(k); } catch (e) { delete mem[k]; }
  }

  function validGame(g) {
    return g && g.v === 1 && Array.isArray(g.players) && g.players.length >= 2 &&
      typeof g.active === 'number' && g.players[g.active] && Array.isArray(g.moves) &&
      g.players.every(function (p) { return p && typeof p.name === 'string' && typeof p.score === 'number' && Array.isArray(p.history); });
  }

  return {
    loadGame: function () {
      try {
        var g = JSON.parse(get(KEY_GAME));
        return validGame(g) ? g : null;
      } catch (e) { return null; }
    },
    saveGame: function (state) { set(KEY_GAME, JSON.stringify(state)); },
    clearGame: function () { del(KEY_GAME); },
    isMuted: function () { return get(KEY_MUTED) === '1'; },
    setMuted: function (m) { set(KEY_MUTED, m ? '1' : '0'); },
    loadNames: function () {
      try {
        var n = JSON.parse(get(KEY_NAMES));
        return Array.isArray(n) ? n : null;
      } catch (e) { return null; }
    },
    saveNames: function (names) { set(KEY_NAMES, JSON.stringify(names)); },

    /* Historique des parties terminées (avec leur note). */
    loadHistory: function () {
      try {
        var h = JSON.parse(get(KEY_HISTORY));
        return Array.isArray(h) ? h : [];
      } catch (e) { return []; }
    },
    saveHistoryEntry: function (entry) {
      var h = this.loadHistory().filter(function (x) { return x.id !== entry.id; });
      h.unshift(entry);
      set(KEY_HISTORY, JSON.stringify(h.slice(0, 50)));
    },
    removeHistoryEntry: function (id) {
      set(KEY_HISTORY, JSON.stringify(this.loadHistory().filter(function (x) { return x.id !== id; })));
    },
    clearHistory: function () { del(KEY_HISTORY); }
  };
})();
