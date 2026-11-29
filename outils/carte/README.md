# Génération de « Roi de la carte »

`data.mjs` : pays, capitales, villes (coordonnées), leurres.
`build-levels.mjs` : projette Natural Earth 1:50m (world-atlas), calcule cadrages, leurres et voisins, vérifie que chaque ville tombe dans son pays.

    npm i world-atlas@2 topojson-client topojson-simplify d3-geo
    node build-levels.mjs /tmp/out

Sorties : `carte-levels.json` (à recoller dans `const CARTE = …` de index.html), `carte-monde.js`, `carte-monde.svg`.
