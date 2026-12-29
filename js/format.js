/* Mise en forme des textes et des nombres. */

/* 12500 → « 12 500 » (espace insécable). */
export function formatNumber(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}

/* 7.5 → « 7,5 » */
export function formatNote(note) {
  return note.toFixed(1).replace('.', ',');
}

export function formatStars(count) {
  return '★'.repeat(count) + '☆'.repeat(5 - count);
}

export function plural(n, one, many) {
  return `${n} ${n > 1 ? many : one}`;
}

/* fillTemplate('Bravo {name} !', { name: 'Zoé' }) → « Bravo Zoé ! » */
export function fillTemplate(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
}
