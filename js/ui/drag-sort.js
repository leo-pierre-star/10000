/*
 * Tri d'une liste verticale en faisant glisser ses éléments, au doigt, au stylet ou à la souris.
 * Pendant le geste, rien ne bouge dans la page : les éléments sont seulement décalés à l'écran.
 * C'est à `onDrop` de ranger la liste pour de bon.
 */
(() => {
  const { isReducedMotion } = App.motion;

  const EDGE = 70; // près du haut ou du bas de l'écran (en px), la page défile toute seule
  const SCROLL_SPEED = 9; // px par image

  let isDragging = false;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function autoScroll(pointerY) {
    if (pointerY < EDGE) window.scrollBy(0, -SCROLL_SPEED);
    else if (pointerY > window.innerHeight - EDGE) window.scrollBy(0, SCROLL_SPEED);
  }

  function startDrag(event, { handle, item, getItems, onSlotChange, onDrop }) {
    const items = getItems();
    const from = items.indexOf(item);
    const slots = items.map((element) => element.offsetTop);
    const slotHeight = slots[1] - slots[0];
    const startY = event.clientY + window.scrollY;
    let pointerY = event.clientY;
    let hasMoved = false;
    let to = from;

    /* Les éléments entre le départ et l'arrivée se poussent d'un cran pour laisser la place. */
    function makeRoom() {
      items.forEach((element, i) => {
        if (element === item) return;
        const goesUp = i > from && i <= to;
        const goesDown = i < from && i >= to;
        const y = (goesDown - goesUp) * slotHeight;
        gsap.to(element, { y, duration: isReducedMotion() ? 0 : 0.22, ease: 'power3.out', overwrite: true });
      });
    }

    /* Appelé à chaque image, car la page peut défiler alors que le doigt ne bouge plus. */
    function update() {
      if (!hasMoved) return;
      autoScroll(pointerY);
      const top = clamp(slots[from] + pointerY + window.scrollY - startY, slots[0], slots.at(-1));
      gsap.set(item, { y: top - slots[from] });
      const slot = Math.round((top - slots[0]) / slotHeight);
      if (slot === to) return;
      to = slot;
      makeRoom();
      onSlotChange(to);
    }

    function onMove(moveEvent) {
      if (moveEvent.pointerId !== event.pointerId) return;
      pointerY = moveEvent.clientY;
      hasMoved ||= Math.abs(pointerY + window.scrollY - startY) > 4;
    }

    function onEnd(endEvent) {
      if (endEvent.pointerId !== event.pointerId) return;
      update();
      isDragging = false;
      gsap.ticker.remove(update);
      handle.removeEventListener('pointermove', onMove);
      ['pointerup', 'pointercancel'].forEach((type) => handle.removeEventListener(type, onEnd));
      item.classList.remove('dragging');
      onDrop(from, to);
    }

    isDragging = true;
    gsap.killTweensOf(items);
    gsap.set(items, { clearProps: 'transform,opacity' });
    item.classList.add('dragging');
    handle.setPointerCapture(event.pointerId); // le geste continue même si le doigt sort de la poignée
    handle.addEventListener('pointermove', onMove);
    ['pointerup', 'pointercancel'].forEach((type) => handle.addEventListener(type, onEnd));
    gsap.ticker.add(update);
  }

  /*
   * Rend `item` déplaçable par sa poignée `handle`.
   *   getItems()         éléments de la liste, dans l'ordre et tous de la même hauteur
   *   onSlotChange(to)   l'élément survole une nouvelle place
   *   onDrop(from, to)   l'élément est lâché (les décalages à l'écran sont encore en place)
   */
  function makeDraggable(options) {
    options.handle.addEventListener('pointerdown', (event) => {
      if (isDragging || !event.isPrimary || event.button !== 0) return;
      startDrag(event, options);
    });
  }

  App.dragSort = { makeDraggable };
})();
