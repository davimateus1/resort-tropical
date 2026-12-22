"use strict";
/* Resort Tropical — constantes, gerador de terreno, catálogo de construções e melhorias */
/* ============================================================
   RESORT TROPICAL — Passo 1: motor isométrico, câmera, construção
   Jogo original. Toda a arte é desenhada em código.
   ============================================================ */
const N = 36;                      // mapa N x N tiles
const VISITA = new URLSearchParams(location.search).get("visita");   // visitando a ilha de um amigo: abre o save dele numa chave à parte, só para ver
const SAVE_KEY = VISITA ? "ilha-visita" : "ilha-paraiso-v1";
if (VISITA) document.body.classList.add("visita");
const P = (x, y) => [(x - y) * 32, (x + y) * 16];   // tile -> mundo (px)
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
const EDGE = "rgba(0,0,0,.18)";

/* ---------- terreno ---------- */
// 0 = água, 1 = areia, 2 = grama ; shallow[y][x] = água rasa
const ISLANDS = [
  { name: "Ilha Paraíso", rx: 16.5, ry: 15,  ph: 0, cost: 0,     lvl: 1,  river: { x: 22, a: 2.4, f: .32, by: 16 }, fixed: [{ t: "volcano", x: 12, y: 7 }] },
  { name: "Ilha Coral",   rx: 12, ry: 11, ph: 2, cost: 25000, lvl: 8,  fixed: [{ t: "rock", x: 16, y: 14 }] },
  { name: "Ilha Lagoa",   rx: 13.5, ry: 12.5, ph: 4, cost: 90000, lvl: 16, fixed: [{ t: "rock", x: 13, y: 15 }] },
  { name: "Ilha Aurora",  rx: 13, ry: 12, ph: 6, cost: 250000, lvl: 26, river: { x: 21, a: 2.2, f: .4, by: 17 }, fixed: [{ t: "rock", x: 11, y: 13 }] },
  { name: "Ilha Cristal", rx: 15.5, ry: 13.5, ph: 8, cost: 800000, lvl: 36, river: { x: 16, a: 2.8, f: .28, by: 19 }, fixed: [{ t: "rock", x: 23, y: 13 }] }
];
function makeTerrain(def) {
  const T = [], S = [], Z = [];
  for (let y = 0; y < N; y++) {
    T.push([]); S.push([]); Z.push([]);
    for (let x = 0; x < N; x++) {
      const dx = (x + .5 - N / 2) / def.rx, dy = (y + .5 - N / 2) / def.ry;
      const d = Math.hypot(dx, dy) + .06 * Math.sin(x * .9 + def.ph) + .05 * Math.cos(y * 1.3 + x * .4 + def.ph);
      T[y].push(d < 1 ? (d > .82 ? 1 : 2) : 0);
      S[y].push(d >= 1 && d < 1.16); Z[y].push(d < .5 ? 0 : d < .7 ? 1 : d < .86 ? 2 : 3);
    }
  }
  if (def.river) {                                  // rio sinuoso de 2 tiles de largura, com uma ponte
    const R = def.river, xr = y => Math.round(R.x + R.a * Math.sin((y === R.by + 1 ? R.by : y) * R.f));
    for (let y = 0; y < N; y++) for (let x = xr(y); x < xr(y) + 2; x++) if (T[y][x] > 0) T[y][x] = (y === R.by || y === R.by + 1) ? 4 : 3;
  }
  return { terrain: T, shallow: S, zone: Z };
}
const ISL_T = ISLANDS.map(makeTerrain);            // terreno de cada ilha (calculado uma vez)
let terrain, shallow, zone;
({ terrain, shallow, zone } = ISL_T[0]);
const isLand = (x, y) => x >= 0 && y >= 0 && x < N && y < N && terrain[y][x] > 0 && terrain[y][x] < 3;

/* ---------- helpers de desenho ---------- */
function quad(c, pts, fill, stroke) {
  c.beginPath();
  pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  c.closePath();
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
}
const up = (p, z) => [p[0], p[1] - z];

