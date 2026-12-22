"use strict";
/* Resort Tropical — turistas: chegada, caminhos, pedidos, bancos, dança e show */
/* ---------- turistas ---------- */
const NEEDS = {
  drink:   { emoji: "🥤", by: ["bar"] },
  snack:   { emoji: "🍍", by: ["fruit"] },
  shade:   { emoji: "⛱️", by: ["umbrella"] },
  swim:    { emoji: "🏊", by: ["pool"] },
  rest:    { emoji: "🛏️", by: ["hut", "hotel", "bungalow"] },
  flowers: { emoji: "🌸", by: ["garden", "fountain"] },
  eat:     { emoji: "🍽", by: ["restaurant"] },
  relax:   { emoji: "💆", by: ["spa"] },
  show:    { emoji: "🎤", by: ["stage"] },
  sweet:   { emoji: "🍦", by: ["icecream"] },
  sport:   { emoji: "🏐", by: ["volley", "kayak"] },
  fun:     { emoji: "🎢", by: ["waterpark"] },
  party:   { emoji: "🎉", by: ["eventhall"] },
  luck:    { emoji: "🎰", by: ["casino"] },
  view:    { emoji: "🔭", by: ["observatory", "cablecar"] }
};
const TRANSPORT = ["dock", "heli", "marina", "cruise"];
const tourists = [];
let spawnT = 1, touristId = 0;
const walkable = (x, y) => isLandIdx(x, y) && (terrain[y][x] === 4 || (terrain[y][x] > 0 && terrain[y][x] < 3)) && (!occ[y][x] || !!DEFS[occ[y][x].t].path);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// busca em largura: caminho até o tile-objetivo mais próximo (goals: Map "x,y" -> carga)
function bfs(sx, sy, goals) {
  const key = (x, y) => y * N + x, par = new Map([[key(sx, sy), -1]]), q = [[sx, sy]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i], k = key(x, y);
    if (goals.has(x + "," + y)) {
      const path = []; let c = k;
      while (par.get(c) !== -1) { path.push({ x: c % N, y: (c / N) | 0 }); c = par.get(c); }
      return { path: path.reverse(), payload: goals.get(x + "," + y) };
    }
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!walkable(nx, ny) || par.has(key(nx, ny))) continue;
      par.set(key(nx, ny), k); q.push([nx, ny]);
    }
  }
  return null;
}
function rimTiles(b) {
  const d = DEFS[b.t], r = [];
  for (let i = 0; i < d.w; i++) r.push([b.x + i, b.y - 1], [b.x + i, b.y + d.h]);
  for (let j = 0; j < d.h; j++) r.push([b.x - 1, b.y + j], [b.x + d.w, b.y + j]);
  return r.filter(([x, y]) => walkable(x, y));
}
function goalMap(blds) {
  const m = new Map();
  for (const b of blds) for (const [x, y] of rimTiles(b)) if (!m.has(x + "," + y)) m.set(x + "," + y, b);
  return m;
}
const transports = () => state.buildings.filter(b => TRANSPORT.includes(b.t));
const tileOf = a => [Math.floor(a.x), Math.floor(a.y)];
const floatW = (a, text) => { const [px, py] = P(a.x, a.y); floats.push({ x: px, y: py - 48, text, t: performance.now() }); };

