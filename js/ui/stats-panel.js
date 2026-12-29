/* Panneau des statistiques : note, distinctions, tableau par joueur et parties précédentes. */
(() => {
  const { sounds } = App;
  const { byId, createElement, onEscape } = App.dom;
  const { isReducedMotion } = App.motion;
  const { formatNote, formatNumber, formatStars } = App.format;
  const { rateGame } = App.rating;
  const { computeAwards, computePlayerStats } = App.stats;
  const { clearHistory, loadHistory } = App.storage;
  const { confirmDialog, isConfirmDialogOpen } = App.confirmDialog;

  const panel = byId('stats');
  const sheet = panel.querySelector('.stats-sheet');

  /* Élément contenant des enfants : createGroup('div', 'carte', [titre, texte]) */
  function createGroup(tag, className, children) {
    const group = createElement(tag, className);
    group.append(...children);
    return group;
  }

  /* ---------- Partie en cours ---------- */

  function renderCriterion({ label, value, detail }) {
    const fill = createElement('i');
    fill.style.width = `${value * 10}%`;
    return createGroup('div', 'crit', [
      createGroup('div', 'crit-top', [
        createElement('span', 'crit-label', label),
        createElement('span', 'crit-val', formatNote(value)),
      ]),
      createGroup('div', 'crit-bar', [fill]),
      createElement('span', 'crit-detail', detail),
    ]);
  }

  function renderRating(rating) {
    if (!rating) return [createElement('p', 'note-pending', '⭐ La note de la partie sera calculée à la victoire.')];
    const head = createGroup('div', 'note-head', [
      createGroup('div', 'note-big', [
        createElement('span', 'note-num', formatNote(rating.note)),
        createElement('span', 'note-max', '/10'),
      ]),
      createGroup('div', 'note-side', [
        createElement('span', 'note-stars', formatStars(rating.stars)),
        createElement('strong', 'note-label', rating.label),
      ]),
    ]);
    return [head, ...rating.criteria.map(renderCriterion)];
  }

  function renderAwards(awards) {
    if (!awards.length) return [createElement('p', 'stats-empty', 'Rien à signaler pour l’instant : jouez quelques tours !')];
    return awards.map(({ icon, title, names, text, featured }) => createGroup('div', featured ? 'award featured' : 'award', [
      createElement('span', 'award-icon', icon),
      createGroup('div', 'award-body', [
        createElement('span', 'award-title', title),
        createElement('strong', 'award-name', names),
        createElement('span', 'award-value', text),
      ]),
    ]));
  }

  const TABLE_COLUMNS = [
    { title: 'Joueur', value: (player) => player.name },
    { title: 'Tours', value: (player) => player.turns },
    { title: 'Vides', value: (player) => player.zeros },
    { title: 'Série', value: (player) => player.zeroStreak },
    { title: 'Meilleur', value: (player) => (player.best ? formatNumber(player.best) : '–') },
    { title: 'Rétro.', value: (player) => player.steals },
    { title: 'Subis', value: (player) => player.stolen },
  ];

  function renderTable(playerStats) {
    const head = createGroup('div', 'st-row st-head', TABLE_COLUMNS.map(({ title }) => createElement('span', '', title)));
    const rows = playerStats.map((player) => createGroup('div', 'st-row',
      TABLE_COLUMNS.map(({ value }, i) => createElement('span', i === 0 ? 'st-name' : '', value(player)))));
    return [head, ...rows];
  }

  /* ---------- Parties précédentes ---------- */

  function renderPastGame({ winner, note, stars, label, players, rounds, date }) {
    const day = new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    const time = new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const meta = [`${formatStars(stars)} ${label}`, `${players.length} joueurs`, `${rounds} tours`, `${day} ${time}`];
    return createGroup('li', 'hist-item', [
      createElement('span', 'hi-note', formatNote(note)),
      createGroup('div', 'hi-body', [
        createElement('strong', 'hi-title', `${winner} a gagné`),
        createElement('span', 'hi-meta', meta.join(' · ')),
        createElement('span', 'hi-players', players.map(({ name, score }) => `${name} ${formatNumber(score)}`).join(' · ')),
      ]),
    ]);
  }

  function renderHistory() {
    const history = loadHistory();
    byId('stats-history').replaceChildren(...history.map(renderPastGame));
    byId('stats-history-empty').hidden = history.length > 0;
    byId('stats-history-clear').hidden = history.length === 0;
  }

  async function onClearHistoryClick() {
    const confirmed = await confirmDialog({
      title: 'Effacer l’historique ?',
      text: 'Toutes les parties précédentes et leurs notes seront supprimées.',
      confirmLabel: 'Oui, effacer',
    });
    if (!confirmed) return;
    clearHistory();
    renderHistory();
  }

  /* ---------- Ouverture et fermeture ---------- */

  function openPanel(title, { showCurrentGame }) {
    byId('stats-title').textContent = title;
    byId('stats-current').hidden = !showCurrentGame;
    renderHistory();
    panel.hidden = false;
    panel.querySelector('.stats-body').scrollTop = 0;
    sounds.pop();

    const items = panel.querySelectorAll('.award, .st-row, .crit, .note-head, .hist-item');
    const bars = panel.querySelectorAll('.crit-bar i');
    gsap.killTweensOf([sheet, ...items, ...bars]);
    if (isReducedMotion()) {
      gsap.set([sheet, ...items], { clearProps: 'all' });
      return;
    }
    gsap.fromTo(sheet, { y: '100%' }, { y: 0, duration: 0.6, ease: 'back.out(1.3)', clearProps: 'transform' });
    gsap.from(items, { y: 30, opacity: 0, scale: 0.92, duration: 0.6, stagger: 0.04, delay: 0.2, ease: 'back.out(2)', clearProps: 'all' });
    gsap.from(bars, { width: 0, duration: 0.9, delay: 0.5, stagger: 0.08, ease: 'power3.out' });
  }

  function openStatsPanel(game) {
    const playerStats = computePlayerStats(game);
    byId('stats-note').replaceChildren(...renderRating(rateGame(game)));
    byId('stats-awards').replaceChildren(...renderAwards(computeAwards(playerStats)));
    byId('stats-table').replaceChildren(...renderTable(playerStats));
    openPanel('Statistiques', { showCurrentGame: true });
  }

  function openHistoryPanel() {
    openPanel('Parties précédentes', { showCurrentGame: false });
  }

  function closeStatsPanel() {
    panel.hidden = true;
  }

  function initStatsPanel() {
    const closeWithSound = () => {
      if (panel.hidden || isConfirmDialogOpen()) return;
      sounds.click();
      closeStatsPanel();
    };
    byId('stats-close').addEventListener('click', closeWithSound);
    panel.addEventListener('click', (event) => { if (event.target === panel) closeWithSound(); });
    onEscape(closeWithSound);
    byId('stats-history-clear').addEventListener('click', onClearHistoryClick);
  }

  App.statsPanel = { openStatsPanel, openHistoryPanel, closeStatsPanel, initStatsPanel };
})();
