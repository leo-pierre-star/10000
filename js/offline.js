/* Installe sw.js, qui permet de jouer sans réseau. Impossible quand index.html est ouvert par double-clic (file://). */
(() => {
  function initOffline() {
    if (!window.location.protocol.startsWith('http') || !navigator.serviceWorker) return;
    navigator.serviceWorker.register('sw.js')
      .catch((error) => console.warn('Mode sans réseau indisponible', error));
  }

  App.offline = { initOffline };
})();