function spawnTourist(forceVip) {
  const tr = transports(); if (!tr.length) return;
  const b = tr[Math.random() * tr.length | 0], rim = rimTiles(b); if (!rim.length) return;
  const [x, y] = rim[Math.random() * rim.length | 0], vip = forceVip === true || b.t === "heli";
  tourists.push({
    id: ++touristId, x: x + .5, y: y + .5, path: [], state: "idle", t: .8 + Math.random() * 1.5,
    need: null, goal: null, hidden: false, dead: false, angry: false, vip,
    happy: (vip ? 85 : 60) + (state.cur === 2 ? 10 : 0), stay: 90 + Math.random() * 60,
    look: vip ? 12 : Math.random() * 12 | 0, dir: 1,
    kind: vip ? null : (r => r < .08 ? "critico" : r < .16 ? "influencer" : r < .26 ? "mochileiro" : null)(Math.random())
  });
}
function pickNeed() {
  const all = Object.keys(NEEDS).filter(k => NEEDS[k].by.some(t => (DEFS[t].lvl || 1) <= state.lvl));   // só pede o que já dá pra construir
  const have = all.filter(k => NEEDS[k].by.some(t => state.buildings.some(b => b.t === t)));
  const pool = have.length && Math.random() < .8 ? have : all;
  return pool[Math.random() * pool.length | 0];
}
/* ---------- turistas sentam sozinhos nos bancos e em volta da fogueira ---------- */
const SEATS = { bench: [.5, .56, 1, -6], bonfire: [1.12, .68, 2, -3] };   // [u, v, direção, altura do assento em px] dentro do lote
function trySeat(a) {
  const [sx, sy] = tileOf(a), taken = new Set(tourists.filter(o => o.seat).map(o => o.seat.b));
  const cands = state.buildings.filter(b => SEATS[b.t] && !b.upEnd && !taken.has(b) && Math.abs(b.x - sx) + Math.abs(b.y - sy) < 14);
  if (!cands.length) return false;
  const r = bfs(sx, sy, goalMap(cands)); if (!r) return false;
  a.seat = { b: r.payload }; a.goal = null; a.path = r.path; a.state = "walk"; if (!r.path.length) arrive(a); return true;
}
function sitDown(a) {
  const b = a.seat.b, [u, v, d, dz] = SEATS[b.t]; a.sitDy = dz;
  a.seat.back = [a.x, a.y]; a.x = b.x + (b.flip ? v : u); a.y = b.y + (b.flip ? u : v); a.dir = b.flip ? [1, 0, 3, 2][d] : d;   // espelhado: troca os eixos
  a.state = "sit"; a.t = 8 + Math.random() * 8;
}
function standUp(a) {
  if (a.seat && a.seat.back) { a.x = a.seat.back[0]; a.y = a.seat.back[1]; }
  a.seat = null; if (a.state === "sit") { a.state = "idle"; a.t = 1 + Math.random() * 2; }
}
function decide(a) {
  if (!a.need && Math.random() < .4 && trySeat(a)) return;
  if (!a.need) a.need = pickNeed();
  const cands = state.buildings.filter(b => NEEDS[a.need].by.includes(b.t) && !b.upEnd);
  const [sx, sy] = tileOf(a), r = cands.length ? bfs(sx, sy, goalMap(cands)) : null;
  if (r) { a.goal = r.payload; a.path = r.path; a.state = "walk"; return; }
  wander(a);
}
function wander(a) {
  if (Math.random() < .5 && trySeat(a)) return;
  a.goal = null; const [sx, sy] = tileOf(a);
  for (let i = 0; i < 8; i++) {
    const x = sx + (Math.random() * 11 | 0) - 5, y = sy + (Math.random() * 11 | 0) - 5;
    if (!walkable(x, y)) continue;
    const r = bfs(sx, sy, new Map([[x + "," + y, 1]]));
    if (r && r.path.length) { a.path = r.path; a.state = "walk"; return; }
  }
  a.state = "idle"; a.t = 2;
}
function leave(a) {
  standUp(a); a.dance = null; a.state = "leave"; a.hidden = false; a.goal = null; a.need = null;
  const tr = transports(), [sx, sy] = tileOf(a), r = tr.length ? bfs(sx, sy, goalMap(tr)) : null;
  if (!r) { a.dead = true; return; }
  a.path = r.path;
}
function finishUse(a) {
  const b = a.goal; a.hidden = false; a.state = "idle"; a.t = 3 + Math.random() * 4; a.goal = null;
  if (b && state.buildings.includes(b) && !b.upEnd && a.need && NEEDS[a.need].by.includes(b.t)) {
    const pay = Math.round(feeOf(b) * (.5 + a.happy / 100) * (a.vip ? 1.5 : 1) * G2.kindMul(a));
    gain(pay); state.stats.served++; a.happy = Math.min(100, a.happy + 30); a.need = null; addXp(1);
    floatW(a, "+" + pay); Audio_.sfx("coin"); G2.onServe(a, b); saveGame(); refreshUI();
  }
}
function arrive(a) {
  if (a.state === "leave") {
    if (!a.angry && a.happy >= 40 && a.kind !== "mochileiro") {
      const tip = Math.round((9 + a.happy / 3) * (a.vip ? 2 : 1) * G2.tipM() * G2.income());
      gain(tip); addXp(3); floatW(a, "+" + tip); saveGame(); refreshUI();
    }
    a.dead = true; return;
  }
  if (a.seat) { if (state.buildings.includes(a.seat.b) && !a.seat.b.upEnd) { sitDown(a); return; } a.seat = null; }
  if (a.dance) { startDancing(a); return; }
  if (a.goal && state.buildings.includes(a.goal) && !a.goal.upEnd) {
    a.state = "use"; a.t = 3 + Math.random() * 2; a.hidden = ["hut", "hotel", "bungalow"].includes(a.goal.t);
  } else { a.goal = null; a.state = "idle"; a.t = 1.5 + Math.random() * 2.5; }
}

