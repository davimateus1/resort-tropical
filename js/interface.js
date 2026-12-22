"use strict";
/* Resort Tropical — painéis HTML, ajustes, exportar/importar save e tutorial */
/* ---------- interface HTML ---------- */
const $ = id => document.getElementById(id);
const shopEl = $("shop");
function iconFor(t) {
  const ic = document.createElement("canvas"); ic.width = 144; ic.height = 128;
  const c = ic.getContext("2d"), sp = Sprites.buildingSprite(t), s = Math.min(150 / sp.w, 150 / sp.h) * 1.12;
  const put = q => c.drawImage(q.cv, (144 - sp.w * s) / 2, (128 - sp.h * s) / 2 + 6, sp.w * s, sp.h * s);
  put(sp); if (sp.crown) put(sp.crown);
  return ic;
}
const SHOP_CATS = [
  ["Construções", ["dock", "hut", "restaurant", "bar", "pool", "spa", "heli", "hotel", "lighthouse"]],
  ["Natureza", ["palm", "umbrella", "fruit", "garden", "flowerbed"]],
  ["Decoração", ["bench", "lantern", "fountain", "statue", "archway"]],
  ["Caminhos", ["pathstone", "pathwood", "pathshell", "pathtile"]],
  ["Esculturas", ["tiki", "flamingo", "surfboards", "bonfire", "hammock", "shellsculpt", "totem", "dolphin"]],
  ["Lazer", LEISURE],
  ["Temporada", SEASONAL]                                          // aba só aparece durante uma festa
];
const shopTabs = document.createElement("div"), shopItems = document.createElement("div");
shopTabs.id = "shoptabs"; shopItems.id = "shopitems"; shopEl.append(shopTabs, shopItems);
let shopCat = 0;
function showCat(i) {
  shopCat = i;
  [...shopTabs.children].forEach((b, j) => b.classList.toggle("on", j === i));
  shopItems.querySelectorAll(".item").forEach(el => el.style.display = SHOP_CATS[i][1].includes(el.dataset.t) && !offSeason(el.dataset.t) ? "" : "none");
}
const TABICO = ["shop", "coco", "flowers", "map", "trophy", "show", "gift"];
SHOP_CATS.forEach(([n], i) => { const b = document.createElement("div"); b.className = "stab"; b.innerHTML = `<img class="ico" style="width:20px;height:20px;margin:-4px 5px -4px 0" src="${Sprites.iconURL(TABICO[i])}">` + n; b.onclick = () => showCat(i); shopTabs.appendChild(b); });
SHOP_ORDER.forEach(t => {
  const d = DEFS[t], el = document.createElement("div");
  el.className = "item"; el.dataset.t = t;
  el.appendChild(iconFor(t));
  el.insertAdjacentHTML("beforeend", `<div>${d.name}</div><div class="price">${priceHTML(d)}</div><div class="req"></div>`);
  el.onclick = () => {
    if (d.lvl > state.lvl) toast("Desbloqueia no nível " + d.lvl);
    else if (offSeason(t)) toast("Só " + SEASON_N[d.season]);
    else if (!canAfford(d)) toast("Recursos insuficientes");
    else startPlacing(t);
  };
  shopItems.appendChild(el);
});
showCat(0);
function closePanels() { document.querySelectorAll(".panel").forEach(p => p.classList.remove("open")); }
const closeShop = closePanels;
function togglePanel(id) {
  const p = $(id), was = p.classList.contains("open");
  cancelTool(); closePanels();
  if (!was) { p.classList.add("open"); if (id === "inv") renderInv(true); if (id === "quests") renderQuests(true); if (id === "map") renderMap(); if (id === "ship") renderShip(); if (id === "nbp") renderNb(); if (id === "progp") G2.renderProg(true); if (id === "advp") renderAdv(); if (id === "cfgp") renderCfg(); if (id === "accp") Online.render(); }
}
$("shopbtn").onclick = () => togglePanel("shop");
$("invbtn").onclick = () => togglePanel("inv");
$("questbtn").onclick = () => togglePanel("quests");
$("mapbtn").onclick = () => togglePanel("map");
$("shipbtn").onclick = () => togglePanel("ship");
$("nbbtn").onclick = () => togglePanel("nbp");
const lastTransport = b => TRANSPORT.includes(b.t) && transports().length <= 1;   // sem cais/heliponto os turistas não chegam
const refundOf = b => ({ shells: Math.floor(((DEFS[b.t].cost || 0) + (b.sp || 0)) / 2), gold: Math.floor((DEFS[b.t].costGold || 0) / 2) });
$("astore").onclick = () => {
  if (!selected) return;
  if (lastTransport(selected)) { toast("Os turistas precisam de um cais: construa outro antes"); return; }
  state.inv[selected.t] = (state.inv[selected.t] || 0) + 1;
  state.buildings.splice(state.buildings.indexOf(selected), 1);
  selected = null; rebuildOcc(); saveGame(); refreshUI(); toast("Guardado no estoque", "#2b8f3a");
};
document.addEventListener("pointerdown", e => { if (e.target.closest(".btn,.item")) Audio_.sfx("click"); });
const muteIcon = () => { $("muteimg").src = Sprites.iconURL(Audio_.muted ? "soundoff" : "soundon"); $("mute").classList.toggle("k-green", !Audio_.muted); $("mute").classList.toggle("k-wood", Audio_.muted); };
muteIcon();
$("mute").onclick = () => { Audio_.setMuted(!Audio_.muted); muteIcon(); };
function rotate() {
  if (tool && tool.t === "dock") { toast("O cais vira sozinho para a água"); return; }
  if (selected && selected.t === "dock") { toast("O cais vira sozinho para a água"); return; }
  if (tool) { if (tool.t !== "hotel") tool.flip = !tool.flip; else toast("O hotel não pode girar"); return; }
  if (selected && !selected.upEnd) { if (selected.t === "hotel") { toast("O hotel não pode girar"); return; } selected.flip = selected.flip ? undefined : true; Sprites.pop(selected); saveGame(); Audio_.sfx("small"); }
}
$("aroof").onclick = () => { if (!selected || !Sprites.ROOFT.includes(selected.t) || selected.upEnd) return; const n = ((selected.roof || 0) + 1) % Sprites.ROOFS.length; selected.roof = n || undefined; Sprites.pop(selected); saveGame(); Audio_.sfx("small"); updateTimers(); };
$("rotbtn").onclick = rotate; $("arot").onclick = rotate;
const typing = e => !!(e.target.closest && e.target.closest("input,select,textarea"));   // tecla num campo de formulário não é atalho
addEventListener("keydown", e => { if ((e.key === "r" || e.key === "R") && !e.ctrlKey && !e.metaKey && !typing(e)) rotate(); });
$("zin").onclick = () => zoomAt(1.25, W / 2, H / 2);
$("zout").onclick = () => zoomAt(.8, W / 2, H / 2);
$("zhome").onclick = () => { cam.x = 0; cam.y = CAMY; cam.z = 1; };
function renderCfg() {
  const eco = localStorage.getItem("ilha-q") === "eco", el = $("cfgp");
  el.innerHTML = `<h3 style="margin:0">Ajustes</h3>
    <label><span>Música</span><input type="range" id="vmus" min="0" max="1" step=".05" value="${Audio_.vol.mus}"></label>
    <label><span>Efeitos</span><input type="range" id="vsfx" min="0" max="1" step=".05" value="${Audio_.vol.sfx}"></label>
    <label><span>Gráficos</span><button class="btn qbtn ${eco ? "k-wood" : "k-primary"}" id="qbtn" style="height:30px;padding:0 12px">${eco ? "Econômico (mais fluido)" : "Alta qualidade"}</button></label>
    <div class="row2"><button class="btn k-primary" id="sexp">Exportar save</button><button class="btn k-wood" id="simp">Importar save</button></div>
    <label><span>Bandeira desta ilha</span><select id="flagsel" style="height:30px">${G2.FLAGS.map((n, k) => `<option value="${k}" ${((state.flags || {})[state.cur] || 0) === k ? "selected" : ""}>${n || "Sem bandeira"}</option>`).join("")}</select></label>
    <small>O jogo salva sozinho neste navegador. Para não perder nada ao trocar de aparelho, entre numa conta (botão do bonequinho, à esquerda) ou exporte o save.</small>
    <div class="row2"><button class="btn k-wood" id="shelp">Como jogar</button><button class="btn k-wood" id="rst">Reiniciar o jogo</button></div>`;
  $("vmus").oninput = e => Audio_.setVol("mus", +e.target.value);
  $("vsfx").oninput = e => { Audio_.setVol("sfx", +e.target.value); };
  $("vsfx").onchange = () => Audio_.sfx("coin");
  $("flagsel").onchange = e => G2.setFlag(state.cur, +e.target.value);
  $("qbtn").onclick = () => { localStorage.setItem("ilha-q", eco ? "hi" : "eco"); resize(); renderCfg(); };
  $("sexp").onclick = exportSave; $("simp").onclick = () => $("savefile").click(); $("shelp").onclick = () => { closePanels(); tutShow(0); };
  $("rst").onclick = () => { if (confirm("Reiniciar o jogo e apagar o progresso?" + (Online.user ? " Isso também recomeça o jogo da sua conta online." : ""))) { window.__importing = true; /* impede o save do pagehide de regravar */ localStorage.removeItem(SAVE_KEY); location.reload(); } };
}

