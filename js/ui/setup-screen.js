/* Écran 1 : saisie des joueurs. */
(() => {
  const { sounds } = App;
  const { byId, createElement, splitLetters } = App.dom;
  const { confettiFrom } = App.confetti;
  const { PALETTE } = App.colors;
  const { DRAW_TITLE, DRAW_LINES } = App.phrases;
  const { makeDraggable } = App.dragSort;
  const { isReducedMotion, vibrate } = App.motion;
  const { track, wait } = App.scheduler;
  const { showToast } = App.texts;
  const { moveItem, startFrom } = App.playerOrder;
  const { MAX_PLAYERS, MIN_PLAYERS, NAME_MAX_LENGTH, validateNames } = App.rules;
  const { pickRandom, randomBetween } = App.random;
  const { loadHistory, loadNames, saveNames } = App.storage;
  const { openHistoryPanel } = App.statsPanel;

  const screen = byId('screen-setup');
  const list = byId('player-inputs');
  const errorText = byId('setup-error');
  const form = byId('setup-form');
  const dice = byId('dice-deco');
  const tagline = byId('tagline');
  const rulesHint = screen.querySelector('.rules-hint');

  let rows = []; // une ligne par joueur : { item, handle, number, input, removeButton }
  let idleTweens = [];
  let onStart = null;

  /* ---------- Dés décoratifs ---------- */

  /* Cases occupées par les points de chaque face, numérotées de 1 à 9 comme un pavé téléphonique. */
  const PIPS = { 1: [5], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

  function createDie(face, className) {
    const die = createElement('div', `die ${className}`);
    die.append(...PIPS[face].map((position) => createElement('i', `pip p${position}`)));
    return die;
  }

  function startIdleAnimation() {
    stopIdleAnimation();
    if (isReducedMotion()) return;
    idleTweens = Array.from(dice.children, (die, i) => gsap.to(die, {
      y: `+=${10 + i * 4}`, rotation: `+=${i % 2 ? -14 : 14}`, duration: 2.2 + i * 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1,
    }));
  }

  function stopIdleAnimation() {
    idleTweens.forEach((tween) => tween.kill());
    idleTweens = [];
  }

  /* ---------- Liste des joueurs ---------- */

  function currentNames() {
    return rows.map(({ input }) => input.value);
  }

  /* Numéros, libellés et boutons, après un ajout, une suppression ou un changement d'ordre. */
  function refreshRows() {
    byId('player-count').textContent = `${rows.length}/${MAX_PLAYERS}`;
    byId('btn-add').disabled = rows.length >= MAX_PLAYERS;
    rows.forEach(({ handle, number, input, removeButton }, i) => {
      number.textContent = i + 1;
      handle.setAttribute('aria-label', `Déplacer le joueur ${i + 1} (flèches haut et bas)`);
      input.placeholder = `Joueur ${i + 1}`;
      input.setAttribute('aria-label', `Nom du joueur ${i + 1}`);
      removeButton.disabled = rows.length <= MIN_PLAYERS;
      removeButton.setAttribute('aria-label', `Supprimer le joueur ${i + 1}`);
    });
  }

  /* Entoure en rouge les noms en double et renvoie le résultat de la validation. */
  function markDuplicates() {
    const validation = validateNames(currentNames());
    rows.forEach(({ item }, i) => item.classList.toggle('invalid', validation.duplicates.has(i)));
    if (!validation.duplicates.size) errorText.textContent = '';
    return validation;
  }

  function onNamesChanged() {
    markDuplicates();
    saveNames(currentNames());
  }

  function addRow(name = '') {
    const item = createElement('li', 'player-row');
    item.innerHTML = `
      <button type="button" class="row-grip" title="Glisser pour changer l'ordre">
        <svg viewBox="0 0 8 20" aria-hidden="true"><path d="M2 4h0M6 4h0M2 10h0M6 10h0M2 16h0M6 16h0"/></svg>
        <span class="num" aria-hidden="true"></span>
      </button>
      <input type="text" maxlength="${NAME_MAX_LENGTH}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next">
      <button type="button" class="row-del" title="Supprimer">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>`;
    const row = {
      item,
      handle: item.querySelector('.row-grip'),
      number: item.querySelector('.num'),
      input: item.querySelector('input'),
      removeButton: item.querySelector('.row-del'),
    };
    row.input.value = name;
    row.input.addEventListener('input', onNamesChanged);
    row.input.addEventListener('focus', () => sounds.tap(rows.indexOf(row)));
    row.input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      const nextRow = rows[rows.indexOf(row) + 1];
      if (nextRow) {
        nextRow.input.focus();
      } else {
        row.input.blur();
        submit();
      }
    });
    row.removeButton.addEventListener('click', () => removeRow(row));
    row.handle.addEventListener('keydown', (event) => moveWithArrows(event, row));
    makeDraggable({
      handle: row.handle,
      item,
      getItems: () => rows.map((other) => other.item),
      onSlotChange: (position) => {
        sounds.tap(position);
        vibrate(8);
      },
      onDrop: (from, to) => reorderRows(moveItem(rows, from, to)),
    });

    rows.push(row);
    list.append(item);
    refreshRows();
    return row;
  }

  function onAddClick() {
    const { item, input } = addRow();
    sounds.pop();
    vibrate(10);
    input.focus();
    if (!isReducedMotion()) {
      gsap.from(item, { x: -60, opacity: 0, scale: 0.9, rotation: -3, duration: 0.7, ease: 'elastic.out(1, 0.6)', clearProps: 'transform,opacity' });
    }
  }

  function removeRow(row) {
    if (!rows.includes(row) || rows.length <= MIN_PLAYERS) return;
    sounds.clear();
    vibrate(15);
    rows = rows.filter((other) => other !== row);
    refreshRows();
    onNamesChanged();
    if (isReducedMotion()) {
      row.item.remove();
      return;
    }
    gsap.to(row.item, { x: 80, opacity: 0, rotation: 6, duration: 0.3, ease: 'power3.in' });
    gsap.to(row.item, { height: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, duration: 0.25, delay: 0.25, ease: 'power2.inOut', onComplete: () => row.item.remove() });
  }

  function wobble(element) {
    if (!isReducedMotion()) gsap.fromTo(element, { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.25)' });
  }

  /* ---------- Ordre des joueurs ---------- */

  /* Range les lignes dans un nouvel ordre ; chacune glisse de sa place actuelle à l'écran vers la nouvelle. */
  function reorderRows(newRows) {
    const items = newRows.map(({ item }) => item);
    const topOf = (item) => item.getBoundingClientRect().top;
    const oldTops = items.map(topOf);

    gsap.killTweensOf(items);
    gsap.set(items, { clearProps: 'transform,opacity' });
    rows = newRows;
    list.append(...items);
    refreshRows();
    onNamesChanged();

    if (isReducedMotion()) return;
    const shifts = items.map((item, i) => oldTops[i] - topOf(item));
    gsap.from(items, { y: (i) => shifts[i], duration: 0.45, ease: 'back.out(1.4)', clearProps: 'transform' });
  }

  function moveWithArrows(event, row) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const from = rows.indexOf(row);
    const to = from + step;
    if (!rows[to]) return;
    sounds.tap(to);
    reorderRows(moveItem(rows, from, to));
    row.handle.focus(); // déplacer la ligne dans la page lui fait perdre le focus
  }

  /* Un projecteur saute de joueur en joueur, de plus en plus lentement, et s'arrête sur `winner`. */
  async function animateDraw(winner) {
    const jumps = Math.ceil(14 / rows.length) * rows.length + winner;
    for (let jump = 0; jump <= jumps; jump++) {
      const position = jump % rows.length;
      rows.forEach(({ item }, i) => item.classList.toggle('spotlight', i === position));
      sounds.tap(position);
      vibrate(8);
      await wait(0.05 + 0.3 * (jump / jumps) ** 4);
    }
  }

  /* Tire au sort qui commence. Les joueurs gardent leurs voisins : la liste tourne, elle n'est pas mélangée. */
  async function drawStarter() {
    form.inert = true; // la liste ne doit pas changer pendant le tirage
    const winner = Math.floor(Math.random() * rows.length);
    const { item } = rows[winner];
    if (!isReducedMotion()) await animateDraw(winner);

    item.classList.add('spotlight');
    reorderRows(startFrom(rows, winner));
    sounds.points(2000);
    vibrate([30, 40, 80]);
    const name = validateNames(currentNames()).names[0];
    showToast({ title: DRAW_TITLE, text: pickRandom(DRAW_LINES).replace('{name}', name), duration: 2.2 });
    await wait(0.5);
    confettiFrom(item, PALETTE, 50);
    form.inert = false;
    await wait(1.2);
    item.classList.remove('spotlight');
  }

  /* ---------- Validation ---------- */

  function submit() {
    const { ok, names, duplicates, message } = markDuplicates();
    if (!ok) {
      errorText.textContent = message;
      sounds.error();
      vibrate([60, 40, 60]);
      [...duplicates].forEach((i) => wobble(rows[i].item));
      wobble(errorText);
      return;
    }
    saveNames(names);
    onStart(names);
  }

  /* ---------- Affichage ---------- */

  /* Remet dans la liste les derniers joueurs connus. */
  function restoreNames() {
    const savedNames = loadNames() ?? [];
    const names = savedNames.length >= MIN_PLAYERS ? savedNames.slice(0, MAX_PLAYERS) : ['', ''];
    list.replaceChildren();
    rows = [];
    names.forEach((name) => addRow(name));
    errorText.textContent = '';
  }

  function showSetupScreen() {
    restoreNames();
    byId('btn-history').hidden = !loadHistory().length;
    screen.hidden = false;
    gsap.set(screen, { clearProps: 'all' });

    const letters = screen.querySelectorAll('.logo-line .ch');
    gsap.set([...letters, ...dice.children, tagline, form, rulesHint], { clearProps: 'all' });
    startIdleAnimation();
    if (isReducedMotion()) return;

    track(gsap.timeline()
      .fromTo(letters, { y: 90, opacity: 0, rotation: () => randomBetween(-25, 25), scale: 0.4 }, { y: 0, opacity: 1, rotation: 0, scale: 1, duration: 1, stagger: 0.07, ease: 'elastic.out(1, 0.55)' }, 0)
      .fromTo(dice.children, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.9, stagger: 0.15, ease: 'elastic.out(1, 0.5)' }, 0.3)
      .fromTo(tagline, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0.7)
      .fromTo(form, { y: 80, opacity: 0, rotation: 3 }, { y: 0, opacity: 1, rotation: -0.8, duration: 0.9, ease: 'elastic.out(1, 0.7)', clearProps: 'transform' }, 0.8)
      .from(rulesHint, { opacity: 0, duration: 0.5 }, 1.2));
  }

  /* Fait sortir l'écran ; la promesse est tenue une fois l'animation terminée. */
  async function hideSetupScreen() {
    stopIdleAnimation();
    if (!isReducedMotion()) {
      await track(gsap.timeline()
        .to(screen.querySelectorAll('.logo-line .ch'), { y: -120, rotation: () => randomBetween(-40, 40), opacity: 0, duration: 0.45, stagger: 0.03, ease: 'power3.in' }, 0)
        .to([form, tagline, rulesHint], { y: 60, opacity: 0, duration: 0.4, ease: 'power3.in' }, 0)
        .to(dice.children, { scale: 0, duration: 0.3, ease: 'back.in(2)' }, 0));
    }
    screen.hidden = true;
  }

  /* `onStart(names)` est appelé quand la liste des joueurs est validée. */
  function initSetupScreen(callbacks) {
    onStart = callbacks.onStart;
    dice.append(createDie(5, 'd1'), createDie(1, 'd2'), createDie(6, 'd3'));
    screen.querySelectorAll('.logo-line').forEach((line) => splitLetters(line));
    byId('btn-add').addEventListener('click', onAddClick);
    byId('btn-draw').addEventListener('click', drawStarter);
    byId('btn-history').addEventListener('click', openHistoryPanel);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submit();
    });
  }

  App.setupScreen = { showSetupScreen, hideSetupScreen, initSetupScreen };
})();
