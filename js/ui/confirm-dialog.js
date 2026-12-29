/* Fenêtre de confirmation. confirmDialog(…) renvoie une promesse : true si l'utilisateur accepte. */
(() => {
  const { click, pop } = App.sounds;
  const { byId, onEscape } = App.dom;
  const { isReducedMotion } = App.motion;

  const modal = byId('modal');
  let answer = null; // résout la promesse de la question en cours

  function confirmDialog({ title, text, confirmLabel }) {
    closeConfirmDialog();
    byId('modal-title').textContent = title;
    byId('modal-text').textContent = text;
    byId('modal-ok').textContent = confirmLabel;
    modal.hidden = false;

    const card = byId('modal-card');
    gsap.killTweensOf(card);
    if (isReducedMotion()) gsap.set(card, { clearProps: 'all' });
    else gsap.fromTo(card, { scale: 0.6, rotation: -6, opacity: 0, y: 40 }, { scale: 1, rotation: -1, opacity: 1, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.6)' });
    pop();
    byId('modal-cancel').focus();

    return new Promise((resolve) => { answer = resolve; });
  }

  function close(accepted) {
    modal.hidden = true;
    answer?.(accepted);
    answer = null;
  }

  /* Ferme la fenêtre comme si l'utilisateur avait refusé. */
  function closeConfirmDialog() {
    close(false);
  }

  function isConfirmDialogOpen() {
    return !modal.hidden;
  }

  function initConfirmDialog() {
    const cancel = () => {
      if (!isConfirmDialogOpen()) return;
      click();
      close(false);
    };
    byId('modal-ok').addEventListener('click', () => close(true));
    byId('modal-cancel').addEventListener('click', cancel);
    modal.addEventListener('click', (event) => { if (event.target === modal) cancel(); });
    onEscape(cancel);
  }

  App.confirmDialog = { confirmDialog, closeConfirmDialog, isConfirmDialogOpen, initConfirmDialog };
})();
