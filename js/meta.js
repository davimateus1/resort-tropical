"use strict";
/* Resort Tropical — missões, remessas, estoque, vizinhos, ranking local e ilhas */
/* ---------- meta-jogo: missões, remessas, estoque e ilhas ---------- */
function gain(n) { state.shells += n; state.stats.earned += n; }
const countB = t => state.islands.reduce((s, i) => s + i.buildings.filter(b => b.t === t).length, 0);
const QUESTS = [
  { id: "q1",  txt: "Construa 3 palmeiras",                  cur: () => countB("palm"),            max: 3,     rw: { shells: 120 } },
  { id: "q2",  txt: "Construa 2 guarda-sóis",                cur: () => countB("umbrella"),        max: 2,     rw: { shells: 100, xp: 15 } },
  { id: "q3",  txt: "Colete 10 arcas",                       cur: () => state.stats.chests,        max: 10,    rw: { shells: 150, gold: 1 } },
  { id: "q4",  txt: "Atenda 5 pedidos clicando nos balões",  cur: () => state.stats.appeased,      max: 5,     rw: { shells: 120, xp: 20 } },
  { id: "q5",  txt: "Melhore um prédio para o nível 2",      cur: () => state.islands.reduce((s, i) => s + i.buildings.filter(b => (b.lv || 1) >= 2).length, 0), max: 1, rw: { shells: 200, gold: 1 } },
  { id: "q6",  txt: "Atenda 20 turistas nas atrações",       cur: () => state.stats.served,        max: 20,    rw: { shells: 250, gold: 1 } },
  { id: "q7",  txt: "Alcance o nível 6",                     cur: () => state.lvl,                 max: 6,     rw: { gold: 2 } },
  { id: "q8",  txt: "Construa uma piscina",                  cur: () => countB("pool"),            max: 1,     rw: { shells: 400, res: { hibisco: 2 } } },
  { id: "q9",  txt: "Colete 80 arcas",                       cur: () => state.stats.chests,        max: 80,    rw: { shells: 600, gold: 2 } },
  { id: "q10", txt: "Tenha 10 turistas na ilha ao mesmo tempo", cur: () => state.stats.maxT,       max: 10,    rw: { shells: 700, xp: 100 } },
  { id: "q11", txt: "Melhore um prédio para o nível 3",      cur: () => state.islands.reduce((s, i) => s + i.buildings.filter(b => (b.lv || 1) >= 3).length, 0), max: 1, rw: { shells: 800, gold: 2 } },
  { id: "q12", txt: "Construa um hotel",                     cur: () => countB("hotel"),           max: 1,     rw: { gold: 3, xp: 200 } },
  { id: "q13", txt: "Compre a Ilha Coral",                   cur: () => state.islands.length,      max: 2,     rw: { shells: 1500, gold: 2 } },
  { id: "q14", txt: "Ganhe 60.000 conchas no total",         cur: () => state.stats.earned,        max: 60000, rw: { gold: 4, res: { coco: 5, manga: 5, hibisco: 5 } } },
  { id: "q15", txt: "Construa uma sorveteria",               cur: () => countB("icecream"),        max: 1,     rw: { shells: 2500, res: { manga: 6 } } },
  { id: "q16", txt: "Construa um spa",                       cur: () => countB("spa"),             max: 1,     rw: { shells: 4000, gold: 2 } },
  { id: "q17", txt: "Alcance o nível 16",                    cur: () => state.lvl,                 max: 16,    rw: { gold: 4, xp: 1500 } },
  { id: "q18", txt: "Compre a Ilha Lagoa",                   cur: () => state.islands.length,      max: 3,     rw: { shells: 12000, gold: 3 } },
  { id: "q19", txt: "Monte um palco para os shows",          cur: () => countB("stage"),           max: 1,     rw: { shells: 8000, gold: 2 } },
  { id: "q20", txt: "Tenha caiaques e quadra de vôlei",      cur: () => (countB("kayak") > 0) + (countB("volley") > 0), max: 2, rw: { shells: 15000, gold: 3, res: { coco: 10 } } },
  { id: "q21", txt: "Melhore um prédio para o nível 4",      cur: () => state.islands.reduce((s, i) => s + i.buildings.filter(b => (b.lv || 1) >= 4).length, 0), max: 1, rw: { shells: 10000, gold: 3 } },
  { id: "q22", txt: "Compre a Ilha Aurora",                  cur: () => state.islands.length,      max: 4,     rw: { shells: 30000, gold: 4 } },
  { id: "q23", txt: "Construa uma marina",                   cur: () => countB("marina"),          max: 1,     rw: { shells: 25000, gold: 3, xp: 4000 } },
  { id: "q24", txt: "Abra o parque aquático",                cur: () => countB("waterpark"),       max: 1,     rw: { shells: 35000, gold: 4 } },
  { id: "q25", txt: "Colete 1.000 arcas",                    cur: () => state.stats.chests,        max: 1000,  rw: { gold: 6, res: { coco: 15, manga: 15, hibisco: 15 } } },
  { id: "q26", txt: "Compre a Ilha Cristal",                 cur: () => state.islands.length,      max: 5,     rw: { shells: 80000, gold: 6 } },
  { id: "q27", txt: "Inaugure o cassino",                    cur: () => countB("casino"),          max: 1,     rw: { shells: 60000, gold: 5, xp: 10000 } },
  { id: "q28", txt: "Construa o observatório",               cur: () => countB("observatory"),     max: 1,     rw: { shells: 80000, gold: 5 } },
  { id: "q29", txt: "Tenha bangalôs sobre a água",           cur: () => countB("bungalow"),        max: 1,     rw: { shells: 120000, gold: 8 } },
  { id: "q30", txt: "Ganhe 5 milhões de conchas no total",   cur: () => state.stats.earned,        max: 5e6,   rw: { gold: 15, xp: 30000 } },
  { id: "q31", txt: "Alcance o nível 60",                    cur: () => state.lvl,                 max: 60,    rw: { gold: 30 } }
];
const rwText = r => [
  r.shells ? ico("shell") + r.shells : "", r.gold ? ico("gold") + r.gold : "",
  ...Object.entries(r.res || {}).map(([k, v]) => ico(k) + v), r.xp ? ico("star") + r.xp : ""].filter(Boolean).join(" ");
