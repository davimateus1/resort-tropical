"use strict";
/* Resort Tropical — custos, arcas, produção e textos flutuantes */
/* ---------- economia: custos, arcas, textos flutuantes ---------- */
const now = () => Date.now();
const canAfford = d => state.shells >= (d.cost || 0) && state.gold >= (d.costGold || 0) &&
  Object.entries(d.costRes || {}).every(([k, v]) => state.res[k] >= v);
function spend(d) {
  state.shells -= d.cost || 0; state.gold -= d.costGold || 0;
  for (const k in d.costRes) state.res[k] -= d.costRes[k];
}
function priceHTML(d) {
  let h = "";
  if (d.cost) h += ico("shell") + d.cost;
  if (d.costGold) h += ico("gold") + d.costGold;
  for (const k in d.costRes) h += `<span class="rp">${ico(k)}${d.costRes[k]}</span>`;
  return h;
}
const isReady = b => !!DEFS[b.t].prod && !b.upEnd && now() - b.t0 >= everyOf(b) * 1000;
const bHeight = b => b.upEnd ? Sprites.heightB(b.t, Math.min(b.upTo || 2, Sprites.MAXLV[b.t])) : Sprites.heightB(b.t, lvOf(b));
const chestPos = b => { const d = DEFS[b.t], w = P(b.x + d.w / 2, b.y + d.h / 2); return [w[0], w[1] - bHeight(b) - 8]; };
const floats = [];
function collect(b, batch) {
  const p = prodOf(b), [fx, fy] = chestPos(b);
  b.t0 = now(); gain(p.shells); state.stats.chests++;
  let bonusGold = false; if (state.cur === 4 && Math.random() < .06) { state.gold++; bonusGold = true; }
  Sprites.fx.burst(fx, fy, "sparkle", 12); Audio_.sfx("chest");
  let txt = p.shells ? "+" + p.shells : "";
  for (const k in p.res) { state.res[k] += p.res[k]; txt += " {" + k + "}+" + p.res[k]; }
  if (bonusGold) txt += " {gold}+1";
  floats.push({ x: fx, y: fy, text: txt.trim(), t: performance.now() });
  addXp(Math.max(1, Math.round(p.every / 30 * (1 + (DEFS[b.t].lvl || 1) / 20))));   // prédios avançados dão mais XP
  if (!batch) { saveGame(); refreshUI(); }
}
function readyCount() { return state.buildings.filter(isReady).length; }
function fmtTime(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function updateTimers() {
  const n = readyCount();
  $("collect").classList.toggle("on", n > 0); $("ncol").textContent = n;
  $("ntour").textContent = tourists.length;
  finishUpgrades(); metaTick(); G2.tick(); stageShowTick();
  $("happy").textContent = tourists.length ? Math.round(tourists.reduce((s, a) => s + a.happy, 0) / tourists.length) + "%" : "–";
  const info = $("ainfo");
  if (selected) {
    const b = selected, d = DEFS[b.t], p = prodOf(b), lv = lvOf(b), u = upInfo(b);
    let h = d.name + (Sprites.MAXLV[b.t] > 1 ? " · nível " + lv : "");
    if (b.upEnd) h += " · em obras " + fmtTime(b.upEnd - now());
    else if (p) h += isReady(b) ? " · arca pronta!" : " · próxima arca em " + fmtTime(p.every * 1000 - (now() - b.t0));
    if (u && !b.upEnd) h += `<div class="up">Nível ${u.to}: ${priceHTML(u)} ${state.lvl < u.need ? ico("lock") + " nível " + u.need : ""}</div>`;
    if (info.dataset.h !== h) { info.innerHTML = h; info.dataset.h = h; }
    const sp = $("aspeed");
    sp.style.display = b.upEnd || (p && !isReady(b)) ? "" : "none";
    const n = b.upEnd ? Math.max(1, Math.ceil((b.upEnd - now()) / 120000)) : 1, sh = ico("gold") + " Acelerar (" + n + ")";
    if (sp.dataset.h !== sh) { sp.innerHTML = sh; sp.dataset.h = sh; }
    $("aup").style.display = u && !b.upEnd ? "" : "none";
    $("astore").style.display = lv > 1 || b.upEnd ? "none" : "";
    { const rf = $("aroof"), ok = Sprites.ROOFT.includes(b.t) && !b.upEnd; rf.style.display = ok ? "" : "none"; if (ok) { const r = Sprites.ROOFS[b.roof || 0], t = `Telhado <i style="display:inline-block;width:11px;height:11px;border-radius:50%;margin-left:4px;vertical-align:-1px;border:1px solid #0006;background:${r[1] === undefined ? "#c9a24a" : "hsl(" + r[1] + "," + r[2] + "%,50%)"}"></i>`; rf.title = "Cor do telhado: " + r[0]; if (rf.dataset.h !== t) { rf.innerHTML = t; rf.dataset.h = t; } } }
    $("amove").style.display = b.upEnd ? "none" : ""; $("asell").style.display = b.upEnd ? "none" : "";
  }
}
function drawChests(c, time) {
  for (const b of state.buildings) {
    if (!isReady(b) || (tool && tool.moving === b)) continue;
    const [cx, cy] = chestPos(b);
    Sprites.drawChest(c, cx, cy + Math.sin(time / 260 + b.x) * 3, time);
  }
}
function drawFloats(c, time) {                              // texto flutuante; {nome} desenha o ícone
  c.font = "bold 18px 'Trebuchet MS',sans-serif"; c.textAlign = "left"; c.textBaseline = "middle"; c.lineWidth = 4; c.lineJoin = "round";
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i], age = time - f.t;
    if (age > 1400) { floats.splice(i, 1); continue; }
    const parts = f.text.split(/(\{\w+\})/).filter(Boolean), wd = parts.map(p => p[0] === "{" ? 22 : c.measureText(p).width);
    let x = f.x - wd.reduce((a, b) => a + b, 0) / 2; const y = f.y - age / 1000 * 34;
    c.globalAlpha = 1 - age / 1400;
    parts.forEach((p, k) => {
      if (p[0] === "{") c.drawImage(Sprites.icon(p.slice(1, -1)), x, y - 10, 21, 21);
      else { c.strokeStyle = "#5a3715"; c.strokeText(p, x, y); c.fillStyle = "#fff3a0"; c.fillText(p, x, y); }
      x += wd[k];
    });
  }
  c.globalAlpha = 1; c.textAlign = "start"; c.textBaseline = "alphabetic";
}
