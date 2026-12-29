/* Palette partagée avec les variables de css/base.css. */
(() => {
  const COLORS = { blue: '#003049', red: '#d62828', orange: '#f77f00', gold: '#fcbf49', cream: '#eae2b7' };
  const PALETTE = [COLORS.red, COLORS.orange, COLORS.gold, COLORS.cream];
  const GOLDS = [COLORS.gold, COLORS.orange, COLORS.cream];
  const REDS = [COLORS.red, COLORS.orange, COLORS.gold];

  App.colors = { COLORS, PALETTE, GOLDS, REDS };
})();
