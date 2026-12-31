/* Saisie du tour : raccourcis de score, saisie libre, message d'aide et boutons Valider / Main vide. */
(() => {
  const { sounds } = App;
  const { byId, createButton } = App.dom;
  const { isReducedMotion, vibrate } = App.motion;
  const { formatNumber } = App.format;
  const { OPEN_MIN, SCORE_STEP, TARGET, activePlayer, findPlayer, hasOpened } = App.rules;
  const { pointsAtRisk } = App.threats;

  /* Scores présélectionnés : deux rangées de cinq. */
  const SHORTCUTS = [200, 300, 400, 500, 700, 1000, 1100, 1700, 1800, 2000];
  const BIG_SCORE = 1000; // à partir de ce score, le bouton est orange

  const panel = byId('entry');
  const freeInput = byId('free');
  const totalOutput = byId('turn-total');
  const hintText = byId('hint');
  const chosenShortcut = byId('tokens');

  let game = null;
  let shortcut = 0; // raccourci choisi (0 = aucun) ; la saisie libre et les raccourcis s'excluent
  let shownTotal = 0;
  let totalTween = null;

  function freeValue() {
    return Number(freeInput.value);
  }

  function enteredPoints() {
    return shortcut || freeValue();
  }

  /* ---------- Affichage ---------- */

  /* Message d'aide selon les points saisis. `tone` : 'info', 'warn', 'danger', 'good' ou 'steal'. */
  function hintFor(points) {
    const player = activePlayer(game);
    const total = player.score + points;

    if (game.winner) return { text: 'Partie terminée', tone: '' };
    if (points === 0) {
      return hasOpened(player)
        ? { text: 'Choisis un score ou saisis-le', tone: 'info' }
        : { text: `🔒 ${OPEN_MIN} mini en un tour pour ouvrir`, tone: 'info' };
    }
    if (points % SCORE_STEP) return { text: `⚠ Les scores vont par pas de ${SCORE_STEP}`, tone: 'warn' };
    if (!hasOpened(player) && points < OPEN_MIN) return { text: `🔒 Encore ${formatNumber(OPEN_MIN - points)} pour ouvrir`, tone: 'warn' };
    if (total > TARGET) return { text: `💥 Trop haut : ${formatNumber(total)}`, tone: 'danger' };
    if (total === TARGET) return { text: '🏆 10 000 pile !', tone: 'good' };

    const victims = game.players.filter((other) => other !== player && other.score === total);
    if (victims.length) {
      const losses = victims.map((victim) => `${victim.name} de ${formatNumber(pointsAtRisk(victim))}`);
      return { text: `⚡ Rétrograde ${losses.join(' & ')}`, tone: 'steal' };
    }
    return { text: '', tone: '' };
  }

  function renderHint(points) {
    const { text, tone } = hintFor(points);
    hintText.textContent = text;
    hintText.className = `hint ${tone}`;
    hintText.hidden = !text;
    panel.classList.toggle('warn', tone === 'warn' || tone === 'danger');
  }

  function renderShortcuts() {
    [...byId('chips').children].forEach((chip, i) => chip.classList.toggle('selected', SHORTCUTS[i] === shortcut));
    if (!shortcut) {
      chosenShortcut.replaceChildren();
      return;
    }
    const token = createButton('tok', `+${formatNumber(shortcut)}`, () => {
      shortcut = 0;
      sounds.clear();
      render();
    });
    token.setAttribute('aria-label', `Retirer ${shortcut}`);
    chosenShortcut.replaceChildren(token);
  }

  function renderTotal(points) {
    totalTween?.kill();
    const show = (value) => {
      shownTotal = value;
      totalOutput.textContent = formatNumber(value);
    };
    if (isReducedMotion() || shownTotal === points) {
      show(points);
      return;
    }
    const counter = { value: shownTotal };
    totalTween = gsap.to(counter, { value: points, duration: 0.28, ease: 'power2.out', onUpdate: () => show(counter.value) });
  }

  function render() {
    const points = enteredPoints();
    const isOver = Boolean(game.winner);
    renderShortcuts();
    renderHint(points);
    renderTotal(points);
    byId('btn-validate').disabled = isOver || points === 0;
    byId('btn-clear').disabled = isOver || (points === 0 && !freeInput.value);
    byId('btn-zilch').disabled = isOver;
    freeInput.disabled = isOver;
    panel.classList.toggle('over', isOver);
  }

  /* Affiche l'état de la partie : joueur dont c'est le tour, ou vainqueur. */
  function syncTurnEntry(currentGame) {
    game = currentGame;
    const player = game.winner ? findPlayer(game, game.winner) : activePlayer(game);
    byId('turn-name').textContent = player.name;
    byId('turn-prefix').textContent = game.winner ? 'Vainqueur :' : 'Au tour de';
    render();
  }

  /* Oublie la saisie en cours ; l'affichage suivra au prochain syncTurnEntry(). */
  function resetTurnEntry() {
    shortcut = 0;
    freeInput.value = '';
  }

  function animateTurnEntryIn() {
    gsap.from(panel, { y: '100%', duration: 0.8, delay: 0.3, ease: 'back.out(1.4)', clearProps: 'transform' });
  }

  /* ---------- Actions ---------- */

  /* Choisit un raccourci, ou l'annule s'il est déjà choisi. */
  function toggleShortcut(value, position) {
    freeInput.value = '';
    shortcut = shortcut === value ? 0 : value;
    sounds.tap(position);
    vibrate(8);
    if (!isReducedMotion()) {
      gsap.fromTo(totalOutput, { scale: 1.25, rotation: -3 }, { scale: 1, rotation: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
    }
    render();
  }

  function createShortcutChip(value, position) {
    const className = value >= BIG_SCORE ? 'btn chip big' : 'btn chip';
    const chip = createButton(className, formatNumber(value), () => toggleShortcut(value, position));
    chip.setAttribute('aria-label', `Choisir ${value}`);
    return chip;
  }

  /* `onPlay(points)` est appelé quand le tour est validé (0 = main vide). */
  function initTurnEntry({ onPlay }) {
    byId('chips').append(...SHORTCUTS.map(createShortcutChip));
    freeInput.addEventListener('input', () => {
      freeInput.value = freeInput.value.replace(/\D/g, '');
      if (freeInput.value) shortcut = 0;
      render();
    });
    freeInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      freeInput.blur();
    });
    byId('btn-validate').addEventListener('click', () => onPlay(enteredPoints()));
    byId('btn-zilch').addEventListener('click', () => onPlay(0));
    byId('btn-clear').addEventListener('click', () => {
      resetTurnEntry();
      sounds.clear();
      vibrate(10);
      render();
    });
  }

  App.turnEntry = { syncTurnEntry, resetTurnEntry, animateTurnEntryIn, initTurnEntry };
})();
