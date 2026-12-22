"use strict";
/* Resort Tropical — "enquanto você estava fora" e início do jogo (carrega o save e liga o laço) */
function awaySummary() {                                           // "enquanto você estava fora": roda antes das obras serem finalizadas
  const away = now() - (state.seen || now()); if (away < 5 * 60000 || !state.story || state.story.ch < 1) return null;
  const all = state.islands.flatMap(i => i.buildings), L = [];
  const trips = (state.trips || []).filter(t => t.end <= now()).length, ups = all.filter(b => b.upEnd && b.upEnd <= now()).length, chests = all.filter(isReady).length;
  if (trips) L.push(trips + (trips > 1 ? " expedições voltaram" : " expedição voltou") + " (receba em Progresso › Expedições)");
  if (ups) L.push(ups + (ups > 1 ? " obras terminaram" : " obra terminou"));
  if (chests) L.push(chests + (chests > 1 ? " arcas estão prontas" : " arca está pronta") + (state.islands.length > 1 ? " nas suas ilhas" : ""));
  if (shipLeft() === 0) L.push("a remessa de suprimentos chegou");
  if (!L.length) return null;
  const h = Math.floor(away / 3600000), m = Math.floor(away / 60000) % 60, t = h ? h + " h" + (m ? " " + m + " min" : "") : m + " min";
  return "Bem-vindo(a) de volta! Você ficou fora " + t + ". Enquanto isso: " + L.join("; ") + ".";
}
addEventListener("pagehide", saveGame); addEventListener("visibilitychange", () => { if (document.hidden) saveGame(); });
G2.init(); loadGame(); G2.afterLoad(); { const m = awaySummary(); if (m) G2.say([["iris", m]]); }        // abre antes da história, que espera o diálogo fechar
switchIsland(state.cur);
// relógios do jogo: só ligam depois que tudo carregou
setInterval(updateTimers, 400);
setInterval(rankTick, 4000);
setInterval(() => { advBadge(); if ($("advp").classList.contains("open")) renderAdv(); }, 2500);
requestAnimationFrame(render);
