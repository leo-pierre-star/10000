/*
 * Garde l'écran allumé pendant une partie (API Screen Wake Lock).
 * Si le navigateur ne sait pas le faire ou refuse, l'écran se met simplement en veille comme d'habitude.
 */
(() => {
  let isWanted = false;
  let isRequesting = false;
  let lock = null;

  async function requestLock() {
    if (!navigator.wakeLock || !isWanted || isRequesting || document.hidden) return;
    if (lock && !lock.released) return;
    isRequesting = true;
    try {
      lock = await navigator.wakeLock.request('screen');
    } catch { /* refusé (batterie faible, par exemple) : nouvel essai au prochain tour */ }
    isRequesting = false;
    if (!isWanted) releaseLock(); // la partie s'est terminée pendant la demande
  }

  function releaseLock() {
    lock?.release().catch(() => {});
    lock = null;
  }

  /* Peut être appelée autant de fois qu'on veut : ne fait rien si l'écran est déjà dans le bon état. */
  function keepScreenOn(wanted) {
    isWanted = wanted;
    if (wanted) requestLock();
    else releaseLock();
  }

  /* Le téléphone reprend la main dès qu'on quitte l'appli : on redemande au retour. */
  document.addEventListener('visibilitychange', requestLock);

  App.wakeLock = { keepScreenOn };
})();
