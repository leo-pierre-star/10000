# 10 000 — compteur de scores

Petite application web (100 % frontend, sans build ni framework) pour compter les points au jeu de dés « 10 000 ».
Mobile first, très animée et sonore (sons synthétisés avec la Web Audio API, aucun fichier audio).

## Structure

```
index.html              page unique (écran de création + tableau de scores + calques d'effets)
manifest.webmanifest    installation sur l'écran d'accueil
css/style.css           styles (palette en variables CSS)
js/rules.js             Game    : règles du jeu, logique pure (ouverture, rétrogradation, dépassement, annulation)
js/store.js             Store   : sauvegarde localStorage (partie, noms, son coupé)
js/audio.js             Sound   : sons synthétisés (oscillateurs + bruit filtré)
js/fx.js                FX      : GSAP, confettis, bandeaux, paliers, rétrogradation, dépassement, victoire
js/stats.js             Stats   : statistiques, note de la partie, historique des parties
js/setup.js             Setup   : écran 1, création de la partie
js/board.js             Board   : écran 2, cartes joueurs, saisie du tour, victoire
js/dev.js               Dev     : outils de test, actifs avec ?dev=1
js/app.js               App     : décompte et enchaînement des écrans
vendor/                 GSAP 3.12.5 et canvas-confetti (copies locales, pas de CDN)
icons/                  apple-touch-icon (180), icônes 192 et 512
```

Les scripts sont des scripts classiques, chargés dans l'ordre des dépendances (un objet global par module).
Seule la police Google Fonts (Unbounded, Space Grotesk) est chargée à distance ; hors ligne, des polices système prennent le relais.

## Tester en local

```
python -m http.server 8000
```

puis ouvrir <http://localhost:8000> (idéalement avec les outils de développement en mode téléphone).
Avec `?dev=1` (<http://localhost:8000/?dev=1>), un petit bouton **DEV** apparaît en haut à gauche :
forcer un score, tester chaque palier de 1 000 à 9 000, simuler une rétrogradation, un dépassement ou la victoire.

## Publier sur GitHub Pages

1. Pousser le contenu de ce dossier à la racine d'un dépôt GitHub.
2. *Settings → Pages → Build and deployment* : source **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Le site est servi à `https://<utilisateur>.github.io/<depot>/` (tous les chemins sont relatifs).

Sur iPhone : Safari → Partager → **Sur l'écran d'accueil** pour l'installer comme une application.
Le son WebAudio est coupé si le commutateur « silencieux » de l'iPhone est activé.

## Règles implémentées

- **Ouverture** : le premier score d'un joueur doit être d'au moins 500 en un seul tour, sinon le tour compte 0 (message + son d'erreur).
  Une fois ouvert, un joueur le reste : s'il est ramené à 0 par une rétrogradation, il peut remarquer n'importe quel score (l'annulation du coup d'ouverture lui retire l'ouverture).
- **Égalité / rétrogradation** : si un joueur arrive exactement au total d'un autre joueur (hors 0), l'autre redescend à son total d'avant son dernier tour marqué
  (historique par joueur ; le tour annulé apparaît barré). Un seul niveau à la fois : si la victime retombe sur le total d'un troisième joueur, rien ne se passe de plus.
  Si plusieurs joueurs sont à égalité exacte avec le total atteint, ils sont tous rétrogradés. L'annulation d'un coup annule aussi ses rétrogradations.
- **Victoire** : il faut faire exactement 10 000 ; au-delà, le tour compte 0 (« Trop haut ! »). Le premier à 10 000 gagne et la partie s'arrête.
- **Pas de 50** : une saisie libre qui n'est pas un multiple de 50 déclenche un avertissement, sans bloquer.
- **Danger** : une carte s'illumine (jaune, orange, rouge) quand un adversaire est à moins de 1 000 points derrière elle ; un son d'alerte retentit quand l'écart devient serré.
- **Statistiques** : bouton en haut (et sur l'écran de victoire) avec les records (roi de la main vide, pire série de mains vides, meilleur tour, maître de la rétrogradation, le plus rétrogradé, dépassements, ouvertures ratées) et un tableau par joueur.
- **Note de la partie** (sur 10, à la victoire) : rythme 25 % (peu de tours par joueur), gros scores 25 % (meilleur tour et moyenne), suspense 20 % (le 2ᵉ termine près de 10 000),
  rebondissements 15 % (rétrogradations), réussite collective 15 % (peu de mains vides, dépassements et ouvertures ratées). Les barèmes sont dans `rating()` de `js/stats.js`.
  Chaque partie terminée est gardée dans l'historique (50 dernières, en `localStorage`), consultable depuis l'écran de création ou les statistiques.
- **Paliers** : à chaque millier franchi (1 000 à 9 000, même plusieurs en un tour), animation et son de plus en plus impressionnants.

La partie est sauvegardée automatiquement dans `localStorage` ; « Nouvelle partie » demande confirmation.
`prefers-reduced-motion` réduit les animations lourdes (secousses, confettis, pulsations, dérive du fond).
