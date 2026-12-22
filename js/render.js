"use strict";
/* Resort Tropical — desenho da tela: arquipélago, rotas, ilha, dia e noite, modo foto */
/* ---------- renderização ---------- */
function diamond(c, x, y, w, h, fill, stroke) {
  quad(c, [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)], fill, stroke);
}
const waves = Array.from({ length: 90 }, (_, i) => ({ x: (Math.sin(i * 12.9898) * 43758 % 1) * 1800 - 900, y: (Math.sin(i * 78.233) * 12345 % 1) * 1000, p: i }));

/* ---------- arquipélago: várias ilhas no mesmo mar ---------- */
const GAP = 44;
[[0, 0], [GAP, 0], [0, GAP], [GAP, GAP], [0, -GAP]].forEach((p, i) => { ISLANDS[i].pos = p; });
const LINKS = [[0, 1], [0, 2], [1, 3], [2, 3], [0, 4]];          // quais ilhas podem ser ligadas
const TRANS = {
  boat:   { n: "Barco",       ic: "boat", cost: 5000,  bonus: .05, every: 28, tour: 2, d: "Traz 2 turistas a cada viagem" },
  bridge: { n: "Ponte",       ic: "bridge", cost: 30000, bonus: .10, every: 20, tour: 1, d: "Fluxo constante de visitantes" },
  heli:   { n: "Helicóptero", ic: "helic", cost: 15000, bonus: .07, every: 44, tour: 1, d: "Traz um turista VIP" },
  cable:  { n: "Teleférico",  ic: "cable", cost: 90000, bonus: .12, every: 30, tour: 3, lvl: 58, d: "Cabines aéreas trazem 3 turistas" }
};
const NEED_EXP = [0, 2, 2, 3, 3];                                  // expansões da ilha anterior exigidas para comprar a próxima
const linkKey = (a, b) => a + "-" + b;
const linkHas = (a, b, k) => !!(state.links && state.links[linkKey(a, b)] && state.links[linkKey(a, b)][k]);
const owned = i => i < state.islands.length;
const linkCost = (b, k) => Math.round(TRANS[k].cost * (1 + b * .8) / 100) * 100;
function linkBonus() {                                             // bônus de renda do "império"
  let sum = 0;
  for (const [a, b] of LINKS) if (owned(a) && owned(b)) for (const k in TRANS) if (linkHas(a, b, k)) sum += TRANS[k].bonus;
  return Math.min(.8, sum) + Math.max(0, state.islands.length - 1) * .03;
}
function buyLink(a, b, k) {
  const c = linkCost(b, k); if (state.shells < c || linkHas(a, b, k) || state.lvl < (TRANS[k].lvl || 1)) { toast("Recursos insuficientes"); return; }
  state.shells -= c; (state.links[linkKey(a, b)] = state.links[linkKey(a, b)] || {})[k] = 1;
  Audio_.sfx("upgrade"); toast(TRANS[k].n + " ligando " + ISLANDS[a].name + " e " + ISLANDS[b].name + "!", "#2b8f3a"); saveGame(); refreshUI(); renderMap();
}


/* ---------- especialidades das ilhas (valem enquanto você está nela) ---------- */
const SPEC = [
  { n: "Vulcão fértil",   d: "+50% de recursos nas arcas",            ico: "coco" },
  { n: "Recife de pérolas", d: "+25% de gorjeta dos turistas",         ico: "shell" },
  { n: "Águas calmas",    d: "+2 turistas e chegam mais felizes",      ico: "smile" },
  { n: "Brisa dourada",   d: "Obras e melhorias 25% mais rápidas",     ico: "hammer" },
  { n: "Cristais mágicos", d: "+30% de XP e chance de concha dourada", ico: "sparkle" }
];
function updateSpec(announce) {
  const sp = SPEC[state.cur], el = $("spec"); if (!sp) return;
  el.innerHTML = `<img class="ico" src="${Sprites.iconURL(sp.ico)}"><span>${sp.n}: ${sp.d}</span>`;
  if (announce) toast("Especialidade: " + sp.n + " — " + sp.d, "#1d8a98");
}

const arch = { x: 0, y: 0, init: false, tween: false };
const archTarget = () => ISLANDS[state.cur].pos;
const travelling = () => Math.hypot(arch.x - archTarget()[0], arch.y - archTarget()[1]) > .08;
const offOf = i => P(ISLANDS[i].pos[0] - arch.x, ISLANDS[i].pos[1] - arch.y);
const gP = (gx, gy) => P(gx - arch.x, gy - arch.y);                // tile global -> mundo

