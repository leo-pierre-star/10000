/* Point d'entrée : enchaîne création de partie, décompte et tableau de scores. */
var App = (function () {
  'use strict';

  var starting = false;

  function countdown() {
    var host = document.getElementById('countdown');
    var n = document.getElementById('countdown-n');
    var colors = [FX.COLORS.red, FX.COLORS.orange, FX.COLORS.gold, FX.COLORS.cream];
    host.hidden = false;
    var steps = [3, 2, 1, 0];
    var tl = gsap.timeline({ onComplete: function () { host.hidden = true; } });
    steps.forEach(function (v, i) {
      var t = i * 0.8;
      tl.call(function () {
        n.textContent = v === 0 ? 'GO !' : String(v);
        n.classList.toggle('go', v === 0);
        n.style.color = colors[i];
        Sound.countdown(v);
        FX.vibrate(v === 0 ? [60, 40, 120] : 25);
      }, null, t);
      if (FX.isReduced()) {
        tl.fromTo(n, { opacity: 0 }, { opacity: 1, duration: 0.15 }, t);
      } else {
        tl.fromTo(n, { scale: 3, rotation: FX.rand(-25, 25), opacity: 0 }, { scale: 1, rotation: FX.rand(-8, 8), opacity: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)' }, t)
          .to(n, { scale: 0.2, opacity: 0, duration: 0.18, ease: 'power3.in' }, t + 0.6);
      }
    });
    tl.to({}, { duration: 0.05 }, steps.length * 0.8 - 0.05);
    return FX.track(tl);
  }

  /* Décompte puis affichage du tableau avec l'état fourni. */
  function launch(state) {
    return countdown().then(function () {
      Board.load(state, true);
      FX.later(0.9, function () { FX.ambient(['LANCE', 'LES DÉS !']); });
    });
  }

  function startGame(names) {
    if (starting) return;
    starting = true;
    Sound.unlock();
    var state = Game.create(names);
    Setup.hide(true)
      .then(function () { return launch(state); })
      .catch(function () { /* annulé */ })
      .then(function () { starting = false; });
  }

  function toSetup() {
    if (starting) return;
    FX.cancelAll();
    Store.clearGame();
    Board.hide();
    Setup.setNames(Store.loadNames() || ['', '']);
    Setup.show(true);
  }

  function rematch() {
    if (starting) return;
    starting = true;
    var next = Game.rematch(Board.getState());
    FX.cancelAll();
    Board.hide();
    launch(next).catch(function () { /* annulé */ }).then(function () { starting = false; });
  }

  function boot() {
    FX.init();
    Sound.init();
    Stats.init();
    Setup.init(startGame);
    Board.init({ newGame: toSetup, rematch: rematch });
    if (window.Dev) Dev.init();

    var saved = Store.loadGame();
    if (saved) {
      Setup.hide(false);
      Board.load(saved, true);
    } else {
      Setup.show(true);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
  return { boot: boot };
})();