/* ---------- save: exportar / importar ---------- */
function exportSave() {
  saveGame();
  const data = { app: "resort-tropical", exported: new Date().toISOString(), save: JSON.parse(localStorage.getItem(SAVE_KEY) || "{}") };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = "resort-tropical-save-" + new Date().toLocaleDateString("sv-SE") + ".json"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast("Save exportado! Guarde o arquivo.", "#2b8f3a");
}
function importSaveText(txt) {
  let data; try { data = JSON.parse(txt); } catch (e) { toast("Arquivo inválido (não é um save).", "#d33a2c"); return false; }
  const sv = data && (data.app === "resort-tropical" || data.app === "ilha-paraiso") ? data.save : data;   // aceita saves exportados com o nome antigo
  if (!sv || !(Array.isArray(sv.islands) || Array.isArray(sv.buildings)) || typeof sv.shells !== "number") { toast("Este arquivo não parece um save do Resort Tropical.", "#d33a2c"); return false; }
  if (!confirm("Importar este save e SUBSTITUIR o progresso atual?")) return false;
  window.__importing = true; localStorage.setItem(SAVE_KEY, JSON.stringify(sv)); location.reload(); return true;
}

/* ---------- tutorial curto (primeira vez; reabre em Ajustes) ---------- */
const TUT = () => {
  const touch = matchMedia("(pointer:coarse)").matches;
  return [
    ["Bem-vindo ao Resort Tropical!", touch ? "Arraste com um dedo para mover o mapa e use a pinça (dois dedos) para dar zoom." : "Arraste com o mouse para mover o mapa. A roda do mouse dá zoom, e os botões redondos à esquerda também."],
    ["Construa e cresça", touch ? "Abra a Loja, escolha um item e toque no mapa: aparece uma prévia verde (vermelha se não der). Toque em Construir para confirmar." : "Abra a Loja, escolha um item e clique no mapa. Verde = pode construir, vermelho = não dá. Use R para girar e Esc para cancelar."],
    ["Turistas e arcas", "Turistas chegam pelo cais. Clique nos balões deles para atender pedidos e nas arcas brilhantes para coletar conchas. Construções certas deixam todos mais felizes."],
    ["Metas e festas", "Veja a meta da história no canto, as missões e conquistas em Progresso, e o botão de lâmpada (canto inferior) para dicas. Seu jogo é salvo sozinho; em Ajustes você exporta o save."]
  ];
};
let tutI = 0;
function tutShow(i) {
  const T = TUT(); tutI = i; const [h, p] = T[i];
  document.getElementById("tut-h").textContent = h; document.getElementById("tut-p").textContent = p;
  document.getElementById("tut-d").innerHTML = T.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("");
  document.getElementById("tut-next").textContent = i === T.length - 1 ? "Começar!" : "Próximo";
  document.getElementById("tut").classList.add("on");
}
function tutClose() { document.getElementById("tut").classList.remove("on"); state.tut = 1; saveGame(); }
function tutMaybe() {
  if (state.tut) return;
  if (state.story.ch >= 1 || state.lvl > 1) { state.tut = 1; return; }                   // jogo antigo: já sabe jogar
  if (!document.getElementById("dlg").classList.contains("open") && !document.getElementById("tut").classList.contains("on")) tutShow(0);
}
document.getElementById("tut-next").onclick = () => { tutI >= TUT().length - 1 ? tutClose() : tutShow(tutI + 1); };
document.getElementById("tut-skip").onclick = tutClose;
document.getElementById("savefile").onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => importSaveText(String(r.result)); r.readAsText(f); e.target.value = ""; };
function renameIsland(i, nome) {
  nome = String(nome || "").replace(/[<>&]/g, "").trim().slice(0, 20); if (!ISLANDS[i]) return false;
  ISLANDS[i].orig = ISLANDS[i].orig || ISLANDS[i].name;
  if (!nome) nome = ISLANDS[i].orig;
  ISLANDS[i].name = nome; state.names = state.names || {};
  if (nome === ISLANDS[i].orig) delete state.names[i]; else state.names[i] = nome;
  if (i === state.cur) $("name").textContent = nome;
  saveGame(); refreshUI(); return true;
}
$("name").title = "Toque para renomear a ilha"; $("name").style.cursor = "pointer";
$("name").onclick = () => { const n = prompt("Novo nome para esta ilha (até 20 letras; vazio volta ao nome original):", ISLANDS[state.cur].name); if (n !== null) renameIsland(state.cur, n); };
$("reset").title = "Ajustes"; $("reset").onclick = () => togglePanel("cfgp");
$("accbtn").onclick = () => togglePanel("accp");
$("collect").onclick = () => { const r = state.buildings.filter(isReady); if (!r.length) return; r.forEach(b => collect(b, true)); saveGame(); refreshUI(); };
$("aup").onclick = () => { if (selected) startUpgrade(selected); };
$("aspeed").onclick = () => {
  const b = selected; if (!b) return;
  if (b.upEnd) {
    const n = Math.max(1, Math.ceil((b.upEnd - now()) / 120000));
    if (state.gold < n) { toast("Conchas douradas insuficientes"); return; }
    state.gold -= n; b.upEnd = now(); finishUpgrades(); refreshUI(); return;
  }
  if (isReady(b)) return;
  if (state.gold < 1) { toast("Conchas douradas insuficientes"); return; }
  state.gold--; b.t0 = 0; saveGame(); refreshUI();
};
$("amove").onclick = () => { if (selected) startPlacing(selected.t, selected); };
$("asell").onclick = () => {
  if (!selected) return;
  if (lastTransport(selected)) { toast("Os turistas precisam de um cais: construa outro antes"); return; }
  const r = refundOf(selected);
  if (((selected.lv || 1) > 1 || r.shells >= 500 || r.gold) && !confirm(`Vender ${DEFS[selected.t].name}${(selected.lv || 1) > 1 ? " (nível " + selected.lv + ")" : ""} por ${r.shells} conchas${r.gold ? " e " + r.gold + " douradas" : ""}? Não dá para desfazer.`)) return;
  state.shells += r.shells; state.gold += r.gold;
  state.buildings.splice(state.buildings.indexOf(selected), 1);
  selected = null; rebuildOcc(); saveGame(); refreshUI();
};
function refreshUI() {
  $("shells").textContent = state.shells; $("gold").textContent = state.gold;
  for (const k in RES) $("r-" + k).textContent = state.res[k];
  $("star").textContent = state.lvl;
  const need = xpNeed(state.lvl);
  $("xpfill").style.width = (state.xp / need * 100) + "%";
  $("xptxt").textContent = state.xp + " / " + need;
  shopEl.querySelectorAll(".item").forEach(el => {
    const d = DEFS[el.dataset.t], locked = d.lvl > state.lvl;
    el.classList.toggle("lock", locked);
    el.classList.toggle("poor", !locked && !canAfford(d));
    el.querySelector(".req").innerHTML = locked ? ico("lock") + " Nível " + d.lvl : d.season ? "Só " + SEASON_N[d.season] : "";
  });
  { const sid = seasonId(), tab = shopTabs.lastChild; tab.style.display = sid ? "" : "none"; if (!sid && shopCat === SHOP_CATS.length - 1) showCat(0); }
  const rf = selected ? refundOf(selected) : { shells: 0, gold: 0 }, rt = [rf.shells && "+" + rf.shells, rf.gold && "+" + rf.gold + " douradas"].filter(Boolean).join(" ");
  $("asell").textContent = rt ? "Vender (" + rt + ")" : "Vender";
  updateTimers();
  $("actions").style.display = selected && !tool ? "flex" : "none";
}
let toastTimer;
function toast(msg, bg) {
  const t = $("toast"); if (!bg) Audio_.sfx("err"); t.textContent = msg; t.style.background = bg || "#b3261e"; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 1600);
}
