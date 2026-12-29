/* Ordre des joueurs autour de la table : logique pure, qui renvoie toujours une nouvelle liste. */
(() => {
  /* Déplace un élément : moveItem(['A', 'B', 'C'], 0, 2) → ['B', 'C', 'A'] */
  function moveItem(list, from, to) {
    const others = list.filter((_, i) => i !== from);
    return [...others.slice(0, to), list[from], ...others.slice(to)];
  }

  /* Fait commencer un autre joueur sans changer les voisins de table : startFrom(['A', 'B', 'C'], 1) → ['B', 'C', 'A'] */
  function startFrom(list, index) {
    return [...list.slice(index), ...list.slice(0, index)];
  }

  App.playerOrder = { moveItem, startFrom };
})();
