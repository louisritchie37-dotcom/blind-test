# Blind Test

Blind test musical en une page : un extrait de 30 secondes, quatre titres, vingt secondes pour trouver.

- **Jazz Club** : 5 sets de difficulté croissante et 3 sets par style (manouche, salsa & latin jazz, bossa nova), 10 morceaux chacun.
- **Le Mix** : chansons et questions de culture générale (dont certaines en images, issues de Wikimedia Commons avec crédit auteur et licence), 4 niveaux de 20 manches, plus une **Spéciale cinéma** : 10 musiques de films (on devine le film) et 10 questions sur les acteurs et les personnages.
- **Ciné Club** : un extrait de bande originale, trouve le film. 4 niveaux de 20 films (10 tirés par partie), des incontournables aux musiques de cinéphiles, et un blind test par décennie, des années 80 aux années 2020.
- **Mode Duo** : deux joueurs sur un même appareil, chacun son tour.
- **Culture G** : 100 questions de culture générale d'[Open Trivia DB](https://opentdb.com), traduites en français (CC BY-SA 4.0), 3 niveaux, 10 questions par partie.
- **Roi de la carte** : un pays surligné ou une ville épinglée sur la carte, trouve son nom ou sa capitale. 3 épreuves (pays, capitales, villes) de 3 niveaux chacune (270 questions). Fond de carte : [Natural Earth](https://www.naturalearthdata.com/) 1:50m, domaine public, via world-atlas ; il est dans `carte-monde.js` (chargé à la demande) et en SVG autonome dans `carte-monde.svg`.
- **La Chute** : phrases à trou, en multijoueur à partir de 3 joueurs. Chacun pose une carte, puis tout le monde vote. 40 phrases et 160 réponses, dont 80 cartes traduites ou adaptées de Cards Against Humanity: Family Edition, via [JSON Against Humanity](https://github.com/crhallberg/json-against-humanity). Paquet sous licence CC BY-NC-SA 4.0 (usage non commercial).
- **Autres jeux** (multijoueur uniquement) : **On se connaît ?**, 60 questions sur les goûts, souvenirs, voyages et rêves, où l'on devine la réponse d'un joueur à tour de rôle ; **Le Défi ultime**, 10 questions mélangées en 15 secondes (musique, cinéma et séries, culture générale, gastronomie, géographie et langues) ; **Ciné à l'aveugle**, 12 films à trouver par une réplique, une scène racontée, une musique ou trois indices ; **Gastronomie du monde**, 12 questions sur les plats, les ingrédients, les recettes et les épices.
- **Rétro Club** : 3 niveaux (Facile, Moyen, Difficile) par décennie, des années 60 aux années 2000, dont 30 % de titres hispaniques.

Les extraits viennent de l'API publique de Deezer, appelée directement en JSONP : aucun serveur n'est nécessaire. Les records sont gardés dans le navigateur (localStorage).

Déploiement : GitHub Pages, branche `main`, dossier racine : https://louisritchie37-dotcom.github.io/blind-test/

En local : ouvrir `index.html` dans un navigateur (connexion internet nécessaire pour les extraits).

Multijoueur : « Parties en cours » liste les parties ouvertes (canal Supabase Realtime commun, sans base de données). Une partie n'a pas de durée limite : elle se termine quand l'hôte la quitte.

Points en multijoueur : les mêmes qu'en solo. Chaque bonne réponse vaut 100 points, plus 5 par seconde restante (la moitié avec le titre seul ou un indice). Tout le monde peut marquer ; le plus rapide gagne la manche. À La Chute, chaque vote vaut 100 points.