function applyReward(r) {
  if (r.shells) gain(r.shells);
  if (r.gold) state.gold += r.gold;
  for (const k in r.res) state.res[k] += r.res[k];
  if (r.xp) addXp(r.xp);
}
let questSig = "";
function renderQuests(force) {
  const rows = QUESTS.filter(q => !state.claimed[q.id]).map(q => ({ q, cur: Math.min(q.cur(), q.max) }));
  rows.sort((a, b) => (b.cur >= b.q.max) - (a.cur >= a.q.max));
  const sig = rows.map(r => r.q.id + r.cur).join("|");
  if (!force && sig === questSig) return; questSig = sig;
  const el = $("quests");
  el.innerHTML = "<h3>Missões</h3>" + (rows.length ? rows.slice(0, 6).map(({ q, cur }) =>
    `<div class="qrow"><div class="qtxt">${q.txt}<div class="qbar"><i style="width:${cur / q.max * 100}%"></i><span>${Math.floor(cur)} / ${q.max}</span></div></div>
     <div class="qrw">${rwText(q.rw)}</div><button class="btn qbtn" data-claim="${q.id}" ${cur >= q.max ? "" : "disabled"}>Coletar</button></div>`).join("")
    : "<p class='empty'>Todas as missões foram concluídas! Continue pela história e pelos Desafios, na aba Progresso.</p>");
  el.querySelectorAll("[data-claim]").forEach(b => b.onclick = () => claimQuest(b.dataset.claim));
}
function claimQuest(id) {
  const q = QUESTS.find(x => x.id === id);
  if (!q || state.claimed[id] || q.cur() < q.max) return;
  state.claimed[id] = true; applyReward(q.rw);
  toast("Missão concluída: " + q.txt, "#2b8f3a"); saveGame(); refreshUI(); renderQuests(true);
}

