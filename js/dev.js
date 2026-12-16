/* Outils de test, actifs uniquement avec ?dev=1. */
var Dev = (function () {
  'use strict';

  function enabled() { return /[?&]dev=1(&|$)/.test(window.location.search); }

  function forceTo(state, idx, score) {
    var p = state.players[idx];
    if (p.score >= score) return state;
    return Game.play(state, { force: true, playerId: p.id, points: score - p.score }).state;
  }

  function prepare(fn) {
    var s = Board.getState();
    if (!s || s.winner) return;
    Board.replaceState(fn(s));
  }

  function actions() {
    return {
      'Forcer le score': function (value) {
        var s = Board.getState();
        if (!s || s.winner) return;
        var p = s.players[s.active];
        Board.play({ force: true, playerId: p.id, points: value - p.score });
      },
      'Palier': function (k) {
        prepare(function (s) { return forceTo(s, s.active, k * 1000 - 50); });
        Board.play({ points: 100 });
      },
      'Rétrogradation': function () {
        var s = Board.getState();
        if (!s || s.winner) return;
        prepare(function (st) {
          var a = st.active;
          var v = (a + 1) % st.players.length;
          if (!Game.hasOpened(st.players[a])) st = forceTo(st, a, 500);
          var T = Math.max(st.players[a].score, st.players[v].score) + 500;
          return forceTo(st, v, T);
        });
        s = Board.getState();
        var v = (s.active + 1) % s.players.length;
        Board.play({ points: s.players[v].score - s.players[s.active].score });
      },
      'Dépassement': function () {
        prepare(function (s) { return forceTo(s, s.active, 9800); });
        Board.play({ points: 500 });
      },
      'Victoire': function () {
        prepare(function (s) { return forceTo(s, s.active, 9500); });
        Board.play({ points: 500 });
      }
    };
  }

  function init() {
    if (!enabled()) return;
    var A = actions();
    var box = document.createElement('div');
    box.className = 'dev';
    box.innerHTML = '<button type="button" class="dev-toggle">DEV</button><div class="dev-body" hidden></div>';
    var body = box.querySelector('.dev-body');
    var toggle = box.querySelector('.dev-toggle');
    toggle.addEventListener('click', function () { body.hidden = !body.hidden; });

    function btn(label, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', fn);
      body.appendChild(b);
      return b;
    }

    var row = document.createElement('div');
    row.className = 'dev-row';
    var input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.placeholder = 'score';
    row.appendChild(input);
    var go = document.createElement('button');
    go.type = 'button';
    go.textContent = 'Forcer';
    go.addEventListener('click', function () { A['Forcer le score'](parseInt(input.value, 10) || 0); });
    row.appendChild(go);
    body.appendChild(row);

    var pal = document.createElement('div');
    pal.className = 'dev-row';
    for (var k = 1; k <= 9; k++) {
      (function (k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = k + 'k';
        b.addEventListener('click', function () { A['Palier'](k); });
        pal.appendChild(b);
      })(k);
    }
    body.appendChild(pal);

    btn('Simuler une rétrogradation', A['Rétrogradation']);
    btn('Simuler un dépassement', A['Dépassement']);
    btn('Simuler la victoire', A['Victoire']);
    document.body.appendChild(box);
    window.DevActions = A;
  }

  return { init: init };
})();
