/*
 * Chaque fichier range ce qu'il partage dans App.<nomDuFichier> et prend chez les autres ce dont il a besoin.
 * Pas de modules `import` / `export` : les navigateurs les bloquent quand on ouvre index.html par double-clic.
 */
globalThis.App = {};
