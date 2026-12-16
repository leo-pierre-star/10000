/* Règles du 10 000 : logique pure, sans DOM. Toutes les fonctions renvoient un nouvel état. */
(function (root) {
  'use strict';

  var TARGET = 10000;
  var OPEN_MIN = 500;
  var STEP = 50;
  var MIN_PLAYERS = 2;
  var MAX_PLAYERS = 8;
  var NAME_MAX = 14;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function normalizeName(n) {
    return String(n || '').replace(/\s+/g, ' ').trim();
  }

  function nameKey(n) {
    return normalizeName(n).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  /* Valide la liste des noms. Un nom vide reçoit « Joueur N ». */
  function validateNames(rawNames) {
    var names = rawNames.map(function (n, i) {
      return normalizeName(n).slice(0, NAME_MAX) || 'Joueur ' + (i + 1);
    });
    var errors = {};
    var seen = {};
    names.forEach(function (n, i) {
      var k = nameKey(n);
      if (seen[k] !== undefined) {
        errors[i] = 'Ce nom est déjà pris';
        errors[seen[k]] = 'Ce nom est déjà pris';
      } else {
        seen[k] = i;
      }
    });
    var message = '';
    if (names.length < MIN_PLAYERS) message = 'Il faut au moins ' + MIN_PLAYERS + ' joueurs';
    else if (names.length > MAX_PLAYERS) message = 'Maximum ' + MAX_PLAYERS + ' joueurs';
    else if (Object.keys(errors).length) message = 'Les noms doivent être uniques';
    return { ok: !message, names: names, errors: errors, message: message };
  }

  function create(names) {
    return {
      v: 1,
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      startedAt: Date.now(),
      started: true,
      players: names.map(function (n, i) {
        return { id: 'p' + (i + 1), name: n, score: 0, history: [] };
      }),
      active: 0,
      turn: 1,
      winner: null,
      moves: []
    };
  }

  function rematch(state) {
    return create(state.players.map(function (p) { return p.name; }));
  }

  function indexOf(state, id) {
    for (var i = 0; i < state.players.length; i++) if (state.players[i].id === id) return i;
    return -1;
  }

  /* Un joueur « ouvert » le reste, même rétrogradé à 0 : on le déduit de son historique (donc l'annulation le restaure). */
  function hasOpened(player) {
    return player.history.some(function (e) { return e.kind === 'score'; });
  }

  function lastLiveScoreEntry(player) {
    for (var i = player.history.length - 1; i >= 0; i--) {
      var e = player.history[i];
      if (e.kind === 'score' && !e.stolen) return i;
    }
    return -1;
  }

  /*
   * Enregistre un tour.
   * opts : { points, zilch } pour le joueur actif ;
   *        { points, force:true, playerId } pour les outils de test (?dev=1) : ignore la règle d'ouverture
   *        et ne change pas le joueur actif.
   * Résultat : { state, result } ; result.type ∈ score | win | zero | open-fail | bust.
   */
  function play(state, opts) {
    if (state.winner) return { state: state, result: null };
    var s = clone(state);
    var force = !!opts.force;
    var idx = force && opts.playerId ? indexOf(s, opts.playerId) : s.active;
    if (idx < 0) return { state: state, result: null };
    var p = s.players[idx];
    var points = opts.zilch ? 0 : Math.round(Number(opts.points) || 0);
    if (!force) points = Math.max(0, points);

    var before = p.score;
    var kind;
    var after = before;
    if (!force && points === 0) {
      kind = 'zero';
    } else if (!force && !hasOpened(p) && points < OPEN_MIN) {
      kind = 'open-fail';
    } else if (before + points > TARGET) {
      kind = 'bust';
    } else {
      kind = 'score';
      after = before + points;
    }

    p.history.push({ kind: kind, points: points, before: before, after: after, stolen: false });
    p.score = after;

    var move = { playerId: p.id, prevActive: s.active, prevTurn: s.turn, steals: [] };
    var result = {
      type: kind, playerId: p.id, index: idx, points: points,
      before: before, after: after, steals: [], milestones: [], forced: force
    };

    if (kind === 'score') {
      if (after === TARGET) {
        result.type = 'win';
        s.winner = p.id;
      } else {
        // Rétrogradation : un seul niveau, sans chaîne (la victime qui retombe sur le total d'un tiers ne rétrograde personne).
        s.players.forEach(function (o) {
          if (o === p || o.score === 0 || o.score !== after) return;
          var ei = lastLiveScoreEntry(o);
          var to = ei >= 0 ? o.history[ei].before : 0;
          var from = o.score;
          if (ei >= 0) { o.history[ei].stolen = true; o.history[ei].by = p.id; }
          o.score = to;
          move.steals.push({ victimId: o.id, entryIdx: ei, from: from });
          result.steals.push({ victimId: o.id, from: from, to: to });
        });
        for (var k = Math.floor(before / 1000) + 1; k <= Math.floor(after / 1000) && k <= 9; k++) {
          result.milestones.push(k);
        }
      }
    }

    if (!force) {
      if (!s.winner) s.active = (s.active + 1) % s.players.length;
      s.turn += 1;
    }
    result.nextActive = s.active;
    s.moves.push(move);
    return { state: s, result: result };
  }

  /* Annule le dernier coup (y compris les rétrogradations qu'il avait provoquées). */
  function undo(state) {
    if (!state.moves.length) return null;
    var s = clone(state);
    var m = s.moves.pop();
    var p = s.players[indexOf(s, m.playerId)];
    var e = p.history.pop();
    p.score = e.before;
    m.steals.forEach(function (st) {
      var o = s.players[indexOf(s, st.victimId)];
      if (st.entryIdx >= 0) { delete o.history[st.entryIdx].by; o.history[st.entryIdx].stolen = false; }
      o.score = st.from;
    });
    s.active = m.prevActive;
    s.turn = m.prevTurn;
    s.winner = null;
    return { state: s, undone: { playerId: p.id, entry: e } };
  }

  function setActive(state, idx) {
    if (state.winner || idx < 0 || idx >= state.players.length || idx === state.active) return state;
    var s = clone(state);
    s.active = idx;
    return s;
  }

  function ranking(state) {
    var list = state.players.map(function (p, i) { return { id: p.id, name: p.name, score: p.score, order: i }; });
    list.sort(function (a, b) { return b.score - a.score || a.order - b.order; });
    var rank = 0;
    list.forEach(function (r, i) {
      if (i === 0 || r.score !== list[i - 1].score) rank = i + 1;
      r.rank = rank;
    });
    return list;
  }

  var Game = {
    TARGET: TARGET, OPEN_MIN: OPEN_MIN, STEP: STEP,
    MIN_PLAYERS: MIN_PLAYERS, MAX_PLAYERS: MAX_PLAYERS, NAME_MAX: NAME_MAX,
    validateNames: validateNames, nameKey: nameKey, create: create, rematch: rematch,
    play: play, undo: undo, setActive: setActive, ranking: ranking, indexOf: indexOf, hasOpened: hasOpened
  };

  root.Game = Game;
  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
})(typeof window !== 'undefined' ? window : globalThis);