/* ---------- roda de dança (festas): turistas livres se juntam e dançam ---------- */
const dance = { until: 0, cx: 0, cy: 0 };
function startDance(at) {                                  // at = [x, y]: roda num lugar fixo (ex.: na frente do palco)
  const free = tourists.filter(a => !a.dead && !a.hidden && !a.dance && !a.need && (a.state === "idle" || a.state === "walk") && a.happy > 15);
  if (free.length < 3) return false;
  for (let tries = 0; tries < 60; tries++) {
    const an = free[Math.random() * free.length | 0], j = at && tries < 30 ? (tries / 10 | 0) : 4, bx = at ? at[0] : Math.floor(an.x), by = at ? at[1] : Math.floor(an.y);
    const cx = Math.max(3, Math.min(N - 4, bx + (Math.random() * (2 * j + 1) | 0) - j)), cy = Math.max(3, Math.min(N - 4, by + (Math.random() * (2 * j + 1) | 0) - j));
    const ring = [];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const r = Math.hypot(dx, dy); if (r < 1.4 || r > 2.3 || !walkable(cx + dx, cy + dy)) continue; ring.push([cx + dx, cy + dy]);
    }
    if (ring.length < (tries < 40 ? 7 : 4)) continue;
    ring.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
    const who = free.slice().sort((p, q) => Math.hypot(p.x - cx, p.y - cy) - Math.hypot(q.x - cx, q.y - cy)).slice(0, Math.min(6, ring.length)); let ok = 0;
    who.forEach((a, i) => {
      const [x, y] = ring[Math.floor(i * ring.length / who.length)], [sx, sy] = tileOf(a), r = (sx === x && sy === y) ? { path: [] } : bfs(sx, sy, new Map([[x + "," + y, 1]]));
      if (!r) return; a.seat = null; a.dance = { cx: cx + .5, cy: cy + .5, t: 12 + Math.random() * 4 }; a.goal = null; a.path = r.path; a.state = "walk"; ok++;
      if (!r.path.length) startDancing(a);
    });
    if (ok >= 3) { Audio_.sfx("party"); dance.until = performance.now() + 20000; dance.cx = cx; dance.cy = cy; return true; }
    who.forEach(a => { if (a.dance && a.state === "walk") { a.dance = null; a.state = "idle"; a.t = 1; } });
  }
  return false;
}
// show noturno: com palco construído, entre 19h e 2h a banda toca e os turistas livres dançam na frente dele (gorjeta + felicidade)
let showNext = 0;
function stageShowTick() {
  const t = performance.now(); if (t < showNext) return;
  const st = state.buildings.filter(b => b.t === "stage" && !b.upEnd); if (!st.length) return;
  const h = gameHour() % 24; if (!(h >= 19 || h < 2)) { showNext = t + 5000; return; }
  const b = st[Math.random() * st.length | 0];
  showNext = t + (55 + Math.random() * 30) * 1000 / Math.min(3, lvOf(b));       // palco melhor = shows mais frequentes
  if (startDance([b.x + 1, b.y + DEFS.stage.h + 2])) G2.banner("Show no palco! Os turistas dançam e deixam gorjeta.");
}
function startDancing(a) { a.state = "dance"; a.t = a.dance.t; a.hidden = false; }
function finishDance(a) {
  a.dance = null; a.state = "idle"; a.t = 2 + Math.random() * 2; a.happy = Math.min(100, a.happy + 25);
  const tip = Math.round((6 + a.happy / 5) * G2.tipM()); gain(tip); addXp(1); floatW(a, "{smile} +" + tip); saveGame(); refreshUI();
}
function stepTourist(a, dt) {
  if (a.state !== "leave") {
    a.stay -= dt; a.happy -= (a.need ? 1.6 : .25) * dt;
    if (a.state !== "use" && a.state !== "dance") {   // sentado também pode desistir: leave() levanta primeiro
      if (a.happy <= 0) { a.angry = true; floatW(a, "{angry}"); leave(a); }
      else if (a.stay <= 0) leave(a);
    }
  }
  if (a.dead) return;
  if (a.state === "idle") { a.t -= dt; if (a.t <= 0) decide(a); }
  else if (a.state === "use") { a.t -= dt; if (a.t <= 0) finishUse(a); }
  else if (a.state === "dance") { a.t -= dt; if (a.t <= 0) finishDance(a); }
  else if (a.state === "sit") { a.t -= dt; a.happy = Math.min(100, a.happy + .6 * dt); if (a.t <= 0 || !state.buildings.includes(a.seat.b) || a.seat.b.upEnd) standUp(a); }
  else {                                                   // walk | leave
    if (!a.path.length) { arrive(a); return; }
    const w = a.path[0];
    if (!walkable(w.x, w.y)) { a.path = []; if (a.state === "leave") leave(a); else { a.dance = null; a.seat = null; a.state = "idle"; a.t = .3; } return; }
    const dx = w.x + .5 - a.x, dy = w.y + .5 - a.y, dist = Math.hypot(dx, dy), sp = 1.5 * dt;
    a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
    if (dist <= sp) { a.x = w.x + .5; a.y = w.y + .5; a.path.shift(); } else { a.x += dx / dist * sp; a.y += dy / dist * sp; }
  }
}
function updateTourists(dt) {
  spawnT -= dt;
  if (spawnT <= 0) {
    const nTr = transports().length, att = state.buildings.filter(b => DEFS[b.t].fee).length;
    spawnT = 6 / (Math.max(1, nTr) + G2.lighthouse());
    if (nTr && tourists.length < Math.min(48, 2 + att * 2 + G2.cap())) spawnTourist();
  }
  for (let i = tourists.length - 1; i >= 0; i--) { stepTourist(tourists[i], dt); if (tourists[i].dead) tourists.splice(i, 1); }
  if (tourists.length > state.stats.maxT) state.stats.maxT = tourists.length;
}
function appease(a) {                                      // clique no balão = atender o "encanto"
  a.need = null; a.happy = Math.min(100, a.happy + 25); gain(Math.round(5 * G2.tipM())); state.stats.appeased++; addXp(2);
  if (a.state === "walk") { a.goal = null; a.path = []; a.dance = null; a.seat = null; a.state = "idle"; a.t = 3 + Math.random() * 3; }
  Audio_.sfx("pop"); floatW(a, "{smile} +5"); { const [bx0, by0] = P(a.x, a.y); Sprites.fx.burst(bx0, by0 - 48, "sparkle", 8); } saveGame(); refreshUI();
}
const balloonPos = a => { const [px, py] = P(a.x, a.y); return [px, py - 54]; };
function drawBalloons(c) {
  for (const a of tourists) {
    if (!a.need || a.hidden) continue;
    const [bx, by] = balloonPos(a), bob = Math.sin(performance.now() / 300 + a.id) * 1.6;
    c.save(); c.translate(0, bob);
    const col = a.happy >= 60 ? "#3aa53f" : a.happy >= 30 ? "#e09a10" : "#d33a2c";
    c.beginPath(); c.moveTo(bx - 5, by + 13); c.lineTo(bx, by + 21); c.lineTo(bx + 5, by + 13); c.fillStyle = "#fff"; c.fill();
    c.beginPath(); c.roundRect ? c.roundRect(bx - 16, by - 14, 32, 28, 9) : c.rect(bx - 16, by - 14, 32, 28);
    c.fillStyle = "#fff"; c.fill(); c.lineWidth = 3; c.strokeStyle = col; c.stroke();
    c.beginPath(); c.moveTo(bx - 5, by + 13); c.lineTo(bx, by + 21); c.lineTo(bx + 5, by + 13); c.stroke();
    c.fillStyle = "#fff"; c.fillRect(bx - 4, by + 11.5, 8, 3);
    c.drawImage(Sprites.icon(a.need), bx - 12, by - 12, 24, 24);
    c.restore();
  }
}
function ensureTransport() {                               // garante um cais para os turistas chegarem
  if (transports().length) return;
  let best = null;
  for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) {
    if (!canPlace("dock", x, y, true)) continue;
    if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([i, j]) => terrain[y + j][x + i] === 1)) continue;
    if (!rimTiles({ t: "dock", x, y }).length) continue;
    const ws = dockSide(x, y) !== null;                      // prefere um lugar com a ponta na água
    if (!best || ws > best[2] || (ws === best[2] && x + y > best[0] + best[1])) best = [x, y, ws];
  }
  if (!best) return;
  { const nb = { t: "dock", x: best[0], y: best[1], t0: 0 }; faceWater(nb); state.buildings.push(nb); }
  rebuildOcc(); saveGame(); toast("Um cais foi instalado: os turistas chegam por ele!", "#2b8f3a");
}
