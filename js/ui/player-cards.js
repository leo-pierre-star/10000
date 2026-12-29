/* Cartes des joueurs : score, historique des tours, badges et animations. */
(() => {
  const { byId, createElement, onActivateKey } = App.dom;
  const { isReducedMotion } = App.motion;
  const { track } = App.scheduler;
  const { countUp } = App.texts;
  const { formatNumber } = App.format;
  const { TARGET, activePlayer, hasOpened, scoreIfDemoted } = App.rules;
  const { findDangers, findTargets, pointsAtRisk } = App.threats;
  const { pickRandom, randomBetween } = App.random;
  const { hideTooltip, toggleTooltip } = App.tooltip;

  const TILTS = [-0.8, 0.6, -0.4, 0.9]; // légère inclinaison de chaque carte, en degrés
  const ACTIVE_SCALE = 1.035;

  const container = byId('players');
  let cards = new Map(); // id du joueur → { element, tilt, name, score, bar, history, dangerBadge, targetBadge }

  /* ---------- Création ---------- */

  function createCard(player, index, onSelect) {
    const element = createElement('article', 'card');
    element.tabIndex = 0;
    element.setAttribute('role', 'button');
    element.innerHTML = `
      <span class="card-idx" aria-hidden="true" data-n="${String(index + 1).padStart(2, '0')}"></span>
      <span class="card-turn" aria-hidden="true">À toi !</span>
      <div class="card-top">
        <div class="card-id">
          <h3 class="card-name"></h3>
          <div class="badges">
            <span class="badge-closed">Pas encore ouvert</span>
            <span class="badge-target" role="button" tabindex="0"></span>
            <span class="badge-danger" role="button" tabindex="0"></span>
          </div>
        </div>
        <div class="card-score"><span class="score-num"></span></div>
      </div>
      <div class="bar" aria-hidden="true"><i class="bar-fill"></i></div>
      <div class="hist" aria-label="Historique des tours"></div>`;

    const card = {
      element,
      tilt: TILTS[index % TILTS.length],
      score: element.querySelector('.score-num'),
      bar: element.querySelector('.bar-fill'),
      history: element.querySelector('.hist'),
      dangerBadge: element.querySelector('.badge-danger'),
      targetBadge: element.querySelector('.badge-target'),
    };
    element.querySelector('.card-name').textContent = player.name;

    element.addEventListener('click', () => onSelect(index));
    onActivateKey(element, () => onSelect(index));
    [card.dangerBadge, card.targetBadge].forEach((badge) => {
      badge.addEventListener('click', (event) => {
        event.stopPropagation();
        toggleTooltip(badge);
      });
      onActivateKey(badge, () => toggleTooltip(badge));
    });
    return card;
  }

  /* `onSelect(index)` est appelé quand on touche une carte. */
  function createCards(game, { onSelect }) {
    cards = new Map(game.players.map((player, i) => [player.id, createCard(player, i, onSelect)]));
    container.replaceChildren(...[...cards.values()].map(({ element }) => element));
    syncScores(game);
  }

  function getCardElement(playerId) {
    return cards.get(playerId).element;
  }

  /* ---------- Contenu ---------- */

  function showScore({ element, score, bar }, value) {
    score.textContent = formatNumber(value);
    bar.style.transform = `scaleX(${value / TARGET})`;
    element.classList.toggle('tense', value >= 9000 && value < TARGET);
    element.classList.toggle('won', value === TARGET);
  }

  function syncScores(game) {
    game.players.forEach((player) => showScore(cards.get(player.id), player.score));
  }

  function createHistoryChip({ kind, points, stolen }) {
    switch (kind) {
      case 'score': return createElement('span', `h ${stolen ? 'c-stolen' : 'c-score'}`, `+${formatNumber(points)}`);
      case 'zero': return createElement('span', 'h c-zero', '0');
      case 'open-fail': return createElement('span', 'h c-fail', `✕ ${formatNumber(points)}`);
      default: return createElement('span', 'h c-bust', 'BOOM');
    }
  }

  function syncHistory(card, turns, animate) {
    const previousCount = card.history.querySelectorAll('.h:not(.c-empty)').length;
    const chips = turns.length ? turns.map(createHistoryChip) : [createElement('span', 'h c-empty', 'Aucun tour joué')];
    card.history.replaceChildren(...chips);
    card.history.scrollLeft = card.history.scrollWidth;
    if (animate && turns.length > previousCount && !isReducedMotion()) {
      gsap.from(chips.at(-1), { scale: 0, rotation: -20, duration: 0.7, ease: 'elastic.out(1, 0.5)' });
    }
  }

  /* Position de repos : la carte du joueur actif est droite et agrandie, les autres légèrement penchées. */
  function restingPose({ element, tilt }) {
    const isActive = element.classList.contains('active');
    return { scale: isActive ? ACTIVE_SCALE : 1, rotation: isActive ? 0 : tilt, x: 0, y: 0 };
  }

  function syncActive(card, isActive, animate) {
    card.element.classList.toggle('active', isActive);
    card.element.setAttribute('aria-pressed', isActive);
    if (animate && !isReducedMotion()) {
      gsap.to(card.element, { ...restingPose(card), duration: 0.8, ease: 'elastic.out(1, 0.55)', overwrite: 'auto' });
    } else {
      gsap.killTweensOf(card.element);
      gsap.set(card.element, restingPose(card));
    }
  }

  /* ---------- Badges danger et cible ---------- */

  function setBadge(badge, text, tip) {
    badge.textContent = text;
    badge.dataset.tip = tip;
    badge.setAttribute('aria-label', tip);
  }

  function syncDangerBadge({ element, dangerBadge }, player, danger) {
    if (!danger) {
      delete element.dataset.danger;
      return;
    }
    const { level, threats } = danger;
    const names = threats.map(({ name }) => name);
    const shownNames = names.length > 3 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
    const needs = threats.map(({ name, gap }) => `${name} doit faire ${formatNumber(gap)}`).join(', ');
    element.dataset.danger = level;
    setBadge(dangerBadge, `⚠ ${shownNames}`,
      `${needs} pour t’égaler. Tu redescendrais de ${formatNumber(pointsAtRisk(player))} points, à ${formatNumber(scoreIfDemoted(player))}.`);
  }

  function syncTargetBadge({ element, targetBadge }, targets) {
    if (!targets.length) {
      delete element.dataset.target;
      return;
    }
    const shown = targets.slice(0, 3).map(({ name, gap }) => `${name} ${formatNumber(gap)}`).join(' · ');
    const others = targets.length > 3 ? ` +${targets.length - 3}` : '';
    const tips = targets.map(({ name, gap, to, loss }) =>
      `${name} : fais exactement ${formatNumber(gap)}, retour à ${formatNumber(to)} (perte de ${formatNumber(loss)} points).`);
    element.dataset.target = '1';
    setBadge(targetBadge, `🎯 ${shown}${others}`, tips.join('\n'));
  }

  /* Met à jour toutes les cartes, sauf les scores : ils sont animés séparément (rollScore) ou posés par syncScores. */
  function syncCards(game, { animate }) {
    const active = activePlayer(game);
    const dangers = findDangers(game);
    const targets = findTargets(game);
    hideTooltip();
    game.players.forEach((player) => {
      const card = cards.get(player.id);
      card.element.classList.toggle('closed', !hasOpened(player));
      syncHistory(card, player.history, animate);
      syncActive(card, player === active && !game.winner, animate);
      syncDangerBadge(card, player, dangers.get(player.id));
      syncTargetBadge(card, player === active ? targets : []);
    });
  }

  /* ---------- Animations ---------- */

  /* Remet les cartes au repos après l'interruption des animations. */
  function resetCardPoses(game) {
    syncScores(game);
    cards.forEach((card) => {
      card.element.classList.remove('hit');
      gsap.killTweensOf(card.element);
      gsap.set(card.element, restingPose(card));
    });
  }

  function scrollToCard(playerId) {
    if (container.scrollHeight <= container.clientHeight + 2) return;
    const { element } = cards.get(playerId);
    const top = element.offsetTop - (container.clientHeight - element.offsetHeight) / 2;
    container.scrollTo({ top: Math.max(0, top), behavior: isReducedMotion() ? 'auto' : 'smooth' });
  }

  /* Fait défiler le score ; plus l'écart est grand, plus c'est long. */
  function rollScore(playerId, from, to, { duration = 0.8 + Math.min(1.2, Math.abs(to - from) / 3000), ease = 'power3.out' } = {}) {
    const card = cards.get(playerId);
    return countUp(from, to, { duration, ease, onUpdate: (value) => showScore(card, value) });
  }

  function popScore(playerId) {
    if (isReducedMotion()) return;
    track(gsap.fromTo(cards.get(playerId).score, { scale: 1 }, { scale: 1.2, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out', overwrite: 'auto' }));
  }

  function wiggleCard(playerId) {
    if (isReducedMotion()) return;
    track(gsap.fromTo(cards.get(playerId).element, { x: -14 }, { x: 0, duration: 0.7, ease: 'elastic.out(1, 0.2)' }));
  }

  /* La carte s'affaisse de dépit. */
  function droopCard(playerId) {
    if (isReducedMotion()) return;
    const card = cards.get(playerId);
    const { element } = card;
    const pose = restingPose(card);
    track(gsap.timeline()
      .to(element, { y: 8, scaleY: 0.92, rotation: pose.rotation + 3, duration: 0.18, ease: 'power2.out' })
      .to(element, { ...pose, duration: 0.8, ease: 'elastic.out(1, 0.4)' }));
  }

  /* Rétrogradation : la carte rougit et s'écrase pendant que le score dégringole. */
  async function collapseCard(playerId, from, to) {
    const card = cards.get(playerId);
    const { element, tilt } = card;
    element.classList.add('hit');
    const animations = [rollScore(playerId, from, to, { duration: 1.7, ease: 'power2.inOut' })];
    if (!isReducedMotion()) {
      animations.push(track(gsap.timeline()
        .fromTo(element, { x: -16 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.2)' }, 0)
        .to(element, { scaleY: 0.84, scaleX: 1.03, y: 12, rotation: tilt + pickRandom([-4, 4]), duration: 1.3, ease: 'power2.in' }, 0.3)
        .to(element, { ...restingPose(card), duration: 1, ease: 'elastic.out(1, 0.45)' }, 1.7)));
    }
    await Promise.all(animations);
    element.classList.remove('hit');
  }

  /* Entrée en cascade au début d'une partie. */
  function animateCardsIn() {
    gsap.from(container.children, { y: 90, opacity: 0, rotation: () => randomBetween(-8, 8), scale: 0.85, duration: 0.9, stagger: 0.09, ease: 'elastic.out(1, 0.6)', clearProps: 'opacity' });
  }

  App.playerCards = {
    createCards,
    getCardElement,
    syncScores,
    syncCards,
    resetCardPoses,
    scrollToCard,
    rollScore,
    popScore,
    wiggleCard,
    droopCard,
    collapseCard,
    animateCardsIn,
  };
})();
