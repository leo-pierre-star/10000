/* Effets visuels : GSAP, confettis, bandeaux, compteurs, vibrations. */
var FX = (function () {
  'use strict';

  var COLORS = { blue: '#003049', red: '#d62828', orange: '#f77f00', gold: '#fcbf49', cream: '#eae2b7' };
  var PALETTE = [COLORS.red, COLORS.orange, COLORS.gold, COLORS.cream];
  var CANCEL = { cancelled: true };

  var reduced = false;
  var epoch = 0;
  var chain = Promise.resolve();
  var tracked = [];
  var conf = null;
  var layer = null;

  function $(id) { return document.getElementById(id); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function noop() { }

  function fmt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  }

  function d(x) { return reduced ? x * 0.5 : x; }

  /* --- Suivi des animations pour pouvoir tout annuler d'un coup --- */
  function track(tween) {
    var rec = { t: tween };
    var p = new Promise(function (res, rej) { rec.res = res; rec.rej = rej; });
    p.catch(noop);
    tracked.push(rec);
    var prev = tween.eventCallback('onComplete');
    tween.eventCallback('onComplete', function () {
      var i = tracked.indexOf(rec);
      if (i >= 0) tracked.splice(i, 1);
      if (prev) prev.call(tween);
      rec.res();
    });
    return p;
  }

  function wait(sec) { return track(gsap.delayedCall(sec, noop)); }

  function later(sec, fn) {
    var rec = { res: noop, rej: noop };
    rec.t = gsap.delayedCall(sec, function () {
      var i = tracked.indexOf(rec);
      if (i >= 0) tracked.splice(i, 1);
      fn();
    });
    tracked.push(rec);
    return rec.t;
  }

  /* File d'animations séquentielles : chaque tâche est abandonnée si cancelAll() est appelé. */
  function queue(fn) {
    var e = epoch;
    var p = chain.then(function () {
      if (e !== epoch) return null;
      return fn();
    }).catch(function (err) { if (err !== CANCEL) console.error(err); });
    chain = p;
    return p;
  }

  function cancelAll() {
    epoch++;
    var list = tracked.slice();
    tracked.length = 0;
    list.forEach(function (r) { r.t.kill(); r.rej(CANCEL); });
    if (conf && conf.reset) conf.reset();
    ['fx-big', 'fx-banner', 'toast-wrap'].forEach(function (id) {
      var el = $(id);
      if (el) { gsap.killTweensOf(el.querySelectorAll('*')); el.innerHTML = ''; }
    });
    if (layer) layer.innerHTML = '';
    gsap.killTweensOf(['#fx-flash', '#fx-pulse', '#app']);
    gsap.set(['#fx-flash', '#fx-pulse'], { opacity: 0 });
    gsap.set('#app', { x: 0, y: 0, rotation: 0, scale: 1 });
  }

  function init() {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduced = mq.matches;
    var onChange = function (e) { reduced = e.matches; document.documentElement.classList.toggle('reduced', reduced); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    document.documentElement.classList.toggle('reduced', reduced);

    var canvas = $('confetti-canvas');
    if (window.confetti && canvas) conf = window.confetti.create(canvas, { resize: true, useWorker: false });
    layer = document.createElement('div');
    layer.className = 'fx-particles';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }

  function vibrate(p) {
    if (reduced) return;
    try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ignore */ }
  }

  /* --- Lettres et compteurs --- */
  function splitLetters(el, text) {
    var s = text !== undefined ? text : el.textContent;
    el.textContent = '';
    var out = [];
    Array.from(s).forEach(function (ch) {
      var sp = document.createElement('span');
      sp.className = 'ch';
      sp.setAttribute('aria-hidden', 'true');
      sp.textContent = ch === ' ' ? '\u00a0' : ch;
      el.appendChild(sp);
      out.push(sp);
    });
    return out;
  }

  function cascade(chars, o) {
    o = o || {};
    if (reduced) { gsap.set(chars, { opacity: 1, y: 0, rotation: 0, scale: 1 }); return Promise.resolve(); }
    return track(gsap.fromTo(chars,
      { y: o.y === undefined ? 90 : o.y, opacity: 0, rotation: function () { return rand(-25, 25); }, scale: 0.4 },
      { y: 0, opacity: 1, rotation: 0, scale: 1, duration: o.duration || 0.9, stagger: o.stagger || 0.06, ease: 'elastic.out(1, 0.55)', delay: o.delay || 0 }));
  }

  function count(el, from, to, o) {
    o = o || {};
    var obj = { v: from };
    el.textContent = fmt(from);
    return track(gsap.to(obj, {
      v: to,
      duration: d(o.duration || 1),
      ease: o.ease || 'power2.out',
      delay: o.delay || 0,
      onUpdate: function () {
        el.textContent = fmt(obj.v);
        if (o.onUpdate) o.onUpdate(obj.v);
      },
      onComplete: function () { el.textContent = fmt(to); if (o.onUpdate) o.onUpdate(to); }
    }));
  }

  function pop(el, amount) {
    if (reduced) return Promise.resolve();
    return track(gsap.fromTo(el, { scale: 1 }, { scale: amount || 1.18, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out', overwrite: 'auto' }));
  }

  /* --- Flash, secousse, pulsation --- */
  function flash(color, peak, dur) {
    var el = $('fx-flash');
    el.style.background = color;
    var tl = gsap.timeline();
    tl.fromTo(el, { opacity: 0 }, { opacity: reduced ? Math.min(peak, 0.25) : peak, duration: 0.06, ease: 'power1.out', overwrite: 'auto' })
      .to(el, { opacity: 0, duration: dur || 0.6, ease: 'power2.out' });
    return track(tl);
  }

  function shake(amp, dur) {
    if (reduced) return Promise.resolve();
    var el = $('app');
    var tl = gsap.timeline();
    var n = Math.max(2, Math.round((dur || 0.6) / 0.045));
    for (var i = 0; i < n; i++) {
      var k = 1 - i / n;
      tl.to(el, { x: rand(-amp, amp) * k, y: rand(-amp, amp) * k, rotation: rand(-amp, amp) * 0.04 * k, duration: 0.045, ease: 'none' });
    }
    tl.to(el, { x: 0, y: 0, rotation: 0, duration: 0.08 });
    return track(tl);
  }

  /* --- Particules DOM sur un élément --- */
  function particles(el, o) {
    if (!el || reduced || !layer) return Promise.resolve();
    o = o || {};
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width * (o.ox === undefined ? 0.8 : o.ox);
    var cy = r.top + r.height / 2;
    var colors = o.colors || [COLORS.gold, COLORS.orange, COLORS.cream];
    var n = o.count || 16;
    var tl = gsap.timeline({ onComplete: function () { nodes.forEach(function (x) { x.remove(); }); } });
    var nodes = [];
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i');
      p.className = 'particle' + (Math.random() < 0.4 ? ' sq' : '');
      var s = rand(6, 14);
      p.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;width:' + s + 'px;height:' + s + 'px;background:' + pick(colors);
      layer.appendChild(p);
      nodes.push(p);
      var a = rand(0, Math.PI * 2);
      var dist = rand(40, o.spread || 110);
      tl.to(p, {
        x: Math.cos(a) * dist, y: Math.sin(a) * dist - rand(10, 50), rotation: rand(-360, 360),
        duration: rand(0.6, 1.1), ease: 'power3.out'
      }, 0);
      tl.to(p, { opacity: 0, scale: 0, duration: 0.4, ease: 'power1.in' }, 0.5);
    }
    return track(tl);
  }

  /* --- Confettis --- */
  function fire(o) {
    if (!conf) return;
    if (reduced) o.particleCount = Math.ceil(o.particleCount * 0.2);
    o.zIndex = 950;
    conf(o);
  }

  function originOf(el) {
    var r = el.getBoundingClientRect();
    return { x: (r.left + r.width * 0.75) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight };
  }

  function confettiAt(el, colors, n) {
    fire({ particleCount: n || 80, spread: 80, startVelocity: 38, origin: el ? originOf(el) : { x: 0.5, y: 0.6 }, colors: colors || PALETTE, scalar: 1, gravity: 1, ticks: 160 });
  }

  function cannons(colors, shots, gap) {
    shots = shots || 3;
    for (var i = 0; i < shots; i++) {
      later(i * (gap || 0.22), function () {
        fire({ particleCount: 60, angle: 60, spread: 60, startVelocity: 62, origin: { x: 0, y: 0.85 }, colors: colors || PALETTE, ticks: 220 });
        fire({ particleCount: 60, angle: 120, spread: 60, startVelocity: 62, origin: { x: 1, y: 0.85 }, colors: colors || PALETTE, ticks: 220 });
      });
    }
  }

  function fireworks(n, gap, start) {
    for (var i = 0; i < n; i++) {
      (function (i) {
        var t = (start || 0) + i * gap;
        later(t, function () { Sound.firework(0); });
        later(t + 0.45, function () {
          var cols = pick([[COLORS.gold, COLORS.cream], [COLORS.orange, COLORS.gold], [COLORS.red, COLORS.orange], PALETTE]);
          fire({ particleCount: 80, spread: 360, startVelocity: rand(22, 34), ticks: 90, gravity: 0.8, decay: 0.92, scalar: 0.95, origin: { x: rand(0.12, 0.88), y: rand(0.12, 0.5) }, colors: cols });
          if (!reduced && layer) flash(COLORS.cream, 0.08, 0.3);
        });
      })(i);
    }
  }

  function rain(dur) {
    var steps = Math.round(dur / 0.12);
    for (var i = 0; i < steps; i++) {
      later(i * 0.12, function () {
        fire({ particleCount: 5, angle: 90, spread: 140, startVelocity: 16, origin: { x: Math.random(), y: -0.05 }, colors: PALETTE, gravity: 0.7, ticks: 280 });
      });
    }
  }

  /* Petit texte flottant (« +500 ») au-dessus d'un élément. */
  function label(el, text, color) {
    if (!el || !layer) return;
    var r = el.getBoundingClientRect();
    var s = document.createElement('div');
    s.className = 'float-label';
    s.textContent = text;
    s.style.left = (r.left + r.width * 0.55) + 'px';
    s.style.top = (r.top + 6) + 'px';
    s.style.color = color || COLORS.gold;
    layer.appendChild(s);
    var tl = gsap.timeline({ onComplete: function () { s.remove(); } });
    if (reduced) tl.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.2 }).to(s, { opacity: 0, duration: 0.4 }, '+=0.6');
    else tl.fromTo(s, { y: 14, scale: 0.4, opacity: 0, rotation: -6 }, { y: -30, scale: 1.1, opacity: 1, rotation: 3, duration: 0.45, ease: 'back.out(3)' })
      .to(s, { y: -64, opacity: 0, duration: 0.6, ease: 'power1.in' }, '+=0.35');
    return track(tl);
  }

  /* --- Gros texte central --- */
  function big(text, o) {
    o = o || {};
    var host = $('fx-big');
    var wrap = document.createElement('div');
    wrap.className = 'big-item';
    var lines = String(text).split(' ');
    var longest = Math.max.apply(null, lines.map(function (l) { return l.length; }));
    var vw = Math.min(o.maxVw || 24, 94 / (longest * 0.9));
    var main = document.createElement('div');
    main.className = 'big-text';
    main.style.fontSize = 'min(' + vw.toFixed(1) + 'vw, ' + Math.round(vw * 12) + 'px)';
    main.style.color = o.color || COLORS.gold;
    main.style.setProperty('--sh', o.shadow || COLORS.blue);
    var chars = [];
    lines.forEach(function (l) {
      var line = document.createElement('div');
      line.className = 'big-line';
      main.appendChild(line);
      chars = chars.concat(splitLetters(line, l));
    });
    wrap.appendChild(main);
    var sub = null;
    if (o.sub) {
      sub = document.createElement('div');
      sub.className = 'big-sub';
      sub.textContent = o.sub;
      sub.style.background = o.subBg || COLORS.red;
      sub.style.color = o.subColor || COLORS.cream;
      wrap.appendChild(sub);
    }
    wrap.style.setProperty('--rot', (o.rot === undefined ? rand(-5, 5) : o.rot) + 'deg');
    host.appendChild(wrap);

    var hold = o.hold || 0.9;
    var tl = gsap.timeline({ onComplete: function () { wrap.remove(); } });
    if (reduced) {
      tl.fromTo(wrap, { opacity: 0 }, { opacity: 1, duration: 0.2 })
        .to(wrap, { opacity: 0, duration: 0.3 }, '+=' + hold);
    } else {
      tl.fromTo(wrap, { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)' })
        .fromTo(chars, { y: 60, rotation: function () { return rand(-30, 30); }, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'back.out(2.5)' }, 0)
        .to(wrap, { scale: 1.06, duration: hold, ease: 'sine.inOut' })
        .to(wrap, { scale: 2.2, opacity: 0, duration: 0.35, ease: 'power3.in' });
    }
    if (sub && !reduced) tl.fromTo(sub, { y: 30, opacity: 0, scaleX: 0.5 }, { y: 0, opacity: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1, 0.6)' }, 0.25);
    return track(tl);
  }

  /* --- Bandeaux : un mot par ligne, révélés en clip-path --- */
  var BAND_STYLES = [
    { bg: COLORS.red, fg: COLORS.cream },
    { bg: COLORS.gold, fg: COLORS.blue },
    { bg: COLORS.orange, fg: COLORS.blue },
    { bg: COLORS.cream, fg: COLORS.red }
  ];

  function banner(words, o) {
    o = o || {};
    var host = $('fx-banner');
    var wrap = document.createElement('div');
    wrap.className = 'banner-item';
    wrap.style.top = (o.top === undefined ? rand(18, 48) : o.top) + '%';
    var longest = Math.max.apply(null, words.map(function (w) { return w.length; }));
    var vw = Math.min(o.maxVw || 17, 92 / (longest * 0.88));
    var start = Math.floor(Math.random() * BAND_STYLES.length);
    var bands = words.map(function (w, i) {
      var st = BAND_STYLES[(start + i) % BAND_STYLES.length];
      var b = document.createElement('div');
      b.className = 'band';
      b.style.background = st.bg;
      b.style.color = st.fg;
      b.style.fontSize = 'min(' + vw.toFixed(1) + 'vw, ' + Math.round(vw * 9) + 'px)';
      b.style.transform = 'rotate(' + ((i % 2 ? 1 : -1) * rand(1, 3)).toFixed(1) + 'deg)';
      b.style.marginLeft = (i % 2 ? '4vw' : '-3vw');
      var s = document.createElement('span');
      s.textContent = w;
      b.appendChild(s);
      wrap.appendChild(b);
      return b;
    });
    host.appendChild(wrap);
    var spans = bands.map(function (b) { return b.firstChild; });
    var tl = gsap.timeline({ onComplete: function () { wrap.remove(); } });
    tl.fromTo(bands, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: d(0.5), stagger: 0.14, ease: 'power4.out' });
    if (!reduced) tl.fromTo(spans, { x: -60 }, { x: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 0);
    tl.to(bands, { clipPath: 'inset(0 0% 0 100%)', duration: d(0.4), stagger: 0.1, ease: 'power3.in' }, '+=' + (o.hold || 1.1));
    Sound.whoosh();
    return track(tl);
  }

  var AMBIENT = [
    ['LANCE', 'LES DÉS !'], ['ÇA', 'CHAUFFE !'], ['QUI VA', 'CRAQUER ?'], ['TOUT', 'OU RIEN !'],
    ['SANS', 'PITIÉ !'], ['ZÉRO', 'PEUR !'], ['ROULEZ', 'JEUNESSE !'], ['LA CHANCE', 'TOURNE !'],
    ['ON NE', 'LÂCHE RIEN !'], ['PLUS', 'FORT !'], ['SUSPENSE', '…'], ['GARDEZ', 'LES NERFS !']
  ];

  function ambient(words) {
    return banner(words || pick(AMBIENT), { hold: 0.9, maxVw: 15 });
  }

  /* --- Notifications --- */
  function toast(o) {
    var host = $('toast-wrap');
    var el = document.createElement('div');
    el.className = 'toast ' + (o.tone || '');
    el.innerHTML = '<b></b><span></span>';
    el.firstChild.textContent = o.title;
    el.lastChild.textContent = o.text || '';
    host.appendChild(el);
    var tl = gsap.timeline({ onComplete: function () { el.remove(); } });
    if (reduced) {
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 });
    } else {
      tl.fromTo(el, { y: -140, rotation: -6, opacity: 0 }, { y: 0, rotation: o.rot === undefined ? -1.5 : o.rot, opacity: 1, duration: 0.8, ease: 'elastic.out(1, 0.6)' });
    }
    tl.to(el, { opacity: 0, y: -40, duration: 0.3, ease: 'power2.in' }, '+=' + (o.ttl || 3));
    el.addEventListener('click', function () { tl.progress(0.99); });
    return track(tl);
  }

  /* --- Paliers de 1 000 --- */
  var MILESTONE_SUB = ['', "C'est lancé !", 'Ça monte !', 'Ça chauffe !', 'Quelle forme !', 'À mi-chemin !', 'Impressionnant !', "Feu d'artifice !", 'Presque là !', 'Dernière ligne droite !'];
  var MILESTONE_DUR = [0, 1.5, 1.7, 2.0, 2.3, 3.0, 2.6, 3.2, 3.6, 4.4];

  function pulseTension() {
    var el = $('fx-pulse');
    var tl = gsap.timeline();
    var beats = [0, 0.6, 1.1, 1.5, 1.85, 2.15, 2.4];
    if (reduced) {
      tl.fromTo(el, { opacity: 0 }, { opacity: 0.35, duration: 0.6 }).to(el, { opacity: 0, duration: 0.8 }, '+=1.5');
      return track(tl);
    }
    beats.forEach(function (t) {
      tl.to(el, { opacity: 0.9, duration: 0.07, ease: 'power2.out' }, t)
        .to(el, { opacity: 0.25, duration: 0.1 }, t + 0.09)
        .to(el, { opacity: 0.75, duration: 0.07 }, t + 0.17)
        .to(el, { opacity: 0.2, duration: 0.25 }, t + 0.26);
      tl.to('#app', { scale: 1.025, duration: 0.07, ease: 'power2.out' }, t)
        .to('#app', { scale: 1, duration: 0.18 }, t + 0.09);
    });
    tl.to(el, { opacity: 0.9, duration: 0.08 }, 2.6).to(el, { opacity: 0, duration: 1.2, ease: 'power2.out' }, 2.7);
    return track(tl);
  }

  function milestone(k, ctx) {
    var name = ctx.name || '';
    var card = ctx.card;
    var label = fmt(k * 1000);
    var sub = (name ? name + ' · ' : '') + MILESTONE_SUB[k];
    Sound.milestone(k);
    vibrate(k >= 9 ? [60, 80, 60, 300, 60, 80, 60] : k >= 5 ? [60, 40, 120] : [40]);
    var gold = [COLORS.gold, COLORS.orange, COLORS.cream];

    switch (k) {
      case 1:
        flash(COLORS.gold, 0.28, 0.5);
        particles(card, { colors: gold, count: 14 });
        big(label, { sub: sub, hold: 0.5, maxVw: 22 });
        break;
      case 2:
        flash(COLORS.gold, 0.32, 0.55);
        particles(card, { colors: gold, count: 22, spread: 140 });
        confettiAt(card, gold, 30);
        big(label, { sub: sub, hold: 0.7, maxVw: 22 });
        break;
      case 3:
        flash(COLORS.gold, 0.35, 0.6);
        confettiAt(card, PALETTE, 130);
        big(label, { sub: sub, hold: 0.9 });
        break;
      case 4:
        flash(COLORS.orange, 0.35, 0.6);
        confettiAt(card, PALETTE, 120);
        cannons(PALETTE, 1);
        big(label, { sub: sub, hold: 1.1 });
        break;
      case 5:
        flash(COLORS.gold, 0.45, 0.7);
        confettiAt(card, PALETTE, 150);
        cannons(PALETTE, 3);
        banner(['MI-', 'PARCOURS'], { hold: 1.5, top: 22, maxVw: 20 });
        later(1.6, function () { big(label, { sub: sub, hold: 0.6, maxVw: 20 }); });
        break;
      case 6:
        flash(COLORS.orange, 0.4, 0.7);
        shake(7, 0.4);
        cannons(PALETTE, 4);
        confettiAt(card, PALETTE, 150);
        big(label, { sub: sub, hold: 1.4, color: COLORS.orange, shadow: COLORS.cream });
        break;
      case 7:
        flash(COLORS.cream, 0.4, 0.6);
        fireworks(7, 0.38);
        big(label, { sub: sub, hold: 1.8 });
        break;
      case 8:
        flash(COLORS.gold, 0.5, 0.7);
        shake(9, 0.5);
        fireworks(9, 0.33);
        cannons(PALETTE, 3, 0.35);
        big(label, { sub: sub, hold: 2.1, color: COLORS.orange, shadow: COLORS.cream });
        break;
      case 9:
        pulseTension();
        big(label, { sub: sub, hold: 2.4, color: COLORS.red, shadow: COLORS.cream, subBg: COLORS.gold, subColor: COLORS.blue, rot: -3 });
        later(2.6, function () { flash(COLORS.orange, 0.5, 0.8); confettiAt(card, [COLORS.red, COLORS.orange, COLORS.gold], 90); });
        break;
      default:
        flash(COLORS.gold, 0.3, 0.5);
        big(label, { sub: sub });
    }
    return wait(d(MILESTONE_DUR[k] || 1.5));
  }

  /* --- Rétrogradation (égalité : l'adversaire retombe à son score d'avant) --- */
  var STEAL_BIG = ['RÉTROGRADÉ !', 'EN ARRIÈRE !', 'REDESCENDS !', 'RENVOYÉ !'];
  var STEAL_LINES = [
    '{t} renvoie {v} en arrière !',
    'Pas de pitié pour {v} !',
    '{v}, retour à ton score d’avant…',
    'Direction l’ascenseur pour {v} !',
    '{v} n’a rien vu venir…',
    '{t} égale {v} et le fait redescendre !',
    'Aïe ! {v} dégringole !',
    '{t} ne fait pas de cadeau !',
    'Ça descend, {v}, hein ?',
    'Rétrogradation express pour {v} !',
    '{v} : « mais… j’y étais presque ! »',
    '{t} remet {v} à sa place !'
  ];

  function stealLine(thief, victim) {
    return pick(STEAL_LINES).replace(/\{t\}/g, thief).replace(/\{v\}/g, victim);
  }

  function stealScene(ctx) {
    Sound.steal();
    vibrate([90, 40, 90, 40, 260]);
    flash(COLORS.red, 0.6, 0.9);
    shake(16, 0.75);
    big(pick(STEAL_BIG), { sub: stealLine(ctx.thief, ctx.victim), hold: 1.2, color: COLORS.red, shadow: COLORS.cream, subBg: COLORS.red, rot: rand(-6, -2) });
    if (ctx.thiefCard) {
      later(0.1, function () {
        confettiAt(ctx.thiefCard, [COLORS.red, COLORS.orange, COLORS.gold], 110);
        particles(ctx.thiefCard, { colors: [COLORS.red, COLORS.orange], count: 24, spread: 150 });
      });
      later(0.45, function () { fire({ particleCount: 60, spread: 100, startVelocity: 45, origin: originOf(ctx.thiefCard), colors: [COLORS.red, COLORS.orange] }); });
    }
  }

  /* --- Dépassement --- */
  function bust(ctx) {
    Sound.boom();
    vibrate([200, 60, 120, 60, 300]);
    flash(COLORS.red, 0.7, 0.9);
    shake(20, 0.8);
    big('BOOM', { sub: ctx.sub || 'Trop haut !', hold: 1.0, color: COLORS.orange, shadow: COLORS.red, subBg: COLORS.red, rot: -4, maxVw: 30 });
    if (ctx.card) particles(ctx.card, { colors: [COLORS.red, COLORS.orange, COLORS.gold], count: 30, spread: 170 });
    return wait(d(2.0));
  }

  /* --- Victoire --- */
  function victory(card) {
    Sound.fanfare(true);
    Sound.applause(3);
    vibrate([200, 80, 200, 80, 500]);
    flash(COLORS.gold, 0.6, 0.9);
    shake(10, 0.5);
    fire({ particleCount: 220, spread: 360, startVelocity: 55, origin: { x: 0.5, y: 0.45 }, colors: PALETTE, ticks: 260 });
    later(0.5, function () { cannons(PALETTE, 4, 0.28); });
    later(1.4, function () { fireworks(9, 0.4); });
    later(3.2, function () { rain(3.5); });
  }

  return {
    COLORS: COLORS, PALETTE: PALETTE,
    init: init, fmt: fmt, rand: rand, pick: pick, d: d, isReduced: function () { return reduced; },
    track: track, wait: wait, later: later, queue: queue, cancelAll: cancelAll,
    vibrate: vibrate, splitLetters: splitLetters, cascade: cascade, count: count, pop: pop,
    flash: flash, shake: shake, particles: particles, confettiAt: confettiAt, fire: fire, cannons: cannons,
    fireworks: fireworks, rain: rain, big: big, banner: banner, ambient: ambient, toast: toast, label: label,
    milestone: milestone, stealScene: stealScene, bust: bust, victory: victory, pulseTension: pulseTension
  };
})();
