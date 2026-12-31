# 10 000 — compteur de scores

Petite application web (100 % frontend, sans build ni framework) pour compter les points au jeu de dés « 10 000 ».
Mobile first, très animée et sonore (sons synthétisés avec la Web Audio API, aucun fichier audio).

## Structure

Pas d'étape de build ni de modules : `index.html` charge les scripts l'un après l'autre, et s'ouvre par un simple double-clic.
Chaque fichier est enfermé dans une fonction et partage ce qui est utile aux autres dans `App.<nomDuFichier>`.
Pour ajouter un fichier, l'ajouter aussi à la liste en bas d'`index.html`, après ceux dont il dépend.

```
index.html            page unique (création de partie, tableau de scores, calques d'effets)
sw.js                 copie de l'appli pour jouer sans réseau (service worker)
css/                  un fichier par écran ; palette en variables CSS dans base.css
js/
  namespace.js        crée l'objet App
  main.js             point d'entrée : enchaîne les écrans
  game/               logique pure, sans DOM, couverte par les tests
    rules.js            règles, déroulé d'un tour, annulation
    player-order.js     déplacement d'un joueur, choix de celui qui commence
    threats.js          qui menace qui (badges danger et cible)
    stats.js            statistiques et distinctions
    rating.js           note de la partie
  content/            textes de l'appli : messages, bandeaux, étapes des mains vides
  audio/              sons synthétisés
    synth.js            moteur Web Audio (note, bruit, volume, arrêt)
    instruments.js      cuivre, cor, violon, cloche, applaudissements…
    sounds.js           sons de l'interface et du jeu
    celebrations.js     paliers et victoire
    sad-tunes.js        musiques des mains vides
  effects/            animations : file d'attente, textes géants, confettis, grandes scènes
  ui/                 un fichier par écran ou composant (drag-sort.js : glisser pour trier)
  storage.js          sauvegarde dans localStorage
  wake-lock.js        écran allumé pendant la partie
  offline.js          installe sw.js
  dev.js              outils de test (?dev=1)
tests/                tests des règles, de la note et des contenus
vendor/               GSAP 3.12.5 et canvas-confetti (copies locales, pas de CDN)
```

Seule la police Google Fonts (Unbounded, Space Grotesk) est chargée à distance ; si elle n'est pas disponible, des polices système prennent le relais.

### Jouer sans réseau

Après une première visite en ligne, `sw.js` garde une copie de l'appli sur le téléphone. Avec du réseau, la dernière version est toujours chargée ;
la copie ne sert que si le réseau manque ou met plus de 3 secondes à répondre. La liste des fichiers est lue dans `index.html` : rien à tenir à jour.
Cela fonctionne sur le site (ou avec `npm start`), pas en ouvrant `index.html` par double-clic.

### Écran allumé

