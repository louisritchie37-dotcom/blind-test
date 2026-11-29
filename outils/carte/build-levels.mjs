// Génère les niveaux de « Roi de la carte » et le fichier carte-monde.js.
import { createRequire } from "module";
import fs from "fs";
import { FR, ACCEPT, CAPITALE, PAYS, VILLES, LEURRES } from "./data.mjs";
const require = createRequire(import.meta.url);
const topo = require("world-atlas/countries-50m.json");
const tj = require("topojson-client"), ts = require("topojson-simplify"), d3 = require("d3-geo");
const OUT = process.argv[2];
const W = 1000, H = 500, R1 = v => Math.round(v * 10) / 10;

// Clés : code ISO numérique, ou nom simplifié quand le code manque ou est en double.
const slug = s => "_" + s.toLowerCase().normalize("NFD").replace(/[^a-z]+/g, "");
const geoms = topo.objects.countries.geometries;
const used = new Set();
const keys = geoms.map(g => { const k = g.id && !used.has(g.id) ? g.id : slug(g.properties.name); used.add(k); return k; });
const keep = geoms.map(g => g.properties.name !== "Antarctica");

const full = tj.feature(topo, topo.objects.countries).features;
let st = ts.simplify(ts.presimplify(topo), 0.01);
const simp = tj.feature(st, st.objects.countries).features;
const proj = d3.geoNaturalEarth1().fitSize([W, H], { type: "FeatureCollection", features: simp.filter((_, i) => keep[i]) });
const path = d3.geoPath(proj).digits(1);
const byKey = {}; keys.forEach((k, i) => byKey[k] = i);

// Carte du monde : un tracé par pays + sa boîte englobante.
const world = {};
simp.forEach((f, i) => { if (!keep[i]) return; const d = path(f); if (d) world[keys[i]] = { d, b: path.bounds(f).flat().map(R1) }; });

// Zone principale d'un pays : le plus grand polygone et les îles proches (sans les territoires d'outre-mer).
const GEO_BOX = { "643": [27, 41, 180, 78], "840": [-125, 24, -66, 50] };
const ALL_ISLANDS = new Set(["360", "608", "392"]);
function mainBox(i) {
  if (GEO_BOX[keys[i]]) { const [a, b, c, d] = GEO_BOX[keys[i]]; const p1 = proj([a, d]), p2 = proj([c, b]), p3 = proj([a, b]), p4 = proj([c, d]);
    return [Math.min(p1[0], p3[0]), Math.min(p1[1], p4[1]), Math.max(p2[0], p4[0]), Math.max(p2[1], p3[1])]; }
  const g = full[i].geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const items = polys.map(c => { const f = { type: "Polygon", coordinates: c }; return { b: path.bounds(f), a: path.area(f) }; })
    .filter(p => isFinite(p.b[0][0])).sort((a, b) => b.a - a.a);
  const big = items[0].b, cx = (big[0][0] + big[1][0]) / 2, cy = (big[0][1] + big[1][1]) / 2;
  const diag = Math.hypot(big[1][0] - big[0][0], big[1][1] - big[0][1]);
  const near = ALL_ISLANDS.has(keys[i]) ? items.filter(p => p.a > items[0].a * 0.002) : items.filter(p => p.a > items[0].a * 0.01 && Math.hypot((p.b[0][0] + p.b[1][0]) / 2 - cx, (p.b[0][1] + p.b[1][1]) / 2 - cy) < Math.max(1.3 * diag, 25));
  return [Math.min(...near.map(p => p.b[0][0])), Math.min(...near.map(p => p.b[0][1])), Math.max(...near.map(p => p.b[1][0])), Math.max(...near.map(p => p.b[1][1]))];
}
const ASPECT = 16 / 10;
function frame(x0, y0, x1, y1, minW) {
  let w = Math.max((x1 - x0) * 1.6, minW), h = Math.max((y1 - y0) * 1.6, minW / ASPECT);
  if (w / h < ASPECT) w = h * ASPECT; else h = w / ASPECT;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return [R1(cx - w / 2), R1(cy - h / 2), R1(w), R1(h)];
}
const centre = k => { const b = mainBox(byKey[k]); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };

// Voisins terrestres (frontières communes dans Natural Earth).
const nb = tj.neighbors(geoms);
const voisins = k => [...new Set(nb[byKey[k]].map(j => FR[keys[j]]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));

const NOT_DECOY = new Set(["732", "_kosovo", "336", "674", "275", "304", "492", "438", "020", "470", "048", "702", "096", "480", "174", "132", "052", "028"]);
const allPool = Object.keys(FR).filter(k => !NOT_DECOY.has(k) && byKey[k] !== undefined);
const nearest = (pt, pool, n, excl) => pool.filter(k => !excl.includes(k))
  .map(k => [k, Math.hypot(centre(k)[0] - pt[0], centre(k)[1] - pt[1])]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]);

