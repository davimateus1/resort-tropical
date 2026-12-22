"use strict";
/* Resort Tropical — estado do jogo, save local, ocupação do mapa, canvas e câmera */
/* ---------- estado do jogo ---------- */
let state = {
  shells: 800, gold: 2, v: 3, nb: {}, rs: {}, ach: {}, story: { ch: 0, ph: 0 }, prestige: 0, festEnd: 0, links: {}, staff: {}, res: { coco: 0, manga: 0, hibisco: 0 }, lvl: 1, xp: 0,
  buildings: [],                 // referência à ilha atual (não é salva; vem de islands[cur])
  islands: [], cur: 0, inv: {}, claimed: {}, shipT: 0,
  stats: { chests: 0, served: 0, appeased: 0, earned: 0, maxT: 0 }
};
let fixed = [];
const xpNeed = l => Math.round(80 * Math.pow(l, 1.5));
const starter = () => [{ t: "palm", x: 15, y: 21, t0: 0 }, { t: "palm", x: 19, y: 20, t0: 0 }, { t: "palm", x: 18, y: 24, t0: 0 }, { t: "umbrella", x: 16, y: 18, t0: 0 }];

function migrate3(shift) {                                 // ilha maior + construções maiores: realoca o que não couber
  state.inv = state.inv || {};
  if (shift) state.islands.forEach(isl => isl.buildings.forEach(b => { b.x += 2; b.y += 2; }));
  state.islands.forEach((isl, i) => {
    const def = ISLANDS[i]; if (!def) return;
    const T = makeTerrain(def).terrain, g = Array.from({ length: N }, () => Array(N).fill(false));
    const fits = (b, mark) => {
      const d = DEFS[b.t];
      for (let j = 0; j < d.h; j++) for (let k = 0; k < d.w; k++) { const x = b.x + k, y = b.y + j; if (x < 0 || y < 0 || x >= N || y >= N || T[y][x] < 1 || T[y][x] > 2 || g[y][x]) return false; }
      if (mark) for (let j = 0; j < d.h; j++) for (let k = 0; k < d.w; k++) g[b.y + j][b.x + k] = true;
      return true;
    };
    def.fixed.forEach(f => { const d = DEFS[f.t]; for (let j = 0; j < d.h; j++) for (let k = 0; k < d.w; k++) if (f.y + j < N && f.x + k < N) g[f.y + j][f.x + k] = true; });
    isl.buildings = isl.buildings.filter(b => { if (fits(b, true)) return true; state.inv[b.t] = (state.inv[b.t] || 0) + 1; return false; });
  });
}
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && (Array.isArray(s.buildings) || Array.isArray(s.islands))) {
      state = Object.assign(state, s);                       // migra saves antigos
      state.stats = Object.assign({ chests: 0, served: 0, appeased: 0, earned: 0, maxT: 0 }, s.stats);
      state.links = Object.assign({}, s.links); state.nb = Object.assign({}, s.nb); state.inv = Object.assign({}, s.inv); state.claimed = Object.assign({}, s.claimed);
      state.islands = Array.isArray(s.islands) && s.islands.length ? s.islands : [{ buildings: s.buildings }];
      state.islands.forEach(isl => {
        isl.buildings = (isl.buildings || []).filter(b => DEFS[b.t]);
        isl.buildings.forEach(b => { if (typeof b.t0 !== "number") b.t0 = 0; });
      });
      if (!s.v) state.islands.forEach(isl => isl.buildings.forEach(b => { b.x += 3; b.y += 3; }));   // mapa ficou maior
      state.islands.forEach(isl => { if (isl.exp === undefined) isl.exp = 3; });
      if ((s.v || 0) < 3) migrate3(true);
      state.v = 3;
      state.cur = Math.min(state.cur || 0, state.islands.length - 1);
      state.res = Object.assign({ coco: 0, manga: 0, hibisco: 0 }, s.res);
      return;
    }
  } catch (e) {}
  // t0 = 0: as primeiras arcas já nascem prontas
  state.islands = [{ buildings: starter(), exp: 0 }];
  state.cur = 0;
}
const saveGame = () => { if (window.__importing) return; state.seen = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(Object.assign({}, state, { buildings: undefined }))); } catch (e) {} };