const bakes = [];
function groundBake(i) {                                           // ilhas vizinhas: terreno pré-renderizado
  const mine0 = owned(i);
  if (bakes[i] && bakes[i].mine === mine0) return bakes[i];
  const sc = .7, HX = 32 * N + 160, HY = 130, cv = document.createElement("canvas");
  cv.width = Math.ceil(HX * 2 * sc); cv.height = Math.ceil((32 * N + HY * 2 + 60) * sc);
  const c = cv.getContext("2d"); c.scale(sc, sc); c.translate(HX, HY);
  if (!mine0) c.globalAlpha = .55;
  Sprites.drawGround(c, ISL_T[i].terrain, ISL_T[i].shallow, 0);
  c.globalAlpha = 1;
  if (!mine0) {                                                      // névoa sobre a ilha à venda (fixada no cache)
    const [cx, cy] = P(N / 2, N / 2), g = c.createRadialGradient(cx, cy, 30, cx, cy, N * 20);
    g.addColorStop(0, "rgba(230,248,255,.55)"); g.addColorStop(1, "rgba(230,248,255,0)"); c.fillStyle = g; c.fillRect(cx - N * 20, cy - N * 20, N * 40, N * 40);
  }
  return bakes[i] = { cv, HX, HY, sc, mine: mine0 };
}
function onScreenIsland(i) {
  const [ox, oy] = offOf(i), [sx, sy] = toScreen(ox, oy + N * 16);
  return Math.abs(sx - W / 2) < W / 2 + N * 34 * cam.z && Math.abs(sy - H / 2) < H / 2 + N * 20 * cam.z;
}
function groundOther(i, time) {
  if (!onScreenIsland(i)) return;
  const k = groundBake(i), mine = owned(i);
  ctx.save();
  const [ox, oy] = offOf(i), vx0 = cam.x - W / 2 / cam.z - ox + 4, vx1 = cam.x + W / 2 / cam.z - ox - 4,
        vy0 = cam.y - H / 2 / cam.z - oy + 4, vy1 = cam.y + H / 2 / cam.z - oy - 4;        // só a parte visível
  let sx0 = Math.max(0, (vx0 + k.HX) * k.sc | 0), sy0 = Math.max(0, (vy0 + k.HY) * k.sc | 0);
  let sx1 = Math.min(k.cv.width, Math.ceil((vx1 + k.HX) * k.sc)), sy1 = Math.min(k.cv.height, Math.ceil((vy1 + k.HY) * k.sc));
  ctx.imageSmoothingEnabled = !PIXR && cam.z > .6;
  if (sx1 > sx0 && sy1 > sy0) ctx.drawImage(k.cv, sx0, sy0, sx1 - sx0, sy1 - sy0, sx0 / k.sc - k.HX, sy0 / k.sc - k.HY, (sx1 - sx0) / k.sc, (sy1 - sy0) / k.sc);
  ctx.restore();
  if (mine) for (const b of state.islands[i].buildings) if (DEFS[b.t].ground) Sprites.drawBuilding(ctx, b, time);
}
function entitiesOther(i, time) {
  if (!onScreenIsland(i)) return;
  const list = ISLANDS[i].fixed.concat(owned(i) ? state.islands[i].buildings : []), ents = [];
  for (const b of list) { const d = DEFS[b.t]; if (d.ground) continue; ents.push({ k: b.x + b.y + (d.w + d.h) / 2, b }); }
  ents.push(...linkEnts(i, time)); ents.sort((p, q) => p.k - q.k);
  for (const e of ents) { if (e.f) { e.f(); continue; } Sprites.drawBuilding(ctx, e.b, time, owned(i) ? undefined : .5); if (owned(i)) G2.drawSeasonDeco(ctx, time, [e.b], i); }   // decoração de festa fica na ilha dela, na ordem de profundidade
}
const MAIN_B = new Set(["dock", "hut", "restaurant", "bar", "pool", "spa", "heli", "hotel", "lighthouse", ...LEISURE]);
function buildCount(list) {                                        // construções de verdade x decorações; pisos e caminhos não contam
  let main = 0, deco = 0;
  for (const b of list) { const d = DEFS[b.t]; if (!d || d.path || d.ground) continue; MAIN_B.has(b.t) ? main++ : deco++; }
  return { main, deco };
}
function islandLabel(i, time) {
  if (i === state.cur || !onScreenIsland(i)) return;
  const def = ISLANDS[i], mine = owned(i), [cx, cy] = P(N / 2, N / 2 - 4);
  let l1 = def.name, l2, col = "#2b8f3a";
  if (mine) { const n = buildCount(state.islands[i].buildings); l2 = "Toque para visitar · " + n.main + (n.main === 1 ? " construção" : " construções") + (n.deco ? " · " + n.deco + (n.deco === 1 ? " decoração" : " decorações") : ""); }
  else if (i > state.islands.length) { l2 = "Compre a ilha anterior"; col = "#6b7686"; }
  else if (state.lvl < def.lvl) { l2 = "Exige nível " + def.lvl; col = "#6b7686"; }
  else if ((state.islands[i - 1].exp || 0) < NEED_EXP[i]) { l2 = "Expanda " + ISLANDS[i - 1].name + " (" + NEED_EXP[i] + "/3)"; col = "#6b7686"; }
  else { l2 = "À VENDA · " + def.cost + " conchas"; col = "#d98a00"; }
  ctx.save(); ctx.font = "bold 26px 'Trebuchet MS',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const w1 = ctx.measureText(l1).width; ctx.font = "bold 19px 'Trebuchet MS',sans-serif"; const w2 = ctx.measureText(l2).width; ctx.font = "bold 26px 'Trebuchet MS',sans-serif";
  const w = Math.max(w1, w2, 330) + 44, y = cy + Math.sin(time / 800 + i) * 4;
  ctx.fillStyle = "rgba(255,248,225,.94)"; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(cx - w / 2, y - 36, w, 74, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#4a2c0c"; ctx.fillText(l1, cx, y - 12); ctx.font = "bold 19px 'Trebuchet MS',sans-serif"; ctx.fillStyle = col; ctx.fillText(l2, cx, y + 18);
  ctx.restore();
}

/* ---- rotas entre ilhas ---- */
function linkGeo(a, b) {
  const pa = ISLANDS[a].pos, pb = ISLANDS[b].pos, dx = Math.sign(pb[0] - pa[0]), dy = Math.sign(pb[1] - pa[1]), h = N / 2;
  const ra = dx ? ISLANDS[a].rx : ISLANDS[a].ry, rb = dx ? ISLANDS[b].rx : ISLANDS[b].ry;
  const pt = (i, r, s) => [ISLANDS[i].pos[0] + h + s * dx * r, ISLANDS[i].pos[1] + h + s * dy * r];
  return { dx, dy, px: dy ? 1 : 0, py: dx ? 1 : 0, ra, rb,
    bA: pt(a, ra - 2.2, 1), bB: pt(b, rb - 2.2, -1),        // pontas da ponte (sobre a areia)
    wA: pt(a, ra + 2.6, 1), wB: pt(b, rb + 2.6, -1) };      // pontos na água (barco / helicóptero)
}
// teleférico: torre num caixão de pedra no raso de cada ilha, píer até a praia; cabo duplo entre os topos
const FXA = () => window.PixelArt && !/nopixel/.test(location.search) && PixelArt.FX;
function cableTowers(a, b) {
  const g = linkGeo(a, b), h = N / 2, W = -3.0, at = (i, r, s) => [ISLANDS[i].pos[0] + h + s * g.dx * r + g.px * W, ISLANDS[i].pos[1] + h + s * g.dy * r + g.py * W];
  const d = (ux, uy) => ux ? (ux < 0 ? 0 : 1) : (uy < 0 ? 2 : 3);
  return [{ i: a, p: at(a, g.ra + .8, 1), d: d(-g.dx, -g.dy) }, { i: b, p: at(b, g.rb + .8, -1), d: d(g.dx, g.dy) }];
}
function linkEnts(i, time) {                                       // torres do teleférico desta ilha (entram na ordenação de profundidade)
  const L = [], FX = FXA(); if (!FX) return L;
  for (const [a, b] of LINKS) if ((a === i || b === i) && owned(a) && owned(b) && linkHas(a, b, "cable")) for (const t of cableTowers(a, b)) if (t.i === i) {
    const lx = t.p[0] - ISLANDS[i].pos[0], ly = t.p[1] - ISLANDS[i].pos[1];
    L.push({ k: lx + ly + 1, f: () => { const [x, y] = P(lx, ly), sp = FX.cableTower(Math.floor(time / 160) % 8, t.d); ctx.drawImage(sp.cv, Math.round(x) + sp.x, Math.round(y) + sp.y); } });
  }
  return L;
}
function drawCable(c, a, b, time) {
  const FX = FXA(); if (!FX) return;
  const g = linkGeo(a, b), [A, B] = cableTowers(a, b), up = FX.CABLE_H + 16, lat = gP(g.px * .6, g.py * .6), o = gP(0, 0), lx = lat[0] - o[0], ly = lat[1] - o[1];
  const pa = gP(A.p[0], A.p[1]), pb = gP(B.p[0], B.p[1]), SAG = 46;
  const line = s => { const p0 = [pa[0] + s * lx, pa[1] - up + s * ly], p1 = [pb[0] + s * lx, pb[1] - up + s * ly]; return t => [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t + SAG * 4 * t * (1 - t)]; };
  const L1 = line(1), L2 = line(-1);
  c.save(); c.imageSmoothingEnabled = false;
  for (const Lf of [L2, L1]) { c.strokeStyle = "#2b2f36"; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 40; k++) { const p = Lf(k / 40); k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); }
  const n = 5, ph = time / 1000 / 48;
  for (const [Lf, dir, o2] of [[L2, -1, 2], [L1, 1, 0]]) for (let k = 0; k < n; k++) {
    let t = (ph + k / n + o2 * .07) % 1; if (dir < 0) t = 1 - t; if (t < .05 || t > .95) continue;
    const p = Lf(t), sp = FX.gondola(k + o2); c.drawImage(sp.cv, Math.round(p[0]) + sp.x, Math.round(p[1]) + sp.y);
  }
  c.restore();
  linkTraffic(a, b, "cable", time);                                 // chegada de turistas
}
function drawBridge(c, g, time) {
  const L = Math.round(Math.abs(g.bB[0] - g.bA[0]) + Math.abs(g.bB[1] - g.bA[1])), at = (s, w) => gP(g.bA[0] + g.dx * s + g.px * w, g.bA[1] + g.dy * s + g.py * w);
  const order = []; for (let k = 0; k < L; k++) order.push(k); if (g.dx + g.dy < 0) order.reverse();
  for (const k of order) {
    const q = [at(k, -1), at(k + 1, -1), at(k + 1, 1), at(k, 1)];
    c.fillStyle = "rgba(0,50,80,.28)"; c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1] + 14) : c.moveTo(p[0], p[1] + 14)); c.fill();   // sombra na água
    c.fillStyle = hsl(28, 40, 30); c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1] + 7) : c.moveTo(p[0], p[1] + 7)); c.fill();          // espessura
    c.fillStyle = k % 2 ? hsl(34, 48, 60) : hsl(33, 46, 56); c.strokeStyle = hsl(28, 42, 28); c.lineWidth = 1.2; c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke();
    for (let f = 1; f < 4; f++) { const u = f / 4, a1 = at(k + u, -1), a2 = at(k + u, 1); c.strokeStyle = "rgba(60,30,10,.3)"; c.lineWidth = .8; c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.stroke(); }
    if (k % 3 === 1) { const a1 = at(k + .5, 0); c.strokeStyle = "#5a3a1a"; c.lineWidth = 4; c.beginPath(); c.moveTo(a1[0], a1[1] + 7); c.lineTo(a1[0], a1[1] + 24); c.stroke(); }   // estacas
  }
  for (const w of [-1, 1]) {                                                                    // corrimãos
    const p0 = at(0, w), p1 = at(L, w);
    for (let k = 0; k <= L; k++) { const p = at(k, w); c.strokeStyle = "#6b4426"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 13); c.stroke(); c.fillStyle = "#c79a5a"; c.beginPath(); c.arc(p[0], p[1] - 14, 2.2, 0, 7); c.fill(); }
    c.strokeStyle = "#a9753c"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(p0[0], p0[1] - 13); c.lineTo(p1[0], p1[1] - 13); c.stroke();
    c.strokeStyle = "#8a5a2a"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p0[0], p0[1] - 6); c.lineTo(p1[0], p1[1] - 6); c.stroke();
  }
  for (let k = 2; k < L; k += 5) { const p = at(k + .5, -1); c.strokeStyle = "#3a3a3a"; c.lineWidth = 2; c.beginPath(); c.moveTo(p[0], p[1] - 13); c.lineTo(p[0], p[1] - 34); c.stroke();
    c.fillStyle = "#ffe9a0"; c.beginPath(); c.arc(p[0], p[1] - 37, 4.5, 0, 7); c.fill(); lamps.push([p[0], p[1] - 37]); }
}
const lamps = [];