// remessas: a cada SHIP_MS chega uma caixa com itens para o estoque
const SHIP_MS = 30 * 60 * 1000;
const shipLeft = () => Math.max(0, state.shipT + SHIP_MS - now());
function renderShip() {
  $("ship").innerHTML = `<h3>Remessa de suprimentos</h3><p id="shipinfo"></p>
    <div class="row"><button class="btn qbtn" id="shipopen">Abrir remessa</button>
    <button class="btn qbtn" id="shipfast">Acelerar (2 ${ico("gold")})</button></div>`;
  $("shipopen").onclick = openShipment;
  $("shipfast").onclick = () => {
    if (!shipLeft()) return;
    if (state.gold < 2) { toast("Conchas douradas insuficientes"); return; }
    state.gold -= 2; state.shipT = 0; saveGame(); refreshUI(); metaTick();
  };
  metaTick();
}
function openShipment() {
  if (shipLeft()) return;
  const pool = ["palm", "umbrella", "fruit", "hut", "garden", "bar", "tiki", "flamingo", "hammock", "totem", "restaurant", "pool", "icecream", "dolphin"].filter(t => DEFS[t].lvl <= state.lvl);
  const item = pool[Math.random() * pool.length | 0], rk = Object.keys(RES)[Math.random() * 3 | 0], n = 2 + (Math.random() * 3 | 0), sh = 50 + state.lvl * 25;
  state.inv[item] = (state.inv[item] || 0) + 1; state.res[rk] += n; gain(sh); state.shipT = now();
  toast(`Remessa: ${DEFS[item].name} (estoque), ${RES[rk].icon}+${n}, ${sh} conchas`, "#2b8f3a");
  saveGame(); refreshUI(); metaTick();
}

// estoque
let invSig = "";
function renderInv(force) {
  const keys = Object.keys(state.inv), total = keys.reduce((s, k) => s + state.inv[k], 0);
  $("invn").textContent = total || "";
  const sig = JSON.stringify(state.inv);
  if (!force && sig === invSig) return; invSig = sig;
  const el = $("inv"); el.innerHTML = "";
  if (!keys.length) { el.innerHTML = "<p class='empty'>Estoque vazio. Abra remessas ou use “Guardar” num prédio.</p>"; return; }
  keys.forEach(t => {
    const d = DEFS[t], it = document.createElement("div");
    it.className = "item"; it.appendChild(iconFor(t));
    it.insertAdjacentHTML("beforeend", `<div>${d.name}</div><div class="price">x${state.inv[t]}</div>`);
    if (d.season) it.querySelector(".price").innerHTML += offSeason(t) ? " · volta " + SEASON_N[d.season] : " · até o fim da festa";
    it.onclick = () => offSeason(t) ? toast("Este volta " + SEASON_N[d.season] + "!") : startPlacing(t, null, true);
    el.appendChild(it);
  });
}


/* ---------- vizinhos: visitar e presentear ---------- */
const NEIGHBORS = [
  { id: "marina", name: "Marina",       off: -1, likes: "hibisco", look: 4,  show: [["palm", 3], ["umbrella", 2], ["fruit", 2]] },
  { id: "tito",   name: "Capitão Tito", off: 1,  likes: "coco",    look: 3,  show: [["dock", 3], ["bar", 3], ["palm", 2]] },
  { id: "flora",  name: "Dona Flora",   off: 0,  likes: "manga",   look: 9,  show: [["garden", 3], ["fountain", 2], ["hut", 2]] },
  { id: "zeca",   name: "Zeca",         off: 2,  likes: "coco",    look: 7,  show: [["pool", 3], ["hut", 3], ["umbrella", 3]] }
];
const VISIT_MS = 20 * 60 * 1000, GIFT_MS = 10 * 60 * 1000;
const nbs = n => state.nb[n.id] || (state.nb[n.id] = { vt: 0, gt: 0, fr: 0 });
const nbLvl = n => Math.max(2, state.lvl + n.off);
function nbPreview(n) {
  const c = document.createElement("canvas"); c.width = 170; c.height = 96; const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 96); sky.addColorStop(0, "#8fdcf2"); sky.addColorStop(1, "#43b8d8"); g.fillStyle = sky; g.fillRect(0, 0, 170, 96);
  g.fillStyle = "#f0d9a0"; g.beginPath(); g.ellipse(85, 70, 80, 22, 0, 0, 7); g.fill(); g.fillStyle = "#6cc04a"; g.beginPath(); g.ellipse(85, 66, 66, 17, 0, 0, 7); g.fill();
  n.show.slice().sort((p, q) => (p[0] === "pool") - (q[0] === "pool")).forEach(([t, lv], i) => {
    const sp = Sprites.buildingSprite(t, lv), [fw, fh] = Sprites.FP[t], k = t === "pool" ? .36 : fw === 1 ? .62 : .46;
    const cx = [40, 92, 140][i], gy = 78 + (i === 1 ? 5 : 0), ox = cx, oy = gy - (fw + fh) * 8 * k;
    const put = q => g.drawImage(q.cv, ox + q.x * k, oy + q.y * k, q.w * k, q.h * k);
    put(sp); if (sp.crown) put(sp.crown);
  });
  const pr = Sprites.personSprite(n.look, 1, "cheer", 0); g.drawImage(pr.cv, 14 + pr.x * .9, 92 + pr.y * .9, pr.w * .9, pr.h * .9);
  return c;
}

