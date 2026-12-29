/* Textes affichés pendant les animations. */
(() => {
  /* Tirage au sort : {name} commence la partie. */
  const DRAW_TITLE = 'Les dés ont parlé !';
  const DRAW_LINES = [
    '{name} commence. Les autres peuvent déjà râler.',
    '{name} ouvre le bal !',
    'À {name} l’honneur… et la pression.',
    '{name} commence. Non, on ne retire pas.',
    'Le hasard a un faible pour {name} !',
  ];

  /* Une main vide isolée. */
  const EMPTY_HAND_WORDS = ['ZILCH !', 'AÏE !', 'RIEN !'];

  /* Bandeaux qui passent de temps en temps entre deux tours. */
  const FIRST_BANNER = ['LANCE', 'LES DÉS !'];
  const BANNERS = [
    FIRST_BANNER, ['ÇA', 'CHAUFFE !'], ['QUI VA', 'CRAQUER ?'], ['TOUT', 'OU RIEN !'],
    ['SANS', 'PITIÉ !'], ['ZÉRO', 'PEUR !'], ['ROULEZ', 'JEUNESSE !'], ['LA CHANCE', 'TOURNE !'],
    ['ON NE', 'LÂCHE RIEN !'], ['PLUS', 'FORT !'], ['SUSPENSE', '…'], ['GARDEZ', 'LES NERFS !'],
  ];

  /* Un texte par palier franchi : 1 000, 2 000… 9 000. */
  const MILESTONE_TEXTS = {
    1: 'C’est lancé !',
    2: 'Ça monte !',
    3: 'Ça chauffe !',
    4: 'Quelle forme !',
    5: 'À mi-chemin !',
    6: 'Impressionnant !',
    7: 'Feu d’artifice !',
    8: 'Presque là !',
    9: 'Dernière ligne droite !',
  };

  /* Rétrogradation : {thief} égale {victim} et le fait redescendre. */
  const DEMOTION_TITLES = ['RÉTROGRADÉ !', 'EN ARRIÈRE !', 'REDESCENDS !', 'RENVOYÉ !'];
  const DEMOTION_LINES = [
    '{thief} renvoie {victim} en arrière !',
    'Pas de pitié pour {victim} !',
    '{victim}, retour à ton score d’avant…',
    'Direction l’ascenseur pour {victim} !',
    '{victim} n’a rien vu venir…',
    '{thief} égale {victim} et le fait redescendre !',
    'Aïe ! {victim} dégringole !',
    '{thief} ne fait pas de cadeau !',
    'Ça descend, {victim}, hein ?',
    'Rétrogradation express pour {victim} !',
    '{victim} : « mais… j’y étais presque ! »',
    '{thief} remet {victim} à sa place !',
  ];

  App.phrases = {
    DRAW_TITLE, DRAW_LINES, EMPTY_HAND_WORDS, FIRST_BANNER, BANNERS, MILESTONE_TEXTS, DEMOTION_TITLES, DEMOTION_LINES,
  };
})();