function pathPos(g, u, w, kind) {                                  // posição (mundo) ao longo da rota
  const A = kind === "walk" ? g.bA : g.wA, B = kind === "walk" ? g.bB : g.wB;
  return gP(A[0] + (B[0] - A[0]) * u + g.px * w, A[1] + (B[1] - A[1]) * u + g.py * w);
}
const ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
function pingpong(f) {                                             // 0..1 → ida, pausa, volta, pausa
  if (f < .4) return { u: ease(f / .4), dir: 1, st: "go" };
  if (f < .5) return { u: 1, dir: 1, st: "dock" };
  if (f < .9) return { u: 1 - ease((f - .5) / .4), dir: -1, st: "go" };
  return { u: 0, dir: -1, st: "dock" };
}
const fxLast = {};
function linkTraffic(a, b, k, time) {
  const T = TRANS[k], f = ((time / 1000) / T.every + (a * 3 + b + (k === "boat" ? 0 : k === "bridge" ? .33 : .66)) * .137) % 1, key = linkKey(a, b) + k, last = fxLast[key];
  fxLast[key] = f;
  if (last !== undefined && (state.cur === a || state.cur === b) && !travelling()) {
    const atB = last < .4 && f >= .4, atA = f < last;                // chegou em B / voltou para A
    if ((atB && state.cur === b) || (atA && state.cur === a)) for (let i = 0; i < T.tour; i++) setTimeout(() => spawnTourist(k === "heli"), 400 + i * 600);
  }
  return pingpong(f);
}
function drawFerry(c, x, y, face, time) {
  const FXP = window.PixelArt && !/nopixel/.test(location.search) && PixelArt.FX;
  if (FXP) { const sp = FXP.ferry(Math.floor(time / 140) % 8), yy = Math.round(y + Math.sin(time / 520 + x) * 1.6); c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(x), yy); c.scale(face, 1); c.drawImage(sp.cv, sp.x, sp.y); c.restore(); return; }
  c.save(); c.translate(x, y + Math.sin(time / 520 + x) * 1.6); c.scale(face * 1.6, 1.6);
  c.fillStyle = "rgba(0,40,70,.25)"; c.beginPath(); c.ellipse(0, 8, 50, 7, 0, 0, 7); c.fill();
  for (let i = 0; i < 6; i++) { const ph = ((time / 700) + i / 6) % 1; c.globalAlpha = (1 - ph) * .6; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-36 - ph * 40, 4 + Math.sin(i) * 2, 12 * (1 - ph * .4), 3, 0, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  c.beginPath(); c.moveTo(-34, -10); c.lineTo(38, -10); c.quadraticCurveTo(50, -8, 56, -17); c.quadraticCurveTo(52, 2, 36, 7); c.lineTo(-30, 7); c.quadraticCurveTo(-37, 3, -34, -10); c.closePath();
  let g = c.createLinearGradient(0, -10, 0, 7); g.addColorStop(0, "#2f75b8"); g.addColorStop(1, "#1a4478"); c.fillStyle = g; c.fill(); c.strokeStyle = "#0e2a4a"; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = "#fff"; c.fillRect(-33, -11, 88, 3.5);
  c.fillStyle = "#e04a38"; c.fillRect(-31, 3, 62, 3);
  c.fillStyle = "#f6f8fb"; c.strokeStyle = "#8d9bad"; c.lineWidth = 1; c.beginPath(); c.roundRect(-20, -30, 44, 20, 3); c.fill(); c.stroke();
  for (let k = 0; k < 5; k++) { c.fillStyle = "#5db6e3"; c.fillRect(-16 + k * 8, -26, 5.5, 7); }
  c.fillStyle = "#e04a38"; c.fillRect(-23, -34, 50, 5);
  c.fillStyle = "#f6c93a"; c.fillRect(-10, -46, 10, 13); c.fillStyle = "#c33"; c.fillRect(-10, -46, 10, 3);
  for (let i = 0; i < 3; i++) { const ph = ((time / 1800) + i / 3) % 1; c.globalAlpha = (1 - ph) * .5; c.fillStyle = "#eee"; c.beginPath(); c.arc(-5 - ph * 14, -50 - ph * 22, 3 + ph * 7, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  [[-28, "#e8453c"], [-22, "#3aa0e8"], [29, "#f2c230"], [35, "#4cb04a"]].forEach(([px, col], i) => { c.fillStyle = col; c.beginPath(); c.arc(px, -14 + (i % 2), 2.6, 0, 7); c.fill(); });
  c.strokeStyle = "#555"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(48, -17); c.lineTo(48, -30); c.stroke(); c.fillStyle = "#e04a38"; c.beginPath(); c.moveTo(48, -30); c.lineTo(40, -27 + Math.sin(time / 150) * 1.5); c.lineTo(48, -24); c.fill();
  c.restore();
}
function drawLinkHeli(c, x, y, face, time, alt) {
  const S = 2.0;                                                      // escalas: turista 58 px < veleiro 56 de comprimento < helicóptero ~96 < balsa ~145 < cruzeiro ~336
  c.fillStyle = "rgba(0,40,70,.22)"; c.beginPath(); c.ellipse(x, y + 4, 22 * S * .8, 6 * S * .8, 0, 0, 7); c.fill();
  const FXP = window.PixelArt && !/nopixel/.test(location.search) && PixelArt.FX;
  if (FXP) { const sp = FXP.linkHeli(Math.floor(time / 45) % 4); c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(x), Math.round(y - alt * 1.15 + Math.sin(time / 260) * 1.5)); c.scale(face, 1); c.drawImage(sp.cv, sp.x, sp.y); c.restore(); return; }
  c.save(); c.translate(x, y - alt * 1.15 + Math.sin(time / 260) * 1.5); c.scale(face * S, S);
  c.strokeStyle = "#8a1f18"; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -2); c.lineTo(-30, -7); c.stroke();
  c.fillStyle = "#8a1f18"; c.fillRect(-33, -13, 3, 10);
  let g = c.createRadialGradient(4, -6, 2, 0, 0, 18); g.addColorStop(0, "#ff6a5a"); g.addColorStop(1, "#c3281d"); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 15, 9, 0, 0, 7); c.fill(); c.strokeStyle = "#6a120c"; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = "#bfe8ff"; c.beginPath(); c.ellipse(7, -2, 7, 5, .2, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = "#333"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-10, 10); c.lineTo(10, 10); c.moveTo(-6, 8); c.lineTo(-6, 10); c.moveTo(6, 8); c.lineTo(6, 10); c.stroke();
  c.strokeStyle = "#333"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(0, -13); c.stroke();
  const rot = time / 40; c.globalAlpha = .55; c.strokeStyle = "#555"; c.lineWidth = 2.4; for (let k = 0; k < 2; k++) { const a = rot + k * Math.PI / 2; c.beginPath(); c.moveTo(-Math.cos(a) * 30, -13 - Math.sin(a) * 4); c.lineTo(Math.cos(a) * 30, -13 + Math.sin(a) * 4); c.stroke(); }
  c.globalAlpha = .12; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, -13, 30, 5, 0, 0, 7); c.fill();
  c.restore(); c.globalAlpha = 1;
}
function drawLinks(time, pass) {
  const c = ctx;
  for (const [a, b] of LINKS) {
    if (!(owned(a) && owned(b))) continue;
    const g = linkGeo(a, b);
    if (pass === "deck" && linkHas(a, b, "bridge")) drawBridge(c, g, time);
    if (pass === "top") {
      if (linkHas(a, b, "bridge")) {                                   // pedestres atravessando
        const t = linkTraffic(a, b, "bridge", time), tt = (time / 1000 / 16 + a + b * .3) % 1;
        for (let i = 0; i < 3; i++) {
          const f = (tt + i / 3) % 1, u = i % 2 ? f : 1 - f, p = pathPos(g, u, (i - 1) * .5, "walk"), look = (a * 5 + b * 3 + i * 4) % 12, dir = (i % 2 ? 1 : 2) === 1 ? (g.dx + g.dy > 0 ? 0 : 3) : (g.dx + g.dy > 0 ? 2 : 1);
          const sp = Sprites.personSprite(look, dir, "walk", Math.floor(time / 115 + i) % 4); { const k = Sprites.PS; c.drawImage(sp.cv, p[0] + sp.x * k, p[1] + sp.y * k - 5, sp.w * k, sp.h * k); }
        }
      }
      if (linkHas(a, b, "boat")) {
        const t = linkTraffic(a, b, "boat", time), p = pathPos(g, t.u, 3.2, "sea"), sx = (g.dx - g.dy) * t.dir; drawFerry(c, p[0], p[1], sx >= 0 ? 1 : -1, time);
      }
      if (linkHas(a, b, "cable")) drawCable(c, a, b, time);
      if (linkHas(a, b, "heli")) {
        const t = linkTraffic(a, b, "heli", time), p = pathPos(g, t.u, 5.8, "sea"), sx = (g.dx - g.dy) * t.dir, alt = 34 + Math.sin(Math.PI * t.u) * 60 * (t.st === "go" ? 1 : 0);
        drawLinkHeli(c, p[0], p[1] - 20, sx >= 0 ? 1 : -1, time, alt);
      }
    }
  }
}