/* ---------- ranking amigável com os vizinhos ---------- */
const NB_MULT = { marina: 1, tito: 1.12, flora: .92, zeca: 1.28 };
const nbScore = n => Math.round(14 * nbLvl(n) * nbLvl(n) * (NB_MULT[n.id] || 1));      // mesma régua das estrelas: nível 13 ≈ 2.400 (4 estrelas)
function rankList() {
  const me = Math.round(G2.score());
  return NEIGHBORS.map(n => ({ name: n.name, score: nbScore(n), me: false })).concat([{ name: "Você", score: me, me: true }]).sort((a, b) => b.score - a.score);
}
function rankTick() {
  if (state.rank1 || state.story.ch < 2) return;
  if (rankList()[0].me) { state.rank1 = 1; applyReward({ gold: 5, shells: 5000 }); Audio_.sfx("level"); toast("Seu resort é o melhor da região! +5 douradas", "#b07a00"); saveGame(); refreshUI(); }
}
function rankHTML() {
  const L = rankList(), pos = L.findIndex(x => x.me) + 1;
  return `<h3 style="margin:0">Ranking dos resorts</h3><div class="rkp">Você está em ${pos}º lugar${pos === 1 ? " — o melhor da região!" : ""}</div>` +
    L.map((x, i) => `<div class="rk ${x.me ? "me" : ""}"><b>${i + 1}º</b><span>${x.name}</span><i>${x.score.toLocaleString("pt-BR")}</i></div>`).join("");
}
function renderNb() {
  const el = $("nbp"); el.innerHTML = "";
  const rk = document.createElement("div"); rk.id = "rank"; rk.className = "rank"; rk.innerHTML = rankHTML(); el.appendChild(rk);
  NEIGHBORS.forEach(n => {
    const card = document.createElement("div"); card.className = "isl nbc"; card.dataset.id = n.id;
    card.appendChild(nbPreview(n));
    card.insertAdjacentHTML("beforeend", `<div>${n.name} · nível ${nbLvl(n)}</div><div class="hearts"></div><div style="font-weight:normal">Gosta de ${ico(n.likes)}</div>
      <div class="row"><button class="btn" data-a="visit"></button><button class="btn" data-a="gift"></button></div>`);
    card.querySelector('[data-a="visit"]').onclick = () => visitNb(n);
    card.querySelector('[data-a="gift"]').onclick = () => giftNb(n);
    el.appendChild(card);
  });
  updateNb();
}
function updateNb() {
  const rk = $("rank"); if (rk) rk.innerHTML = rankHTML();
  document.querySelectorAll("#nbp .nbc").forEach(card => {
    const n = NEIGHBORS.find(x => x.id === card.dataset.id), st = nbs(n), tv = st.vt + VISIT_MS - now(), tg = st.gt + GIFT_MS - now();
    card.querySelector(".hearts").textContent = "♥".repeat(st.fr % 5) + "♡".repeat(5 - st.fr % 5) + "  (" + st.fr + ")";
    const bv = card.querySelector('[data-a="visit"]'), bg = card.querySelector('[data-a="gift"]');
    bv.disabled = tv > 0; bv.textContent = tv > 0 ? "Visitar " + fmtTime(tv) : "Visitar";
    bg.disabled = tg > 0; bg.innerHTML = tg > 0 ? "Presente " + fmtTime(tg) : "Presentear 1 " + ico(n.likes);
  });
}
function visitNb(n) {
  const st = nbs(n); if (now() < st.vt + VISIT_MS) return;
  st.vt = now(); const sh = 30 + nbLvl(n) * 8; gain(sh); addXp(6);
  let txt = "+" + sh; if (Math.random() < .3) { const k = Object.keys(RES)[Math.random() * 3 | 0]; state.res[k] += 2; txt += " {" + k + "}+2"; }
  floats.push({ x: cam.x, y: cam.y - 20, text: txt, t: performance.now() });
  Audio_.sfx("gift"); toast(n.name + " adorou sua visita! " + txt.replace(/\{(\w+)\}/g, (_, k) => RES[k].icon), "#2b8f3a");
  Sprites.fx.burst(cam.x, cam.y, "sparkle", 14); saveGame(); refreshUI(); updateNb();
}
function giftNb(n) {
  const st = nbs(n); if (now() < st.gt + GIFT_MS) return;
  const k = n.likes; if (state.res[k] < 1) { toast("Você precisa de 1 " + RES[k].name); return; }
  state.res[k]--; st.gt = now(); st.fr += 2; addXp(4);
  let msg = n.name + " ficou feliz com o presente! ♥";
  if (Math.floor(st.fr / 5) > Math.floor((st.fr - 2) / 5)) {                       // a cada 5 corações, retribui
    const pool = ["palm", "umbrella", "fruit", "hut", "garden", "bar"].filter(t => DEFS[t].lvl <= state.lvl), it = pool[Math.random() * pool.length | 0];
    state.inv[it] = (state.inv[it] || 0) + 1; msg += " Ele enviou: " + DEFS[it].name + " (estoque)";
  }
  Audio_.sfx("gift"); toast(msg, "#2b8f3a"); saveGame(); refreshUI(); updateNb();
}