Pendant une partie, l'appli demande au téléphone de ne pas se mettre en veille, et le laisse faire après la victoire.
Il faut iOS 16.4 ou plus (18.4 si l'appli est installée sur l'écran d'accueil) ; sinon la veille reste normale.

### Où modifier quoi ?

| Je veux changer…                         | Fichier |
| ---------------------------------------- | ------- |
| les scores présélectionnés               | `SHORTCUTS` dans `js/ui/turn-entry.js` |
| la sévérité de la note                   | `SCALES` dans `js/game/rating.js` |
| les messages et étapes des mains vides   | `js/content/empty-hands.js` |
| les autres textes d'animation            | `js/content/phrases.js` |
| le son d'un palier ou de la victoire     | `js/audio/celebrations.js` |
| l'effet visuel d'un palier               | `MILESTONE_SCENES` dans `js/effects/scenes.js` |

## Tester en local

Ouvrir `index.html` par double-clic (idéalement avec les outils de développement en mode téléphone).
Pour tester depuis un téléphone du même réseau : `npm start`, puis `http://<adresse de l'ordinateur>:8000`.

Lancer les tests (Node 22 ou plus, aucune dépendance à installer) : `npm test`.

Avec `?dev=1` à la fin de l'adresse (en local comme en ligne), un petit bouton **DEV** apparaît en haut à gauche :
forcer un score, jouer chaque palier, chaque série de mains vides, une rétrogradation, un dépassement ou la victoire.

## Publier sur GitHub Pages

1. Pousser le contenu de ce dossier à la racine d'un dépôt GitHub.
2. *Settings → Pages → Build and deployment* : source **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Le site est servi à `https://<utilisateur>.github.io/<depot>/` (tous les chemins sont relatifs).

Sur iPhone : Safari → Partager → **Sur l'écran d'accueil** pour l'installer comme une application.
Le son WebAudio est coupé si le commutateur « silencieux » de l'iPhone est activé.

## Règles implémentées

- **Ordre de jeu** : à la création, chaque joueur se déplace en le faisant glisser par son numéro (ou avec les flèches du clavier).
  « Tirer au sort qui commence » fait tourner la liste sans la mélanger : chacun garde ses voisins de table.
- **Ouverture** : le premier score d'un joueur doit être d'au moins 500 en un seul tour, sinon le tour compte 0 (message + son d'erreur).
  Une fois ouvert, un joueur le reste : s'il est ramené à 0 par une rétrogradation, il peut remarquer n'importe quel score (l'annulation du coup d'ouverture lui retire l'ouverture).
- **Égalité / rétrogradation** : si un joueur arrive exactement au total d'un autre joueur (hors 0), l'autre redescend à son total d'avant son dernier tour marqué
  (historique par joueur ; le tour annulé apparaît barré). Un seul niveau à la fois : si la victime retombe sur le total d'un troisième joueur, rien ne se passe de plus.
  Si plusieurs joueurs sont à égalité exacte avec le total atteint, ils sont tous rétrogradés. L'annulation d'un coup annule aussi ses rétrogradations.
- **Victoire** : il faut faire exactement 10 000 ; au-delà, le tour compte 0 (« Trop haut ! »). Le premier à 10 000 gagne et la partie s'arrête.
- **Pas de 50** : une saisie libre qui n'est pas un multiple de 50 déclenche un avertissement, sans bloquer.
- **Danger** : une carte s'illumine (jaune, orange, rouge) quand un adversaire est à moins de 1 000 points derrière elle ; un son d'alerte retentit quand l'écart devient serré.
- **Scores en plein écran** : le bouton « Scores » affiche tous les joueurs sans défiler, du premier au dernier, en très gros pour être lus depuis toute la table. Toucher l'écran revient à la partie.
- **Statistiques** : bouton en haut (et sur l'écran de victoire) avec les records (roi de la main vide, pire série de mains vides, meilleur tour, maître de la rétrogradation, le plus rétrogradé, dépassements, ouvertures ratées) et un tableau par joueur.
- **Note de la partie** (sur 10, à la victoire) : rythme 25 % (peu de tours par joueur), gros scores 25 % (meilleur tour et moyenne), suspense 20 % (le 2ᵉ termine près de 10 000),
  rebondissements 15 % (rétrogradations), réussite collective 15 % (part de tours qui marquent des points : 15 % donne 0/10, 50 % donne 7/10, 65 % donne 10/10).
  Chaque partie terminée est gardée dans l'historique (50 dernières, en `localStorage`), consultable depuis l'écran de création ou les statistiques.
- **Mains vides d'affilée** : à partir de 2, chaque série jusqu'à 19 a ses messages, de plus en plus tristes et absurdes. La musique commence à 3 et change à 5, 10 et 15.
- **Paliers** : à chaque millier franchi (1 000 à 9 000, seul le dernier compte si un tour en franchit plusieurs), animation et son de plus en plus impressionnants.

La partie est sauvegardée automatiquement dans `localStorage` ; « Nouvelle partie » demande confirmation.
`prefers-reduced-motion` réduit les animations lourdes (secousses, confettis, pulsations, dérive du fond).
