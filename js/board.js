/* Écran 2 : tableau de scores, saisie du tour, animations des résultats, écran de victoire. */
var Board = (function () {
  'use strict';

  var SHORTCUTS = [100, 200, 300, 400, 500, 600, 1000, 1700, 1800, 2000];
  var DANGER_RANGE = 1000;
  var TARGET_RANGE = 2000;
  var targets = [];
  var tipEl = null;
  var tipFor = null;

  /* Moqueries selon le nombre de mains vides d'affilée (2, 3, 4, 5 et plus). */
  var ZILCH_MESSAGES = {
    2: ['Aïe, deux mains vides de suite…', 'Ça commence mal, {n}.', 'Les dés ne t’aiment pas, {n}.'],
    3: ['C’est vraiment pas ton jour, {n} !', 'Trois de suite… les dés t’ont lâché.', '{n}, tu soufflais sur les dés ?'],
    4: ['T’es nul nul nul, {n} !', 'Quatre mains vides, c’est un record ?', 'Même un âne ferait mieux, {n}.'],
    5: ['Et si tu changeais de jeu, {n} ?', '{n}, les dés demandent une pause.', 'Tu le fais exprès, {n} ?', 'Respect pour la régularité, {n}…', 'Une telle poisse, c’est du talent.']
  };

  function zeroStreak(p) {
    var n = 0;
    for (var i = p.history.length - 1; i >= 0 && p.history[i].kind === 'zero'; i--) n++;
    return n;
  }
  var TARGET = Game.TARGET;
  var ROT = [-0.8, 0.6, -0.4, 0.9];

  var state = null;
  var cards = {};
  var els = {};
  var cb = {};
  var tokens = [];
  var totalTween = null;
  var shownTotal = 0;
  var modalClose = null;

  function $(id) { return document.getElementById(id); }
  var fmt = FX.fmt;

  function playerById(id) { return state.players[Game.indexOf(state, id)]; }
  function baseRot(c) { return ROT[c.idx % ROT.length]; }

  /* ---------- Cartes joueurs ---------- */

  function buildCards() {
    els.players.innerHTML = '';
    cards = {};
    state.players.forEach(function (p, i) {
      var el = document.createElement('article');
      el.className = 'card';
      el.dataset.id = p.id;
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.innerHTML =
        '<span class="card-idx" aria-hidden="true"></span>' +
        '<span class="card-turn" aria-hidden="true">À toi !</span>' +
        '<div class="card-top">' +
        '<div class="card-id"><h3 class="card-name"></h3><div class="badges"><span class="badge-closed">Pas encore ouvert</span>' +
        '<span class="badge-target" role="button" tabindex="0"></span><span class="badge-danger" role="button" tabindex="0"></span></div></div>' +
        '<div class="card-score"><span class="score-num">0</span></div>' +
        '</div>' +
        '<div class="bar" aria-hidden="true"><i class="bar-fill"></i></div>' +
        '<div class="hist" aria-label="Historique des tours"></div>';
      var c = {
        id: p.id, idx: i, el: el, shown: p.score, sig: '',
        num: el.querySelector('.score-num'),
        bar: el.querySelector('.bar-fill'),
        name: el.querySelector('.card-name'),
        hist: el.querySelector('.hist'),
        danger: el.querySelector('.badge-danger'),
        target: el.querySelector('.badge-target'),
        index: el.querySelector('.card-idx')
      };
      c.name.textContent = p.name;
      c.index.setAttribute('data-n', String(i + 1).padStart(2, '0'));
      el.addEventListener('click', function () { chooseActive(i); });
      [c.danger, c.target].forEach(function (b) {
        b.addEventListener('click', function (e) { e.stopPropagation(); showTip(b); });
        b.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); showTip(b); }
        });
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chooseActive(i); }
      });
      els.players.appendChild(el);
      cards[p.id] = c;
    });
  }

  function setCardScore(c, v) {
    c.shown = v;
    c.num.textContent = fmt(v);
    c.bar.style.transform = 'scaleX(' + Math.min(1, v / TARGET) + ')';
    c.el.classList.toggle('tense', v >= 9000 && v < TARGET);
    c.el.classList.toggle('won', v === TARGET);
  }

  function chipHTML(e) {
    var cls, txt;
    switch (e.kind) {
      case 'score': txt = (e.points > 0 ? '+' : '') + fmt(e.points); cls = e.stolen ? 'c-stolen' : 'c-score'; break;
      case 'zero': txt = '0'; cls = 'c-zero'; break;
      case 'open-fail': txt = '✕ ' + fmt(e.points); cls = 'c-fail'; break;
      default: txt = 'BOOM'; cls = 'c-bust';
    }
    return '<span class="h ' + cls + '">' + txt + '</span>';
  }

  function renderHistory(p, c, animate) {
    var sig = p.history.map(function (e) { return e.kind + e.points + (e.stolen ? 's' : ''); }).join('|');
    if (sig === c.sig) return;
    var grew = p.history.length > (c.sig ? c.sig.split('|').length : 0);
    c.sig = sig;
    c.hist.innerHTML = p.history.length
      ? p.history.map(chipHTML).join('')
      : '<span class="h c-empty">Aucun tour joué</span>';
    c.hist.scrollLeft = c.hist.scrollWidth;
    if (animate && grew && p.history.length && !FX.isReduced()) {
      gsap.from(c.hist.lastChild, { scale: 0, rotation: -20, duration: 0.7, ease: 'elastic.out(1, 0.5)' });
    }
  }

  function pose(c, animate) {
    var active = state.players[state.active].id === c.id && !state.winner;
    var to = active ? { scale: 1.035, rotation: 0, x: 0, y: 0 } : { scale: 1, rotation: baseRot(c), x: 0, y: 0 };
    c.el.classList.toggle('active', active);
    c.el.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (animate && !FX.isReduced()) {
      gsap.to(c.el, Object.assign({ duration: 0.8, ease: 'elastic.out(1, 0.55)', overwrite: 'auto' }, to));
    } else {
      gsap.killTweensOf(c.el);
      gsap.set(c.el, to);
    }
  }

  /*
   * Danger : un joueur est menacé quand un adversaire ouvert est juste derrière lui
   * (un tour suffit à l'égaler et donc à le faire redescendre).
   */
  /* Points perdus si ce joueur est rétrogradé (retour au total d'avant son dernier tour marqué). */
  function stealLoss(p) {
    for (var i = p.history.length - 1; i >= 0; i--) {
      var e = p.history[i];
      if (e.kind === 'score' && !e.stolen) return p.score - e.before;
    }
    return p.score;
  }

  function dangerMap(st) {
    var map = {};
    if (st.winner) return map;
    st.players.forEach(function (y) {
      if (y.score <= 0) return;
      var threats = [];
      st.players.forEach(function (x) {
        var gap = y.score - x.score;
        if (x === y || x.score <= 0 || gap <= 0 || gap > DANGER_RANGE) return;
        threats.push({ gap: gap, by: x.name });
      });
      if (!threats.length) return;
      threats.sort(function (a, b) { return a.gap - b.gap; });
      var gap = threats[0].gap;
      map[y.id] = { threats: threats, gap: gap, by: threats[0].by, level: gap <= 200 ? 3 : gap <= 500 ? 2 : 1, loss: stealLoss(y) };
    });
    return map;
  }

  /* Joueurs que le joueur actif peut rétrograder en un tour : écart à combler et points perdus par la cible. */
  function targetsFor(st) {
    var out = [];
    if (st.winner) return out;
    var a = st.players[st.active];
    var opened = Game.hasOpened(a);
    st.players.forEach(function (v) {
      var gap = v.score - a.score;
      if (v === a || v.score <= 0 || gap <= 0 || gap > TARGET_RANGE || v.score >= TARGET) return;
      if (!opened && gap < Game.OPEN_MIN) return;
      var loss = stealLoss(v);
      out.push({ id: v.id, name: v.name, gap: gap, loss: loss, to: v.score - loss });
    });
    return out.sort(function (x, y) { return x.gap - y.gap; });
  }

  function namesShort(list) {
    return list.length > 3 ? list.slice(0, 2).join(', ') + ' +' + (list.length - 2) : list.join(', ');
  }

  function syncDanger() {
    hideTip();
    var map = dangerMap(state);
    targets = targetsFor(state);
    var active = state.players[state.active];
    state.players.forEach(function (p) {
      var c = cards[p.id];
      var d = map[p.id];
      if (d) {
        c.el.setAttribute('data-danger', d.level);
        c.danger.textContent = '⚠ ' + namesShort(d.threats.map(function (x) { return x.by; }));
        c.danger.setAttribute('data-tip',
          d.threats.map(function (x) { return x.by + ' doit faire ' + fmt(x.gap); }).join(', ') +
          ' pour t’égaler. Tu redescendrais de ' + fmt(d.loss) + ' points, à ' + fmt(p.score - d.loss) + '.');
        c.danger.setAttribute('aria-label', c.danger.getAttribute('data-tip'));
      } else {
        c.el.removeAttribute('data-danger');
        c.danger.textContent = '';
        c.danger.removeAttribute('data-tip');
      }
      if (p === active && targets.length) {
        c.el.setAttribute('data-target', '1');
        var shown = targets.slice(0, 3).map(function (t) { return t.name + ' ' + fmt(t.gap); }).join(' · ');
        c.target.textContent = '🎯 ' + shown + (targets.length > 3 ? ' +' + (targets.length - 3) : '');
        c.target.setAttribute('data-tip', targets.map(function (t) {
          return t.name + ' : fais exactement ' + fmt(t.gap) + ', retour à ' + fmt(t.to) + ' (perte de ' + fmt(t.loss) + ' points).';
        }).join('\n'));
        c.target.setAttribute('aria-label', c.target.getAttribute('data-tip'));
      } else {
        c.el.removeAttribute('data-target');
        c.target.textContent = '';
        c.target.removeAttribute('data-tip');
      }
    });
    return map;
  }

  /* ---------- Bulle d'explication (danger / cible) ---------- */

  function hideTip() {
    if (!tipEl || tipEl.hidden) return;
    tipEl.hidden = true;
    tipFor = null;
  }

  function showTip(badge) {
    if (tipFor === badge) { hideTip(); return; }
    var text = badge.getAttribute('data-tip');
    if (!text) return;
    Sound.pop();
    tipEl.textContent = text;
    tipEl.hidden = false;
    tipFor = badge;
    var r = badge.getBoundingClientRect();
    var w = tipEl.offsetWidth;
    var h = tipEl.offsetHeight;
    var top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
    tipEl.style.left = Math.max(10, Math.min(r.left, window.innerWidth - w - 10)) + 'px';
    tipEl.style.top = top + 'px';
    if (!FX.isReduced()) gsap.fromTo(tipEl, { scale: 0.85, opacity: 0, y: -6 }, { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'back.out(2.5)', clearProps: 'transform,opacity' });
  }

  /* Alerte quand un joueur vient de se faire rattraper de près. */
  function alertNewDanger(before, after) {
    Object.keys(after).forEach(function (id) {
      var now = after[id];
      var was = before[id] ? before[id].level : 0;
      if (now.level < 2 || now.level <= was) return;
      FX.queue(function () {
        var c = cards[id];
        Sound.danger(now.level);
        FX.vibrate(now.level === 3 ? [60, 40, 60, 40, 60] : [60, 40, 60]);
        FX.label(c.el, '⚠ Danger !', FX.COLORS.red);
        return FX.wait(0.5);
      });
    });
  }

  /* Synchronise tout sauf les compteurs de score (animés séparément). */
  function syncMeta(animate) {
    state.players.forEach(function (p) {
      var c = cards[p.id];
      c.name.textContent = p.name;
      c.el.classList.toggle('closed', !Game.hasOpened(p));
      renderHistory(p, c, animate);
      pose(c, animate);
    });
    syncDanger();
    var cur = state.players[state.active];
    els.turnName.textContent = state.winner ? playerById(state.winner).name : cur.name;
    els.turnLabel.firstChild.textContent = state.winner ? 'Vainqueur : ' : 'Au tour de ';
    els.undo.disabled = !state.moves.length;
    els.entry.classList.toggle('over', !!state.winner);
    els.free.disabled = !!state.winner;
    updateEntry();
  }

  function syncScores() {
    state.players.forEach(function (p) { setCardScore(cards[p.id], p.score); });
  }

  /* Coupe les animations en cours et affiche l'état courant tel quel. */
  function interrupt() {
    FX.cancelAll();
    state.players.forEach(function (p) {
      var c = cards[p.id];
      c.el.classList.remove('hit');
      setCardScore(c, p.score);
      pose(c, false);
    });
  }

  function scrollToCard(c) {
    var box = els.players;
    if (box.scrollHeight <= box.clientHeight + 2) return;
    var top = c.el.offsetTop - (box.clientHeight - c.el.offsetHeight) / 2;
    box.scrollTo({ top: Math.max(0, top), behavior: FX.isReduced() ? 'auto' : 'smooth' });
  }

  /* Ramène la carte du joueur dont c'est le tour au centre de la liste. */
  function focusActive() {
    if (state.winner) return;
    scrollToCard(cards[state.players[state.active].id]);
  }

  function rollScore(c, from, to, o) {
    o = o || {};
    var dur = o.duration || (0.8 + Math.min(1.2, Math.abs(to - from) / 3000));
    return FX.count(c.num, from, to, {
      duration: dur, ease: o.ease || 'power3.out',
      onUpdate: function (v) { setCardScore(c, Math.round(v)); }
    });
  }

  function wiggle(c) {
    if (FX.isReduced()) return Promise.resolve();
    var tl = gsap.timeline();
    tl.fromTo(c.el, { x: -14 }, { x: 0, duration: 0.7, ease: 'elastic.out(1, 0.2)' });
    return FX.track(tl);
  }

  function droop(c) {
    if (FX.isReduced()) return Promise.resolve();
    var tl = gsap.timeline();
    tl.to(c.el, { y: 8, scaleY: 0.92, rotation: baseRot(c) + 3, duration: 0.18, ease: 'power2.out' })
      .to(c.el, { y: 0, scaleY: 1, rotation: baseRot(c), duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    return FX.track(tl);
  }

  function collapse(c, from, to) {
    var el = c.el;
    el.classList.add('hit');
    var p = rollScore(c, from, to, { duration: 1.7, ease: 'power2.inOut' });
    if (FX.isReduced()) return p.then(function () { el.classList.remove('hit'); });
    var active = el.classList.contains('active');
    var tl = gsap.timeline({ onComplete: function () { el.classList.remove('hit'); } });
    tl.fromTo(el, { x: -16 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.2)' }, 0)
      .to(el, { scaleY: 0.84, scaleX: 1.03, y: 12, rotation: baseRot(c) + (Math.random() < 0.5 ? -4 : 4), duration: 1.3, ease: 'power2.in' }, 0.3)
      .to(el, { scale: active ? 1.035 : 1, y: 0, rotation: active ? 0 : baseRot(c), duration: 1, ease: 'elastic.out(1, 0.45)' }, 1.7);
    return Promise.all([p, FX.track(tl)]);
  }

  /* ---------- Résultat d'un coup ---------- */

  function animateResult(res) {
    var c = cards[res.playerId];
    var p = playerById(res.playerId);

    if (res.type === 'score' || res.type === 'win') {
      FX.queue(function () {
        Sound.ding(res.points);
        FX.vibrate(res.points >= 1000 ? [30, 30, 70] : 20);
        FX.label(c.el, (res.points > 0 ? '+' : '') + fmt(res.points));
        FX.particles(c.el, { count: Math.min(30, 10 + Math.round(Math.abs(res.points) / 100)) });
        FX.pop(c.num, 1.2);
        return rollScore(c, res.before, res.after);
      });
      res.steals.forEach(function (st) {
        FX.queue(function () {
          var vc = cards[st.victimId];
          scrollToCard(vc);
          FX.stealScene({ thief: p.name, victim: playerById(st.victimId).name, thiefCard: c.el, victimCard: vc.el });
          FX.label(vc.el, '−' + fmt(st.from - st.to), FX.COLORS.red);
          return collapse(vc, st.from, st.to).then(function () { return FX.wait(0.5); });
        });
      });
      if (res.type === 'win') {
        FX.queue(function () {
          FX.victory(c.el);
          showWin(true);
        });
      } else {
        res.milestones.forEach(function (k) {
          FX.queue(function () { scrollToCard(c); return FX.milestone(k, { name: p.name, card: c.el }); });
        });
        if (!res.steals.length && !res.milestones.length && Math.random() < 0.2) {
          FX.queue(function () { return FX.ambient(); });
        }
      }
      return;
    }

    if (res.type === 'open-fail') {
      FX.queue(function () {
        Sound.error();
        FX.vibrate([50, 40, 50]);
        FX.label(c.el, '✕ ' + fmt(res.points), FX.COLORS.red);
        wiggle(c);
        FX.toast({
          title: 'Pas encore ouvert !',
          text: p.name + ' a fait ' + fmt(res.points) + ' : il faut au moins ' + Game.OPEN_MIN + ' points en un seul tour pour ouvrir. Score non compté.',
          tone: 'warn', ttl: 3.6
        });
        return FX.wait(0.5);
      });
      return;
    }

    if (res.type === 'zero') {
      var streak = zeroStreak(p);
      FX.queue(function () {
        Sound.zero();
        FX.vibrate(streak >= 3 ? [60, 40, 60, 40, 120] : 40);
        FX.label(c.el, streak >= 2 ? 'Main vide ×' + streak : 'Zilch !', FX.COLORS.cream);
        droop(c);
        if (streak >= 2) {
          if (streak >= 3) Sound.sadTrombone();
          var msg = FX.pick(ZILCH_MESSAGES[Math.min(streak, 5)]).replace(/\{n\}/g, p.name);
          FX.toast({ title: streak + ' mains vides d’affilée', text: msg, tone: streak >= 4 ? 'danger' : 'warn', ttl: 3.2 });
          if (streak >= 3) return FX.big(streak + ' D’AFFILÉE', { sub: msg, hold: 1.0, color: FX.COLORS.cream, shadow: FX.COLORS.red, subBg: FX.COLORS.red, maxVw: 17 });
          return FX.wait(0.6);
        }
        if (Math.random() < 0.4) return FX.banner([FX.pick(['ZILCH !', 'AÏE !', 'RIEN !'])], { hold: 0.5, maxVw: 22 });
        return FX.wait(0.5);
      });
      return;
    }

    if (res.type === 'bust') {
      FX.queue(function () {
        FX.label(c.el, '✕', FX.COLORS.red);
        wiggle(c);
        FX.toast({
          title: 'Trop haut !',
          text: p.name + ' aurait fait ' + fmt(res.before + res.points) + ' : au-delà de ' + fmt(TARGET) + ', le tour compte 0.',
          tone: 'danger', ttl: 3.4
        });
        return FX.bust({ card: c.el, sub: 'Trop haut !' });
      });
    }
  }

  /* ---------- Actions ---------- */

  function commit(opts) {
    if (!state || state.winner) return;
    interrupt();
    var dangerBefore = dangerMap(state);
    var out = Game.play(state, opts);
    if (!out.result) return;
    state = out.state;
    Store.saveGame(state);
    if (!opts.force) clearEntry(true);
    syncMeta(true);
    focusActive();
    if (out.result.type === 'win') Stats.record(state);
    animateResult(out.result);
    if (out.result.type === 'score') alertNewDanger(dangerBefore, dangerMap(state));
    if (!out.result.forced && out.result.type !== 'win') FX.queue(focusActive);
    return out.result;
  }

  function submitScore() {
    var t = total();
    if (t <= 0) return;
    commit({ points: t });
  }

  function zilch() { commit({ zilch: true }); }

  function undo() {
    if (!state || !state.moves.length) return;
    var prevScores = {};
    state.players.forEach(function (p) { prevScores[p.id] = p.score; });
    interrupt();
    hideWin();
    var out = Game.undo(state);
    if (!out) return;
    if (state.winner) Stats.unrecord(state);
    state = out.state;
    Store.saveGame(state);
    Sound.undo();
    FX.vibrate(20);
    syncMeta(true);
    state.players.forEach(function (p) {
      var c = cards[p.id];
      if (prevScores[p.id] !== p.score) {
        rollScore(c, prevScores[p.id], p.score, { duration: 0.7, ease: 'power2.inOut' });
        FX.label(c.el, 'Annulé', FX.COLORS.cream);
        wiggle(c);
      }
    });
    scrollToCard(cards[state.players[state.active].id]);
    FX.toast({ title: 'Coup annulé', text: playerById(out.undone.playerId).name + ' reprend son tour.', ttl: 1.6, rot: 0 });
  }

  function chooseActive(i) {
    if (state.winner || i === state.active) return;
    state = Game.setActive(state, i);
    Store.saveGame(state);
    Sound.pop();
    FX.vibrate(10);
    syncMeta(true);
  }

  /* ---------- Saisie du tour ---------- */

  function freeValue() { return parseInt(els.free.value, 10) || 0; }
  function total() { return tokens.reduce(function (a, b) { return a + b; }, 0) + freeValue(); }

  function hintFor(t) {
    var p = state.players[state.active];
    var f = freeValue();
    if (state.winner) return { text: 'Partie terminée', tone: '' };
    if (f && f % Game.STEP) return { text: '⚠ Les scores vont par pas de ' + Game.STEP, tone: 'warn' };
    if (t > 0 && !Game.hasOpened(p) && t < Game.OPEN_MIN) return { text: '🔒 Encore ' + fmt(Game.OPEN_MIN - t) + ' pour ouvrir', tone: 'warn' };
    if (t > 0 && p.score + t > TARGET) return { text: '💥 Trop haut : ' + fmt(p.score + t), tone: 'danger' };
    if (t > 0 && p.score + t === TARGET) return { text: '🏆 10 000 pile !', tone: 'good' };
    if (t > 0) {
      var victim = state.players.filter(function (o) { return o !== p && o.score > 0 && o.score === p.score + t; });
      if (victim.length) return { text: '⚡ Rétrograde ' + victim.map(function (v) { return v.name + ' de ' + fmt(stealLoss(v)); }).join(' & '), tone: 'steal' };
      return { text: '', tone: '' };
    }
    if (!Game.hasOpened(p)) return { text: '🔒 500 mini en un tour pour ouvrir', tone: 'info' };
    return { text: 'Choisis un score ou saisis-le', tone: 'info' };
  }

  function renderTokens() {
    els.tokens.innerHTML = '';
    tokens.forEach(function (v, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tok';
      b.textContent = '+' + fmt(v);
      b.setAttribute('aria-label', 'Retirer ' + v);
      b.addEventListener('click', function () {
        tokens.splice(i, 1);
        Sound.clear();
        updateEntry();
      });
      els.tokens.appendChild(b);
    });
    els.tokens.scrollLeft = els.tokens.scrollWidth;
  }

  function updateEntry() {
    if (!state) return;
    var t = total();
    renderTokens();
    Array.prototype.forEach.call(els.chips.children, function (b, i) {
      b.classList.toggle('selected', tokens.length === 1 && tokens[0] === SHORTCUTS[i]);
    });
    var h = hintFor(t);
    els.hint.textContent = h.text;
    els.hint.className = 'hint ' + h.tone;
    els.hint.hidden = !h.text || (tokens.length > 0 && h.tone === 'info');
    els.tokensWrap.classList.toggle('has', tokens.length > 0);
    els.validate.disabled = t <= 0 || !!state.winner;
    els.zilch.disabled = !!state.winner;
    els.clear.disabled = (t <= 0 && !els.free.value) || !!state.winner;
    els.entry.classList.toggle('warn', h.tone === 'warn' || h.tone === 'danger');

    if (totalTween) totalTween.kill();
    var obj = { v: shownTotal };
    if (shownTotal === t) { els.total.textContent = fmt(t); return; }
    totalTween = gsap.to(obj, {
      v: t, duration: FX.isReduced() ? 0 : 0.28, ease: 'power2.out',
      onUpdate: function () { els.total.textContent = fmt(obj.v); shownTotal = obj.v; },
      onComplete: function () { els.total.textContent = fmt(t); shownTotal = t; }
    });
  }

  function clearEntry(silent) {
    tokens = [];
    els.free.value = '';
    updateEntry();
    if (!silent) Sound.clear();
  }

  function addShortcut(v, btn, i) {
    if (state.winner) return;
    if (els.free.value) els.free.value = '';
    tokens = tokens.length === 1 && tokens[0] === v ? [] : [v];
    Sound.tap(i);
    FX.vibrate(8);
    if (!FX.isReduced()) {
      gsap.fromTo(els.total, { scale: 1.25, rotation: -3 }, { scale: 1, rotation: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
    }
    updateEntry();
  }

  function buildChips() {
    els.chips.innerHTML = '';
    SHORTCUTS.forEach(function (v, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn chip' + (v >= 600 ? ' big' : '');
      b.textContent = fmt(v);
      b.setAttribute('aria-label', 'Ajouter ' + v);
      b.addEventListener('click', function () { addShortcut(v, b, i); });
      els.chips.appendChild(b);
    });
  }

  /* ---------- Victoire ---------- */

  function showWin(animate) {
    var w = playerById(state.winner);
    var rank = Game.ranking(state);
    els.winName.textContent = w.name;
    var fun = Stats.awards(Stats.compute(state)).filter(function (a) { return a.title === 'Roi de la main vide'; })[0];
    els.winFun.textContent = fun ? fun.icon + ' ' + fun.title + ' : ' + fun.names + ' (' + fun.text + ')' : '';
    var rt = Stats.rating(state);
    els.winNote.hidden = !rt;
    if (rt) {
      els.winNoteNum.textContent = Stats.fmtNote(rt.note);
      els.winNoteStars.textContent = Stats.starsText(rt.stars);
      els.winNoteLabel.textContent = rt.label;
    }
    var units = Math.max(w.name.length, 3) * 1.05 + 1.2;
    var vw = Math.min(11, 80 / units);
    els.winName.style.fontSize = 'min(' + vw.toFixed(1) + 'vw, ' + Math.round(480 / units) + 'px)';
    els.ranking.innerHTML = '';
    rank.forEach(function (r) {
      var li = document.createElement('li');
      li.className = 'rank-' + Math.min(r.rank, 4);
      li.innerHTML = '<span class="rk"></span><span class="nm"></span><span class="sc"></span>';
      li.querySelector('.rk').textContent = r.rank === 1 ? '👑' : r.rank;
      li.querySelector('.nm').textContent = r.name;
      li.querySelector('.sc').textContent = fmt(r.score);
      els.ranking.appendChild(li);
    });
    els.win.hidden = false;
    var chars = FX.splitLetters(els.winBravo, 'BRAVO');
    var rows = Array.prototype.slice.call(els.ranking.children);
    var btns = Array.prototype.slice.call(els.win.querySelectorAll('.win-actions .btn'));
    gsap.killTweensOf([els.win, els.winName, els.winKicker, els.winFun, els.winNote].concat(rows, btns));
    if (!animate || FX.isReduced()) {
      gsap.set([els.win, els.winName, els.winKicker, els.winFun, els.winNote].concat(rows, btns), { clearProps: 'opacity,transform,visibility' });
      return;
    }
    gsap.set([els.winKicker, els.winName, els.winFun, els.winNote].concat(rows, btns), { opacity: 0 });
    var tl = gsap.timeline();
    tl.fromTo(els.win, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0)
      .fromTo(els.winKicker, { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(2)' }, 0.2)
      .fromTo(chars, { y: 160, opacity: 0, rotation: function () { return FX.rand(-40, 40); }, scale: 0.3 }, { y: 0, opacity: 1, rotation: 0, scale: 1, duration: 1, stagger: 0.09, ease: 'elastic.out(1, 0.5)' }, 0.3)
      .fromTo(els.winName, { scale: 0, rotation: -12, opacity: 0 }, { scale: 1, rotation: -3, opacity: 1, duration: 1.1, ease: 'elastic.out(1, 0.45)' }, 0.9)
      .fromTo(rows, { x: -120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.09, ease: 'back.out(1.8)' }, 1.4)
      .fromTo(els.winNote, { opacity: 0, scale: 0.4, rotation: -8 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)', clearProps: 'opacity,transform' }, 1.6)
      .fromTo(els.winFun, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', clearProps: 'all' }, 1.7)
      .fromTo(btns, { y: 50, opacity: 0, scale: 0.8 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, stagger: 0.12, ease: 'elastic.out(1, 0.6)', clearProps: 'all' }, 1.8);
    FX.track(tl);
  }

  function hideWin() {
    els.win.hidden = true;
  }

  /* ---------- Confirmation ---------- */

  function confirmDialog(o) {
    return new Promise(function (resolve) {
      var m = $('modal');
      $('modal-title').textContent = o.title;
      $('modal-text').textContent = o.text;
      $('modal-ok').textContent = o.ok || 'Oui';
      m.hidden = false;
      var card = $('modal-card');
      gsap.killTweensOf(card);
      if (FX.isReduced()) gsap.set(card, { clearProps: 'all' });
      else gsap.fromTo(card, { scale: 0.6, rotation: -6, opacity: 0, y: 40 }, { scale: 1, rotation: -1, opacity: 1, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.6)' });
      Sound.pop();
      $('modal-cancel').focus();

      function close(v) {
        m.hidden = true;
        $('modal-ok').removeEventListener('click', ok);
        $('modal-cancel').removeEventListener('click', no);
        m.removeEventListener('click', bg);
        document.removeEventListener('keydown', key);
        modalClose = null;
        resolve(v);
      }
      function ok() { close(true); }
      function no() { Sound.click(); close(false); }
      function bg(e) { if (e.target === m) no(); }
      function key(e) { if (e.key === 'Escape') no(); }
      modalClose = no;
      $('modal-ok').addEventListener('click', ok);
      $('modal-cancel').addEventListener('click', no);
      m.addEventListener('click', bg);
      document.addEventListener('keydown', key);
    });
  }

  /* ---------- Initialisation ---------- */

  function updateSoundBtn() {
    var muted = Sound.isMuted();
    els.sound.setAttribute('aria-pressed', muted ? 'true' : 'false');
    els.sound.setAttribute('aria-label', muted ? 'Activer le son' : 'Couper le son');
    els.sound.classList.toggle('muted', muted);
  }

  function init(callbacks) {
    cb = callbacks || {};
    els.root = $('screen-board');
    tipEl = $('tip');
    document.addEventListener('click', hideTip);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });
    window.addEventListener('resize', hideTip);
    els.players = $('players');
    els.entry = $('entry');
    els.turnName = $('turn-name');
    els.turnLabel = els.entry.querySelector('.turn-label');
    els.total = $('turn-total');
    els.free = $('free');
    els.tokens = $('tokens');
    els.tokensWrap = els.tokens.parentNode;
    els.hint = $('hint');
    els.chips = $('chips');
    els.validate = $('btn-validate');
    els.zilch = $('btn-zilch');
    els.clear = $('btn-clear');
    els.undo = $('btn-undo');
    els.sound = $('btn-sound');
    els.win = $('win');
    els.winName = $('win-name');
    els.winBravo = $('win-bravo');
    els.winKicker = $('win-kicker');
    els.ranking = $('ranking');
    els.winFun = $('win-fun');
    els.winNote = $('win-note');
    els.winNoteNum = $('win-note-num');
    els.winNoteStars = $('win-note-stars');
    els.winNoteLabel = $('win-note-label');

    buildChips();
    els.free.addEventListener('input', function () {
      var clean = els.free.value.replace(/\D/g, '').slice(0, 5);
      if (clean !== els.free.value) els.free.value = clean;
      if (clean) tokens = [];
      updateEntry();
    });
    els.free.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); els.free.blur(); } });
    els.validate.addEventListener('click', submitScore);
    els.zilch.addEventListener('click', zilch);
    els.clear.addEventListener('click', function () { clearEntry(false); FX.vibrate(10); });
    els.undo.addEventListener('click', undo);
    $('btn-win-undo').addEventListener('click', undo);
    $('btn-stats').addEventListener('click', function () { Stats.open(state); });
    $('btn-win-stats').addEventListener('click', function () { Stats.open(state); });
    els.winNote.addEventListener('click', function () { Stats.open(state); });
    els.sound.addEventListener('click', function () {
      Sound.setMuted(!Sound.isMuted());
      if (!Sound.isMuted()) Sound.ding(500);
    });
    Sound.onMuteChange(updateSoundBtn);
    updateSoundBtn();

    $('btn-new').addEventListener('click', function () {
      Sound.click();
      confirmDialog({
        title: 'Nouvelle partie ?',
        text: 'La partie en cours et tous les scores seront effacés.',
        ok: 'Oui, recommencer'
      }).then(function (yes) { if (yes && cb.newGame) cb.newGame(); });
    });
    $('btn-rematch').addEventListener('click', function () { Sound.click(); if (cb.rematch) cb.rematch(); });
    $('btn-win-new').addEventListener('click', function () { Sound.click(); if (cb.newGame) cb.newGame(); });
  }

  /* Charge une partie ; animate = animation d'entrée en cascade. */
  function load(newState, animate) {
    FX.cancelAll();
    state = newState;
    if (!state.id) state.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    Store.saveGame(state);
    tokens = [];
    els.free.value = '';
    shownTotal = 0;
    els.total.textContent = '0';
    hideWin();
    buildCards();
    syncScores();
    syncMeta(false);
    els.root.hidden = false;
    if (state.winner) showWin(false);

    var list = Object.keys(cards).map(function (k) { return cards[k].el; });
    if (animate && !FX.isReduced()) {
      gsap.from(list, { y: 90, opacity: 0, rotation: function () { return FX.rand(-8, 8); }, scale: 0.85, duration: 0.9, stagger: 0.09, ease: 'elastic.out(1, 0.6)', clearProps: 'opacity' });
      gsap.from(els.entry, { y: '100%', duration: 0.8, delay: 0.3, ease: 'back.out(1.4)', clearProps: 'transform' });
      gsap.from('.topbar > *', { y: -40, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'back.out(2)', clearProps: 'all' });
    }
    scrollToCard(cards[state.players[state.active].id]);
  }

  function replaceState(s) {
    interrupt();
    state = s;
    Store.saveGame(state);
    syncScores();
    syncMeta(false);
  }

  function hide() { els.root.hidden = true; hideWin(); Stats.close(true); if (modalClose) modalClose(); }

  return {
    init: init, load: load, hide: hide, replaceState: replaceState,
    play: commit, undo: undo, confirm: confirmDialog,
    getState: function () { return state; }
  };
})();
