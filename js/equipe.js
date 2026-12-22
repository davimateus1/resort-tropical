"use strict";
/* Resort Tropical — funcionários andando pela ilha */
/* ---------- equipe visível: funcionários andando pela ilha ---------- */
const crew = [];
const CREW_LOOK = { collector: 13, guide: 5, gardener: 11 };
function crewSync() {
  for (const st of G2.STAFF) {
    const lv = G2.stf(st.id), i = crew.findIndex(c => c.cid === st.id);
    if (lv && i < 0) {
      const tr = transports()[0], rim = tr ? rimTiles(tr) : [], [x, y] = rim.length ? rim[0] : [Math.floor(N / 2), Math.floor(N / 2)];
      crew.push({ cid: st.id, id: 900 + crew.length * 7, x: x + .5, y: y + .5, path: [], state: "idle", t: 1, look: CREW_LOOK[st.id], dir: 1, happy: 50, job: null });
    } else if (!lv && i >= 0) crew.splice(i, 1);
  }
}
function crewJob(id) {                                            // chamado pela equipe: manda o funcionário até o alvo
  const c = crew.find(x => x.cid === id); if (!c) return false;
  if (c.job) return true;
  let tgt, goals = new Map();
  if (id === "collector") { tgt = state.buildings.find(isReady); if (!tgt) return true; rimTiles(tgt).forEach(([x, y]) => goals.set(x + "," + y, tgt)); }
  else if (id === "guide") { tgt = tourists.find(a => a.need && !a.hidden && !a.dead); if (!tgt) return true; const [tx, ty] = tileOf(tgt); [[0, 0]].concat(DIRS).forEach(([dx, dy]) => { if (walkable(tx + dx, ty + dy)) goals.set((tx + dx) + "," + (ty + dy), tgt); }); }
  else return false;
  const r = bfs(Math.floor(c.x), Math.floor(c.y), goals); if (!r) return false;
  c.path = r.path; c.job = { id, tgt }; c.state = "walk"; return true;
}
function crewStep(dt) {
  for (const c of crew) {
    if (c.state === "idle") {
      c.t -= dt; if (c.t > 0) continue;
      const pool = state.buildings.filter(b => !DEFS[b.t].ground && !DEFS[b.t].fixed && (c.cid !== "gardener" || ["garden", "flowerbed", "palm", "fountain"].includes(b.t)));
      const pick = pool.length ? pool[Math.random() * pool.length | 0] : null; c.t = 2 + Math.random() * 3;
      if (!pick) continue;
      const goals = new Map(); rimTiles(pick).forEach(([x, y]) => goals.set(x + "," + y, 1));
      const r = goals.size ? bfs(Math.floor(c.x), Math.floor(c.y), goals) : null; if (r && r.path.length) { c.path = r.path; c.state = "walk"; }
    } else if (c.state === "walk") {
      if (!c.path.length) { crewArrive(c); continue; }
      const w = c.path[0]; if (!walkable(w.x, w.y)) { c.path = []; c.job = null; c.state = "idle"; c.t = .5; continue; }
      const dx = w.x + .5 - c.x, dy = w.y + .5 - c.y, dist = Math.hypot(dx, dy), sp = 2.1 * dt;
      c.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
      if (dist <= sp) { c.x = w.x + .5; c.y = w.y + .5; c.path.shift(); } else { c.x += dx / dist * sp; c.y += dy / dist * sp; }
    } else if (c.state === "use") {
      c.t -= dt; if (c.t > 0) continue;
      const j = c.job; c.job = null; c.state = "idle"; c.t = 1.5 + Math.random() * 2;
      if (j && j.id === "collector" && state.buildings.includes(j.tgt) && isReady(j.tgt)) collect(j.tgt);
      if (j && j.id === "guide" && !j.tgt.dead && j.tgt.need) appease(j.tgt);
    }
  }
}
function crewArrive(c) { c.state = "use"; c.t = c.job ? .7 : 1.2; if (!c.job) { c.state = "idle"; c.t = 1.5 + Math.random() * 3; } }
let lastT = 0;
const ISL_ORDER = ISLANDS.map((_, i) => i).sort((p, q) => ISLANDS[p].pos[0] + ISLANDS[p].pos[1] - ISLANDS[q].pos[0] - ISLANDS[q].pos[1]);
function render(time) {
  const dt = Math.min(.1, (time - (lastT || time)) / 1000); lastT = time;
  if (!arch.init) { arch.x = archTarget()[0]; arch.y = archTarget()[1]; arch.init = true; }
  if (travelling()) {                                              // viagem suave até a ilha escolhida
    const k = 1 - Math.exp(-dt * 3.4); arch.x += (archTarget()[0] - arch.x) * k; arch.y += (archTarget()[1] - arch.y) * k;
    cam.x += (0 - cam.x) * k; cam.y += (CAMY - cam.y) * k; cam.z += (1 - cam.z) * k;
    if (!travelling()) { arch.x = archTarget()[0]; arch.y = archTarget()[1]; }
  }
  crewSync(); crewStep(dt); updateTourists(dt); Sprites.fx.step(dt);
  pixelRes();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1f8fc4"); g.addColorStop(1, "#58cfe0");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (W / 2 - cam.x * cam.z), dpr * (H / 2 - cam.y * cam.z));
  Sprites.drawWater(ctx, time, { x0: cam.x - W / 2 / cam.z, x1: cam.x + W / 2 / cam.z, y0: cam.y - H / 2 / cam.z, y1: cam.y + H / 2 / cam.z, low: LOWZ(), eco: ECO });
  Sprites.ambient(ctx, time);
  const at = i => { ctx.save(); const [ox, oy] = offOf(i); ctx.translate(ox, oy); };
  for (const i of ISL_ORDER) { at(i); i === state.cur ? groundCur(time) : groundOther(i, time); ctx.restore(); }
  lamps.length = 0; drawLinks(time, "deck");
  for (const i of ISL_ORDER) { at(i); if (i === state.cur) { G2.drawRainbow(ctx, time); entitiesCur(time); G2.drawRegata(ctx, time); } else entitiesOther(i, time); ctx.restore(); }
  drawLinks(time, "top");
  for (const i of ISL_ORDER) { at(i); islandLabel(i, time); ctx.restore(); }
  Sprites.drawGulls(ctx, time);
  drawNight(time); G2.drawWeather(ctx, time); G2.drawSnow(ctx, time); clockTick();

  // posição da barra de ações
  if (selected && !tool) {
    const d = DEFS[selected.t], [wx, wy] = P(selected.x + d.w / 2, selected.y + d.h / 2);
    const [sx, sy] = toScreen(wx, wy - bHeight(selected) - 6), a = $("actions");
    const half = a.offsetWidth / 2, lo = innerWidth > 640 ? 64 : 8, hi = innerWidth - 8; a.style.left = Math.max(half + lo, Math.min(hi - half, sx)) + "px"; a.style.top = Math.max(60, sy) + "px";
  }
  requestAnimationFrame(render);
}

$("star").style.backgroundImage = `url(${Sprites.iconURL("lvl")})`;
document.querySelectorAll("img[data-ico]").forEach(i => { i.src = Sprites.iconURL(i.dataset.ico); });
Sprites.warm();