function line(c, a, b, col, w) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function disc(c, p, r, col) { c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fillStyle = col; c.fill(); }

/* ---------- catálogo de construções ---------- */
const DEFS = {
  palm: { name: "Palmeira", w: 1, h: 1, cost: 50, xp: 3, hgt: 70},
  umbrella: { name: "Guarda-sol", w: 1, h: 1, cost: 80, xp: 4, hgt: 50},
  fruit: { name: "Barraca de frutas", w: 1, h: 1, cost: 150, xp: 8, hgt: 50},
  hut: { name: "Cabana", w: 2, h: 2, cost: 300, xp: 15, hgt: 70},
  bar: { name: "Bar da praia", w: 2, h: 2, cost: 500, xp: 25, hgt: 70},
  pool: { name: "Piscina", w: 4, h: 4, cost: 800, xp: 40, hgt: 27},
  hotel: { name: "Hotel", w: 5, h: 5, cost: 2500, xp: 120, hgt: 233},
  garden: { name: "Jardim", w: 2, h: 2, cost: 200, xp: 10, hgt: 40},
  fountain: { name: "Fonte dourada", w: 2, h: 2, cost: 0, costGold: 5, xp: 60, hgt: 70},
  dock: { name: "Cais", w: 2, h: 2, cost: 200, xp: 5, hgt: 42},
  heli: { name: "Heliponto", w: 4, h: 4, cost: 1200, xp: 30, hgt: 53},
  rock: { name: "Rochedo", w: 3, h: 3, hgt: 50, fixed: true},
  volcano: { name: "Vulcão", w: 7, h: 7, hgt: 262, fixed: true}
};
Object.assign(DEFS, {
  restaurant: { name: "Restaurante", w: 3, h: 3, cost: 1800, xp: 25, hgt: 105, lvl: 4, costRes: { coco: 8 }, prod: { every: 270, shells: 260 }, fee: 55 },
  spa: { name: "Spa Tropical", w: 4, h: 4, cost: 6500, xp: 60, hgt: 93, lvl: 12, costRes: { hibisco: 15, manga: 10 }, prod: { every: 420, shells: 700 }, fee: 110 },
  lighthouse: { name: "Farol", w: 3, h: 3, cost: 12000, xp: 90, hgt: 195, lvl: 16, costRes: { manga: 20 }, prod: { every: 600, shells: 1200 } },
  bench: { name: "Banco", w: 1, h: 1, cost: 120, xp: 2, hgt: 20, lvl: 2, charm: 1 },
  lantern: { name: "Lampião", w: 1, h: 1, cost: 200, xp: 2, hgt: 46, lvl: 3, charm: 2 },
  flowerbed: { name: "Canteiro", w: 1, h: 1, cost: 250, xp: 3, hgt: 14, lvl: 4, charm: 2 },
  statue: { name: "Estátua do Sol", w: 1, h: 1, cost: 1500, xp: 15, hgt: 40, lvl: 11, charm: 6 },
  pathstone: { name: "Calçada de pedra", w: 1, h: 1, cost: 15, xp: 0, hgt: 2, lvl: 1, charm: .2, path: true, ground: true },
  pathwood: { name: "Deque de madeira", w: 1, h: 1, cost: 25, xp: 0, hgt: 3, lvl: 2, charm: .25, path: true, ground: true },
  pathshell: { name: "Caminho de conchas", w: 1, h: 1, cost: 40, xp: 0, hgt: 2, lvl: 3, charm: .3, path: true, ground: true },
  pathtile: { name: "Piso mosaico", w: 1, h: 1, cost: 60, xp: 0, hgt: 2, lvl: 5, charm: .4, path: true, ground: true },
  tiki: { name: "Tocha tiki", w: 1, h: 1, cost: 180, xp: 2, hgt: 56, lvl: 2, charm: 1.5 },
  flamingo: { name: "Flamingos", w: 1, h: 1, cost: 300, xp: 3, hgt: 58, lvl: 3, charm: 2 },
  surfboards: { name: "Pranchas de surfe", w: 1, h: 1, cost: 350, xp: 3, hgt: 50, lvl: 4, charm: 2 },
  bonfire: { name: "Fogueira de praia", w: 1, h: 1, cost: 400, xp: 4, hgt: 34, lvl: 4, charm: 2.5 },
  hammock: { name: "Rede entre palmeiras", w: 1, h: 1, cost: 500, xp: 5, hgt: 52, lvl: 5, charm: 3 },
  shellsculpt: { name: "Concha gigante", w: 1, h: 1, cost: 700, xp: 6, hgt: 48, lvl: 5, charm: 3 },
  totem: { name: "Totem tropical", w: 1, h: 1, cost: 900, xp: 8, hgt: 78, lvl: 6, charm: 4 },
  archway: { name: "Arco de flores", w: 1, h: 1, cost: 1000, xp: 8, hgt: 58, lvl: 8, charm: 4, path: true },
  dolphin: { name: "Golfinho de pedra", w: 1, h: 1, cost: 1200, xp: 10, hgt: 62, lvl: 9, charm: 5 },
  // lazer de nível alto (13 a 50): cada um com 3 visuais de melhoria
  stage:       { name: "Palco", w: 3, h: 3, cost: 8000, xp: 70, hgt: 100, lvl: 13, costRes: { coco: 15, hibisco: 10 }, prod: { every: 480, shells: 900 }, fee: 90 },
  icecream:    { name: "Sorveteria", w: 2, h: 2, cost: 9500, xp: 70, hgt: 90, lvl: 15, costRes: { manga: 15 }, prod: { every: 420, shells: 950 }, fee: 60 },
  kayak:       { name: "Aluguel de caiaques", w: 3, h: 3, cost: 12000, xp: 80, hgt: 60, lvl: 18, costRes: { coco: 20 }, prod: { every: 480, shells: 1200 }, fee: 80 },
  volley:      { name: "Quadra de vôlei", w: 3, h: 3, cost: 15000, xp: 90, hgt: 90, lvl: 21, costRes: { coco: 15, manga: 15 }, prod: { every: 540, shells: 1400 }, fee: 90 },
  marina:      { name: "Marina", w: 4, h: 4, cost: 25000, xp: 120, hgt: 120, lvl: 25, costRes: { coco: 30, manga: 20 }, prod: { every: 600, shells: 2400 } },
  waterpark:   { name: "Parque aquático", w: 4, h: 4, cost: 40000, xp: 150, hgt: 140, lvl: 30, costRes: { hibisco: 30, coco: 30 }, prod: { every: 600, shells: 3200 }, fee: 150 },
  eventhall:   { name: "Salão de festas", w: 3, h: 3, cost: 55000, xp: 170, hgt: 110, lvl: 35, costRes: { hibisco: 40, manga: 30 }, prod: { every: 660, shells: 4000 }, fee: 170 },
  casino:      { name: "Cassino", w: 3, h: 3, cost: 80000, xp: 200, hgt: 120, lvl: 40, costRes: { manga: 40, coco: 40 }, prod: { every: 720, shells: 5500 }, fee: 220 },
  observatory: { name: "Observatório", w: 2, h: 2, cost: 110000, xp: 230, hgt: 120, lvl: 45, costRes: { hibisco: 50 }, prod: { every: 720, shells: 6000 }, fee: 200 },
  bungalow:    { name: "Bangalôs sobre a água", w: 3, h: 3, cost: 150000, xp: 260, hgt: 80, lvl: 50, costRes: { coco: 50, manga: 50, hibisco: 50 }, prod: { every: 780, shells: 8000 }, fee: 260 },
  cruise:      { name: "Terminal de cruzeiros", w: 4, h: 4, cost: 220000, xp: 300, hgt: 150, lvl: 55, costRes: { coco: 60, manga: 60, hibisco: 40 }, prod: { every: 840, shells: 10000 } },
  cablecar:    { name: "Teleférico", w: 3, h: 3, cost: 300000, xp: 340, hgt: 160, lvl: 58, costRes: { coco: 50, manga: 70, hibisco: 70 }, prod: { every: 840, shells: 11000 }, fee: 320 }
});
// prédios de temporada: só aparecem na loja durante a festa; quando ela acaba vão para o Estoque e voltam no ano seguinte
Object.assign(DEFS, {
  xmastree: { name: "Árvore de Natal gigante", w: 2, h: 2, cost: 2500, xp: 25, hgt: 150, lvl: 3, charm: 8, season: "natal" },
  santahut: { name: "Casa do Papai Noel", w: 3, h: 3, cost: 6000, xp: 60, hgt: 112, lvl: 6, prod: { every: 300, shells: 600 }, fee: 60, season: "natal" },
  mastro:   { name: "Mastro de São João", w: 1, h: 1, cost: 1500, xp: 15, hgt: 104, lvl: 3, charm: 6, season: "junina" },
  arraia:   { name: "Barracas do Arraiá", w: 3, h: 3, cost: 6000, xp: 60, hgt: 80, lvl: 6, prod: { every: 300, shells: 600 }, fee: 60, season: "junina" },
  carnmask: { name: "Máscara gigante", w: 1, h: 1, cost: 1500, xp: 15, hgt: 92, lvl: 3, charm: 6, season: "carnaval" },
  trio:     { name: "Trio elétrico", w: 3, h: 3, cost: 6000, xp: 60, hgt: 128, lvl: 6, prod: { every: 300, shells: 600 }, fee: 60, season: "carnaval" },
  coelho:   { name: "Coelho da Páscoa", w: 1, h: 1, cost: 1500, xp: 15, hgt: 84, lvl: 3, charm: 6, season: "pascoa" },
  chocolateria: { name: "Chocolateria da Páscoa", w: 3, h: 3, cost: 6000, xp: 60, hgt: 118, lvl: 6, prod: { every: 300, shells: 600 }, fee: 60, season: "pascoa" },
  abobora:  { name: "Abóbora gigante", w: 1, h: 1, cost: 1500, xp: 15, hgt: 60, lvl: 3, charm: 6, season: "halloween" },
  assombrada: { name: "Casa Assombrada", w: 3, h: 3, cost: 6000, xp: 60, hgt: 158, lvl: 6, prod: { every: 300, shells: 600 }, fee: 60, season: "halloween" }
});
const SEASONAL = ["xmastree", "santahut", "mastro", "arraia", "carnmask", "trio", "coelho", "chocolateria", "abobora", "assombrada"], SEASON_N = { natal: "no Natal", junina: "na Festa Junina", carnaval: "no Carnaval", pascoa: "na Páscoa", halloween: "no Halloween" };
const seasonId = () => { const s = typeof G2 !== "undefined" && G2.season && G2.season(); return s ? s.id : null; };
const offSeason = t => DEFS[t].season && DEFS[t].season !== seasonId();
function seasonPack() {                                            // a festa acabou: prédios de temporada voltam para o Estoque
  const sid = seasonId(), out = new Set();
  state.islands.forEach(isl => { for (let k = isl.buildings.length - 1; k >= 0; k--) { const b = isl.buildings[k], sn = DEFS[b.t] && DEFS[b.t].season; if (sn && sn !== sid) { isl.buildings.splice(k, 1); state.inv[b.t] = (state.inv[b.t] || 0) + 1; out.add(DEFS[b.t].name); if (selected === b) selected = null; } } });
  if (!out.size) return;
  const many = out.size > 1; rebuildOcc(); saveGame(); refreshUI();
  G2.banner("A festa acabou! " + [...out].join(", ") + (many ? " foram guardados" : " foi guardado") + " no Estoque e volta" + (many ? "m" : "") + " na próxima temporada.");
}
const LEISURE = ["stage", "icecream", "kayak", "volley", "marina", "waterpark", "eventhall", "casino", "observatory", "bungalow", "cruise", "cablecar"];
const SHOP_ORDER = ["dock", "palm", "umbrella", "bench", "hut", "lantern", "fruit", "garden", "flowerbed", "restaurant", "bar", "pool", "fountain", "statue", "heli", "spa", "hotel", "lighthouse", "pathstone", "pathwood", "pathshell", "pathtile", "tiki", "flamingo", "surfboards", "bonfire", "hammock", "shellsculpt", "totem", "archway", "dolphin", ...LEISURE, ...SEASONAL];
// recursos secundários
const RES = { coco: { icon: "🥥", name: "Coco" }, manga: { icon: "🥭", name: "Manga" }, hibisco: { icon: "🌺", name: "Hibisco" } };
const ico = n => `<img class="ico" src="${Sprites.iconURL(n)}">`;
// nível mínimo, custo extra e produção (a cada `every` segundos nasce uma arca)
const META = {
  palm:     { lvl: 1, prod: { every: 90,  shells: 0,    res: { coco: 1 } } },
  umbrella: { lvl: 1, prod: { every: 60,  shells: 10 } },
  hut:      { lvl: 2, prod: { every: 150, shells: 80 } },
  fruit:    { lvl: 3, prod: { every: 120, shells: 45,   res: { manga: 1 } } },
  garden:   { lvl: 3, costRes: { coco: 4 }, prod: { every: 150, shells: 30, res: { hibisco: 1 } } },
  bar:      { lvl: 5, costRes: { manga: 6 }, prod: { every: 240, shells: 190 } },
  pool:     { lvl: 6, costRes: { hibisco: 8 }, prod: { every: 300, shells: 360 } },
  fountain: { lvl: 8, prod: { every: 300, shells: 700 } },
  hotel:    { lvl: 10, costRes: { coco: 25, manga: 20, hibisco: 20 }, prod: { every: 480, shells: 1500 } }
};
for (const k in META) Object.assign(DEFS[k], META[k]);
const UNLOCK = {                                                    // nível do jogador que libera cada construção
  palm: 1, umbrella: 1, dock: 1, pathstone: 1,  hut: 2, bench: 2, pathwood: 2,  fruit: 3, garden: 3, tiki: 3,  lantern: 4, flamingo: 4, pathshell: 4,
  bar: 5, flowerbed: 5, surfboards: 5,  restaurant: 6, bonfire: 6,  pool: 7, hammock: 7, pathtile: 7,  shellsculpt: 8,  icecream: 9, totem: 9,
  hotel: 10, archway: 10,  heli: 11, dolphin: 11,  fountain: 12, statue: 12,  spa: 14,                       // Ilha Coral (8)
  stage: 16, lighthouse: 18, kayak: 20, volley: 23,                                                            // Ilha Lagoa (16)
  marina: 28, waterpark: 32,                                                                                   // Ilha Aurora (26)
  eventhall: 38, casino: 42, observatory: 47, bungalow: 52, cruise: 55, cablecar: 58                                                    // Ilha Cristal (36)
};
for (const k in UNLOCK) DEFS[k].lvl = UNLOCK[k];
const PRICE = { palm: 80, umbrella: 150, fruit: 300, hut: 600, garden: 500, bar: 1200, pool: 2400, heli: 5000, hotel: 9000, dock: 300 };
const XPV = { palm: 2, umbrella: 3, fruit: 5, hut: 10, garden: 7, bar: 18, pool: 30, fountain: 40, dock: 3, heli: 20, hotel: 80 };
for (const k in PRICE) DEFS[k].cost = PRICE[k];
for (const k in XPV) DEFS[k].xp = XPV[k];
DEFS.fountain.costGold = 12;
// quanto um turista paga ao usar a atração (multiplicado pela felicidade e pelo nível)
const FEE = { umbrella: 4, fruit: 8, garden: 6, hut: 18, bar: 20, pool: 30, fountain: 40, hotel: 75 };
for (const k in FEE) DEFS[k].fee = FEE[k];