let occ = [];
function rebuildOcc(skip) {
  occ = Array.from({ length: N }, () => Array(N).fill(null));
  for (const b of fixed.concat(state.buildings)) {
    if (b === skip) continue;
    const d = DEFS[b.t];
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) occ[b.y + j][b.x + i] = b;
  }
}
function canPlace(t, x, y, force) {
  const d = DEFS[t];
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) {
    const tx = x + i, ty = y + j;
    if (!isLand(tx, ty) || occ[ty][tx]) return false;
    if (!(force && t === "dock") && zone[ty][tx] > (state.islands[state.cur].exp || 0)) return false;
  }
  if (t === "dock" && !force && dockSide(x, y) === null) return false;   // cais com a ponta (lado leste ou sul) na água
  return true;
}
function isWater(tx, ty) { return !isLand(tx, ty) && !(tx >= 0 && ty >= 0 && tx < N && ty < N && terrain[ty][tx] === 4); }
function dockSide(x, y) {                                   // o desenho do cais tem água num lado só: false = leste (normal), true = sul (espelhado), null = nenhum
  const e = isWater(x + 2, y) + isWater(x + 2, y + 1), s = isWater(x, y + 2) + isWater(x + 1, y + 2);
  return e || s ? s > e : null;
}
function faceWater(b) { if (b.t !== "dock") return; const f = dockSide(b.x, b.y); if (f !== null) b.flip = f || undefined; }
function addXp(n) {
  state.xp += Math.round(n * G2.xpM());
  while (state.lvl < 60 && state.xp >= xpNeed(state.lvl)) { state.xp -= xpNeed(state.lvl); state.lvl++; state.gold += 2; Sprites.fx.burst(cam.x, cam.y, "star", 40); Audio_.sfx("level");
    if (state.lvl % 10 === 0) { const g = state.lvl / 2, sh = state.lvl * 1500; state.gold += g; gain(sh); for (const k in state.res) state.res[k] += state.lvl / 2; toast("Nível " + state.lvl + "! Prêmio especial: +" + (g + 2) + " douradas, " + sh + " conchas e frutas", "#b07a00"); }
    else toast("Nível " + state.lvl + "! +2 conchas douradas", "#2b8f3a");
    const nw = Object.keys(DEFS).filter(t => DEFS[t].lvl === state.lvl && !DEFS[t].fixed).map(t => DEFS[t].name);   // avisa o que acabou de liberar
    if (nw.length && G2.banner) setTimeout(() => G2.banner("Novo na loja: " + nw.join(", ") + "!"), 1800); }
}

/* ---------- canvas, câmera ---------- */
const cv = document.getElementById("c"), ctx = cv.getContext("2d");
let W = 0, H = 0, dpr = 1, devDpr = 1, ECO = false;
// pixel art: a tela é desenhada com 1 pixel do canvas por pixel do mundo e ampliada sem suavizar (?nopixel desliga)
const PIXR = !/nopixel/.test(location.search);
function pixelRes() {
  if (!PIXR) return;
  const want = Math.min(devDpr, 1 / cam.z), bw = Math.ceil(W * want);
  if (bw !== cv.width) { dpr = want; cv.width = bw; cv.height = Math.ceil(H * want); }
  ctx.imageSmoothingEnabled = false;
}
const LOWZ = () => cam.z < .62;                                      // zoom baixo: desenha com menos detalhe
const CAMY = N * 16 - 12;
const cam = { x: 0, y: CAMY, z: 1 };
function resize() {
  ECO = localStorage.getItem("ilha-q") === "eco"; dpr = devDpr = Math.min(window.devicePixelRatio || 1, ECO ? 1 : 2); W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  if (PIXR) { cv.width = 0; pixelRes(); }
}
addEventListener("resize", resize); resize();
const toWorld = (sx, sy) => [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y];
const toScreen = (wx, wy) => [(wx - cam.x) * cam.z + W / 2, (wy - cam.y) * cam.z + H / 2];
function toTile(wx, wy) { const a = wx / 32, b = wy / 16; return [Math.floor((a + b) / 2), Math.floor((b - a) / 2)]; }
function clampCam() { cam.x = Math.max(-3400, Math.min(3400, cam.x)); cam.y = Math.max(-1800, Math.min(3200, cam.y)); }
function zoomAt(f, sx, sy) {
  const [wx, wy] = toWorld(sx, sy);
  cam.z = Math.max(.25, Math.min(2.4, cam.z * f));
  cam.x = wx - (sx - W / 2) / cam.z; cam.y = wy - (sy - H / 2) / cam.z; clampCam();
}

/* ---------- ferramenta atual ---------- */
let tool = null;        // { t, moving: building|null, ox, oy }
let selected = null;
let mouse = { x: 0, y: 0 };

function startPlacing(t, moving, fromInv) {
  tool = { t, flip: !!(moving && moving.flip), moving: moving || null, fromInv: !!fromInv, ox: moving ? moving.x : 0, oy: moving ? moving.y : 0 };
  selected = null; rebuildOcc(moving); cv.classList.add("building"); closeShop(); refreshUI();
}
function cancelTool() {
  if (!tool) return;
  tool = null; pendingTouch = false; document.getElementById("tconf").classList.remove("on"); cv.classList.remove("building"); rebuildOcc(); refreshUI();
}
function ghostPos() {
  const [wx, wy] = toWorld(mouse.x, mouse.y), [tx, ty] = toTile(wx, wy), d = DEFS[tool.t];
  return [tx - Math.floor(d.w / 2), ty - Math.floor(d.h / 2)];
}
