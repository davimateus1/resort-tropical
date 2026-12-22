"use strict";
/* Resort Tropical — mouse, toque, teclado e colocação de construções */
/* ---------- entrada ---------- */
let down = null;
let painting = false, pendingTouch = false;
const ptrs = new Map(); let pinch = null;                           // toques ativos: dois dedos = pinça (zoom + arrastar)
const pinchStats = () => { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
cv.addEventListener("pointerdown", e => {
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { painting = false; down = null; cv.classList.add("panning"); pinch = pinchStats(); return; }
  if (ptrs.size > 2) return;
  if (e.button === 2) { cancelTool(); return; }
  if (tool && e.button === 0 && DEFS[tool.t].ground && !tool.moving) { painting = true; mouse.x = e.clientX; mouse.y = e.clientY; tryPlace(true); return; }
  down = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, drag: false };
});
cv.addEventListener("pointermove", e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) {
    const n = pinchStats(); zoomAt(n.d / pinch.d, pinch.mx, pinch.my);
    cam.x -= (n.mx - pinch.mx) / cam.z; cam.y -= (n.my - pinch.my) / cam.z; clampCam(); pinch = n; return;
  }
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (painting) { if (tool) tryPlace(true); return; }
  if (!down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (!down.drag && Math.hypot(dx, dy) > 6) { down.drag = true; cv.classList.add("panning"); }
  if (down.drag) { cam.x = down.cx - dx / cam.z; cam.y = down.cy - dy / cam.z; clampCam(); }
});
const pinchEnd = e => { ptrs.delete(e.pointerId); if (pinch) { pinch = null; down = null; painting = false; if (!ptrs.size) cv.classList.remove("panning"); return true; } return false; };
cv.addEventListener("pointercancel", e => { pinchEnd(e); down = null; painting = false; cv.classList.remove("panning"); });
cv.addEventListener("pointerup", e => {
  if (pinchEnd(e)) return;
  if (painting) { painting = false; return; }
  const d = down; down = null; cv.classList.remove("panning");
  if (!d || d.drag || e.button !== 0) return;
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (travelling() || VISITA) return;                          // visita: só olhar (arrastar e zoom continuam)
  if (tool && e.pointerType === "touch") { pendingTouch = true; document.getElementById("tconf").classList.add("on"); return; }   // celular: toque posiciona, botão confirma
  if (tool) { tryPlace(); return; }
  if (G2.clickRainbow(e.clientX, e.clientY) || G2.clickGift(e.clientX, e.clientY) || G2.clickRegata(e.clientX, e.clientY)) return;
  for (const a of tourists) if (a.need && !a.hidden) {          // clique num balão de turista
    const [sx, sy] = toScreen(...balloonPos(a));
    if (Math.abs(e.clientX - sx) < 18 * cam.z + 6 && Math.abs(e.clientY - sy) < 16 * cam.z + 6) { appease(a); return; }
  }
  for (const b of state.buildings) if (isReady(b)) {            // clique numa arca pronta
    const [sx, sy] = toScreen(...chestPos(b));
    if (Math.abs(e.clientX - sx) < 24 * cam.z + 6 && Math.abs(e.clientY - sy) < 22 * cam.z + 6) { collect(b); return; }
  }
  const [tx, ty] = toTile(...toWorld(e.clientX, e.clientY));
  if (!(isLandIdx(tx, ty) && terrain[ty][tx] > 0) && clickOtherIsland(...toWorld(e.clientX, e.clientY))) return;
  const b = isLandIdx(tx, ty) ? occ[ty][tx] : null;
  if (!b && isLandIdx(tx, ty) && terrain[ty][tx] > 0 && terrain[ty][tx] < 3 && zone[ty][tx] > (state.islands[state.cur].exp || 0)) { selected = null; refreshUI(); G2.askExpand(); return; }
  selected = b && !DEFS[b.t].fixed ? b : null;
  refreshUI();
});
function clickOtherIsland(wx, wy) {                        // toque numa ilha vizinha: visitar ou comprar
  for (let i = 0; i < ISLANDS.length; i++) {
    if (i === state.cur) continue;
    const [ox, oy] = offOf(i), [tx, ty] = toTile(wx - ox, wy - oy);
    if (tx < 0 || ty < 0 || tx >= N || ty >= N || !ISL_T[i].terrain[ty][tx]) continue;
    selected = null; refreshUI();
    if (owned(i)) switchIsland(i); else togglePanel("map");
    return true;
  }
  return false;
}
const isLandIdx = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
cv.addEventListener("contextmenu", e => e.preventDefault());
cv.addEventListener("wheel", e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
addEventListener("keydown", e => { if (e.key === "Escape") { cancelTool(); selected = null; closeShop(); refreshUI(); } });
document.getElementById("tok").onclick = () => { if (!tool) return; const n0 = state.buildings.length; tryPlace(); if (tool && state.buildings.length > n0) { pendingTouch = false; document.getElementById("tconf").classList.remove("on"); } };   // se falhar, a barra fica pra tentar de novo
document.getElementById("tno").onclick = () => { cancelTool(); closePanels(); };

function placedFx(b) {
  faceWater(b); Sprites.pop(b); Audio_.sfx("build"); const d = DEFS[b.t], [ax, ay] = P(b.x + d.w / 2, b.y + d.h / 2);
  Sprites.fx.burst(ax, ay, "dust", 8 + d.w * d.h * 2);
}
function tryPlace(silent) {
  const [gx, gy] = ghostPos(), d = DEFS[tool.t];
  if (!canPlace(tool.t, gx, gy)) { if (!silent) toast(tool.t === "dock" && dockSide(gx, gy) === null ? "A ponta do cais precisa ficar na água" : "Não dá para construir aqui"); return; }
  if (tool.moving) {
    tool.moving.x = gx; tool.moving.y = gy; tool.moving.flip = tool.flip || undefined; placedFx(tool.moving);
    selected = tool.moving; cancelTool(); saveGame(); refreshUI(); return;
  }
  if (tool.fromInv) {                                       // item vindo do estoque: grátis
    if (!state.inv[tool.t]) { cancelTool(); return; }
    state.inv[tool.t]--; if (!state.inv[tool.t]) delete state.inv[tool.t];
    { const nb = { t: tool.t, x: gx, y: gy, t0: now(), flip: tool.flip || undefined }; state.buildings.push(nb); placedFx(nb); }
    rebuildOcc(); saveGame(); refreshUI();
    if (!state.inv[tool.t]) cancelTool();
    return;
  }
  if (!canAfford(d)) { toast("Recursos insuficientes"); cancelTool(); return; }
  spend(d); addXp(d.xp); if (d.season) (state.fest = state.fest || {})[d.season] = 1;
  { const nb = { t: tool.t, x: gx, y: gy, t0: now(), flip: tool.flip || undefined }; state.buildings.push(nb); placedFx(nb); }
  rebuildOcc(); saveGame(); refreshUI();
  if (!canAfford(d)) cancelTool();
}
