/* Statistiques, note de la partie et historique des parties terminées. */
var Stats = (function () {
  'use strict';

  var els = {};
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); };

  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }
  function fmtNote(n) { return n.toFixed(1).replace('.', ','); }

  /* ---------- Statistiques par joueur ---------- */

  function compute(state) {
    var rows = state.players.map(function (p) {
      var r = { id: p.id, name: p.name, turns: p.history.length, zeros: 0, zeroStreak: 0, best: 0, busts: 0, fails: 0, stolen: 0, lost: 0, steals: 0 };
      var run = 0;
      p.history.forEach(function (e) {
        if (e.kind === 'zero') {
          r.zeros++;
          run++;
          if (run > r.zeroStreak) r.zeroStreak = run;
        } else {
          run = 0;
        }
        if (e.kind === 'score' && e.points > r.best) r.best = e.points;
        if (e.kind === 'bust') r.busts++;
        if (e.kind === 'open-fail') r.fails++;
        if (e.stolen) { r.stolen++; r.lost += e.points; }
      });
      return r;
    });
    state.players.forEach(function (p) {
      p.history.forEach(function (e) {
        if (!e.stolen || !e.by) return;
        rows.forEach(function (r) { if (r.id === e.by) r.steals++; });
      });
    });
    return rows;
  }

  var AWARDS = [
    { icon: '👑', title: 'Roi de la main vide', key: 'zeros', featured: true, text: function (r) { return plural(r.zeros, 'main vide', 'mains vides'); } },
    { icon: '🥶', title: 'Pire série de mains vides', key: 'zeroStreak', min: 2, text: function (r) { return r.zeroStreak + ' d’affilée'; } },
    { icon: '🎯', title: 'Meilleur tour', key: 'best', text: function (r) { return fmt(r.best) + ' points'; } },
    { icon: '⬇️', title: 'Maître de la rétrogradation', key: 'steals', text: function (r) { return plural(r.steals, 'adversaire rétrogradé', 'adversaires rétrogradés'); } },
    { icon: '😭', title: 'Le plus rétrogradé', key: 'lost', text: function (r) { return fmt(r.lost) + ' points perdus'; } },
    { icon: '💥', title: 'Roi du dépassement', key: 'busts', text: function (r) { return plural(r.busts, 'dépassement', 'dépassements'); } },
    { icon: '🔒', title: 'Ouvertures ratées', key: 'fails', text: function (r) { return plural(r.fails, 'échec', 'échecs'); } }
  ];

  /* Distinctions où au moins un joueur se démarque (ex æquo regroupés). */
  function awards(rows) {
    var out = [];
    AWARDS.forEach(function (a) {
      var max = Math.max.apply(null, rows.map(function (r) { return r[a.key]; }));
      if (max <= 0 || max < (a.min || 1)) return;
      var winners = rows.filter(function (r) { return r[a.key] === max; });
      out.push({ icon: a.icon, title: a.title, featured: !!a.featured, names: winners.map(function (r) { return r.name; }).join(' & '), text: a.text(winners[0]) });
    });
    return out;
  }

  /* ---------- Note de la partie ---------- */

  function scale(v, lo, hi) {
    return Math.max(0, Math.min(10, (v - lo) / (hi - lo) * 10));
  }

  var LABELS = [[8.5, 'Légendaire'], [7, 'Excellente'], [5.5, 'Bonne'], [4, 'Correcte'], [2.5, 'Laborieuse'], [0, 'À oublier']];

  /*
   * Note sur 10, uniquement pour une partie terminée. Cinq critères pondérés :
   *  - rythme (25 %)              : peu de tours par joueur ;
   *  - gros scores (25 %)         : meilleur tour et moyenne des tours marqués ;
   *  - suspense (20 %)            : le 2e termine près des 10 000 ;
   *  - rebondissements (15 %)     : rétrogradations ;
   *  - réussite collective (15 %) : peu de mains vides, dépassements et ouvertures ratées.
   */
  function rating(state) {
    if (!state.winner) return null;
    var rows = compute(state);
    var n = rows.length;
    var sum = function (k) { return rows.reduce(function (a, r) { return a + r[k]; }, 0); };
    var turns = sum('turns');
    var rounds = turns / n;

    var scored = [];
    state.players.forEach(function (p) {
      p.history.forEach(function (e) { if (e.kind === 'score' && e.points > 0) scored.push(e.points); });
    });
    var best = scored.length ? Math.max.apply(null, scored) : 0;
    var avg = scored.length ? scored.reduce(function (a, b) { return a + b; }, 0) / scored.length : 0;

    var second = Math.max.apply(null, state.players.filter(function (p) { return p.id !== state.winner; }).map(function (p) { return p.score; }));
    var steals = sum('steals');
    var bad = sum('zeros') + sum('busts') + sum('fails');
    var ok = turns ? 1 - bad / turns : 1;

    var criteria = [
      { key: 'rhythm', label: 'Rythme', weight: 0.25, value: scale(rounds, 40, 12), detail: Math.round(rounds) + ' tours par joueur' },
      { key: 'big', label: 'Gros scores', weight: 0.25, value: 0.5 * scale(best, 500, 2500) + 0.5 * scale(avg, 250, 700), detail: 'meilleur tour ' + fmt(best) + ' · moyenne ' + fmt(avg) },
      { key: 'tight', label: 'Suspense', weight: 0.2, value: scale(Game.TARGET - second, 6000, 500), detail: 'le 2ᵉ finit à ' + fmt(second) },
      { key: 'twists', label: 'Rebondissements', weight: 0.15, value: scale(steals / n, 0, 1.5), detail: plural(steals, 'rétrogradation', 'rétrogradations') },
      { key: 'team', label: 'Réussite collective', weight: 0.15, value: scale(ok, 0.55, 0.9), detail: Math.round(ok * 100) + ' % de tours réussis' }
    ];
    var note = criteria.reduce(function (a, c) { return a + c.value * c.weight; }, 0);
    note = Math.round(note * 10) / 10;
    var label = LABELS.filter(function (l) { return note >= l[0]; })[0][1];
    return { note: note, stars: Math.round(note / 2), label: label, criteria: criteria, rounds: rounds };
  }

  function starsText(n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }

  /* Enregistre la partie terminée dans l'historique. */
  function record(state) {
    var r = rating(state);
    if (!r) return null;
    Store.saveHistoryEntry({
      id: state.id || String(state.startedAt || Date.now()),
      date: Date.now(),
      winner: state.players[Game.indexOf(state, state.winner)].name,
      players: Game.ranking(state).map(function (p) { return { name: p.name, score: p.score }; }),
      rounds: Math.round(r.rounds),
      note: r.note,
      stars: r.stars,
      label: r.label
    });
    return r;
  }

  function unrecord(state) {
    if (state.id) Store.removeHistoryEntry(state.id);
  }

  /* ---------- Affichage ---------- */

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function renderNote(state) {
    els.note.innerHTML = '';
    var r = rating(state);
    if (!r) {
      els.note.appendChild(el('p', 'note-pending', '⭐ La note de la partie sera calculée à la victoire.'));
      return;
    }
    var head = el('div', 'note-head');
    var big = el('div', 'note-big');
    big.appendChild(el('span', 'note-num', fmtNote(r.note)));
    big.appendChild(el('span', 'note-max', '/10'));
    head.appendChild(big);
    var side = el('div', 'note-side');
    side.appendChild(el('span', 'note-stars', starsText(r.stars)));
    side.appendChild(el('strong', 'note-label', r.label));
    head.appendChild(side);
    els.note.appendChild(head);
    r.criteria.forEach(function (c) {
      var row = el('div', 'crit');
      var top = el('div', 'crit-top');
      top.appendChild(el('span', 'crit-label', c.label));
      top.appendChild(el('span', 'crit-val', fmtNote(c.value)));
      row.appendChild(top);
      var bar = el('div', 'crit-bar');
      var fill = el('i');
      fill.style.width = (c.value * 10) + '%';
      bar.appendChild(fill);
      row.appendChild(bar);
      row.appendChild(el('span', 'crit-detail', c.detail));
      els.note.appendChild(row);
    });
  }

  function renderCurrent(state) {
    renderNote(state);
    var rows = compute(state);
    els.awards.innerHTML = '';
    var list = awards(rows);
    if (!list.length) {
      els.awards.appendChild(el('p', 'stats-empty', 'Rien à signaler pour l’instant : jouez quelques tours !'));
    }
    list.forEach(function (a) {
      var card = el('div', 'award' + (a.featured ? ' featured' : ''));
      card.appendChild(el('span', 'award-icon', a.icon));
      var body = el('div', 'award-body');
      body.appendChild(el('span', 'award-title', a.title));
      body.appendChild(el('strong', 'award-name', a.names));
      body.appendChild(el('span', 'award-value', a.text));
      card.appendChild(body);
      els.awards.appendChild(card);
    });

    els.table.innerHTML = '';
    var cols = ['Joueur', 'Tours', 'Vides', 'Série', 'Meilleur', 'Rétro.', 'Subis'];
    var head = el('div', 'st-row st-head');
    cols.forEach(function (c) { head.appendChild(el('span', '', c)); });
    els.table.appendChild(head);
    rows.forEach(function (r) {
      var row = el('div', 'st-row');
      [r.name, r.turns, r.zeros, r.zeroStreak, r.best ? fmt(r.best) : '–', r.steals, r.stolen].forEach(function (v, i) {
        row.appendChild(el('span', i === 0 ? 'st-name' : '', String(v)));
      });
      els.table.appendChild(row);
    });
  }

  function renderHistory() {
    var list = Store.loadHistory();
    els.history.innerHTML = '';
    els.historyEmpty.hidden = list.length > 0;
    els.historyClear.hidden = list.length === 0;
    list.forEach(function (h) {
      var li = el('li', 'hist-item');
      li.appendChild(el('span', 'hi-note', fmtNote(h.note)));
      var body = el('div', 'hi-body');
      body.appendChild(el('strong', 'hi-title', h.winner + ' a gagné'));
      var d = new Date(h.date);
      body.appendChild(el('span', 'hi-meta', starsText(h.stars) + ' ' + h.label + ' · ' + h.players.length + ' joueurs · ' + h.rounds + ' tours · ' +
        d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })));
      body.appendChild(el('span', 'hi-players', h.players.map(function (p) { return p.name + ' ' + fmt(p.score); }).join(' · ')));
      li.appendChild(body);
      els.history.appendChild(li);
    });
  }

  function show(title, current) {
    els.title.textContent = title;
    els.current.hidden = !current;
    renderHistory();
    els.root.hidden = false;
    els.root.querySelector('.stats-body').scrollTop = 0;
    Sound.pop();
    var items = Array.prototype.slice.call(els.root.querySelectorAll('.award, .st-row, .crit, .note-head, .hist-item'));
    var fills = Array.prototype.slice.call(els.root.querySelectorAll('.crit-bar i'));
    gsap.killTweensOf([els.sheet].concat(items, fills));
    if (FX.isReduced()) { gsap.set([els.sheet].concat(items), { clearProps: 'all' }); return; }
    gsap.fromTo(els.sheet, { y: '100%' }, { y: 0, duration: 0.6, ease: 'back.out(1.3)', clearProps: 'transform' });
    gsap.from(items, { y: 30, opacity: 0, scale: 0.92, duration: 0.6, stagger: 0.04, delay: 0.2, ease: 'back.out(2)', clearProps: 'all' });
    gsap.from(fills, { width: 0, duration: 0.9, delay: 0.5, stagger: 0.08, ease: 'power3.out' });
  }

  function open(state) {
    renderCurrent(state);
    show('Statistiques', true);
  }

  function openHistory() { show('Parties précédentes', false); }

  function close(silent) {
    if (els.root.hidden) return;
    if (silent !== true) Sound.click();
    els.root.hidden = true;
  }

  function init() {
    els.root = document.getElementById('stats');
    els.sheet = els.root.querySelector('.stats-sheet');
    els.title = document.getElementById('stats-title');
    els.current = document.getElementById('stats-current');
    els.note = document.getElementById('stats-note');
    els.awards = document.getElementById('stats-awards');
    els.table = document.getElementById('stats-table');
    els.history = document.getElementById('stats-history');
    els.historyEmpty = document.getElementById('stats-history-empty');
    els.historyClear = document.getElementById('stats-history-clear');
    document.getElementById('stats-close').addEventListener('click', function () { close(); });
    els.root.addEventListener('click', function (e) { if (e.target === els.root) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    els.historyClear.addEventListener('click', function () {
      Board.confirm({ title: 'Effacer l’historique ?', text: 'Toutes les parties précédentes et leurs notes seront supprimées.', ok: 'Oui, effacer' })
        .then(function (yes) { if (yes) { Store.clearHistory(); renderHistory(); } });
    });
  }

  return { init: init, open: open, openHistory: openHistory, close: close, compute: compute, awards: awards, rating: rating, record: record, unrecord: unrecord, fmtNote: fmtNote, starsText: starsText };
})();
