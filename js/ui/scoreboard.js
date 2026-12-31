/* Tableau des scores en plein écran : tous les joueurs sans défiler, en très gros, à lire depuis toute la table. */
(() => {
  const { click, pop } = App.sounds;
  const { byId, createElement, onEscape } = App.dom;
  const { formatNumber } = App.format;
  const { isReducedMotion } = App.motion;
  const { ranking } = App.rules;

  const panel = byId('scoreboard');
  const list = byId('scoreboard-list');

  function renderPlayer({ rank, name, score }) {
    const isLeader = rank === 1 && score > 0; // en début de partie, personne ne mène
    const label = `${isLeader ? '👑' : rank} ${name}`;
    const item = createElement('li', isLeader ? 'sb-player leader' : 'sb-player');
    const nameLine = createElement('span', 'sb-name', label);
    nameLine.style.setProperty('--letters', label.length); // la taille du nom s'adapte à sa longueur (scoreboard.css)
    item.append(nameLine, createElement('strong', 'sb-score', formatNumber(score)));
    return item;
  }

  function openScoreboard(game) {
    list.replaceChildren(...ranking(game).map(renderPlayer));
    panel.hidden = false;
    byId('scoreboard-close').focus({ preventScroll: true });
    pop();
    if (isReducedMotion()) return;
    gsap.from(list.children, { y: 40, opacity: 0, scale: 0.9, duration: 0.45, stagger: 0.04, ease: 'back.out(1.8)', clearProps: 'all' });
  }

  function closeScoreboard() {
    panel.hidden = true;
  }

  function initScoreboard() {
    const closeWithSound = () => {
      if (panel.hidden) return;
      click();
      closeScoreboard();
      byId('btn-scores').focus({ preventScroll: true });
    };
    panel.addEventListener('click', closeWithSound); // un appui n'importe où suffit
    onEscape(closeWithSound);
  }

  App.scoreboard = { openScoreboard, closeScoreboard, initScoreboard };
})();
