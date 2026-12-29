/* Préférence système « réduire les animations », et vibrations. */
(() => {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');

  function isReducedMotion() {
    return query.matches;
  }

  function vibrate(pattern) {
    if (!isReducedMotion()) navigator.vibrate?.(pattern);
  }

  App.motion = { isReducedMotion, vibrate };
})();