/* ---------- melhorias (níveis 1 a 3): o prédio muda de visual a cada nível ---------- */
const lvOf = b => Math.min(b.lv || 1, Sprites.MAXLV[b.t]);
const LVM = { shells: [1, 1.8, 3.2, 5.5, 9], every: [1, .85, .7, .6, .5], fee: [1, 1.6, 2.5, 3.8, 5.5], res: [1, 2, 3, 4, 5] };
const UPRES = { palm: "manga", umbrella: "hibisco", fruit: "coco", hut: "manga", garden: "manga", bar: "hibisco", pool: "coco", fountain: "hibisco", dock: "coco", heli: "manga", hotel: "hibisco", restaurant: "coco", spa: "hibisco", lighthouse: "manga", stage: "hibisco", icecream: "manga", kayak: "coco", volley: "coco", marina: "coco", waterpark: "hibisco", eventhall: "hibisco", casino: "manga", observatory: "hibisco", bungalow: "coco", cruise: "coco", cablecar: "manga" };
const UPALT = { coco: "manga", manga: "hibisco", hibisco: "coco" };
function prodOf(b) {
  const p = DEFS[b.t].prod; if (!p) return null; const l = lvOf(b) - 1;
  const rm = state.cur === 0 ? 1.5 : 1, res = p.res ? Object.fromEntries(Object.entries(p.res).map(([k, v]) => [k, rm === 1 ? v * LVM.res[l] : Math.max(1, Math.round(v * LVM.res[l] * rm))])) : undefined;
  return { every: everyOf(b), shells: Math.round(p.shells * LVM.shells[l] * G2.income()), res };
}
const everyOf = b => Math.round(DEFS[b.t].prod.every * LVM.every[lvOf(b) - 1] * G2.speed());   // barato: sem calcular renda (roda por quadro)
const feeOf = b => DEFS[b.t].fee * LVM.fee[lvOf(b) - 1] * G2.income();
function upInfo(b) {                                            // custo para o próximo nível (ou null)
  const lv = lvOf(b), d = DEFS[b.t]; if (lv >= Sprites.MAXLV[b.t]) return null;
  const base = d.cost || (d.costGold ? 6000 : 0), k = UPRES[b.t], res = {};
  res[k] = [4, 10, 18, 30][lv - 1]; if (lv >= 2) res[UPALT[k]] = [0, 5, 10, 18][lv - 1]; if (lv >= 4) res[UPALT[UPALT[k]]] = 8;
  const secs = [90, 300, 600, 1500][lv - 1] * (b.t === "hotel" ? 2 : 1) * G2.build();
  return { cost: Math.round(base * [1.2, 2.6, 5.5, 12][lv - 1] / 10) * 10, costRes: res, need: Math.min(60, d.lvl + [2, 5, 8, 12][lv - 1]), ms: secs * 1000, to: lv + 1 };
}
function startUpgrade(b) {
  const u = upInfo(b); if (!u || b.upEnd) return;
  if (state.lvl < u.need) { toast("Precisa do nível " + u.need + " para melhorar"); return; }
  if (!canAfford(u)) { toast("Recursos insuficientes"); return; }
  spend(u); b.sp = (b.sp || 0) + u.cost; b.upTo = u.to; b.upStart = now(); b.upEnd = now() + u.ms;
  const d = DEFS[b.t], [ax, ay] = P(b.x + d.w / 2, b.y + d.h / 2);
  Sprites.fx.burst(ax, ay, "dust", 16); Audio_.sfx("hammer"); toast("Obras iniciadas! " + d.name + " → nível " + u.to, "#2b8f3a");
  saveGame(); refreshUI();
}
function finishUpgrades() {
  for (const isl of state.islands) for (const b of isl.buildings) {
    if (!b.upEnd || now() < b.upEnd) continue;
    b.lv = b.upTo; delete b.upEnd; delete b.upTo; delete b.upStart; b.t0 = now();
    if (isl.buildings === state.buildings) {
      const d = DEFS[b.t], [ax, ay] = P(b.x + d.w / 2, b.y + d.h / 2);
      Sprites.pop(b); Audio_.sfx("upgrade"); Sprites.fx.burst(ax, ay - 30, "star", 26); Sprites.fx.burst(ax, ay, "dust", 14);
      toast(d.name + " agora é nível " + b.lv + "!", "#2b8f3a");
    }
    addXp(DEFS[b.t].xp * 2 * (b.lv - 1)); saveGame(); refreshUI();
  }
}
