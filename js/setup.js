/* Écran 1 : création de la partie. */
var Setup = (function () {
  'use strict';

  var els = {};
  var rows = [];
  var onStart = null;
  var idleTweens = [];

  var PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

  function makeDie(face, cls) {
    var die = document.createElement('div');
    die.className = 'die ' + cls;
    PIPS[face].forEach(function (pos) {
      var p = document.createElement('i');
      p.className = 'pip p' + pos;
      die.appendChild(p);
    });
    return die;
  }

  function buildDice() {
    els.dice.appendChild(makeDie(5, 'd1'));
    els.dice.appendChild(makeDie(1, 'd2'));
    els.dice.appendChild(makeDie(6, 'd3'));
  }

  function startIdle() {
    stopIdle();
    if (FX.isReduced()) return;
    els.dice.querySelectorAll('.die').forEach(function (die, i) {
      idleTweens.push(gsap.to(die, { y: '+=' + (10 + i * 4), rotation: '+=' + (i % 2 ? -14 : 14), duration: 2.2 + i * 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    });
  }

  function stopIdle() {
    idleTweens.forEach(function (t) { t.kill(); });
    idleTweens = [];
  }

  function updateCount() {
    els.count.textContent = rows.length + '/' + Game.MAX_PLAYERS;
    els.add.disabled = rows.length >= Game.MAX_PLAYERS;
    rows.forEach(function (r, i) {
      r.num.textContent = i + 1;
      r.input.placeholder = 'Joueur ' + (i + 1);
      r.input.setAttribute('aria-label', 'Nom du joueur ' + (i + 1));
      r.del.disabled = rows.length <= Game.MIN_PLAYERS;
      r.del.setAttribute('aria-label', 'Supprimer le joueur ' + (i + 1));
    });
  }

  function currentNames() { return rows.map(function (r) { return r.input.value; }); }

  function liveValidate() {
    var v = Game.validateNames(currentNames());
    rows.forEach(function (r, i) { r.li.classList.toggle('invalid', !!v.errors[i]); });
    if (v.ok || !Object.keys(v.errors).length) els.error.textContent = '';
    return v;
  }

  function addRow(name, animate) {
    if (rows.length >= Game.MAX_PLAYERS) return null;
    var li = document.createElement('li');
    li.className = 'player-row';
    li.innerHTML = '<span class="num" aria-hidden="true"></span>' +
      '<input type="text" maxlength="' + Game.NAME_MAX + '" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next">' +
      '<button type="button" class="row-del" title="Supprimer">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
    var row = { li: li, num: li.querySelector('.num'), input: li.querySelector('input'), del: li.querySelector('.row-del') };
    row.input.value = name || '';
    rows.push(row);
    els.list.appendChild(li);

    row.input.addEventListener('input', function () { liveValidate(); Store.saveNames(currentNames()); });
    row.input.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var i = rows.indexOf(row);
      if (i < rows.length - 1) rows[i + 1].input.focus();
      else { row.input.blur(); submit(); }
    });
    row.input.addEventListener('focus', function () { Sound.tap(rows.indexOf(row)); });
    row.del.addEventListener('click', function () { removeRow(row); });

    updateCount();
    if (animate && !FX.isReduced()) {
      gsap.from(li, { x: -60, opacity: 0, scale: 0.9, rotation: -3, duration: 0.7, ease: 'elastic.out(1, 0.6)', clearProps: 'transform,opacity' });
    }
    return row;
  }

  function removeRow(row) {
    if (rows.length <= Game.MIN_PLAYERS) return;
    Sound.clear();
    FX.vibrate(15);
    rows.splice(rows.indexOf(row), 1);
    var done = function () { row.li.remove(); liveValidate(); Store.saveNames(currentNames()); };
    updateCount();
    if (FX.isReduced()) { done(); return; }
    gsap.to(row.li, { x: 80, opacity: 0, rotation: 6, duration: 0.3, ease: 'power3.in' });
    gsap.to(row.li, { height: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, duration: 0.25, delay: 0.25, ease: 'power2.inOut', onComplete: done });
  }

  function wobble(el) {
    if (FX.isReduced()) return;
    gsap.fromTo(el, { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.25)' });
  }

  function submit() {
    var v = Game.validateNames(currentNames());
    rows.forEach(function (r, i) { r.li.classList.toggle('invalid', !!v.errors[i]); });
    if (!v.ok) {
      els.error.textContent = v.message;
      Sound.error();
      FX.vibrate([60, 40, 60]);
      rows.forEach(function (r, i) { if (v.errors[i]) wobble(r.li); });
      wobble(els.error);
      return;
    }
    Store.saveNames(v.names);
    if (onStart) onStart(v.names);
  }

  function setNames(names) {
    rows.forEach(function (r) { r.li.remove(); });
    rows = [];
    names.forEach(function (n) { addRow(n, false); });
    updateCount();
    els.error.textContent = '';
  }

  function init(startCb) {
    onStart = startCb;
    els.root = document.getElementById('screen-setup');
    els.list = document.getElementById('player-inputs');
    els.count = document.getElementById('player-count');
    els.add = document.getElementById('btn-add');
    els.error = document.getElementById('setup-error');
    els.form = document.getElementById('setup-form');
    els.dice = document.getElementById('dice-deco');
    els.tagline = document.getElementById('tagline');
    els.hint = els.root.querySelector('.rules-hint');
    els.history = document.getElementById('btn-history');
    els.history.addEventListener('click', function () { Stats.openHistory(); });

    buildDice();
    els.root.querySelectorAll('.logo-line').forEach(function (l) { FX.splitLetters(l); });

    els.add.addEventListener('click', function () {
      var r = addRow('', true);
      if (r) { Sound.pop(); FX.vibrate(10); r.input.focus(); }
    });
    els.form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });

    var saved = Store.loadNames();
    setNames(saved && saved.length >= 2 ? saved.slice(0, Game.MAX_PLAYERS) : ['', '']);
  }

  function show(animate) {
    els.root.hidden = false;
    els.history.hidden = !Store.loadHistory().length;
    gsap.set(els.root, { clearProps: 'all' });
    startIdle();
    var chars = Array.prototype.slice.call(els.root.querySelectorAll('.logo-line .ch'));
    gsap.set(chars, { clearProps: 'all' });
    if (!animate) return Promise.resolve();
    var fades = [els.tagline, els.form, els.hint];
    gsap.set(fades, { opacity: 0 });
    gsap.set(els.dice.children, { opacity: 0, scale: 0 });
    if (FX.isReduced()) {
      gsap.set(fades, { opacity: 1 });
      gsap.set(els.dice.children, { opacity: 1, scale: 1 });
      return Promise.resolve();
    }
    FX.cascade(chars, { stagger: 0.07, duration: 1 });
    var tl = gsap.timeline();
    tl.to(els.dice.children, { opacity: 1, scale: 1, duration: 0.9, stagger: 0.15, ease: 'elastic.out(1, 0.5)' }, 0.3)
      .fromTo(els.tagline, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0.7)
      .fromTo(els.form, { y: 80, opacity: 0, rotation: 3 }, { y: 0, opacity: 1, rotation: -0.8, duration: 0.9, ease: 'elastic.out(1, 0.7)', clearProps: 'transform' }, 0.8)
      .to(els.hint, { opacity: 1, duration: 0.5 }, 1.2);
    return FX.track(tl);
  }

  function hide(animate) {
    stopIdle();
    if (!animate || FX.isReduced()) { els.root.hidden = true; return Promise.resolve(); }
    var tl = gsap.timeline({ onComplete: function () { els.root.hidden = true; } });
    tl.to(els.root.querySelectorAll('.logo-line .ch'), { y: -120, rotation: function () { return FX.rand(-40, 40); }, opacity: 0, duration: 0.45, stagger: 0.03, ease: 'power3.in' }, 0)
      .to([els.form, els.tagline, els.hint], { y: 60, opacity: 0, duration: 0.4, ease: 'power3.in' }, 0)
      .to(els.dice.children, { scale: 0, duration: 0.3, ease: 'back.in(2)' }, 0);
    return FX.track(tl);
  }

  return { init: init, show: show, hide: hide, setNames: setNames };
})();