// ilhas
function islandPreview(i) {
  const c = document.createElement("canvas"); c.width = 130; c.height = 76;
  const g = c.getContext("2d"), T = makeTerrain(ISLANDS[i]).terrain;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!T[y][x]) continue;
    const sx = 65 + (x - y) * 1.7, sy = 4 + (x + y) * .95;
    g.fillStyle = T[y][x] === 1 ? "#f0d9a0" : T[y][x] === 3 ? "#3fb7d6" : T[y][x] === 4 ? "#b98a4a" : "#5cb33a";
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 1.7, sy + .95); g.lineTo(sx, sy + 2); g.lineTo(sx - 1.7, sy + .95); g.fill();
  }
  return c;
}
function renderMap() {
  const el = $("map"); el.innerHTML = "";
  const top = document.createElement("div"); top.className = "mapinfo";
  top.innerHTML = `<b>Seu arquipélago</b> · ${state.islands.length}/${ISLANDS.length} ilhas · bônus de império: <b>+${Math.round(linkBonus() * 100)}%</b> de renda. Expanda cada ilha e ligue-as por barco, ponte, helicóptero ou teleférico!`;
  el.appendChild(top);
  const row = document.createElement("div"); row.className = "mrow"; el.appendChild(row);
  ISLANDS.forEach((def, i) => {
    const mine = owned(i), card = document.createElement("div");
    card.className = "isl" + (i === state.cur ? " here" : "");
    card.appendChild(islandPreview(i));
    card.insertAdjacentHTML("beforeend", `<div>${def.name}</div><div class="spec"><img class="ico" src="${Sprites.iconURL(SPEC[i].ico)}"><span>${SPEC[i].n}<br><small style="font-weight:600">${SPEC[i].d}</small></span></div>`);
    if (mine) {
      const ex = state.islands[i].exp || 0;
      card.insertAdjacentHTML("beforeend", `<div class="exps">Terreno: ${"▰".repeat(ex)}${"▱".repeat(3 - ex)}</div>`);
      if (ex < 3 && i === state.cur) { const e = G2.expDef(), eb = document.createElement("button"); eb.className = "btn qbtn"; eb.innerHTML = ico("leaf") + " Expandir (" + e.cost + ")"; eb.onclick = () => { closePanels(); G2.askExpand(); }; card.appendChild(eb); }
    }
    const b = document.createElement("button"); b.className = "btn qbtn";
    if (i === state.cur) { b.textContent = "Você está aqui"; b.disabled = true; }
    else if (mine) { b.textContent = "Visitar"; b.onclick = () => switchIsland(i); }
    else if (i > state.islands.length) { b.innerHTML = ico("lock") + " Compre a anterior"; b.disabled = true; }
    else if (state.lvl < def.lvl) { b.innerHTML = ico("lock") + " Nível " + def.lvl; b.disabled = true; }
    else if ((state.islands[i - 1].exp || 0) < NEED_EXP[i]) { b.innerHTML = ico("lock") + " Expanda " + ISLANDS[i - 1].name + " " + (state.islands[i - 1].exp || 0) + "/" + NEED_EXP[i]; b.disabled = true; }
    else { b.innerHTML = `Comprar ${ico("shell")}${def.cost}`; b.disabled = state.shells < def.cost; b.onclick = () => buyIsland(i); }
    card.appendChild(b);
    if (mine) LINKS.filter(([x, y]) => y === i && owned(x)).forEach(([x, y]) => {
      const r = document.createElement("div"); r.className = "rts"; r.innerHTML = `<small>↔ ${ISLANDS[x].name}</small>`;
      for (const k in TRANS) {
        const t = TRANS[k], bb = document.createElement("button"); bb.className = "btn rbtn"; bb.title = t.d + " · +" + Math.round(t.bonus * 100) + "% de renda";
        if (linkHas(x, y, k)) { bb.innerHTML = ico(t.ic) + " ✔"; bb.disabled = true; } else if (state.lvl < (t.lvl || 1)) { bb.innerHTML = ico(t.ic) + " " + ico("lock") + " Nv " + t.lvl; bb.disabled = true; } else { bb.innerHTML = `${ico(t.ic)} ${linkCost(y, k)}`; bb.disabled = state.shells < linkCost(y, k); bb.onclick = () => buyLink(x, y, k); }
        r.appendChild(bb);
      }
      card.appendChild(r);
    });
    row.appendChild(card);
  });
}
function buyIsland(i) {
  const def = ISLANDS[i];
  if (i !== state.islands.length || state.lvl < def.lvl || state.shells < def.cost || (state.islands[i - 1].exp || 0) < NEED_EXP[i]) return;
  state.shells -= def.cost; state.islands.push({ buildings: [], exp: 0 });
  closePanels(); switchIsland(i); toast("Nova ilha: " + def.name + "!", "#2b8f3a");
}
function switchIsland(i) {
  state.cur = i; const def = ISLANDS[i];
  ({ terrain, shallow, zone } = ISL_T[i]);
  fixed = def.fixed.map(f => Object.assign({}, f));
  state.buildings = state.islands[i].buildings;
  state.buildings.slice().forEach(b => {                    // prédio em cima do rio vai para o estoque
    const d = DEFS[b.t]; let bad = false;
    for (let j = 0; j < d.h; j++) for (let k = 0; k < d.w; k++) if (!isLand(b.x + k, b.y + j)) bad = true;
    if (bad) { state.inv[b.t] = (state.inv[b.t] || 0) + 1; state.buildings.splice(state.buildings.indexOf(b), 1); }
  });
  tourists.length = 0; crew.length = 0; spawnT = 1; selected = null;
  if (tool) { tool = null; cv.classList.remove("building"); }
  state.buildings.forEach(faceWater);                        // cais antigos: vira a ponta para a água
  rebuildOcc(); ensureTransport();
  if (!arch.init) { cam.x = 0; cam.y = CAMY; cam.z = 1; }
  $("name").textContent = def.name; updateSpec(arch.init); closePanels(); refreshUI(); saveGame();
}
function metaTick() {
  const left = shipLeft(), ready = left === 0;
  $("shiptxt").textContent = ready ? "Remessa pronta!" : "Remessa " + fmtTime(left);
  $("shipbtn").classList.toggle("ready", ready);
  if ($("ship").classList.contains("open") && $("shipinfo")) {
    $("shipinfo").textContent = ready ? "Sua remessa chegou! Ela traz um item para o estoque, recursos e conchas." : "A próxima remessa chega em " + fmtTime(left) + ".";
    $("shipopen").disabled = !ready; $("shipfast").disabled = ready;
  }
  $("questn").textContent = QUESTS.filter(q => !state.claimed[q.id] && q.cur() >= q.max).length || "";
  if ($("quests").classList.contains("open")) renderQuests();
  renderInv(); if ($("nbp").classList.contains("open")) updateNb();
}
