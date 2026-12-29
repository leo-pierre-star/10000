/* Préférence système « réduire les animations », et vibrations. */

const query = window.matchMedia('(prefers-reduced-motion: reduce)');

export function isReducedMotion() {
  return query.matches;
}

export function vibrate(pattern) {
  if (!isReducedMotion()) navigator.vibrate?.(pattern);
}