const MINW = [80, 80, 75];
const payslvl = PAYS.map((list, t) => list.map(k => {
  const b = mainBox(byKey[k]);
  const pool = t === 0 ? PAYS[0].concat(PAYS[1]) : allPool;
  const dec = nearest(centre(k), pool, 3, [k]).map(x => FR[x]);
  const v = voisins(k);
  const small = (b[2] - b[0]) < 6 && (b[3] - b[1]) < 6;
  const item = { kind: "quiz", q: "Quel est ce pays ?", answer: FR[k], decoys: dec,
    fact: `Capitale : ${CAPITALE[k]}. ${v.length ? `Frontières terrestres avec : ${v.join(", ")}.` : "Aucune frontière terrestre."}`,
    map: { k, vb: frame(...b, MINW[t]) } };
  if (ACCEPT[k]) item.accept = ACCEPT[k];
  if (small) item.map.ring = [R1((b[0] + b[2]) / 2), R1((b[1] + b[3]) / 2), R1(Math.max(b[2] - b[0], b[3] - b[1]) / 2 + 2.5)];
  return item;
}));

// Villes : point projeté, vérifié dans le bon pays sur le tracé non simplifié.
const cityPts = [...VILLES.flat().map(v => [v[0], v[1], v[2]]), ...LEURRES];
const errs = [];
const villeslvl = VILLES.map((list, t) => list.map(([nom, lon, lat, k, fait, acc]) => {
  const D = 0.15, around = [[0, 0], [D, 0], [-D, 0], [0, D], [0, -D], [D, D], [-D, -D], [D, -D], [-D, D]];
  if (!around.some(([a, b]) => d3.geoContains(full[byKey[k]], [lon + a, lat + b]))) errs.push(`${nom} hors de ${FR[k]}`);
  const [x, y] = proj([lon, lat]);
  const others = cityPts.filter(c => c[0] !== nom).map(c => { const p = proj([c[1], c[2]]); return [c[0], Math.hypot(p[0] - x, p[1] - y)]; })
    .sort((a, b) => a[1] - b[1]);
  const dec = []; for (const [n] of others) { if (!dec.includes(n)) dec.push(n); if (dec.length === 3) break; }
  const item = { kind: "quiz", q: "Quelle est cette ville ?", answer: nom, decoys: dec, fact: fait.includes(FR[k]) ? fait : `${FR[k]}. ${fait}`,
    map: { pin: [R1(x), R1(y)], kc: k, vb: frame(x, y, x, y, [90, 80, 75][t]) } };
  if (acc) item.accept = [...new Set(acc)];
  return item;
}));

const SRC = { url: "https://www.naturalearthdata.com/", label: "Natural Earth (domaine public)" };
const LV = [
  ["pays", "Les pays", "Un pays est surligné en or : trouve son nom.", "mapglobe", "#4fb38a",
    ["Les grands pays et l'Europe de l'Ouest.", "Europe centrale, Afrique, Moyen-Orient, Asie.", "Petits pays, Caucase, Asie centrale, Balkans."], payslvl],
  ["villes", "Les villes", "Une épingle marque une ville : trouve laquelle.", "pin", "#e46f4f",
    ["Capitales et métropoles connues de tous.", "Capitales européennes et grandes villes du monde.", "Capitales de l'Est, du Caucase, d'Asie et d'Afrique."], villeslvl]
];
let id = 0;
const levels = LV.flatMap(([key, title, gblurb, art, color, blurbs, tiers]) => tiers.map((tracks, t) => ({
  id: ++id, name: `${title} · ${["Facile", "Moyen", "Difficile"][t]}`, tier: t + 1, decadeKey: key, groupTitle: title,
  decade: `${tiers.reduce((n, x) => n + x.length, 0)} ${key}`, groupBlurb: gblurb, source: SRC, instrument: art, color,
  blurb: blurbs[t], tracks })));

if (errs.length) console.log("ATTENTION :", errs.join(" ; "));
const json = JSON.stringify(levels, null, 1);
fs.writeFileSync(OUT + "/carte-levels.json", json);
fs.writeFileSync(OUT + "/carte-monde.js",
  `/* Carte du monde : Natural Earth 1:50m (domaine public), via world-atlas 2 (licence ISC).\n   Projection Natural Earth, ${W} × ${H}. Clé = code ISO 3166-1 numérique. */\nwindow.WORLD = ${JSON.stringify({ W, H, c: world })};\n`);
// Version SVG autonome de la carte.
fs.writeFileSync(OUT + "/carte-monde.svg", `<?xml version="1.0" encoding="UTF-8"?>
<!-- Carte du monde. Données : Natural Earth 1:50m (domaine public), https://www.naturalearthdata.com/ -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<g fill="#d9d4c7" stroke="#ffffff" stroke-width="0.3">
${Object.entries(world).map(([k, c]) => `<path id="c${k}" data-name="${(FR[k] || simp[byKey[k]].properties.name).replace(/"/g, "")}" d="${c.d}"/>`).join("\n")}
</g>
</svg>
`);
console.log("niveaux", levels.length, "questions", levels.reduce((n, l) => n + l.tracks.length, 0), "monde", JSON.stringify(world).length);
