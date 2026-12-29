/* Mise en forme des textes et des nombres. */
(() => {
  /* 12500 → « 12 500 » (espace insécable). */
  function formatNumber(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  }

  /* 7.5 → « 7,5 » */
  function formatNote(note) {
    return note.toFixed(1).replace('.', ',');
  }

  function formatStars(count) {
    return '★'.repeat(count) + '☆'.repeat(5 - count);
  }

  function plural(n, one, many) {
    return `${n} ${n > 1 ? many : one}`;
  }

  /* fillTemplate('Bravo {name} !', { name: 'Zoé' }) → « Bravo Zoé ! » */
  function fillTemplate(template, values) {
    return template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  }

  App.format = { formatNumber, formatNote, formatStars, plural, fillTemplate };
})();