/* ---- passos de desenho da ilha atual ---- */
function groundCur(time) {
  const [gox, goy] = offOf(state.cur);
  Sprites.drawGround(ctx, terrain, shallow, time, { low: LOWZ(), view: { x0: cam.x - W / 2 / cam.z - gox, x1: cam.x + W / 2 / cam.z - gox, y0: cam.y - H / 2 / cam.z - goy, y1: cam.y + H / 2 / cam.z - goy } }); G2.drawBelow(ctx, time);
  if (tool) {
    const [gx, gy] = ghostPos(), d = DEFS[tool.t], ok = canPlace(tool.t, gx, gy);
    ghostInfo = { gx, gy, d, ok };
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) diamond(ctx, gx + i, gy + j, 1, 1, ok ? "rgba(80,230,90,.55)" : "rgba(240,60,50,.55)");
  } else ghostInfo = null;
  if (selected && !tool) {
    const d = DEFS[selected.t];
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) diamond(ctx, selected.x + i, selected.y + j, 1, 1, "rgba(255,230,60,.5)");
  }
  for (const b of state.buildings) if (DEFS[b.t].ground && !(tool && tool.moving === b)) Sprites.drawBuilding(ctx, b, time);
}
let ghostInfo = null;
function entitiesCur(time) {
  const ents = [];
  for (const b of fixed.concat(state.buildings)) {
    if (tool && tool.moving === b) continue;
    const d = DEFS[b.t]; if (d.ground) continue; ents.push({ k: b.x + b.y + (d.w + d.h) / 2, f: () => { Sprites.drawBuilding(ctx, b, time); G2.drawSeasonDeco(ctx, time, [b], state.cur); } });   // enfeite de festa e bandeira junto do prédio: respeitam quem está na frente
  }
  for (const a of tourists) if (!a.hidden) ents.push({ k: a.x + a.y + .001, f: () => Sprites.drawPerson(ctx, a, time) });
  for (const a of crew) ents.push({ k: a.x + a.y + .002, f: () => Sprites.drawPerson(ctx, a, time) });
  ents.push(...linkEnts(state.cur, time));
  ents.sort((p, q) => p.k - q.k);
  for (const e of ents) e.f();
  if (ghostInfo) Sprites.drawBuilding(ctx, { t: tool.t, x: ghostInfo.gx, y: ghostInfo.gy, lv: tool.moving ? tool.moving.lv : 1, flip: tool.t === "dock" ? !!dockSide(ghostInfo.gx, ghostInfo.gy) : tool.flip }, time, .72);
  drawChests(ctx, time); Sprites.fx.draw(ctx); drawBalloons(ctx); G2.drawTags(ctx); drawFloats(ctx, performance.now()); G2.drawAbove(ctx, time);
}

