"use strict";
/* Resort Tropical — assistente de melhorias (lâmpada) */
/* ---------- assistente de melhorias ---------- */
const catOf = t => SHOP_CATS.findIndex(c => c[1].includes(t));
const openShopAt = i => { togglePanel("shop"); showCat(Math.max(0, i)); };
function focusBuilding(b) {
  closePanels(); const d = DEFS[b.t], [wx, wy] = P(b.x + d.w / 2, b.y + d.h / 2);
  cam.x = wx; cam.y = wy; cam.z = Math.max(cam.z, 1); clampCam(); selected = b; refreshUI();
}
const cntHere = t => state.buildings.filter(b => b.t === t).length;
function advise() {
  const L = [], cur = state.cur, add = (pri, ic, t, d, label, fn) => L.push({ pri, ic, t, d, label, fn });
  const ready = state.buildings.filter(isReady).length;
  if (ready >= 3) add(90, "chest", ready + " arcas prontas", "Colete para não desperdiçar produção.", "Coletar", () => $("collect").onclick());
  const q = QUESTS.filter(x => !state.claimed[x.id] && x.cur() >= x.max).length;
  if (q) add(88, "scroll", q + (q > 1 ? " missões prontas" : " missão pronta"), "Resgate as recompensas no painel de Missões.", "Ver", () => togglePanel("quests"));
  if (shipLeft() === 0) add(85, "gift", "Remessa chegou", "Traz um item, recursos e conchas.", "Abrir", () => togglePanel("ship"));
  // melhorias de prédios que você já pode pagar
  const ups = [];
  for (const b of state.buildings) { if (b.upEnd || !DEFS[b.t].prod) continue; const u = upInfo(b); if (u && state.lvl >= u.need && canAfford(u)) ups.push({ b, u }); }
  ups.sort((a, b) => a.u.cost - b.u.cost).slice(0, 2).forEach(({ b, u }) => add(72, "up", "Melhore " + DEFS[b.t].name + " (nível " + u.to + ")", "Custa " + u.cost + " conchas e rende mais por arca.", "Ver", () => focusBuilding(b)));
  // turistas pedem algo que a ilha não oferece (agrupado)
  const gaps = [];
  for (const k in NEEDS) { const by = NEEDS[k].by, first = by.find(t => (DEFS[t].lvl || 1) <= state.lvl); if (first && !by.some(t => cntHere(t) > 0)) gaps.push({ k, first }); }
  if (gaps.length) add(78, gaps[0].k, gaps.length + (gaps.length > 1 ? " serviços em falta" : " serviço em falta"), "Turistas pedem e não têm onde ser atendidos: " + gaps.slice(0, 3).map(g => DEFS[g.first].name.toLowerCase()).join(", ") + (gaps.length > 3 ? "…" : "") + ".", "Loja", () => openShopAt(catOf(gaps[0].first)));
  // construções desbloqueadas que você ainda não tem
  const missing = ["hut", "bar", "pool", "restaurant", "spa", "hotel", "lighthouse", "heli", "fountain", "garden", "fruit"].filter(t => (DEFS[t].lvl || 1) <= state.lvl && cntHere(t) === 0 && !NEEDS_BY[t]);
  missing.slice(0, 2).forEach(t => add(50, "shop", "Construa: " + DEFS[t].name, "Já está desbloqueado e aumenta renda e estrelas.", "Loja", () => openShopAt(catOf(t))));
  // expansão do terreno
  const e = G2.expDef();
  if (e) {
    if (state.lvl >= e.lvl && state.shells >= e.cost) add(75, "leaf", "Expanda o terreno", "Mais espaço para construir (" + (e.k + 1) + "/3) por " + e.cost + " conchas.", "Expandir", () => { closePanels(); G2.askExpand(); });
    else add(28, "leaf", "Próxima expansão: " + (e.k + 1) + "/3", "Exige nível " + e.lvl + " e " + e.cost + " conchas.");
  }
  // novas ilhas e rotas
  const n = state.islands.length;
  if (n < ISLANDS.length) {
    const def = ISLANDS[n], prevExp = state.islands[n - 1].exp || 0;
    if (prevExp < NEED_EXP[n]) add(cur === n - 1 ? 66 : 40, "map", "Expanda " + ISLANDS[n - 1].name + " (" + prevExp + "/" + NEED_EXP[n] + ")", "Isso libera a compra da " + def.name + ".", cur === n - 1 ? "Expandir" : "Mapa", cur === n - 1 ? () => { closePanels(); G2.askExpand(); } : () => togglePanel("map"));
    else if (state.lvl >= def.lvl && state.shells >= def.cost) add(80, "map", "Compre a " + def.name, "Especialidade: " + SPEC[n].n + " (" + SPEC[n].d.toLowerCase() + ").", "Mapa", () => togglePanel("map"));
    else add(26, "map", def.name + " à venda em breve", "Exige nível " + def.lvl + " e " + def.cost + " conchas.");
  }
  let cheapLink = null;
  for (const [a, b] of LINKS) if (owned(a) && owned(b)) for (const k in TRANS) if (!linkHas(a, b, k) && state.lvl >= (TRANS[k].lvl || 1) && state.shells >= linkCost(b, k) && (!cheapLink || linkCost(b, k) < cheapLink.c)) cheapLink = { a, b, k, c: linkCost(b, k) };
  if (cheapLink) add(60, TRANS[cheapLink.k].ic, "Ligue " + ISLANDS[cheapLink.a].name + " e " + ISLANDS[cheapLink.b].name, TRANS[cheapLink.k].n + " por " + cheapLink.c + " conchas: +" + Math.round(TRANS[cheapLink.k].bonus * 100) + "% de renda.", "Mapa", () => togglePanel("map"));
  // arcas esperando em outras ilhas
  for (let i = 0; i < state.islands.length; i++) if (i !== cur) {
    const c = state.islands[i].buildings.filter(isReady).length;
    if (c >= 2) add(64, "chest", ISLANDS[i].name + " tem " + c + " arcas", "Visite para coletar.", "Visitar", () => { closePanels(); switchIsland(i); });
  }
  const inv = Object.values(state.inv).reduce((s, v) => s + v, 0);
  if (inv) add(62, "bag", inv + (inv > 1 ? " itens" : " item") + " no estoque", "Posicione para valorizar a ilha, sem custo.", "Estoque", () => togglePanel("inv"));
  const hireable = G2.STAFF.find(x => G2.stf(x.id) < x.cost.length && state.lvl >= x.lvl[G2.stf(x.id)] && state.shells >= x.cost[G2.stf(x.id)]);
  if (hireable) add(57, hireable.ic, (G2.stf(hireable.id) ? "Promova: " : "Contrate: ") + hireable.n, hireable.d[G2.stf(hireable.id)] + ".", "Equipe", () => G2.openProg("team"));
  const rs = G2.researchReady(); if (rs.length) add(58, "flask", "Pesquisa disponível", rs[0] + (rs.length > 1 ? " e mais " + (rs.length - 1) : "") + " — você tem conchas douradas para gastar.", "Pesquisar", () => G2.openProg("res"));
  const si = G2.starInfo(); if (si.next) add(40, "star", "Próxima estrela: faltam " + Math.max(0, si.next - si.sc) + " pontos", "Melhore prédios e decore com caminhos, esculturas e totens.", "Decorar", () => openShopAt(2));
  if (!L.length) add(1, "smile", "Tudo em dia!", "Seu resort está ótimo. Aproveite o passeio.");
  return L.sort((a, b) => b.pri - a.pri);
}
const NEEDS_BY = {};                                                // tipos já cobertos pelo aviso de necessidades
for (const k in NEEDS) NEEDS[k].by.forEach(t => { NEEDS_BY[t] = 1; });
function renderAdv() {
  const el = $("advp"), L = advise().slice(0, 8);
  el.innerHTML = `<h3>Dicas do resort</h3><div class="advh">${ISLANDS[state.cur].name} · o que vale melhorar agora</div>`;
  L.forEach(it => {
    const row = document.createElement("div"); row.className = "prow";
    row.innerHTML = `<img class="ico" src="${Sprites.iconURL(it.ic)}"><div class="tx"><b>${it.t}</b><br>${it.d}</div>`;
    if (it.fn) { const b = document.createElement("button"); b.className = "btn qbtn k-primary"; b.textContent = it.label; b.onclick = () => { it.fn(); if ($("advp").classList.contains("open")) renderAdv(); }; row.appendChild(b); }
    el.appendChild(row);
  });
}
function advBadge() { const n = advise().filter(x => x.pri >= 60).length; $("advn").textContent = n || ""; $("advbtn").classList.toggle("has", n > 0); }
$("advbtn").onclick = () => togglePanel("advp");
