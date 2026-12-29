/* Bulle d'explication des badges « danger » et « cible ». Le texte est lu dans l'attribut data-tip du badge. */
(() => {
  const { pop } = App.sounds;
  const { byId, onEscape } = App.dom;
  const { isReducedMotion } = App.motion;

  const GAP = 8; // espace entre la bulle et le badge
  const MARGIN = 10; // espace minimal avec le bord de l'écran

  const bubble = byId('tip');
  let openedBy = null;

  function hideTooltip() {
    bubble.hidden = true;
    openedBy = null;
  }

  function toggleTooltip(badge) {
    if (openedBy === badge) {
      hideTooltip();
      return;
    }
    pop();
    openedBy = badge;
    bubble.textContent = badge.dataset.tip;
    bubble.hidden = false;

    // Sous le badge, ou au-dessus s'il n'y a pas la place.
    const box = badge.getBoundingClientRect();
    const fitsBelow = box.bottom + bubble.offsetHeight + 2 * GAP <= window.innerHeight;
    const top = fitsBelow ? box.bottom + GAP : Math.max(GAP, box.top - bubble.offsetHeight - GAP);
    const left = Math.max(MARGIN, Math.min(box.left, window.innerWidth - bubble.offsetWidth - MARGIN));
    bubble.style.top = `${top}px`;
    bubble.style.left = `${left}px`;

    if (!isReducedMotion()) {
      gsap.fromTo(bubble, { scale: 0.85, opacity: 0, y: -6 }, { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'back.out(2.5)', clearProps: 'transform,opacity' });
    }
  }

  function initTooltip() {
    document.addEventListener('click', hideTooltip);
    onEscape(hideTooltip);
    window.addEventListener('resize', hideTooltip);
  }

  App.tooltip = { hideTooltip, toggleTooltip, initTooltip };
})();