/* ---------- ciclo de dia e noite ---------- */
const DAY_MIN = 12;                                                // um dia dura 12 minutos reais
const gameHour = () => window.__hour !== undefined ? window.__hour : ((Date.now() / 60000 / DAY_MIN) % 1) * 24 + 9;   // começa de manhã
const mixc = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * u));
function skyState(h) {
  h = ((h % 24) + 24) % 24;
  const DAY = [255, 255, 255], DUSK = [255, 176, 126], NIGHT = [62, 78, 150], DAWN = [255, 206, 172];
  if (h >= 7 && h < 17) return { c: DAY, n: 0 };
  if (h >= 17 && h < 18) return { c: mixc(DAY, DUSK, h - 17), n: .3 * (h - 17) };
  if (h >= 18 && h < 19) return { c: mixc(DUSK, NIGHT, h - 18), n: .3 + .7 * (h - 18) };
  if (h >= 5 && h < 6) return { c: mixc(NIGHT, DAWN, h - 5), n: 1 - .7 * (h - 5) };
  if (h >= 6 && h < 7) return { c: mixc(DAWN, DAY, h - 6), n: .3 * (7 - h) };
  return { c: NIGHT, n: 1 };
}
const LIGHTS = {                                                   // r = raio, y = altura da luz, col = cor
  lantern: { r: 120, y: 40, col: "255,214,120", a: .95 }, tiki: { r: 100, y: 50, col: "255,150,60", a: .9, fl: 1 },
  bonfire: { r: 150, y: 10, col: "255,130,40", a: 1, fl: 1 }, fountain: { r: 100, y: 30, col: "120,220,255", a: .5 },
  hotel: { r: 190, y: .45, col: "255,224,150", a: .65 }, restaurant: { r: 120, y: .5, col: "255,214,130", a: .7 }, bar: { r: 110, y: .5, col: "255,190,110", a: .7 },
  hut: { r: 90, y: .5, col: "255,214,130", a: .6 }, spa: { r: 120, y: .5, col: "190,235,255", a: .6 }, pool: { r: 120, y: 6, col: "90,220,255", a: .6 },
  heli: { r: 100, y: 8, col: "255,90,60", a: .5 }, statue: { r: 90, y: 30, col: "255,214,120", a: .5 }, totem: { r: 90, y: 40, col: "255,160,80", a: .6 },
  dock: { r: 80, y: 30, col: "255,214,120", a: .6 }, fruit: { r: 80, y: 30, col: "255,214,120", a: .6 },
  stage: { r: 170, y: .45, col: "255,120,220", a: .75, fl: 1 }, icecream: { r: 100, y: .4, col: "255,190,220", a: .6 }, kayak: { r: 80, y: 30, col: "255,214,120", a: .5 },
  volley: { r: 150, y: 80, col: "235,245,255", a: .6 }, marina: { r: 140, y: .3, col: "255,214,140", a: .6 }, waterpark: { r: 160, y: 10, col: "90,220,255", a: .6 },
  eventhall: { r: 170, y: .4, col: "255,224,150", a: .75 }, casino: { r: 200, y: .4, col: "255,90,200", a: .8, fl: 1 }, observatory: { r: 110, y: .5, col: "190,210,255", a: .5 },
  bungalow: { r: 150, y: 30, col: "255,200,120", a: .65 }, xmastree: { r: 160, y: 60, col: "255,220,140", a: .7, fl: 1 }, santahut: { r: 140, y: .4, col: "255,200,120", a: .7 }, arraia: { r: 170, y: 14, col: "255,140,50", a: .9, fl: 1 }, trio: { r: 190, y: .6, col: "255,120,220", a: .7, fl: 1 }, mastro: { r: 70, y: 40, col: "255,214,140", a: .4 }, carnmask: { r: 80, y: 50, col: "255,150,230", a: .45 }, chocolateria: { r: 140, y: .4, col: "255,210,170", a: .65 }, abobora: { r: 110, y: 20, col: "255,140,40", a: .9, fl: 1 }, assombrada: { r: 150, y: .45, col: "170,255,190", a: .55, fl: 1 }, cruise: { r: 200, y: .35, col: "255,224,160", a: .7 }, cablecar: { r: 130, y: .5, col: "255,214,140", a: .6 }
};
function glow(x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.45, `rgba(${col},${a * .35})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function lightsOf(list, time, k) {
  for (const b of list) {
    if (b.upEnd) continue;
    const d = DEFS[b.t];
    if (b.t === "volcano") { const [x, y] = P(b.x + d.w / 2, b.y + d.h / 2); glow(x, y - 180, 330, "255,110,30", .55 * k); glow(x, y - 60, 260, "255,90,20", .3 * k); continue; }
    if (b.t === "lighthouse") {
      const [x, y] = P(b.x + d.w / 2, b.y + d.h / 2), top = y - Sprites.heightB(b.t, b.lv || 1) + 20, a = time / 900;
      glow(x, top, 90, "255,240,170", .9 * k);
      ctx.save(); ctx.translate(x, top); ctx.rotate(Math.sin(a) * .0);
      const dir = Math.cos(a), len = 420; const g = ctx.createLinearGradient(0, 0, dir * len, 0); g.addColorStop(0, `rgba(255,245,180,${.55 * k})`); g.addColorStop(1, "rgba(255,245,180,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(dir * len, -26 * Math.abs(dir) - 4 + Math.sin(a) * 40); ctx.lineTo(dir * len, 26 * Math.abs(dir) + 4 + Math.sin(a) * 40); ctx.lineTo(0, 6); ctx.fill(); ctx.restore();
      continue;
    }
    const L = LIGHTS[b.t]; if (!L) continue;
    const [x, y] = P(b.x + d.w / 2, b.y + d.h / 2), hy = L.y < 5 ? Sprites.heightB(b.t, b.lv || 1) * L.y : L.y, fl = L.fl ? .8 + .2 * Math.sin(time / 90 + b.x * 3) + .1 * Math.sin(time / 37 + b.y) : 1;
    glow(x, y - hy, L.r * (d.w > 2 ? 1 : 1) * fl, L.col, L.a * k);
  }
}
function drawNight(time) {
  const sky = skyState(gameHour()), k = Math.min(1, Math.max(0, (sky.n - .15) / .6));
  if (sky.n <= 0) return;
  ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = `rgb(${sky.c[0]},${sky.c[1]},${sky.c[2]})`; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  if (k <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const i of ISL_ORDER) {
    if (!onScreenIsland(i)) continue;
    ctx.save(); const [ox, oy] = offOf(i); ctx.translate(ox, oy);
    const bl = i === state.cur ? state.buildings : owned(i) ? state.islands[i].buildings : [];
    lightsOf(ISLANDS[i].fixed.concat(bl), time, k); G2.drawSeasonGlow(ctx, time, k, bl);
    ctx.restore();
  }
  for (const [x, y] of lamps) glow(x, y, 80, "255,225,150", .85 * k);
  for (const a of tourists) if (!a.hidden && k > .3) { const [x, y] = P(a.x, a.y); const [ox, oy] = offOf(state.cur); glow(x + ox, y + oy - 14, 26, "255,255,230", .18 * k); }
  ctx.restore();
  ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = "lighter";
  // estrelas refletidas no mar: presas ao mapa (grade do mundo) e só onde é água, nunca em cima da ilha
  if (k > .2) {
    const v0 = toWorld(0, 0), v1 = toWorld(W, H), G = 70, landAt = (x, y) => ISL_ORDER.some(i => { const [ox, oy] = offOf(i), u = (x - ox) / 32, w = (y - oy) / 16, tx = Math.floor((u + w) / 2), ty = Math.floor((w - u) / 2), T = ISL_T[i].terrain;
      return tx >= -1 && ty >= -1 && tx <= N && ty <= N && ((T[ty] && T[ty][tx]) || (T[ty + 1] && T[ty + 1][tx]) || (T[ty] && T[ty][tx + 1])); });
    ctx.globalCompositeOperation = "lighter";
    for (let gy = Math.floor(v0[1] / G); gy <= v1[1] / G; gy++) for (let gx = Math.floor(v0[0] / G); gx <= v1[0] / G; gx++) {
      const h = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453, r = h - Math.floor(h); if (r > .45) continue;
      const x = (gx + r * 2) * G, y = (gy + (r * 7 % 1)) * G; if (landAt(x, y)) continue;
      const tw = .3 + .7 * Math.abs(Math.sin(time / (500 + r * 900) + r * 40)), [sx, sy] = toScreen(x, y);
      ctx.fillStyle = `rgba(255,255,235,${.45 * tw * k})`; ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3);
    }
  }
  const mx = W - 200, my = 150, mg = ctx.createRadialGradient(mx, my, 6, mx, my, 160); mg.addColorStop(0, `rgba(230,240,255,${.35 * k})`); mg.addColorStop(1, "rgba(230,240,255,0)"); ctx.fillStyle = mg; ctx.fillRect(mx - 160, my - 160, 320, 320);
  ctx.restore();
}
const fmtHour = h => { h = ((h % 24) + 24) % 24; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0"); };
let clockSig = "";
let nightLast = -1;
function clockTick() {
  const nn = Math.round(skyState(gameHour()).n * 10) / 10; if (nn !== nightLast) { nightLast = nn; Audio_.setNight(nn); }
  const h = gameHour(), sig = fmtHour(h), el = $("clock"); if (!el || sig === clockSig) return; clockSig = sig;
  const n = skyState(h).n; el.innerHTML = `<img class="ico" style="width:20px;height:20px;margin:-3px 0" src="${Sprites.iconURL(h >= 5 && h < 7 || h >= 17 && h < 19 ? "dusk" : n > .5 ? "moon" : "sun")}"> ` + sig;
}

/* ---------- modo foto ---------- */
function takePhoto() {
  selected = null; if (tool) cancelTool(); closePanels(); refreshUI();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const out = document.createElement("canvas"); out.width = cv.width; out.height = cv.height;
    const c = out.getContext("2d"), k = dpr; c.drawImage(cv, 0, 0);
    const st = G2.stars(), line1 = ISLANDS[state.cur].name + "  ·  " + "★".repeat(st) + "☆".repeat(6 - st) + "  ·  Nível " + state.lvl;
    const d = new Date(), line2 = d.toLocaleDateString("pt-BR") + " " + fmtHour(gameHour()) + "  ·  Resort Tropical";
    c.font = `bold ${24 * k}px 'Trebuchet MS',sans-serif`; const w = Math.max(c.measureText(line1).width, 300 * k) + 44 * k, h = 70 * k, x = 22 * k, y = out.height - h - 22 * k;
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 10 * k; c.fillStyle = "rgba(255,248,225,.92)"; c.beginPath(); c.roundRect(x, y, w, h, 16 * k); c.fill(); c.restore();
    c.strokeStyle = "#b98a4a"; c.lineWidth = 4 * k; c.beginPath(); c.roundRect(x, y, w, h, 16 * k); c.stroke();
    c.fillStyle = "#4a2c0c"; c.textBaseline = "middle"; c.fillText(line1, x + 22 * k, y + 25 * k);
    c.font = `${16 * k}px 'Trebuchet MS',sans-serif`; c.fillStyle = "#8a5a2b"; c.fillText(line2, x + 22 * k, y + 50 * k);
    const f = $("flash"); f.classList.add("on"); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove("on")));
    Audio_.sfx("pop");
    out.toBlob(blob => {
      const a = document.createElement("a"), p = n => String(n).padStart(2, "0");
      a.href = URL.createObjectURL(blob); a.download = `resort-tropical-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast("Foto salva na pasta de downloads!", "#2b8f3a");
    });
  }));
}
$("photo").onclick = takePhoto;
addEventListener("keydown", e => { if ((e.key === "p" || e.key === "P") && !e.ctrlKey && !e.metaKey && !typing(e)) takePhoto(); });
