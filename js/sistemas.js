"use strict";
/* RESORT TROPICAL — camada de meta-jogo: história, estrelas do resort, conquistas, pesquisa, eventos, expansões, prestígio.
   Carregado antes do script principal; usa as variáveis globais dele só depois da inicialização. */
const G2 = (() => {
  const $$ = id => document.getElementById(id);
  const CHAR = {
    iris: { name: "Vovó Íris", look: 9 }, marina: { name: "Marina", look: 4 }, tito: { name: "Capitão Tito", look: 3 },
    flora: { name: "Dona Flora", look: 9 }, zeca: { name: "Zeca", look: 7 }, val: { name: "Valentina Brisa", look: 12 }, voce: { name: "Você", look: 0 }
  };

  /* ---------- pesquisa (conchas douradas) ---------- */
  const RESEARCH = [
    { id: "income", name: "Marketing", desc: "+8% de renda por nível", cost: [3, 5, 8, 12, 18] },
    { id: "speed", name: "Logística", desc: "−6% no tempo das arcas", cost: [3, 5, 8, 12, 18] },
    { id: "tips", name: "Hospitalidade", desc: "+12% em gorjetas e agrados", cost: [2, 4, 6, 9, 14] },
    { id: "cap", name: "Cais ampliado", desc: "+2 turistas ao mesmo tempo", cost: [4, 7, 11, 16, 24] },
    { id: "xp", name: "Treinamento", desc: "+8% de XP", cost: [3, 5, 8, 12, 18] },
    { id: "build", name: "Mutirão", desc: "−8% no tempo das obras", cost: [3, 5, 8, 12, 18] }
  ];
  const rl = id => (state.rs && state.rs[id]) || 0;

  /* ---------- história ---------- */
  const I = "iris", M = "marina", T = "tito", F = "flora", Z = "zeca", V = "val";
  const CHAPTERS = [
    { t: "A Herança", intro: [[I, "Querido neto, querida neta... se você está lendo isto, a Ilha Paraíso agora é sua. Não sobrou muito: um cais, algumas palmeiras e um guarda-sol."], [I, "Mas já foi o resort mais querido do Atlântico! As arcas douradas que aparecem sobre as construções guardam as conchas que elas rendem. Toque nelas para coletar."]],
      goal: ["Colete 3 arcas", () => state.stats.chests, 3], rw: { shells: 200, xp: 50 }, outro: [[I, "Viu? A ilha ainda respira turismo. Agora precisamos de mais atrações para os hóspedes."]] },
    { t: "Primeiros Hóspedes", intro: [[M, "Oi! Eu sou a Marina, da Ilha das Gaivotas, aqui ao lado. Vi movimento no cais e vim dar as boas-vindas!"], [M, "Os turistas pedem coisas em balões. Toque no balão para agradar na hora, ou construa o que eles querem. Turista feliz paga mais!"]],
      goal: ["Atenda 5 turistas", () => state.stats.served, 5], rw: { shells: 150, gold: 1, xp: 60 }, outro: [[M, "Você leva jeito! Chame a vovó de mestre-de-obras, ela ficaria orgulhosa."]] },
    { t: "Casa Nova", intro: [[T, "Ahoy! Capitão Tito, ao seu dispor. Turista cansado não gasta um tostão. Uma cabana para descansar resolve o problema."], [T, "Abra a Loja e construa uma Cabana. Se faltar nível, ganhe XP coletando arcas e atendendo turistas."]],
      goal: ["Construa uma cabana", () => countB("hut"), 1], pulse: "shopbtn", rw: { shells: 300, gold: 1, xp: 80 }, outro: [[T, "Bela cabana! Agora a sua ilha tem onde pernoitar."]] },
    { t: "Sombra e Sabor", intro: [[F, "Bom dia, flor! Sou a Flora. Turista adora fruta fresca e um jardim para fotografar."], [F, "Construa uma Barraca de Frutas e um Jardim. Eles também rendem frutas, que você usa para melhorar e construir coisas novas."]],
      goal: ["Construa barraca de frutas e jardim", () => (countB("fruit") > 0) + (countB("garden") > 0), 2], pulse: "shopbtn", rw: { shells: 400, gold: 2, res: { coco: 5, manga: 3 } }, outro: [[F, "Que cheirinho bom! A ilha já tem cara de resort de verdade."]] },
    { t: "Uma Visita Inesperada", intro: [[V, "Valentina Brisa, presidente da Rede Brisa de Resorts. Que ilhazinha... pitoresca. Tem um vulcão, não é? Interessante."], [V, "Fico de olho em propriedades decadentes. Esta me parece uma ótima compra. Pense nisso, querido(a)."], [M, "Cuidado com ela. A Valentina já 'comprou' metade das ilhas daqui. Mostre que o seu resort é mais que uma ruína!"]],
      goal: ["Alcance 2 estrelas de resort", () => G2.stars(), 2], rw: { shells: 800, gold: 2, xp: 150 }, outro: [[V, "Hunf. Dois estrelinhas... Não se empolgue."]] },
    { t: "Mão na Massa", intro: [[T, "Quer ver a coisa crescer de verdade? Selecione um prédio e clique em Melhorar. Ele vira uma obra e depois fica mais robusto e rende mais!"]],
      goal: ["Melhore um prédio para o nível 2", () => countLv(2), 1], rw: { shells: 600, gold: 2, xp: 200, res: { manga: 5 } }, outro: [[T, "Isso! Cada nível muda a cara do prédio. Quanto mais você melhora, mais a ilha brilha."]] },
    { t: "O Segredo do Vulcão", intro: [[F, "Minha avó dizia que o vulcão guarda a Chama Dourada. Só desperta quando a ilha está cheia de alegria."], [F, "Se você tiver muita gente feliz ao mesmo tempo, quem sabe ele conta o segredo..."]],
      goal: ["Tenha 10 turistas na ilha ao mesmo tempo", () => state.stats.maxT, 10], rw: { shells: 1000, gold: 3, xp: 300 }, outro: [[F, "Ouviu o estrondo? Ele está acordando devagarinho. Siga em frente!"]] },
    { t: "Festa na Ilha", intro: [[Z, "Eeei, é o Zeca! Chega de ilha parada. Vamos fazer um festival: música, comida e muita bebida gelada!"], [Z, "Construa um Restaurante e um Bar da Praia. Festival atrai uma multidão que paga em dobro!"]],
      goal: ["Construa restaurante e bar", () => (countB("restaurant") > 0) + (countB("bar") > 0), 2], pulse: "shopbtn", rw: { shells: 2500, gold: 3, xp: 400 }, fest: 150, outro: [[Z, "É FESTA! Aproveita, que renda em dobro por um tempo!"]] },
    { t: "A Proposta", intro: [[V, "Cem mil conchas pela ilha. Uma oferta generosa para quem não sabe administrar nada."], [I, "(A voz da vovó ecoa na carta...) \"Nenhum dinheiro paga o que esta ilha significa. Ensine essa moça a perder.\""], [T, "Vamos mostrar quem manda aqui, capitão... quer dizer, chefe!"]],
      goal: ["Tenha 4 estrelas e um hotel", () => (G2.stars() >= 4 ? 1 : 0) + (countB("hotel") > 0 ? 1 : 0), 2], rw: { shells: 6000, gold: 4, xp: 800 }, outro: [[V, "Você recusou?! Ora, ora... então teremos que competir de verdade."]] },
    { t: "Novos Horizontes", intro: [[I, "O mapa que veio com esta carta mostra outras ilhas ao redor. Uma delas, a Ilha Coral, guarda tesouros esquecidos."], [M, "Com mais de uma ilha você vira uma verdadeira empresária. Mas antes expanda o terreno da Ilha Paraíso duas vezes — olhe no Mapa!"]],
      goal: ["Expanda a Ilha Paraíso 2x e compre a Ilha Coral", () => state.islands.length, 2], pulse: "mapbtn", rw: { shells: 8000, gold: 5, xp: 1500 }, outro: [[M, "Uma nova ilha! Isso merece uma comemoração."]] },
    { t: "Cinco Estrelas", intro: [[V, "Contratei um crítico muito exigente para visitar o seu... resorte. Vai ser divertido."], [F, "Críticos pagam bem se saírem felizes. Capriche nas atrações, flor!"]],
      goal: ["Alcance 5 estrelas de resort", () => G2.stars(), 5], rw: { shells: 30000, gold: 6, xp: 3000 }, outro: [[V, "Cinco estrelas?! Impossível... quem é você?!"]] },
    { t: "A Chama Dourada", intro: [[F, "O vulcão está tremendo! A Chama Dourada responde aos prédios que alcançam a perfeição."], [I, "Faça um dos seus prédios chegar ao nível 5, filho(a). Dourado, lendário. A ilha vai cantar!"]],
      goal: ["Tenha um prédio de nível 5", () => countLv(5), 1], rw: { shells: 100000, gold: 10, xp: 8000 },
      outro: [[V, "Eu... perdi. Mas devo admitir: este é o resort mais lindo que já vi. Quero ser sua sócia, não sua rival."], [I, "Eu sabia, meu(minha) querido(a). A Ilha Paraíso está em ótimas mãos. A primeira parte desta história fecha aqui... mas o arquipélago inteiro ainda espera por você!"], [M, "Parabéns, chefe! Agora dá para 'Renascer' e recomeçar com bônus permanentes, olhe na aba Prestígio!"]] },
    // ---------- 2ª temporada: leva o jogador pelas outras ilhas até as construções do fim de jogo ----------
    { t: "Luzes da Ribalta", intro: [[Z, "Zeca de novo! Resort cinco estrelas sem música ao vivo? Nem pensar!"], [Z, "Monte um Palco. À noite rola show e os turistas dançam e deixam gorjeta!"]],
      goal: ["Construa um palco", () => countB("stage"), 1], pulse: "shopbtn", rw: { shells: 20000, gold: 4, xp: 3000 }, fest: 150, outro: [[Z, "Que som! A ilha inteira vai querer ver o show de hoje à noite."]] },
    { t: "Lagoa Azul", intro: [[M, "A Ilha Lagoa tem as águas mais calmas da região. Perfeita para remar!"], [M, "Compre a Ilha Lagoa e abra um aluguel de caiaques."]],
      goal: ["Compre a Ilha Lagoa e tenha caiaques", () => (state.islands.length >= 3 ? 1 : 0) + (countB("kayak") > 0 ? 1 : 0), 2], pulse: "mapbtn", rw: { shells: 30000, gold: 4, xp: 5000 }, outro: [[M, "Olha só quanta gente remando! Você virou referência no arquipélago."]] },
    { t: "Areia e Rede", intro: [[T, "Turista gosta de suar um pouco antes do sorvete! Que tal uma Quadra de Vôlei?"]],
      goal: ["Construa uma quadra de vôlei", () => countB("volley"), 1], pulse: "shopbtn", rw: { shells: 35000, gold: 4, res: { coco: 15, manga: 15 } }, outro: [[T, "Saque perfeito! E a torcida já tem até arquibancada."]] },
    { t: "Porto Seguro", intro: [[V, "Sócia nova, ideias novas: iates trazem turistas que gastam MUITO. Precisamos de uma Marina."], [V, "A Ilha Aurora tem o melhor porto natural. Compre-a e construa a marina."]],
      goal: ["Compre a Ilha Aurora e construa uma marina", () => (state.islands.length >= 4 ? 1 : 0) + (countB("marina") > 0 ? 1 : 0), 2], pulse: "mapbtn", rw: { shells: 60000, gold: 6, xp: 9000 }, outro: [[V, "Meu iate já tem vaga cativa. Ótimo trabalho, sócio(a)."]] },
    { t: "Splash!", intro: [[F, "As crianças pediram, flor: toboágua, balde gigante e piscina de ondas!"]],
      goal: ["Abra um parque aquático", () => countB("waterpark"), 1], pulse: "shopbtn", rw: { shells: 70000, gold: 6, xp: 12000 }, fest: 180, outro: [[F, "Ouviu os gritinhos? É o balde virando! Sucesso total."]] },
    { t: "A Joia de Cristal", intro: [[I, "A última ilha, a Cristal, era o sonho do seu avô: festas elegantes e noites de gala."], [I, "Compre a Ilha Cristal e construa um Salão de Festas."]],
      goal: ["Compre a Ilha Cristal e construa um salão de festas", () => (state.islands.length >= 5 ? 1 : 0) + (countB("eventhall") > 0 ? 1 : 0), 2], pulse: "mapbtn", rw: { shells: 120000, gold: 8, xp: 18000 }, outro: [[I, "Seu avô estaria dançando agora. Que salão lindo!"]] },
    { t: "Noite de Gala", intro: [[V, "Agora sim, o toque final de luxo: um Cassino com letreiro de neon. Os grandes resorts têm um."]],
      goal: ["Inaugure o cassino", () => countB("casino"), 1], pulse: "shopbtn", rw: { shells: 150000, gold: 8, xp: 22000 }, outro: [[V, "Fichas na mesa! Que noite memorável."]] },
    { t: "Olhando as Estrelas", intro: [[F, "Longe das luzes da cidade o céu daqui é um espetáculo. Vamos mostrar isso aos turistas!"]],
      goal: ["Construa o observatório", () => countB("observatory"), 1], pulse: "shopbtn", rw: { shells: 180000, gold: 10, xp: 26000 }, outro: [[F, "Dá para ver os anéis de Saturno! Que emoção, flor."]] },
    { t: "Paraíso Particular", intro: [[I, "Meu último pedido, querido(a): bangalôs sobre a água, como nas fotos que eu guardava."], [I, "Construa os bangalôs e leve o resort ao nível 60. Aí, sim, o arquipélago será lenda."]],
      goal: ["Tenha bangalôs e alcance o nível 60", () => (countB("bungalow") > 0 ? 1 : 0) + (state.lvl >= 60 ? 1 : 0), 2], rw: { shells: 500000, gold: 30, xp: 0 },
      outro: [[I, "Você conseguiu. O arquipélago inteiro brilha, e a vovó aqui está orgulhosa demais."], [V, "Sócio(a), foi uma honra. Agora... que tal recomeçar e fazer tudo de novo, maior ainda?"], [M, "O Renascimento já está liberado na aba Progresso!"]] }
  ];
  const MAIN_CH = 12;                                                    // fim da 1ª temporada: libera desafios e prestígio
  const countLv = n => state.islands.reduce((s, i) => s + i.buildings.filter(b => (b.lv || 1) >= n).length, 0);

  /* ---------- conquistas ---------- */
  const nb = () => state.islands.reduce((s, i) => s + i.buildings.filter(b => DEFS[b.t] && !DEFS[b.t].path && !DEFS[b.t].ground).length, 0);   // pisos e caminhos não contam
  const ACH = [
    { id: "a1", n: "Primeira arca", d: "Colete 1 arca", c: () => state.stats.chests, m: 1, rw: { shells: 100 } },
    { id: "a2", n: "Mão de ouro", d: "Colete 200 arcas", c: () => state.stats.chests, m: 200, rw: { gold: 2 } },
    { id: "a3", n: "Construtor", d: "Tenha 10 construções", c: nb, m: 10, rw: { shells: 400, xp: 100 } },
    { id: "a4", n: "Urbanista", d: "Tenha 30 construções", c: nb, m: 30, rw: { gold: 3, xp: 500 } },
    { id: "a5", n: "Reforma", d: "Um prédio nível 3", c: () => countLv(3), m: 1, rw: { gold: 2 } },
    { id: "a6", n: "Ouro puro", d: "Um prédio nível 4", c: () => countLv(4), m: 1, rw: { gold: 3, xp: 800 } },
    { id: "a7", n: "Lendário", d: "Três prédios nível 5", c: () => countLv(5), m: 3, rw: { gold: 8, xp: 4000 } },
    { id: "a8", n: "Bom anfitrião", d: "Atenda 100 turistas", c: () => state.stats.served, m: 100, rw: { shells: 500, gold: 1 } },
    { id: "a9", n: "Casa cheia", d: "Atenda 1.000 turistas", c: () => state.stats.served, m: 1000, rw: { gold: 5 } },
    { id: "a10", n: "Empresária", d: "Ganhe 250.000 conchas", c: () => state.stats.earned, m: 250000, rw: { gold: 5, xp: 2000 } },
    { id: "a11", n: "Milionária", d: "Ganhe 2.000.000 de conchas", c: () => state.stats.earned, m: 2000000, rw: { gold: 12 } },
    { id: "a12", n: "Veterana", d: "Alcance o nível 20", c: () => state.lvl, m: 20, rw: { gold: 5 } },
    { id: "a13", n: "Mestre do resort", d: "Alcance o nível 40", c: () => state.lvl, m: 40, rw: { gold: 12 } },
    { id: "a14", n: "Amigos de ilha", d: "10 corações com um vizinho", c: () => Math.max(0, ...Object.values(state.nb || {}).map(v => v.fr)), m: 10, rw: { gold: 3, res: { coco: 5, manga: 5, hibisco: 5 } } },
    { id: "a15", n: "Seis estrelas", d: "Alcance 6 estrelas de resort", c: () => G2.stars(), m: 6, rw: { gold: 6, xp: 2000 } },
    { id: "a16", n: "Colecionadora de ilhas", d: "Tenha 3 ilhas", c: () => state.islands.length, m: 3, rw: { gold: 5, shells: 20000 } },
    { id: "a17", n: "Expansão total", d: "Expanda toda a ilha inicial", c: () => (state.islands[0] || {}).exp || 0, m: 3, rw: { gold: 3, shells: 3000 } },
    { id: "a19", n: "Rotas do mar", d: "Ligue ilhas com 3 rotas (barco, ponte, helicóptero ou teleférico)", c: () => Object.values(state.links || {}).reduce((s, l) => s + Object.keys(l).length, 0), m: 3, rw: { gold: 4, shells: 15000 } },
    { id: "a20", n: "Imperatriz das ilhas", d: "Tenha as 5 ilhas", c: () => state.islands.length, m: 5, rw: { gold: 15, xp: 6000 } },
    { id: "a21", n: "Caçador de presentes", d: "Pegue 10 presentes escondidos nas festas", c: () => Object.values(state.gifts || {}).reduce((a, b) => a + b, 0), m: 10, rw: { gold: 3, shells: 20000 } },
    { id: "a22", n: "Colecionador de festas", d: "Pegue um presente de cada festa: Natal, Junina, Carnaval, Páscoa e Halloween", c: () => ["natal", "junina", "carnaval", "pascoa", "halloween"].filter(k => (state.gifts || {})[k]).length, m: 5, rw: { gold: 10, xp: 4000 } },
    { id: "a26", n: "Espírito de festa", d: "Construa um prédio de temporada em cada festa: Natal, Junina, Carnaval, Páscoa e Halloween", c: () => Object.keys(state.fest || {}).length, m: 5, rw: { gold: 6, shells: 30000 } },
    { id: "a24", n: "Lobo do mar", d: "Conclua 10 expedições", c: () => state.tripsDone || 0, m: 10, rw: { gold: 4, shells: 25000 } },
    { id: "a25", n: "Decorador de mão cheia", d: "Complete as 4 coleções de decoração", c: () => SETS.filter(s => (state.sets || {})[s.id]).length, m: 4, rw: { gold: 10, xp: 5000 } },
    { id: "a23", n: "Álbum completo", d: "Revele as 16 figurinhas do álbum de turistas", c: () => ALBUM.filter(e => state.album[e[0]]).length, m: 16, rw: { gold: 12, shells: 50000 } },
    { id: "a18", n: "Renascida", d: "Renasça uma vez", c: () => state.prestige || 0, m: 1, rw: { gold: 10 } }
  ];

  /* ---------- estrelas do resort ---------- */
  const STAR_T = [25, 120, 450, 1400, 4000, 10000];
  function score() {
    let s = 0;
    for (const isl of state.islands) for (const b of isl.buildings) {
      const d = DEFS[b.t]; if (!d) continue;
      s += ((d.cost || (d.costGold ? 6000 : 0)) / 60) * (1 + ((b.lv || 1) - 1) * .8) + (d.charm || 0) * 6;
    }
    return Math.round(s);
  }
  const stars = () => STAR_T.filter(t => score() >= t).length;
  const charm = () => state.buildings.reduce((s, b) => s + ((DEFS[b.t] || {}).charm || 0), 0);



  /* ---------- coleções de conjuntos de decoração ---------- */
  const SETS = [
    { id: "tiki", n: "Aldeia Tiki", items: ["tiki", "totem", "bonfire", "hammock"], bonus: .04, rw: { gold: 3 } },
    { id: "mar", n: "Recanto do Mar", items: ["surfboards", "dolphin", "shellsculpt", "flamingo"], bonus: .04, rw: { gold: 3 } },
    { id: "jardim", n: "Jardim Suspenso", items: ["flowerbed", "fountain", "garden", "archway"], bonus: .04, rw: { gold: 3 } },
    { id: "conforto", n: "Cantinho de Descanso", items: ["bench", "lantern", "statue", "umbrella"], bonus: .04, rw: { gold: 3 } }
  ];
  const haveT = t => state.islands.some(i => i.buildings.some(b => b.t === t));
  const setN = s => s.items.filter(haveT).length;
  const setsBonus = () => SETS.reduce((a, s) => a + ((state.sets || {})[s.id] ? s.bonus : 0), 0);
  function setsTick() {
    state.sets = state.sets || {};
    for (const s of SETS) if (!state.sets[s.id] && setN(s) === s.items.length) {
      state.sets[s.id] = true; applyReward(s.rw); Audio_.sfx("level");
      banner("Coleção completa: " + s.n + "! +" + Math.round(s.bonus * 100) + "% de renda para sempre"); saveGame(); refreshUI();
    }
  }
  function setsHTML() {
    state.sets = state.sets || {};
    const total = Math.round(setsBonus() * 100);
    return `<h3>Coleções <span style="font-weight:normal;font-size:12px">— bônus de renda: +${total}%</span></h3><p>Tenha pelo menos um de cada item do conjunto, em qualquer ilha. Ao completar, o bônus vale para sempre.</p>` + SETS.map(s => {
      const n = setN(s), ok = !!state.sets[s.id];
      return `<div class="prow ${ok ? "done" : ""}"><img class="ico" src="${Sprites.iconURL(ok ? "trophy" : "star")}"><div class="tx"><b>${s.n}</b> (${n}/${s.items.length}) ${ok ? "✔ +" + Math.round(s.bonus * 100) + "% de renda" : ""}${pbar(n, s.items.length)}`
        + `<span style="font-size:11px;line-height:1.6">${s.items.map(t => { const dd = DEFS[t], has = haveT(t); return `<span style="display:inline-block;margin:0 6px 0 0;opacity:${has ? 1 : .6}">${has ? "✔" : "○"} ${dd.name}${has || state.lvl >= (dd.lvl || 1) ? "" : " (nível " + dd.lvl + ")"}</span>`; }).join("")}</span></div></div>`;
    }).join("");
  }

  /* ---------- expedições (barco de passeio) ---------- */
  const TRIPS = [
    { id: "pesca", n: "Pescaria", min: 5, d: "Uma tarde de pesca perto da ilha.", rw: l => ({ shells: 600 + 180 * l }) },
    { id: "mergulho", n: "Mergulho no recife", min: 15, d: "Conchas, frutas e, às vezes, algo dourado.", rw: l => { const r = {}; r[["coco", "manga", "hibisco"][Math.random() * 3 | 0]] = 4 + (l / 5 | 0); const o = { shells: 1800 + 450 * l, res: r }; if (Math.random() < .3) o.gold = 1; return o; } },
    { id: "tesouro", n: "Caça ao tesouro", min: 30, d: "Um mapa antigo e uma grande recompensa.", rw: l => ({ shells: 4500 + 1000 * l, gold: Math.random() < .5 ? 2 : 1 }) }
  ];
  const tripSlots = () => 1 + (state.lvl >= 15 ? 1 : 0) + (state.lvl >= 25 ? 1 : 0);
  const tripReady = () => (state.trips || []).filter(t => t.end <= Date.now()).length;
  function tripStart(id) {
    state.trips = state.trips || [];
    if (state.trips.length >= tripSlots()) { toast("Todos os barcos estão em viagem"); return; }
    if (!transports().length) { toast("Construa um cais primeiro"); return; }
    const t = TRIPS.find(x => x.id === id); state.trips.push({ id, end: Date.now() + t.min * 60000, rw: t.rw(state.lvl) });
    Audio_.sfx("pop"); saveGame(); renderProg(true);
  }
  function tripClaim(i) {
    const t = (state.trips || [])[i]; if (!t || t.end > Date.now()) return;
    applyReward(t.rw); state.trips.splice(i, 1); state.tripsDone = (state.tripsDone || 0) + 1;
    Audio_.sfx("chest"); banner("Expedição concluída: " + rwPlain(t.rw)); saveGame(); refreshUI(); renderProg(true);
  }
  const rwPlain = r => [r.shells ? r.shells + " conchas" : "", r.gold ? r.gold + " dourada" + (r.gold > 1 ? "s" : "") : "", ...Object.entries(r.res || {}).map(([k, v]) => v + " " + k)].filter(Boolean).join(", ");
  function updateTripTimers() {                                           // atualiza relógio e barra sem refazer o painel (não perde cliques)
    const n = Date.now();
    document.querySelectorAll("#progp .tt").forEach(e => { e.textContent = fmtTime(Math.max(0, +e.dataset.e - n)); });
    document.querySelectorAll("#progp .tb").forEach(e => { const s0 = +e.dataset.s, e0 = +e.dataset.e; e.style.width = Math.max(0, Math.min(100, (n - s0) / (e0 - s0) * 100)) + "%"; });
  }
  function tripsHTML() {
    state.trips = state.trips || []; const slots = tripSlots(), nowT = Date.now();
    let h = `<h3>Expedições <span style="font-weight:normal;font-size:12px">— barcos: ${state.trips.length}/${slots}</span></h3><p>Mande o barco do cais numa viagem: ele volta sozinho, mesmo com o jogo fechado.${slots < 3 ? " Mais barcos nos níveis " + (state.lvl < 15 ? "15 e 25." : "25.") : ""}</p>`;
    state.trips.forEach((t, i) => {
      const d = TRIPS.find(x => x.id === t.id), left = t.end - nowT, ok = left <= 0;
      h += `<div class="prow ${ok ? "done" : ""}"><img class="ico" src="${Sprites.iconURL("boat")}"><div class="tx"><b>${d.n}</b> — ${ok ? "de volta!" : `volta em <span class="tt" data-e="${t.end}"></span>`}<div class="pb"><i class="tb" data-s="${t.end - d.min * 60000}" data-e="${t.end}" style="width:0%"></i></div><span style="font-size:11px">${rwPlain(t.rw)}</span></div><button class="btn qbtn" data-trip-claim="${i}" ${ok ? "" : "disabled"}>Receber</button></div>`;
    });
    h += `<div class="prow"><img class="ico" src="${Sprites.iconURL("boat")}"><div class="tx"><b>Pescar agora (jogar)</b> · 30 s<br><span style="font-size:11px">Toque nos peixes: ${fishValue()} conchas por ponto. Recorde: ${state.fishBest || 0} (bater o recorde dá +1 dourada).</span></div><button class="btn qbtn" data-fish ${fishLeft() > 0 ? "disabled" : ""}>${fishLeft() > 0 ? Math.ceil(fishLeft() / 60000) + " min" : "Jogar"}</button></div>`;
    h += TRIPS.map(t => `<div class="prow"><img class="ico" src="${Sprites.iconURL("boat")}"><div class="tx"><b>${t.n}</b> · ${t.min} min<br><span style="font-size:11px">${t.d}</span></div><button class="btn qbtn" data-trip-start="${t.id}" ${state.trips.length >= slots ? "disabled" : ""}>Enviar</button></div>`).join("");
    return h;
  }

  /* ---------- pesca interativa (minijogo de 30 s; descanso de 8 min) ---------- */
  const FISH_CD = 8 * 60000, FISH_T = 30;
  const fs = { on: false, over: false, fish: [], fx: [], t0: 0, last: 0, score: 0, gold: 0, n: 0, spawn: 0, raf: 0, el: null, cv: null, ended: 0 };
  const fishLeft = () => Math.max(0, (state.fishT || 0) + FISH_CD - Date.now());
  const fishValue = () => 30 + 10 * state.lvl;                                   // conchas por ponto
  function fishOpen() {
    if (!transports().length) { toast("Construa um cais primeiro"); return; }
    if (fishLeft() > 0) { toast("O peixe ainda está assustado: volte em " + fmtTime(fishLeft())); return; }
    closePanels(); if (fs.on) return;
    Object.assign(fs, { on: true, over: false, fish: [], fx: [], t0: performance.now(), last: performance.now(), score: 0, gold: 0, n: 0, spawn: 0, ended: 0 });
    const el = document.createElement("div"); el.id = "fishg";
    el.style.cssText = "position:fixed;inset:0;z-index:500;background:rgba(5,25,40,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:inherit";
    el.innerHTML = `<div style="color:#fff;font-weight:700;font-size:15px;text-shadow:0 1px 2px #000">Pescaria — toque nos peixes! Peixe dourado vale mais; cuidado com a bota.</div>
      <canvas width="640" height="360" style="position:static;inset:auto;display:block;width:min(92vw,640px,calc(60vh * 1.7778));height:auto;aspect-ratio:16/9;border:4px solid #7a5a30;border-radius:10px;touch-action:none;cursor:crosshair;background:#1b6f8c"></canvas>
      <div style="display:flex;gap:10px"><button class="btn k-wood" id="fishx" style="min-width:110px;width:auto;flex:none">Encerrar</button></div>`;
    document.body.appendChild(el); fs.el = el; fs.cv = el.querySelector("canvas");
    fs.cv.addEventListener("pointerdown", fishHit);
    el.querySelector("#fishx").onclick = () => fs.over ? fishClose() : fishEnd();
    fs.raf = requestAnimationFrame(fishLoop);
  }
  function fishAdd() {
    const r = Math.random(), kind = r < .08 ? "gold" : r < .2 ? "boot" : "fish", dir = Math.random() < .5 ? 1 : -1;
    const sp = kind === "gold" ? 150 + Math.random() * 90 : 55 + Math.random() * 90, sz = kind === "gold" ? 17 : 15 + Math.random() * 10;
    fs.fish.push({ kind, dir, x: dir > 0 ? -40 : 680, y0: 70 + Math.random() * 230, sp, sz, ph: Math.random() * 6, amp: 6 + Math.random() * 14, hue: [8, 28, 160, 195, 215, 330][Math.random() * 6 | 0], y: 0 });
  }
  function fishPos(f) { return [f.x, f.y]; }
  function fishHit(e) {
    if (!fs.on || fs.over) return; e.preventDefault();
    const rc = fs.cv.getBoundingClientRect(), x = (e.clientX - rc.left) * 640 / rc.width, y = (e.clientY - rc.top) * 360 / rc.height;
    let best = null, bd = 1e9;
    for (const f of fs.fish) { const d = Math.hypot(f.x - x, (f.y - y) * 1.25) - f.sz * 1.6; if (d < 14 && d < bd) { bd = d; best = f; } }
    if (!best) { fs.fx.push({ x, y, t: 0, k: "ring" }); return; }
    fs.fish.splice(fs.fish.indexOf(best), 1);
    const pts = best.kind === "gold" ? 5 : best.kind === "boot" ? -2 : 1;
    fs.score = Math.max(0, fs.score + pts); if (best.kind === "gold") fs.gold++; if (best.kind !== "boot") fs.n++;
    fs.fx.push({ x: best.x, y: best.y, t: 0, k: "txt", s: (pts > 0 ? "+" : "") + pts, c: pts < 0 ? "#ff8a7a" : best.kind === "gold" ? "#ffe066" : "#fff" });
    Audio_.sfx(best.kind === "boot" ? "pop" : "coin");
  }
  function fishEnd() {
    if (fs.over) return; fs.over = true; fs.ended = performance.now();
    const prev = state.fishBest || 0; fs.rec = prev > 0 && fs.score > prev;          // bater o próprio recorde dá 1 dourada extra
    state.fishT = Date.now(); state.fishN = (state.fishN || 0) + 1; state.fishBest = Math.max(prev, fs.score);
    const rw = { shells: fs.score * fishValue() }; if (fs.gold >= 3) rw.gold = 1; if (fs.rec) rw.gold = (rw.gold || 0) + 1;
    fs.rw = rw; if (rw.shells || rw.gold) applyReward(rw);
    Audio_.sfx(rw.shells ? "chest" : "pop"); saveGame(); refreshUI();
    const b = fs.el && fs.el.querySelector("#fishx"); if (b) b.textContent = "Fechar";
  }
  function fishClose() { if (!fs.on) return; cancelAnimationFrame(fs.raf); fs.on = false; fs.el && fs.el.remove(); fs.el = null; if (typeof renderProg === "function") renderProg(true); }
  function fishLoop(now) {
    if (!fs.on) return; fs.raf = requestAnimationFrame(fishLoop);
    const dt = Math.min(.05, (now - fs.last) / 1000); fs.last = now;
    const left = Math.max(0, FISH_T - (now - fs.t0) / 1000);
    if (!fs.over) {
      fs.spawn -= dt; if (fs.spawn <= 0 && fs.fish.length < 10) { fishAdd(); fs.spawn = .35 + Math.random() * .5; }
      if (left <= 0) fishEnd();
    }
    for (const f of fs.fish) { f.x += f.dir * f.sp * dt; f.y = f.y0 + Math.sin(now / 520 + f.ph) * f.amp; }
    fs.fish = fs.fish.filter(f => f.x > -60 && f.x < 700);
    for (const q of fs.fx) q.t += dt; fs.fx = fs.fx.filter(q => q.t < .9);
    const c = fs.cv.getContext("2d"), W = 640, H = 360;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5fc3d8"); g.addColorStop(.5, "#1f86a6"); g.addColorStop(1, "#0d3f5c"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = .12; c.fillStyle = "#fff";
    for (let k = 0; k < 4; k++) { const x = 80 + k * 160 + Math.sin(now / 1800 + k) * 20; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 50, 0); c.lineTo(x + 20, H); c.lineTo(x - 70, H); c.fill(); } c.restore();
    c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(0, 34, W, 2);
    for (let k = 0; k < 9; k++) { const x = 20 + k * 78; c.strokeStyle = "#2c7a45"; c.lineWidth = 4; c.beginPath(); c.moveTo(x, H); for (let j = 1; j <= 4; j++) c.lineTo(x + Math.sin(now / 700 + k + j) * 6, H - j * 14); c.stroke(); }
    for (const f of fs.fish) {
      c.save(); c.translate(f.x, f.y); c.scale(f.dir, 1); const s = f.sz;
      if (f.kind === "boot") { c.fillStyle = "#6b4a2b"; c.fillRect(-s * .4, -s * .7, s * .55, s * 1.2); c.beginPath(); c.ellipse(s * .1, s * .5, s * .8, s * .32, 0, 0, 7); c.fill(); c.fillStyle = "#3d2a17"; c.fillRect(-s * .4, -s * .75, s * .55, s * .2); }
      else {
        const col = f.kind === "gold" ? "#f6c230" : `hsl(${f.hue},65%,58%)`, dk = f.kind === "gold" ? "#b8860b" : `hsl(${f.hue},60%,36%)`;
        const wag = Math.sin(now / 90 + f.ph) * .35;
        c.fillStyle = dk; c.beginPath(); c.moveTo(-s * .8, 0); c.lineTo(-s * 1.5, -s * .6 + wag * s); c.lineTo(-s * 1.5, s * .6 + wag * s); c.closePath(); c.fill();
        c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s, s * .58, 0, 0, 7); c.fill();
        c.fillStyle = dk; c.beginPath(); c.moveTo(-s * .2, -s * .5); c.quadraticCurveTo(s * .1, -s * 1, s * .4, -s * .45); c.fill();
        c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.ellipse(-s * .05, s * .18, s * .7, s * .2, 0, 0, 7); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(s * .55, -s * .12, s * .17, 0, 7); c.fill(); c.fillStyle = "#111"; c.beginPath(); c.arc(s * .6, -s * .12, s * .08, 0, 7); c.fill();
        if (f.kind === "gold") { c.globalCompositeOperation = "lighter"; c.fillStyle = "rgba(255,230,120,.25)"; c.beginPath(); c.arc(0, 0, s * 1.6, 0, 7); c.fill(); }
      }
      c.restore();
    }
    for (const q of fs.fx) {
      if (q.k === "ring") { c.strokeStyle = `rgba(255,255,255,${.6 - q.t * .65})`; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, 6 + q.t * 36, 3 + q.t * 18, 0, 0, 7); c.stroke(); }
      else { c.globalAlpha = Math.max(0, 1 - q.t * 1.1); c.fillStyle = q.c; c.font = "bold 24px sans-serif"; c.textAlign = "center"; c.strokeStyle = "#0008"; c.lineWidth = 3; c.strokeText(q.s, q.x, q.y - q.t * 40); c.fillText(q.s, q.x, q.y - q.t * 40); c.globalAlpha = 1; }
    }
    c.textAlign = "left"; c.font = "bold 20px sans-serif"; c.fillStyle = "#fff"; c.strokeStyle = "#0009"; c.lineWidth = 3;
    const hud = "Pontos: " + fs.score, tm = Math.ceil(left) + " s"; c.strokeText(hud, 14, 28); c.fillText(hud, 14, 28); c.textAlign = "right"; c.strokeText(tm, W - 14, 28); c.fillText(tm, W - 14, 28);
    if (fs.over) {
      c.fillStyle = "rgba(0,20,35,.72)"; c.fillRect(120, 90, 400, 180); c.textAlign = "center"; c.fillStyle = "#fff"; c.font = "bold 28px sans-serif"; c.fillText("Fim da pescaria!", W / 2, 135);
      c.font = "18px sans-serif"; c.fillText(fs.n + " peixes · " + fs.score + " pontos" + (fs.rec ? " · NOVO RECORDE! +1 dourada" : ""), W / 2, 175);
      c.fillStyle = "#ffe066"; c.font = "bold 22px sans-serif"; c.fillText("+" + rwPlain(fs.rw || {}), W / 2, 215); c.fillStyle = "#cde"; c.font = "13px sans-serif"; c.fillText("Recorde: " + (state.fishBest || 0) + " pontos · 3 peixes dourados dão uma concha dourada", W / 2, 250);
    }
  }

  /* ---------- regata (evento rápido de tempo limitado) ---------- */
  const rg = { next: 0, r: null };
  function regataTick(t) {
    if (!rg.next) rg.next = t + 6 * 60000;
    if (rg.r && performance.now() > rg.r.t0 + rg.r.dur * 1000) rg.r = null;
    if (!rg.r && t > rg.next && !dlgOpen && state.story.ch >= 3 && dayK() > .6 && !wx.rain && !wx.bow) {
      rg.next = t + (10 + Math.random() * 8) * 60000;
      rg.r = { t0: performance.now(), dur: 40, boats: [{ lane: 0, sp: 1, k: 0, got: false }, { lane: 1, sp: 1.3, k: 1, got: false }, { lane: 2, sp: .85, k: 2, got: false }] };
      banner("Regata! Toque nos barcos a vela para ganhar prêmios"); Audio_.sfx("party");
    }
  }
  // os barcos navegam no mar em frente à ilha atual (fileiras de tiles só de água), presos ao mapa; desenhados no espaço da ilha
  function rgLane(b) {
    let ymax = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (terrain[y][x]) ymax = y;
    return ymax + 3.6 + b.lane * 1.8;
  }
  const rgPos = b => { const u = (performance.now() - rg.r.t0) / 1000 / rg.r.dur * b.sp; return P(-8 + u * (N + 16), rgLane(b)); };
  function drawRegata(c, time) {                                    // chamado dentro de at(ilha atual), depois das construções
    if (!rg.r) return; const FX = FXA(); if (!FX) return;
    for (const b of rg.r.boats) {
      if (b.got) continue; const [x, y] = rgPos(b), sp = FX.yacht(b.k, Math.floor(time / 170 + b.k * 3) % 8);
      c.drawImage(sp.cv, Math.round(x + sp.x), Math.round(y + sp.y));
      c.globalAlpha = .55 + .35 * Math.sin(time / 220 + b.k * 2); c.fillStyle = "#fff6b0"; c.beginPath(); c.arc(x + 4, y - 150, 2.5, 0, 7); c.fill(); c.globalAlpha = 1;   // brilho no topo: dá para tocar
    }
  }
  function clickRegata(sx, sy) {
    if (!rg.r) return false;
    const [gx, gy] = toWorld(sx, sy), [ox, oy] = offOf(state.cur);
    for (const b of rg.r.boats) {
      if (b.got) continue; const [x, y] = rgPos(b);
      if (Math.abs(gx - ox - x) < 42 && gy - oy < y + 18 && gy - oy > y - 155) {
        b.got = true; const lucky = b.sp > 1.2 && Math.random() < .4, sh = 300 * state.lvl + 400;
        if (lucky) state.gold++; else { state.shells += sh; state.stats.earned += sh; }
        Audio_.sfx("gift"); Sprites.fx.burst(gx, gy, "star", 18);
        banner(lucky ? "O barco veloz deixou 1 concha dourada!" : "Prêmio da regata: " + sh + " conchas!"); saveGame(); refreshUI();
        if (rg.r.boats.every(q => q.got)) rg.r = null; return true;
      }
    }
    return false;
  }

  /* ---------- temporadas (festivais do calendário) ---------- */
  // Páscoa pelo algoritmo gregoriano de Meeus; Terça de Carnaval = Páscoa - 47 dias
  function easterUTC(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = (h + l - 7 * m + 114) % 31 + 1;
    return Date.UTC(y, mo - 1, da);
  }
  const carnTue = y => easterUTC(y) - 47 * 864e5;
  const inWin = (d, full, base, a, z) => { const y = +String(full).slice(0, 4); if (!y) return false; const t = base(y), k = o => new Date(t + o * 864e5).toISOString().slice(5, 10); return d >= k(a) && d <= k(z); };
  const pascoaOn = (d, full) => inWin(d, full, easterUTC, -10, 1);   // 10 dias antes até a segunda depois da Páscoa
  const carnOn = (d, full) => inWin(d, full, carnTue, -17, 1);
  const SEASONS = [
    { id: "natal", n: "Natal na Ilha", on: d => d >= "12-15" || d <= "01-06", tip: 1.2,
      msg: "Natal na Ilha! Luzinhas, neve e presentes escondidos. Gorjetas +20%.", snow: true, gift: "presente", dance: "Ceia de Natal! Os turistas fazem uma roda e dançam.",
      gm: sh => "Presente do Papai Noel: " + sh + " conchas!", gg: "O Papai Noel deixou 1 concha dourada!" },
    { id: "junina", n: "Festa Junina", on: d => d >= "06-10" && d <= "06-30", tip: 1.15,
      msg: "Arraiá na Ilha! Bandeirinhas, fogueiras e cestas de milho escondidas. Gorjetas +15%.", gift: "cesta", dance: "Quadrilha! Os turistas formam a roda e dançam.",
      gm: sh => "Cesta junina: " + sh + " conchas!", gg: "A cesta tinha 1 concha dourada!" },
    { id: "carnaval", n: "Carnaval", on: (d, full) => carnOn(d, full), tip: 1.25,                // data real: 2 semanas antes do sábado de Carnaval até a Quarta de Cinzas
      msg: "Carnaval na Ilha! Serpentinas, confete e máscaras escondidas. Gorjetas +25%.", confetti: true, gift: "mascara", dance: "Bloco na rua! Os turistas pulam em roda.",
      gm: sh => "Máscara de Carnaval: " + sh + " conchas!", gg: "A máscara escondia 1 concha dourada!" },
    { id: "pascoa", n: "Páscoa", on: (d, full) => pascoaOn(d, full), tip: 1.15,                    // data real: 10 dias antes da Páscoa até a segunda seguinte
      msg: "Páscoa na Ilha! Ovos pintados escondidos e chocolate para todos. Gorjetas +15%.", gift: "ovo", dance: "Caça aos ovos! Os turistas fazem uma roda e dançam.",
      gm: sh => "Ovo de Páscoa: " + sh + " conchas!", gg: "O ovo tinha 1 concha dourada dentro!" },
    { id: "halloween", n: "Halloween", on: d => d >= "10-20" && d <= "11-02", tip: 1.2,
      msg: "Halloween na Ilha! Abóboras acesas, morcegos e baldes de doces escondidos. Gorjetas +20%.", gift: "doce", dance: "Baile das bruxas! Os turistas fazem uma roda assombrada.",
      gm: sh => "Balde de doces: " + sh + " conchas!", gg: "Gostosuras! O balde tinha 1 concha dourada!" }
  ];
  const season = () => { const full = todayKey(), d = full.slice(5); return SEASONS.find(s => s.on(d, full)) || null; };
  const sn = { gift: null, next: 0, flakes: null };
  const GCOL = ["#ff5a5a", "#ffd23a", "#5fd35f", "#4fb6ff", "#ff9ad5"];
  function seasonTick() {
    if (typeof seasonPack === "function") seasonPack();
    const s = season(); Audio_.setSeason(s && s.id); if (!s) { sn.gift = null; return; }
    const key = s.id + todayKey().slice(0, 4);
    if (state.seasonSeen !== key && !dlgOpen && state.story.ch >= 1) { state.seasonSeen = key; banner(s.msg); saveGame(); }
    const t = performance.now(); if (!sn.next) sn.next = t + 20000;
    if (sn.gift && t > sn.gift.t0 + 45000) sn.gift = null;
    if (!sn.dance) sn.dance = t + 50000;
    if (t > sn.dance && !dlgOpen && state.story.ch >= 2) { sn.dance = t + (90 + Math.random() * 70) * 1000; if (typeof startDance === "function" && startDance()) banner(s.dance || "Roda de dança! Turistas animados deixam gorjeta."); }
    if (!sn.gift && t > sn.next && !dlgOpen && state.story.ch >= 2) {
      sn.next = t + (110 + Math.random() * 80) * 1000;
      for (let i = 0; i < 40; i++) { const x = 3 + Math.random() * (N - 6) | 0, y = 3 + Math.random() * (N - 6) | 0; if (walkable(x, y)) { sn.gift = { x: x + .5, y: y + .5, t0: t }; break; }
      }
    }
  }
  function clickGift(sx, sy) {
    const g = sn.gift; if (!g || !season()) return false;
    const [px, py] = P(g.x, g.y), [qx, qy] = toScreen(px, py - 14);
    if (Math.hypot(sx - qx, sy - qy) > 30 * cam.z + 8) return false;
    sn.gift = null; state.gifts = state.gifts || {}; { const sid = season().id; state.gifts[sid] = (state.gifts[sid] || 0) + 1; }
    const lucky = Math.random() < .3, sh = 400 * state.lvl + 600;
    if (lucky) state.gold++; else { state.shells += sh; state.stats.earned += sh; }
    Audio_.sfx("gift"); Sprites.fx.burst(px, py - 20, "star", 20);
    const s = season(); banner(lucky ? s.gg : s.gm(sh)); saveGame(); refreshUI(); return true;
  }
  let SL = null;                                                       // lista de prédios da ilha que está sendo decorada (padrão: a ilha atual)
  function bulbs(time, fn) {                                          // luzinhas em volta dos prédios grandes
    for (const b of SL || state.buildings) {
      const df = DEFS[b.t]; if (df.ground || df.path || df.fixed || df.w * df.h < 2) continue;
      const pts = [[b.x, b.y], [b.x + df.w, b.y], [b.x + df.w, b.y + df.h], [b.x, b.y + df.h]];
      let i = 0;
      for (let e = 0; e < 4; e++) {
        const A = pts[e], B = pts[(e + 1) % 4], L = Math.max(df.w, df.h) * 2;
        for (let k = 0; k < L; k++) { const u = k / L, [px, py] = P(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u); fn(px, py, ((time / 420 | 0) + i) % 3 === 0, i++); }
      }
    }
  }
  function drawSeasonGlow(c, time, k, list) {                         // chamado pela passada aditiva da noite, uma vez por ilha
    SL = list || null; try { glowInner(c, time, k); } finally { SL = null; }
  }
  function glowInner(c, time, k) {
    const s = season(); if (!s) return;
    if (s.id === "natal") natalGlow(c, time, k);
    else if (s.id === "carnaval") bulbs(time * 2, (px, py, on, i) => { if (!on) return; c.fillStyle = GCOL[i % 5]; c.globalAlpha = .5 * k; c.beginPath(); c.arc(px, py - 3, 9, 0, 7); c.fill(); });
    else if (s.id === "halloween") propSpots((px, py) => { const f = .8 + .2 * Math.sin(time / 110 + px), g = c.createRadialGradient(px, py - 6, 2, px, py - 6, 46 * f); g.addColorStop(0, "rgba(255,150,40,.75)"); g.addColorStop(1, "rgba(255,110,20,0)"); c.globalAlpha = k; c.fillStyle = g; c.fillRect(px - 50, py - 56, 100, 100); });
    else if (s.id === "junina") bonfires(b => { const [px, py] = P(b.x + DEFS[b.t].w + .3, b.y + DEFS[b.t].h + .3), f = .85 + .15 * Math.sin(time / 90 + b.x);
      const g = c.createRadialGradient(px, py - 8, 4, px, py - 8, 90 * f); g.addColorStop(0, "rgba(255,170,60,.7)"); g.addColorStop(1, "rgba(255,120,30,0)");
      c.globalAlpha = k; c.fillStyle = g; c.fillRect(px - 100, py - 100, 200, 200); });
    c.globalAlpha = 1;
  }
  const bigB = fn => { for (const b of SL || state.buildings) { const df = DEFS[b.t]; if (df.ground || df.path || df.fixed || df.w * df.h < 2) continue; fn(b, df); } };
  const bonfires = fn => bigB(b => fn(b));
  /* ---- Natal: enfeites variados e calmos (cada prédio ganha 1 ou 2 estilos diferentes) ---- */
  const NAT_ALL = ["garland", "wreath", "baubles", "star"];
  function natalStyles(b, df) {
    const h = ((b.x * 73856093) ^ (b.y * 19349663)) >>> 0;
    if (b.t === "lighthouse") return ["star", "garland"];
    if (b.t === "dock") return ["wreath"];
    const pool = ["pool", "heli", "fountain"].includes(b.t) ? ["garland", "baubles"] : NAT_ALL;
    const a = pool[h % pool.length], c2 = pool[(h >> 4) % pool.length];
    return (b.t === "hut" || b.t === "bar") ? [a] : a === c2 ? [a] : [a, c2];
  }
  const NCOL = ["#ffd98a", "#ff9a8a", "#fff3d0", "#ffd98a"];
  function natalEach(time, fn) {                                       // fn(estilo, x, y, i, seed)
    bigB((b, df) => {
      const [x, y, w, h] = [b.x, b.y, df.w, df.h], D = P(x, y + h), C = P(x + w, y + h), B = P(x + w, y), seed = (b.x * 31 + b.y * 17) % 97;
      for (const st of natalStyles(b, df)) {
        if (st === "garland") {                                         // fio de luzinhas quentes na fachada, brilho que respira devagar
          for (const [A, Z] of [[D, C], [C, B]]) {
            fn("cord", A[0], A[1], 0, seed, Z);
            const n = Math.max(3, Math.round(Math.hypot(Z[0] - A[0], Z[1] - A[1]) / 20));
            for (let k = 0; k <= n; k++) { const u = k / n; fn("garland", A[0] + (Z[0] - A[0]) * u, A[1] + (Z[1] - A[1]) * u - 15 + Math.sin(u * 3.14159) * 6, k + seed, seed, u); }
          }
        } else if (st === "baubles") {                                  // bolas penduradas, balançando de leve
          const n = Math.max(2, Math.round(Math.hypot(B[0] - C[0], B[1] - C[1]) / 30));
          for (let k = 0; k < n; k++) { const u = (k + .5) / n; fn("bauble", C[0] + (B[0] - C[0]) * u, C[1] + (B[1] - C[1]) * u - 24, k + seed, seed, u); }
        } else if (st === "wreath") {                                   // coroa de Natal no meio da fachada
          fn("wreath", (D[0] + C[0]) / 2, (D[1] + C[1]) / 2 - 30, 0, seed, 0);
        } else if (st === "star") {                                     // estrela dourada no alto
          const m = P(x + w / 2, y + h / 2); fn("star", m[0], m[1] - (df.hgt || 60) * (b.t === "hotel" ? .9 : .8) - 16, 0, seed, 0);
        }
      }
    });
  }
  function natalDraw(c, time) {
    natalEach(time, (st, px, py, i, seed, u) => {
      if (st === "cord") { c.globalAlpha = .8; c.strokeStyle = "#2f5a34"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(px, py - 15); c.quadraticCurveTo((px + u[0]) / 2, (py + u[1]) / 2 - 3, u[0], u[1] - 15); c.stroke(); }
      else if (st === "garland") {
        if (u === 0) { c.strokeStyle = "rgba(40,70,40,.0)"; }
        const a = .72 + .28 * Math.sin(time / 1100 + i * 1.7);       // brilho suave, sem ligar/desligar
        c.globalAlpha = a; c.fillStyle = NCOL[i % 4]; c.beginPath(); c.arc(px, py, 2.4, 0, 7); c.fill();
      } else if (st === "bauble") {
        const sw = Math.sin(time / 1400 + i + seed) * 1.5, col = ["#d83a3a", "#e8b83a", "#3a7fd8"][(i + seed) % 3];
        c.globalAlpha = 1; c.strokeStyle = "rgba(60,40,20,.7)"; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py - 8); c.lineTo(px + sw, py); c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(px + sw, py + 4, 4, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.65)"; c.beginPath(); c.arc(px + sw - 1.2, py + 2.6, 1.2, 0, 7); c.fill();
      } else if (st === "wreath") {
        c.globalAlpha = 1; c.lineWidth = 4; c.strokeStyle = "#2f7a3a"; c.beginPath(); c.arc(px, py, 7, 0, 7); c.stroke();
        c.lineWidth = 1.2; c.strokeStyle = "#5fb86a"; c.beginPath(); c.arc(px, py, 7, .4, 3.4); c.stroke();
        c.fillStyle = "#d83a3a"; for (const [dx, dy] of [[-5, 4], [5, 3], [1, -7]]) { c.beginPath(); c.arc(px + dx, py + dy, 1.6, 0, 7); c.fill(); }
        c.beginPath(); c.moveTo(px, py + 7); c.lineTo(px - 5, py + 14); c.lineTo(px - 1, py + 11); c.lineTo(px, py + 15); c.lineTo(px + 1, py + 11); c.lineTo(px + 5, py + 14); c.closePath(); c.fill();
      } else if (st === "star") {
        const k = .92 + .08 * Math.sin(time / 1700 + seed);
        c.globalAlpha = 1; c.fillStyle = "#ffd23a"; c.strokeStyle = "#b8860b"; c.lineWidth = 1; c.beginPath();
        for (let q = 0; q < 10; q++) { const r = (q % 2 ? 4.5 : 11) * k, a = -1.5708 + q * .6283; c.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); }
        c.closePath(); c.fill(); c.stroke();
      }
    });
    c.globalAlpha = 1;
  }
  function natalGlow(c, time, k) {                                      // à noite: só a guirlanda e a estrela brilham, pouco
    natalEach(time, (st, px, py, i, seed) => {
      if (st === "garland") { c.fillStyle = NCOL[i % 4]; c.globalAlpha = (.18 + .1 * Math.sin(time / 1100 + i * 1.7)) * k; c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill(); }
      else if (st === "star") { c.fillStyle = "#ffd23a"; c.globalAlpha = (.28 + .06 * Math.sin(time / 1700 + seed)) * k; c.beginPath(); c.arc(px, py, 20, 0, 7); c.fill(); }
    });
    c.globalAlpha = 1;
  }

  function flags(c, time) {                                           // bandeirinhas de São João
    const FC = ["#e8453c", "#f4c430", "#3a9ad9", "#5cb85c", "#e87ab8"];
    bigB((b, df) => {
      const pts = [[b.x, b.y], [b.x + df.w, b.y], [b.x + df.w, b.y + df.h], [b.x, b.y + df.h]];
      for (let e = 0; e < 4; e++) {
        const A = P(...pts[e]), B = P(...pts[(e + 1) % 4]), L = Math.max(df.w, df.h) * 2;
        c.strokeStyle = "rgba(90,60,30,.8)"; c.lineWidth = 1; c.beginPath();
        for (let k = 0; k <= L; k++) { const u = k / L, x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * u - 6 + Math.sin(u * 3.1416) * 5; k ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.stroke();
        for (let k = 0; k < L; k++) {
          const u = (k + .5) / L, x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * u - 6 + Math.sin(u * 3.1416) * 5, sw = Math.sin(time / 350 + k + e) * 1.4;
          c.fillStyle = FC[(k + e) % 5]; c.beginPath(); c.moveTo(x - 3.5, y); c.lineTo(x + 3.5, y); c.lineTo(x + sw, y + 8); c.fill();
        }
      }
    });
  }
  function propSpots(fn) {                                            // 1 enfeite em cada borda da FRENTE do prédio (a decoração é desenhada por cima, então nunca atrás dele)
    bigB((b, df) => { const h = ((b.x * 73856093) ^ (b.y * 19349663)) >>> 0;
      for (let i = 0; i < 2; i++) { const f = .15 + ((h >>> (i * 5)) % 8) / 10, u = i ? b.x + df.w + .3 : b.x + df.w * f, v = i ? b.y + df.h * f : b.y + df.h + .3;
        const [px, py] = P(u, v); fn(px, py, (h >>> (i * 4)) % 5, i); } });
  }
  function eggs(c, time) {                                            // Páscoa: ovinhos pintados escondidos em volta dos prédios
    const FXP = window.PixelArt && PixelArt.FX; if (!FXP) return;
    c.save(); c.imageSmoothingEnabled = false;
    propSpots((px, py, k) => { const sp = FXP.egg(k, 5); c.drawImage(sp.cv, Math.round(px) + sp.x, Math.round(py - 4) + sp.y); });
    c.restore();
  }
  function lanterns(c, time) {                                        // Halloween: abóboras acesas nos cantos dos prédios
    const FXP = window.PixelArt && PixelArt.FX; if (!FXP) return;
    c.save(); c.imageSmoothingEnabled = false;
    propSpots((px, py, k, i) => { const sp = FXP.pumpkin(6 + (k & 1), (Math.floor(time / 140) + k + i * 3) % 8); c.drawImage(sp.cv, Math.round(px) + sp.x, Math.round(py) + sp.y); });
    c.restore();
  }
  function streamers(c, time) {                                      // serpentinas ondulando entre os cantos dos prédios
    const FC = ["#ff3d7f", "#ffd23a", "#3ad1ff", "#7cff5a", "#b06bff"];
    bigB((b, df) => {
      const pts = [[b.x, b.y], [b.x + df.w, b.y], [b.x + df.w, b.y + df.h], [b.x, b.y + df.h]];
      for (let e = 0; e < 4; e++) {
        const A = P(...pts[e]), B = P(...pts[(e + 1) % 4]);
        for (let r = 0; r < 2; r++) {
          c.strokeStyle = FC[(e + r * 2) % 5]; c.lineWidth = 2.2; c.beginPath();
          for (let k = 0; k <= 16; k++) { const u = k / 16, x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * u - 8 - r * 5 + Math.sin(u * 3.1416) * 6 + Math.sin(time / 260 + u * 9 + e + r * 2) * 2.2; k ? c.lineTo(x, y) : c.moveTo(x, y); }
          c.stroke();
        }
      }
    });
  }
  function drawMask(c, time, g) {
    const bob = Math.sin(time / 260) * 3, a = Math.min(1, (45000 - (performance.now() - g.t0)) / 5000), [px, py] = P(g.x, g.y);
    c.save(); c.globalAlpha = Math.max(.3, a); c.translate(px, py - 14 + bob);
    c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(0, 14 - bob, 11, 4, 0, 0, 7); c.fill();
    c.strokeStyle = "#7a5a1c"; c.lineWidth = 2; c.beginPath(); c.moveTo(10, 4); c.lineTo(15, 14); c.stroke();
    for (const [x, y, col, r] of [[-10, -10, "#ff3d7f", -.7], [0, -14, "#3ad1ff", 0], [10, -10, "#7cff5a", .7]]) { c.fillStyle = col; c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.ellipse(0, 0, 3, 9, 0, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = "#f2c230"; c.strokeStyle = "#8a6a10"; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-15, -6); c.quadraticCurveTo(0, -12, 15, -6); c.quadraticCurveTo(12, 8, 4, 8); c.quadraticCurveTo(0, 4, -4, 8); c.quadraticCurveTo(-12, 8, -15, -6); c.fill(); c.stroke();
    c.fillStyle = "#3a1a50"; for (const x of [-7, 7]) { c.beginPath(); c.ellipse(x, -1, 4, 2.6, x * .03, 0, 7); c.fill(); }
    c.fillStyle = "#fff6b0"; c.globalAlpha *= .6 + .4 * Math.sin(time / 180); c.beginPath(); c.arc(-3, -7, 1.6, 0, 7); c.arc(8, -8, 1.2, 0, 7); c.fill();
    c.restore();
  }
  function fire(c, time) {
    bonfires(b => {
      const df = DEFS[b.t], [px, py] = P(b.x + df.w + .3, b.y + df.h + .3);
      c.fillStyle = "#5a3418"; c.fillRect(px - 8, py - 2, 16, 4); c.save(); c.translate(px, py); c.rotate(.5); c.fillRect(-8, -2, 16, 3.5); c.restore();
      for (let i = 0; i < 3; i++) {
        const h = 12 + 6 * Math.sin(time / 110 + i * 2 + b.x) + i * -2, w = 6 - i;
        c.fillStyle = ["#ff7a1c", "#ffb42e", "#fff0a0"][i]; c.beginPath(); c.moveTo(px - w, py - 2); c.quadraticCurveTo(px - w, py - h * .6, px + Math.sin(time / 140 + i) * 2, py - h - 4); c.quadraticCurveTo(px + w, py - h * .6, px + w, py - 2); c.fill();
      }
    });
  }
  const FLAGS = [null, "Listras", "Sol", "Onda", "Estrela", "Coqueiro"];
  function drawFlag(c, time, i) {
    const f = (state.flags || {})[i]; if (!f) return;
    const d = (SL || state.buildings).find(b => b.t === "dock"); if (!d) return;
    const [px, py] = P(d.x + .15, d.y + 1.85), h = 74, w = 36, hh = 22;
    c.save(); c.translate(px, py);
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(0, 1, 6, 2.5, 0, 0, 7); c.fill();
    c.strokeStyle = "#e9e2d0"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke();
    c.fillStyle = "#f2c230"; c.beginPath(); c.arc(0, -h - 2, 2.6, 0, 7); c.fill();
    const wave = x => Math.sin(time / 260 + x * .18) * 2.2 * (x / w);
    c.save(); c.beginPath(); c.moveTo(0, -h + wave(0));
    for (let x = 0; x <= w; x += 4) c.lineTo(x, -h + wave(x));
    for (let x = w; x >= 0; x -= 4) c.lineTo(x, -h + hh + wave(x));
    c.closePath(); c.clip();
    const X = x => x, Y = (y, x) => -h + y + wave(x);
    if (f === 1) { for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? "#fff" : "#d8453b"; c.fillRect(0, -h + k * hh / 5, w, hh / 5 + 1); } }
    else if (f === 2) { c.fillStyle = "#2f8fc4"; c.fillRect(0, -h - 3, w, hh + 6); c.fillStyle = "#f6c945"; c.beginPath(); c.arc(w / 2, -h + hh / 2, 6, 0, 7); c.fill(); }
    else if (f === 3) { c.fillStyle = "#f4efe0"; c.fillRect(0, -h - 3, w, hh + 6); c.strokeStyle = "#2f8fc4"; c.lineWidth = 2.4; for (let k = 0; k < 3; k++) { c.beginPath(); for (let x = 0; x <= w; x += 3) c.lineTo(x, -h + 5 + k * 6 + Math.sin(x * .35) * 2); c.stroke(); } }
    else if (f === 4) { c.fillStyle = "#c5413a"; c.fillRect(0, -h - 3, w, hh + 6); c.fillStyle = "#f6e08a"; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7, a = -1.57 + k * .628; c.lineTo(w / 2 + Math.cos(a) * r, -h + hh / 2 + Math.sin(a) * r); } c.closePath(); c.fill(); }
    else if (f === 5) { c.fillStyle = "#7ccfc2"; c.fillRect(0, -h - 3, w, hh + 6); c.strokeStyle = "#3b6b2a"; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2, -h + 19); c.quadraticCurveTo(w / 2 + 2, -h + 10, w / 2, -h + 5); c.stroke(); c.fillStyle = "#3f8a3a"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(w / 2 + s * 5, -h + 6, 6, 2, s * .5, 0, 7); c.fill(); } }
    c.restore();
    c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1; c.restore();
  }
  function setFlag(i, f) { state.flags = state.flags || {}; if (f) state.flags[i] = f; else delete state.flags[i]; if (typeof saveGame === "function") saveGame(); }
  function drawSeasonWorld(c, time, noGift, giftOnly) {
    const s = season(); if (!s) return;
    if (!giftOnly) {
    if (s.id === "natal") natalDraw(c, time);
    else if (s.id === "carnaval") bulbs(time * 2, (px, py, on, i) => { c.fillStyle = GCOL[i % 5]; c.globalAlpha = on ? 1 : .45; c.beginPath(); c.arc(px, py - 3, 3, 0, 7); c.fill(); });
    if (s.id === "carnaval") streamers(c, time);
    if (s.id === "junina") { fire(c, time); flags(c, time); }
    if (s.id === "pascoa") eggs(c, time);
    if (s.id === "halloween") lanterns(c, time);
    }
    c.globalAlpha = 1;
    const g = noGift ? null : sn.gift;
    if (g && s.gift === "mascara") drawMask(c, time, g);
    else if (g && s.gift === "doce") {                                  // baldinho de abóbora cheio de doces
      const [px, py] = P(g.x, g.y), bob = Math.sin(time / 260) * 3, a = Math.min(1, (45000 - (performance.now() - g.t0)) / 5000), FXP = window.PixelArt && PixelArt.FX;
      c.save(); c.globalAlpha = Math.max(.3, a); c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(px, py, 11, 4, 0, 0, 7); c.fill();
      if (FXP) { const sp = FXP.pumpkin(10, Math.floor(time / 140) % 8), y0 = Math.round(py - 4 + bob); c.imageSmoothingEnabled = false; c.drawImage(sp.cv, Math.round(px) + sp.x, y0 + sp.y);
        c.strokeStyle = "#3a2a1a"; c.lineWidth = 1.5; c.beginPath(); c.arc(px, y0 - 18, 10, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
        [["#ff5a5a", -5], ["#5fd35f", 0], ["#b06aff", 5]].forEach(([col, dx]) => { c.fillStyle = col; c.fillRect(px + dx - 2, y0 - 22, 4, 3); }); }
      c.globalAlpha = .6 + .4 * Math.sin(time / 180); c.fillStyle = "#fff6b0"; c.beginPath(); c.arc(px + 14, py - 28 + bob, 2.4, 0, 7); c.arc(px - 14, py - 16 + bob, 1.8, 0, 7); c.fill();
      c.restore();
    }
    else if (g && s.gift === "ovo") {
      const [px, py] = P(g.x, g.y), bob = Math.sin(time / 260) * 3, a = Math.min(1, (45000 - (performance.now() - g.t0)) / 5000), FXP = window.PixelArt && PixelArt.FX;
      c.save(); c.globalAlpha = Math.max(.3, a); c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(px, py, 10, 4, 0, 0, 7); c.fill();
      if (FXP) { const sp = FXP.egg(1, 11); c.imageSmoothingEnabled = false; c.drawImage(sp.cv, Math.round(px) + sp.x, Math.round(py - 16 + bob) + sp.y); }
      c.globalAlpha = .6 + .4 * Math.sin(time / 180); c.fillStyle = "#fff6b0"; c.beginPath(); c.arc(px + 13, py - 26 + bob, 2.4, 0, 7); c.arc(px - 13, py - 16 + bob, 1.8, 0, 7); c.fill();
      c.restore();
    }
    else if (g && s.gift === "cesta") {
      const [px, py] = P(g.x, g.y), bob = Math.sin(time / 260) * 3, a = Math.min(1, (45000 - (performance.now() - g.t0)) / 5000);
      c.save(); c.globalAlpha = Math.max(.3, a); c.translate(px, py - 14 + bob);
      c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(0, 14 - bob, 11, 4, 0, 0, 7); c.fill();
      c.fillStyle = "#f2c230"; c.strokeStyle = "#8a6a10"; c.lineWidth = 1.2;
      for (const x of [-6, 0, 6]) { c.beginPath(); c.ellipse(x, -7, 3, 8, x * .04, 0, 7); c.fill(); c.stroke(); }
      c.fillStyle = "#6fae3c"; c.beginPath(); c.moveTo(-9, -4); c.quadraticCurveTo(-13, -14, -4, -16); c.quadraticCurveTo(-8, -8, -4, -2); c.fill();
      c.fillStyle = "#b8803c"; c.strokeStyle = "#5a3a14"; c.beginPath(); c.roundRect(-11, -2, 22, 13, 3); c.fill(); c.stroke();
      c.strokeStyle = "rgba(90,58,20,.6)"; c.beginPath(); c.moveTo(-11, 3); c.lineTo(11, 3); c.moveTo(-11, 7); c.lineTo(11, 7); c.stroke();
      c.globalAlpha = .6 + .4 * Math.sin(time / 180); c.fillStyle = "#fff6b0"; c.beginPath(); c.arc(14, -12, 2.4, 0, 7); c.arc(-15, -4, 1.8, 0, 7); c.fill();
      c.restore();
    } else if (g) {
      const [px, py] = P(g.x, g.y), bob = Math.sin(time / 260) * 3, a = Math.min(1, (45000 - (performance.now() - g.t0)) / 5000);
      c.save(); c.globalAlpha = Math.max(.3, a); c.translate(px, py - 14 + bob);
      c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(0, 14 - bob, 11, 4, 0, 0, 7); c.fill();
      c.fillStyle = "#d83a3a"; c.strokeStyle = "#7a1c1c"; c.lineWidth = 1.5; c.beginPath(); c.roundRect(-11, -9, 22, 20, 3); c.fill(); c.stroke();
      c.fillStyle = "#ffd23a"; c.fillRect(-2.5, -9, 5, 20); c.fillRect(-11, -1, 22, 4);
      c.beginPath(); c.ellipse(-4, -12, 5, 3.5, -.5, 0, 7); c.ellipse(4, -12, 5, 3.5, .5, 0, 7); c.stroke(); c.fill();
      c.globalAlpha = .6 + .4 * Math.sin(time / 180); c.fillStyle = "#fff6b0"; c.beginPath(); c.arc(14, -12, 2.4, 0, 7); c.arc(-15, -4, 1.8, 0, 7); c.fill();
      c.restore();
    }
  }
  function drawSnow(c, time) {
    const s = season(); if (!s || !(s.snow || s.confetti)) return;
    if (s.confetti) {
      if (!sn.conf) sn.conf = Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: .5 + Math.random() * 1.1, p: Math.random() * 6, col: GCOL[i % 5] }));
      c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const f of sn.conf) {
        const x = ((f.x * W + Math.sin(time / 700 + f.p) * 26 - cam.x * cam.z) % W + W) % W, y = ((f.y * H + time * .05 * f.s - cam.y * cam.z) % H + H) % H;   // anda junto com o mapa ao arrastar
        c.fillStyle = f.col; c.save(); c.translate(x, y); c.rotate(time / 400 * f.s + f.p); c.fillRect(-3, -1.5, 6, 3); c.restore();
      }
      c.restore(); return;
    }
    if (!sn.flakes) sn.flakes = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2, s: .4 + Math.random() * .8, p: Math.random() * 6 }));
    c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath();
    for (const f of sn.flakes) { const x = ((f.x * W + Math.sin(time / 1200 + f.p) * 18 - cam.x * cam.z) % W + W) % W, y = ((f.y * H + time * .03 * f.s - cam.y * cam.z) % H + H) % H; c.moveTo(x + f.r, y); c.arc(x, y, f.r, 0, 7); }
    c.fill(); c.restore();
  }

  /* ---------- eventos ---------- */
  const ev = { next: 0, cruise: null, confetti: 0 };
  const festOn = () => (state.festEnd || 0) > Date.now();
  function startFestival(sec) {
    state.festEnd = Date.now() + sec * 1000; Audio_.sfx("level"); saveGame();
    banner("Festival na ilha! Renda em dobro!");
  }
  function startCruise() {
    if (!transports().length) return;
    ev.cruise = { t0: performance.now(), spawned: false }; banner("Um cruzeiro está chegando!"); Audio_.sfx("pop");
  }
  let bannerT;
  function banner(txt) { const b = $$("banner"); b.textContent = txt; b.classList.add("show"); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove("show"), 3500); }

  /* ---------- diálogos ---------- */
  let dq = [], dcb = null, typing = null, dlgOpen = false, curLine = "", dchoices = null;
  function portrait(who) {
    const c = $$("dport"), g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height);
    const sp = Sprites.personSprite(CHAR[who].look, 1, "cheer", 0), k = 2.3;
    g.imageSmoothingQuality = "high"; g.drawImage(sp.cv, c.width / 2 - 20 * k - 2, c.height - 12 * k - 58 * k + 8, sp.w * k, sp.h * k);
  }
  function nextLine() {
    if (typing) { clearInterval(typing); typing = null; $$("dtext").textContent = curLine; showChoices(); return; }
    if (dchoices && dq.length === 0) return;
    if (!dq.length) { closeDlg(); return; }
    const [who, text] = dq.shift(); curLine = text; portrait(who);
    $$("dname").textContent = CHAR[who].name; $$("dtext").textContent = ""; $$("dbtns").innerHTML = "";
    let i = 0; typing = setInterval(() => { i += window.__fastDlg ? 999 : 2; $$("dtext").textContent = text.slice(0, i); if (i >= text.length) { clearInterval(typing); typing = null; showChoices(); } }, 22);
    Audio_.sfx("small");
  }
  function showChoices() {
    const box = $$("dbtns"); box.innerHTML = "";
    if (dq.length === 0 && dchoices) { dchoices.forEach(ch => { const b = document.createElement("button"); b.className = "btn"; b.textContent = ch.t; b.onclick = e => { e.stopPropagation(); dchoices = null; dq = []; dcb = null; closeDlg(); ch.fn && ch.fn(); }; box.appendChild(b); }); }
    else box.innerHTML = `<span class="more">${dq.length ? "Toque para continuar ▶" : "Toque para fechar ✔"}</span>`;
  }
  const pendingSay = [];
  function closeDlg() {
    $$("dlg").classList.remove("open"); dlgOpen = false; const f = dcb; dcb = null; f && f();
    if (!dlgOpen && pendingSay.length) { const [l, d, c] = pendingSay.shift(); say(l, d, c); }
  }
  function say(lines, done, choices) {
    if (dlgOpen) { pendingSay.push([lines, done, choices]); return; }                 // fila: nunca perde o callback de outro diálogo
    dq = lines.slice(); dcb = done; dchoices = choices || null; dlgOpen = true; $$("dlg").classList.add("open"); nextLine();
  }

  /* ---------- expansão de terreno ---------- */
  const EXP = [{ cost: 4000, lvl: 4 }, { cost: 15000, lvl: 8 }, { cost: 50000, lvl: 15 }];
  const expDef = () => { const k = (state.islands[state.cur].exp || 0), m = 1 + state.cur * .7; return k >= 3 ? null : { cost: Math.round(EXP[k].cost * m / 100) * 100, lvl: (state.cur ? ISLANDS[state.cur].lvl - 2 : 0) + EXP[k].lvl, k }; };
  function askExpand() {
    const e = expDef(); if (!e) return;
    const ok = state.lvl >= e.lvl && state.shells >= e.cost;
    say([[I, `Esta parte da ilha ainda está tomada pelo mato. Limpar e expandir o terreno custa ${e.cost} conchas e exige nível ${e.lvl}. (Expansão ${e.k + 1} de 3)`]], null,
      ok ? [{ t: `Expandir (${e.cost})`, fn: () => { state.shells -= e.cost; state.islands[state.cur].exp = e.k + 1; Audio_.sfx("upgrade");  Sprites.fx.burst(cam.x, cam.y, "star", 40); toast("Terreno expandido!", "#2b8f3a"); saveGame(); refreshUI(); } }, { t: "Agora não" }]
        : [{ t: state.lvl < e.lvl ? "Falta nível " + e.lvl : "Faltam conchas" }]);
  }
  function drawLocked(c, time) {
    const ex = state.islands[state.cur].exp || 0; if (ex >= 3) return;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = terrain[y][x]; if (t < 1 || t > 2 || zone[y][x] <= ex || occ[y][x]) continue;
      const p = P(x, y); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + 32, p[1] + 16); c.lineTo(p[0], p[1] + 32); c.lineTo(p[0] - 32, p[1] + 16); c.closePath();
      c.fillStyle = zone[y][x] === ex + 1 ? "rgba(20,50,30,.42)" : "rgba(20,40,40,.58)"; c.fill();
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (h % 3 === 0) { const q = [p[0] + (h % 17) - 8, p[1] + 17 + (h % 5)]; c.fillStyle = "rgba(10,60,20,.9)"; c.beginPath(); c.arc(q[0], q[1], 7, 0, 7); c.arc(q[0] + 6, q[1] + 2, 5, 0, 7); c.arc(q[0] - 6, q[1] + 2, 5, 0, 7); c.fill(); c.fillStyle = "rgba(60,150,60,.7)"; c.beginPath(); c.arc(q[0] - 2, q[1] - 2, 4, 0, 7); c.fill(); }
    }
  }

  /* ---------- navio de cruzeiro ---------- */
  let shipCv = null;
  function bakeShip() {
    const W = 460, H = 230, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
    const ox = 230, oy = 170; // origem: linha d'água ao centro
    const rr = (x, y, w, h, r, f, st) => { c.beginPath(); c.roundRect(ox + x, oy + y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = 1.5; c.stroke(); } };
    // casco: proa afiada à direita, popa reta à esquerda
    c.beginPath(); c.moveTo(ox - 200, oy - 22); c.lineTo(ox + 176, oy - 22); c.quadraticCurveTo(ox + 214, oy - 20, ox + 222, oy - 34);
    c.quadraticCurveTo(ox + 190, oy + 6, ox + 150, oy + 18); c.lineTo(ox - 184, oy + 18); c.quadraticCurveTo(ox - 200, oy + 4, ox - 200, oy - 22); c.closePath();
    let g = c.createLinearGradient(0, oy - 22, 0, oy + 18); g.addColorStop(0, "#2f5f9e"); g.addColorStop(1, "#173459"); c.fillStyle = g; c.fill(); c.strokeStyle = "#0e2038"; c.lineWidth = 2; c.stroke();
    // faixa vermelha na linha d'água e faixa branca superior
    c.save(); c.clip(); c.fillStyle = "#d8402f"; c.fillRect(ox - 210, oy + 8, 440, 12); c.fillStyle = "#f4f6f8"; c.fillRect(ox - 210, oy - 22, 440, 6); c.restore();
    // vigias do casco
    for (let i = 0; i < 26; i++) { c.fillStyle = "#e8f6ff"; c.beginPath(); c.arc(ox - 176 + i * 13.5, oy - 6, 2.6, 0, 7); c.fill(); }
    // deques (brancos, afunilando para a proa)
    const decks = [[-182, 346, 24], [-166, 306, 24], [-146, 250, 22]];
    decks.forEach(([x, w, h], d) => {
      const y = -22 - 24 * (d + 1) + (d === 2 ? -10 : 0), hh = d === 2 ? h + 12 : h;
      g = c.createLinearGradient(0, oy + y, 0, oy + y + h); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#dfe7ee");
      rr(x, y, w, hh, 4, g, "#8d9bad");
      // varanda/ cabines com janelas azuis e divisórias
      const n = Math.floor((w - 16) / 14);
      for (let k = 0; k < n; k++) { const wx = x + 10 + k * 14; rr(wx, y + 6 + (hh - h), 8, 9, 2, "#5db6e3", "#2b5b80"); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(ox + wx + 1, oy + y + 7 + (hh - h), 3, 3); }
      // corrimão
      c.strokeStyle = "#9aa6b4"; c.lineWidth = 1; c.beginPath(); c.moveTo(ox + x, oy + y - 1); c.lineTo(ox + x + w, oy + y - 1); c.stroke();
      c.fillStyle = "#d8402f"; c.fillRect(ox + x, oy + y + hh - 3, w, 3);
    });
    // deck de piscina no topo (com toldo listrado)
    rr(-110, -118, 150, 14, 3, "#f4f6f8", "#8d9bad");
    rr(-100, -124, 54, 8, 2, "#54c8e8", "#2b7ea0");
    for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? "#ff6a3a" : "#fff"; c.fillRect(ox - 34 + k * 9, oy - 130, 9, 8); }
    // ponte de comando
    rr(40, -144, 90, 26, 5, "#fff", "#8d9bad");
    for (let k = 0; k < 6; k++) rr(46 + k * 13.5, -138, 10, 9, 2, "#2c7fb0", "#173c58");
    c.fillStyle = "#c33"; c.fillRect(ox + 40, oy - 120, 90, 3);
    // mastro + radar
    c.strokeStyle = "#445"; c.lineWidth = 2; c.beginPath(); c.moveTo(ox + 96, oy - 144); c.lineTo(ox + 96, oy - 176); c.stroke();
    c.fillStyle = "#e5e9ee"; c.beginPath(); c.ellipse(ox + 96, oy - 170, 12, 3, 0, 0, 7); c.fill();
    // chaminés amarelas com faixa e logo
    for (const fx of [-60, -18]) {
      c.beginPath(); c.moveTo(ox + fx, oy - 128); c.lineTo(ox + fx + 30, oy - 128); c.lineTo(ox + fx + 26, oy - 170); c.lineTo(ox + fx + 4, oy - 170); c.closePath();
      let h2 = c.createLinearGradient(ox + fx, 0, ox + fx + 30, 0); h2.addColorStop(0, "#f6c93a"); h2.addColorStop(1, "#d99b17"); c.fillStyle = h2; c.fill(); c.strokeStyle = "#8a5a0a"; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#1c3a63"; c.fillRect(ox + fx + 3, oy - 172, 24, 8);
      c.fillStyle = "#fff"; c.beginPath(); c.arc(ox + fx + 15, oy - 150, 6, 0, 7); c.fill(); c.fillStyle = "#e8452f"; c.beginPath(); c.arc(ox + fx + 15, oy - 150, 3.2, 0, 7); c.fill();
    }
    // botes salva-vidas laranja
    for (let k = 0; k < 7; k++) { const bx = -150 + k * 36; c.beginPath(); c.ellipse(ox + bx + 12, oy - 56, 14, 5, 0, 0, Math.PI); c.fillStyle = "#ff7a1a"; c.fill(); c.strokeStyle = "#7a3000"; c.lineWidth = 1; c.stroke(); }
    // proa: mastro de bandeira
    c.strokeStyle = "#556"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ox + 206, oy - 34); c.lineTo(ox + 206, oy - 62); c.stroke();
    return { cv, ox, oy };
  }
  function drawShip(c, x, y, time) {
    if (!shipCv) shipCv = bakeShip();
    const { cv, ox, oy } = shipCv, bob = Math.sin(time / 700) * 2.5, roll = Math.sin(time / 1100) * .006;
    // sombra/reflexo na água
    c.save(); c.translate(x, y); c.scale(.8, .8);
    c.fillStyle = "rgba(8,40,70,.28)"; c.beginPath(); c.ellipse(0, 24, 215, 10, 0, 0, 7); c.fill();
    // esteira: espuma que se estende para trás (esquerda, pois o navio vai para a esquerda ao sair; usa sinal fixo)
    for (let i = 0; i < 16; i++) { const ph = ((time / 2200) + i / 16) % 1, wx = -200 - ph * 190, wy = 16 + Math.sin(i * 2 + time / 400) * 2;
      c.globalAlpha = (1 - ph) * .55; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(wx, wy, 26 * (1 - ph * .4), 4 + ph * 4, 0, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    // navio
    c.save(); c.translate(0, bob); c.rotate(roll); c.drawImage(cv, -ox, -oy);
    // bandeirolas ao vento
    const fx0 = 206, fy0 = -62;
    for (let k = 0; k < 2; k++) { const sw = Math.sin(time / 180 + k) * 3; c.fillStyle = k ? "#f2c230" : "#d8402f"; c.beginPath(); c.moveTo(fx0, fy0 + k * 8); c.quadraticCurveTo(fx0 - 12, fy0 + k * 8 + sw, fx0 - 24, fy0 + 3 + k * 8 + sw); c.lineTo(fx0, fy0 + 7 + k * 8); c.fill(); }
    // fumaça das chaminés
    for (const fx of [-45, -3]) for (let i = 0; i < 6; i++) { const ph = ((time / 3200) + i / 6) % 1; c.globalAlpha = (1 - ph) * .5; c.fillStyle = "#eee"; c.beginPath(); c.arc(fx - ph * 60, -172 - ph * 50, 5 + ph * 16, 0, 7); c.fill(); }
    // luzes piscando no mastro
    c.globalAlpha = .6 + .4 * Math.sin(time / 300); c.fillStyle = "#ff3030"; c.beginPath(); c.arc(96, -176, 2.5, 0, 7); c.fill();
    c.restore(); c.globalAlpha = 1;
    // espuma na proa e linha d'água
    c.fillStyle = "rgba(255,255,255,.85)";
    for (let i = 0; i < 12; i++) { const fx = -200 + i * 36 + Math.sin(time / 300 + i) * 4, fy = 18 + bob + Math.sin(time / 260 + i * 1.7) * 1.5; c.beginPath(); c.ellipse(fx, fy, 22, 3.5, 0, 0, 7); c.fill(); }
    c.beginPath(); c.ellipse(188, 12, 26, 7, 0, 0, 7); c.fill();
    c.restore();
  }
  const cruisePos = p => { const sx = -3300, ax = -1500; if (p < .3) return sx + (ax - sx) * (1 - Math.pow(1 - p / .3, 2)); if (p < .75) return ax; return ax + (sx - ax) * Math.pow((p - .75) / .25, 2); };

  /* ---------- interface ---------- */
  const CSS = `
  #dlg{position:fixed;inset:0;background:rgba(10,30,50,.5);display:none;align-items:flex-end;justify-content:center;z-index:50;padding-bottom:90px}
  #dlg.open{display:flex}
  .dbox{display:flex;gap:14px;align-items:flex-end;width:min(720px,94vw);padding:12px 18px;cursor:pointer}
  #dport{position:static;width:110px;height:150px;flex:none;margin-top:-70px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.4))}
  .dtxt{flex:1;min-height:92px}.dtxt b{font-size:17px;color:#7a3a00}.dtxt p{font-size:16px;margin:6px 0;min-height:56px;line-height:1.35}
  #dbtns{display:flex;gap:8px;justify-content:flex-end;align-items:center}#dbtns .btn{width:auto;height:36px;font-size:14px;padding:0 14px}.more{font-size:12px;color:#8a5a2b;font-weight:bold}
  #goal{position:fixed;right:10px;top:10px;width:250px;cursor:pointer;padding:8px 12px;z-index:5}
  #goal small{color:#8a5a2b;font-weight:bold}#goal .g{font-size:13px;font-weight:bold;margin:2px 0 4px}
  #goal .bar{height:12px;background:#d9b977;border:2px solid #8a5a2b;border-radius:7px;overflow:hidden;position:relative}#goal .bar i{display:block;height:100%;background:linear-gradient(#a6f08a,#3aa53f)}
  #banner{position:fixed;top:96px;left:50%;transform:translate(-50%,-30px);background:linear-gradient(#ffe36a,#ffb21f);color:#5a2a00;font-weight:bold;font-size:20px;padding:10px 26px;border-radius:14px;border:3px solid #8a5200;opacity:0;transition:.4s;pointer-events:none;z-index:6;box-shadow:0 4px 0 #6a3d00}
  #banner.show{opacity:1;transform:translate(-50%,0)}
  #festbar{position:fixed;top:96px;right:10px;display:none;z-index:5;padding:4px 12px;font-weight:bold;font-size:14px}
  #stars{font-size:13px;font-weight:bold;color:#b07a00;margin-top:2px;white-space:nowrap}
  .pulse{animation:pls .9s infinite}@keyframes pls{0%,100%{transform:scale(1);box-shadow:0 0 0 2px #4a2e0e,0 4px 0 2px #4a2e0e}50%{transform:scale(1.08);box-shadow:0 0 0 3px #ffd23a,0 0 18px 6px #ffd23a}}
  #progp .tabs{display:flex;gap:6px;flex-wrap:wrap}#progp .tabs .btn{width:auto;height:30px;font-size:13px;padding:0 10px}#progp .tabs .btn.on{background:linear-gradient(#fff3a0,#ffd23a)}
  .prow{display:flex;gap:10px;align-items:center;border:2px solid #d9b977;border-radius:9px;background:#fffbe9;padding:6px 10px;font-size:13px}
  .prow.done{background:#e6f7da;border-color:#6bbf4a}.prow .tx{flex:1}.prow b{font-size:14px}.prow .pb{height:8px;background:#d9b977;border-radius:5px;overflow:hidden;margin-top:3px}.prow .pb i{display:block;height:100%;background:#3aa53f}
  .prow .btn{width:auto;height:30px;font-size:12px;padding:0 10px}.pip{letter-spacing:2px;color:#d98a00}
  #daily{position:fixed;inset:0;background:rgba(10,30,50,.55);display:none;align-items:center;justify-content:center;z-index:45}
  #daily.open{display:flex}
  #daily .dbx2{padding:16px 20px;width:min(640px,94vw);text-align:center}
  #daily h2{margin:0 0 4px;color:#7a3a00}#daily p{margin:4px 0 10px;font-size:14px}
  .ddays{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:12px}
  .dday{border:3px solid #d9b977;border-radius:10px;background:#fffbe9;padding:6px 2px;font-size:11px;font-weight:bold;min-height:78px;display:flex;flex-direction:column;align-items:center;gap:3px}
  .dday.past{background:#e6f7da;border-color:#6bbf4a;opacity:.8}.dday.today{border-color:#e08a00;background:#fff1c2;transform:scale(1.07);box-shadow:0 0 14px 3px #ffd23a}
  .dday .em{font-size:22px}`;
  function buildUI() {
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    document.body.insertAdjacentHTML("beforeend", `<div id="dlg"><div class="dbox card"><canvas id="dport" width="110" height="150"></canvas><div class="dtxt"><b id="dname"></b><p id="dtext"></p><div id="dbtns"></div></div></div></div>
      <div id="daily"><div class="dbx2 card"><h2>Bônus diário</h2><p id="dsub"></p><div class="ddays" id="ddays"></div><button class="btn" id="dclaim" style="width:auto;padding:0 28px;height:44px;font-size:17px">Resgatar</button></div></div>
      <div id="goal" class="card"></div><div id="banner"></div><div id="festbar" class="card"></div>`);
    $$("dlg").onclick = nextLine; $$("dclaim").onclick = dailyClaim;
    addEventListener("keydown", e => { if (dlgOpen && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); nextLine(); } });
    $$("goal").onclick = () => { tab = "story"; togglePanel("progp"); };
    $$("bottom").insertAdjacentHTML("afterbegin", `<div id="progp" class="card panel col"></div>`);
    $$("dock").insertAdjacentHTML("afterbegin", `<button class="btn dbtn" id="progbtn"><img class="ico" data-ico="trophy"> Progresso<b class="badge" id="progn"></b></button>`);
    $$("progbtn").querySelector("img").src = Sprites.iconURL("trophy");
    $$("progbtn").onclick = () => togglePanel("progp");
    $$("lvl").insertAdjacentHTML("afterend", `<div id="stars"></div>`);
  }

  /* ---------- álbum de turistas ---------- */
  const ALBUM = [
    ["l0", 0, "Seu Tonico", "Veio pescar e nunca trouxe a vara."],
    ["l1", 1, "Dona Jurema", "Conhece o nome de todas as conchas."],
    ["l2", 2, "Caíque", "Promete acordar cedo pra ver o sol nascer."],
    ["l3", 3, "Bento", "Coleciona chapéus de todas as ilhas."],
    ["l4", 4, "Marina", "Desenha o vulcão do mesmo ângulo todo dia."],
    ["l5", 5, "Iracema", "Sabe quando vai chover antes das nuvens."],
    ["l6", 6, "Valdir", "Joga dominó até a maré subir."],
    ["l7", 7, "Luna", "Escreve cartas e solta em garrafas."],
    ["l8", 8, "Zeca", "Toca violão em troca de água de coco."],
    ["l9", 9, "Cida", "Tirou férias pela primeira vez em 11 anos."],
    ["l10", 10, "Nilo", "Procura um tesouro com um mapa de padaria."],
    ["l11", 11, "Flora", "Conversa com os hibiscos. Eles melhoram."],
    ["l12", 12, "Visitante VIP", "Chega de helicóptero e não diz o sobrenome."],
    ["critico", 3, "O Crítico", "Paga 2,5x e anota tudo num caderninho."],
    ["influencer", 7, "Influencer", "Um story e chegam mais dois turistas."],
    ["mochileiro", 10, "Mochileiro", "Gasta pouco, lembra para sempre."]
  ];
  const ALB_RW = [[4, { shells: 3000 }], [8, { shells: 12000, gold: 5 }], [12, { shells: 40000, gold: 12 }], [16, { shells: 150000, gold: 30 }]];
  const albN = () => ALBUM.filter(e => state.album[e[0]]).length;
  const albReady = () => ALB_RW.filter(([n]) => albN() >= n && !state.albumRw[n]).length;
  function albumSeen(a) {
    for (const k of ["l" + a.look, a.kind]) {
      const e = ALBUM.find(x => x[0] === k); if (!e) continue;
      if (!state.album[k]) toast("Nova figurinha no álbum: " + e[2], "#1d8a98");
      state.album[k] = (state.album[k] || 0) + 1;
    }
  }
  const albImg = {};
  function albumHTML() {
    const n = albN();
    let h = `<h3>Álbum de turistas (${n}/${ALBUM.length}) <span style="font-weight:normal;font-size:12px">— atenda um turista para revelar</span></h3><div class="alb">`;
    h += ALBUM.map(([k, look, name, bio]) => {
      const c = state.album[k] || 0, src = albImg[look] = albImg[look] || Sprites.personSprite(look, 1, "idle", 0).cv.toDataURL();
      return `<div class="fig ${c ? "" : "no"}"><img src="${src}" alt=""><b>${c ? name : "???"}</b><small>${c ? bio : "Ainda não visitou"}</small></div>`; }).join("") + "</div>";
    h += ALB_RW.map(([m, rw]) => { const got = state.albumRw[m], ok = n >= m;
      return `<div class="prow ${got ? "done" : ""}"><img class="ico" src="${Sprites.iconURL(got ? "trophy" : "gift")}"><div class="tx"><b>${m} figurinhas</b><br><span style="font-size:11px">${rwText(rw)}</span>${ok ? "" : pbar(n, m)}</div>${got ? "<b>✔</b>" : `<button class="btn qbtn" data-alb="${m}" ${ok ? "" : "disabled"}>Resgatar</button>`}</div>`; }).join("");
    return h;
  }
  function albumClaim(m) {
    const r = ALB_RW.find(x => x[0] === m); if (!r || state.albumRw[m] || albN() < m) return;
    state.albumRw[m] = true; applyReward(r[1]); Audio_.sfx("level"); saveGame(); refreshUI(); renderProg(true);
  }

  /* ---------- desafios do resort (depois da história) ---------- */
  const CHAL_T = [
    { k: "served", t: n => "Atender " + n + " turistas", st: "served", base: 20 },
    { k: "chests", t: n => "Coletar " + n + " arcas", st: "chests", base: 25 },
    { k: "appeased", t: n => "Resolver " + n + " pedidos de turistas", st: "appeased", base: 15 },
    { k: "earned", t: n => "Faturar " + n.toLocaleString("pt-BR") + " conchas", st: "earned", base: 4000 }
  ];
  const chalOpen = () => state.story.ch >= MAIN_CH;
  function chalMake(avoid) {
    const done = state.chalDone || 0, pool = CHAL_T.filter(t => !avoid.includes(t.k)), t = pool[Math.random() * pool.length | 0] || CHAL_T[0];
    const mult = (1 + done * .2) * (t.k === "earned" ? Math.max(1, state.lvl / 4) : 1), need = Math.round(t.base * mult / 5) * 5 || t.base;
    return { k: t.k, need, base: state.stats[t.st] || 0, shells: Math.round(1500 * (1 + done * .15) + state.lvl * 350), gold: 1 + (done % 5 === 4 ? 2 : 0) };
  }
  function chalEnsure() {
    if (!chalOpen()) return;
    state.chal = state.chal || [];
    while (state.chal.length < 3) state.chal.push(chalMake(state.chal.map(c => c.k)));
  }
  const chalCur = c => Math.min(c.need, Math.max(0, (state.stats[CHAL_T.find(t => t.k === c.k).st] || 0) - c.base));
  const chalReady = () => chalOpen() ? (state.chal || []).filter(c => chalCur(c) >= c.need).length : 0;
  function chalClaim(i) {
    const c = state.chal && state.chal[i]; if (!c || chalCur(c) < c.need) return;
    applyReward({ shells: c.shells, gold: c.gold }); state.chalDone = (state.chalDone || 0) + 1;
    state.chal.splice(i, 1); chalEnsure(); Audio_.sfx("level"); saveGame(); refreshUI(); renderProg(true);
  }
  function chalHTML() {
    if (!chalOpen()) return `<h3>Desafios</h3><p>Termine a história principal para liberar desafios sem fim.</p>`;
    chalEnsure();
    return `<h3>Desafios do resort <span style="font-weight:normal;font-size:12px">— concluídos: ${state.chalDone || 0}</span></h3>` + state.chal.map((c, i) => {
      const t = CHAL_T.find(x => x.k === c.k), cur = chalCur(c), ok = cur >= c.need;
      return `<div class="prow ${ok ? "done" : ""}"><img class="ico" src="${Sprites.iconURL(ok ? "trophy" : "star")}"><div class="tx"><b>${t.t(c.need)}</b> (${Math.floor(cur).toLocaleString("pt-BR")}/${c.need.toLocaleString("pt-BR")})${pbar(cur, c.need)}<span style="font-size:11px">${rwText({ shells: c.shells, gold: c.gold })}</span></div><button class="btn qbtn" data-chal="${i}" ${ok ? "" : "disabled"}>Resgatar</button></div>`; }).join("");
  }
  let tab = "story", progSig = "";
  const pbar = (c, m) => `<div class="pb"><i style="width:${Math.min(100, c / m * 100)}%"></i></div>`;
  function progDots() {                                            // bolinha vermelha na aba que tem algo para receber
    const n = { chal: chalReady(), trip: tripReady(), album: albReady() };
    document.querySelectorAll("#progp [data-tab]").forEach(b => { let d = b.querySelector(".tdot"); const k = n[b.dataset.tab] || 0;
      if (!k) { if (d) d.remove(); return; } if (!d) { d = document.createElement("i"); d.className = "tdot"; b.appendChild(d); } d.title = k + " para receber"; });
    return n.chal + n.trip + n.album;
  }
  function renderProg(force) {
    const el = $$("progp"); if (!el.classList.contains("open") && !force) return;
    let h = `<div class="tabs">${[["story", "História"], ["ach", "Conquistas"], ["chal", "Desafios"], ["sets", "Coleções"], ["trip", "Expedições"], ["album", "Álbum"], ["res", "Pesquisa"], ["team", "Equipe"], ["pre", "Prestígio"]].map(([k, n]) => `<button class="btn ${tab === k ? "on" : ""}" data-tab="${k}">${n}</button>`).join("")}</div>`;
    if (tab === "story") {
      h += `<h3>Capítulos</h3>`;
      CHAPTERS.forEach((c, i) => {
        const done = i < state.story.ch, now_ = i === state.story.ch;
        if (i > state.story.ch) { h += `<div class="prow" style="opacity:.5"><img class="ico" src="${Sprites.iconURL("lock")}"><div class="tx"><b>Capítulo ${i + 1}</b> · ???</div></div>`; return; }
        const [txt, cur, max] = c.goal, cv = Math.min(cur(), max);
        h += `<div class="prow ${done ? "done" : ""}"><img class="ico" src="${Sprites.iconURL(done ? "star" : "book")}"><div class="tx"><b>${i + 1}. ${c.t}</b><br>${txt}${now_ ? ` — ${Math.floor(cv)}/${max}${pbar(cv, max)}` : " ✔"}<br><span style="font-size:11px">Recompensa: ${rwText(c.rw)}</span></div></div>`;
      });
      if (state.story.ch >= MAIN_CH) h += `<p>História principal concluída! Continue expandindo, pesquisando e conquistando.</p>`;
    } else if (tab === "ach") {
      h += `<h3>Conquistas (${Object.keys(state.ach).length}/${ACH.length})</h3>` + ACH.map(a => { const c = Math.min(a.c(), a.m), d = !!state.ach[a.id];
        return `<div class="prow ${d ? "done" : ""}"><img class="ico" src="${Sprites.iconURL(d ? "trophy" : "lock")}"><div class="tx"><b>${a.n}</b> — ${a.d}${d ? " ✔" : ` (${Math.floor(c)}/${a.m})${pbar(c, a.m)}`}<br><span style="font-size:11px">${rwText(a.rw)}</span></div></div>`; }).join("");
    } else if (tab === "sets") {
      h += setsHTML();
    } else if (tab === "trip") {
      h += tripsHTML();
    } else if (tab === "chal") {
      h += chalHTML();
    } else if (tab === "album") {
      h += albumHTML();
    } else if (tab === "res") {
      h += `<h3>Pesquisa <span style="font-weight:normal;font-size:12px">— gaste conchas douradas</span></h3>` + RESEARCH.map(r => {
        const l = rl(r.id), max = r.cost.length, cost = r.cost[l];
        return `<div class="prow"><img class="ico" src="${Sprites.iconURL("flask")}"><div class="tx"><b>${r.name}</b> <span class="pip">${"●".repeat(l)}${"○".repeat(max - l)}</span><br>${r.desc}</div>${l >= max ? "<b>MÁX</b>" : `<button class="btn" data-res="${r.id}" ${state.gold >= cost ? "" : "disabled"}>${ico("gold")} ${cost}</button>`}</div>`; }).join("");
    } else if (tab === "team") {
      h += `<h3>Equipe <span style="font-weight:normal;font-size:12px">— funcionários trabalham por você</span></h3>` + STAFF.map(s => {
        const l = stf(s.id), max = l >= STF_MAX, need = !max && state.lvl < s.lvl[l];
        return `<div class="prow"><img class="ico" src="${Sprites.iconURL(s.ic)}"><div class="tx"><b>${s.n}</b> <span class="pip">${"●".repeat(l)}${"○".repeat(STF_MAX - l)}</span><br>${l ? s.d[l - 1] : "Ainda não contratado(a)"}${max ? "" : `<br><span style="font-size:11px">Próximo: ${s.d[l]}</span>`}</div>${max ? "<b>MÁX</b>" : `<button class="btn qbtn" data-hire="${s.id}" ${need || state.shells < s.cost[l] ? "disabled" : ""}>${need ? "Nível " + s.lvl[l] : (l ? "Promover " : "Contratar ") + ico("shell") + " " + s.cost[l]}</button>`}</div>`; }).join("");
    } else {
      const ready = state.story.ch >= CHAPTERS.length, p = state.prestige || 0;
      h += `<h3>Prestígio</h3><p>Renascer reinicia ilhas, prédios e nível, mas mantém conquistas, pesquisas, vizinhos e conchas douradas. Cada renascimento dá <b>+25% de renda permanente</b>, conchas iniciais extras e conchas douradas.</p>
        <div class="prow"><img class="ico" src="${Sprites.iconURL("crown")}"><div class="tx"><b>Renascimentos: ${p}</b> · bônus atual: +${p * 25}% de renda</div><button class="btn" id="rebirth" ${ready ? "" : "disabled"}>${ready ? "Renascer" : "Termine a história"}</button></div>`;
    }
    const sig = h + state.gold; if (!force && sig === progSig) { updateTripTimers(); return; } progSig = sig; el.innerHTML = h;
    el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; renderProg(true); });
    progDots();
    el.querySelectorAll("[data-res]").forEach(b => b.onclick = () => { const r = RESEARCH.find(x => x.id === b.dataset.res), l = rl(r.id), c = r.cost[l]; if (state.gold < c) return; state.gold -= c; state.rs[r.id] = l + 1; Audio_.sfx("upgrade"); saveGame(); refreshUI(); renderProg(true); });
    updateTripTimers();
    el.querySelectorAll("[data-trip-start]").forEach(b => b.onclick = () => tripStart(b.dataset.tripStart));
    el.querySelectorAll("[data-fish]").forEach(b => b.onclick = fishOpen);
    el.querySelectorAll("[data-trip-claim]").forEach(b => b.onclick = () => tripClaim(+b.dataset.tripClaim));
    el.querySelectorAll("[data-chal]").forEach(b => b.onclick = () => chalClaim(+b.dataset.chal));
    el.querySelectorAll("[data-alb]").forEach(b => b.onclick = () => albumClaim(+b.dataset.alb));
    el.querySelectorAll("[data-hire]").forEach(b => b.onclick = () => hire(b.dataset.hire));
    const rb = $$("rebirth"); if (rb) rb.onclick = () => say([[I, "Renascer vai recomeçar suas ilhas do zero, mas você ganha +25% de renda para sempre e um bom estoque inicial. Tem certeza?"]], null, [{ t: "Renascer", fn: rebirth }, { t: "Cancelar" }]);
  }
  function rebirth() {
    state.prestige = (state.prestige || 0) + 1; const p = state.prestige;
    state.gold += 5 * p; state.shells = 800 + 3000 * p; state.res = { coco: 0, manga: 0, hibisco: 0 }; state.lvl = 1; state.xp = 0; state.inv = {};
    state.islands = [{ buildings: starter(), exp: 0 }]; state.links = {}; state.cur = 0; state.shipT = 0; state.festEnd = 0;
    saveGame(); switchIsland(0); banner("Renascimento " + p + "! +" + p * 25 + "% de renda");
  }


  /* ---------- bônus diário ---------- */
  const todayKey = () => window.__today || new Date().toLocaleDateString("sv-SE");
  const dayBefore = k => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() - 1); return d.toLocaleDateString("sv-SE"); };
  const DEC_GIFTS = ["bench", "lantern", "flowerbed", "tiki", "flamingo", "surfboards", "bonfire", "hammock", "shellsculpt", "totem", "dolphin"];
  function dailyReward(day) {                                         // day: 1..7
    const base = 400 + 160 * state.lvl;
    return [null,
      { shells: base, em: "shell" },
      { shells: Math.round(base * 1.5), res: { coco: 6 }, em: "coco" },
      { shells: base, gold: 1, em: "gold" },
      { shells: base * 2, res: { coco: 4, manga: 4, hibisco: 4 }, em: "bag" },
      { shells: Math.round(base * 1.5), gold: 2, em: "gold" },
      { shells: base * 3, xp: 400 + 60 * state.lvl, em: "star" },
      { shells: base * 4, gold: 5, deco: true, em: "gift" }][day];
  }
  const dText = r => [r.shells && `${r.shells} conchas`, r.gold && `${r.gold} dourada${r.gold > 1 ? "s" : ""}`, r.res && Object.entries(r.res).map(([k, v]) => `${v} ${RES[k].name.toLowerCase()}`).join(", "), r.xp && `${r.xp} XP`, r.deco && "1 decoração"].filter(Boolean).join(" · ");
  let dailyPending = null;
  function dailyCheck() {
    if (dailyPending || dlgOpen || state.story.ch < 1) return;
    state.daily = state.daily || { last: "", streak: 0 };
    const today = todayKey(); if (state.daily.last === today) return;
    const streak = state.daily.last === dayBefore(today) ? state.daily.streak + 1 : 1;
    dailyPending = { today, streak, day: ((streak - 1) % 7) + 1 };
    const box = $$("ddays"); box.innerHTML = "";
    for (let d = 1; d <= 7; d++) { const r = dailyReward(d), el = document.createElement("div"); el.className = "dday" + (d < dailyPending.day ? " past" : d === dailyPending.day ? " today" : ""); el.innerHTML = `<span>Dia ${d}</span><span class="em">${d < dailyPending.day ? "✔" : `<img class="ico" style="width:30px;height:30px;margin:0" src="${Sprites.iconURL(r.em)}">`}</span><span style="font-weight:normal">${dText(r).replace(/ · /g, "<br>")}</span>`; box.appendChild(el); }
    $$("dsub").textContent = streak > 1 ? `Você está há ${streak} dias seguidos no resort! Volte amanhã para não perder a sequência.` : "Bem-vinda de volta! Volte todo dia para ganhar prêmios cada vez melhores.";
    $$("daily").classList.add("open");
  }
  function dailyClaim() {
    if (!dailyPending) return; const p = dailyPending, r = dailyReward(p.day);
    state.daily = { last: p.today, streak: p.streak }; dailyPending = null;
    state.shells += r.shells || 0; state.gold += r.gold || 0; for (const k in (r.res || {})) state.res[k] += r.res[k]; if (r.xp) addXp(r.xp);
    let extra = ""; if (r.deco) { const ok = DEC_GIFTS.filter(t => DEFS[t].lvl <= state.lvl), t = ok[Math.random() * ok.length | 0] || "bench"; state.inv[t] = (state.inv[t] || 0) + 1; extra = " + " + DEFS[t].name + " (no estoque)"; }
    state.stats.earned += r.shells || 0;
    $$("daily").classList.remove("open"); Audio_.sfx("gift"); Sprites.fx.burst(cam.x, cam.y, "star", 30);
    banner("Dia " + p.day + ": " + dText(r) + extra); saveGame(); refreshUI();
  }


  /* ---------- clima: chuva tropical e arco-íris ---------- */
  const wx = { next: 0, rain: null, bow: null, flash: 0, thunder: 0 };
  const rainK = () => { if (!wx.rain) return 0; const t = (performance.now() - wx.rain.t0) / 1000, d = wx.rain.dur; return Math.max(0, Math.min(1, Math.min(t / 4, (d - t) / 6))); };
  const dayK = () => Math.max(0, 1 - skyState(gameHour()).n * 2.5);                     // arco-íris só de dia
  const bowK = () => { if (!wx.bow) return 0; const t = (performance.now() - wx.bow.t0) / 1000, d = wx.bow.dur; return Math.max(0, Math.min(1, Math.min(t / 3, (d - t) / 5))) * dayK(); };
  function startRain(sec) {
    wx.rain = { t0: performance.now(), dur: sec || 70 }; wx.thunder = performance.now() + 6000 + Math.random() * 8000;
    banner("Chuva tropical! Renda +25% enquanto durar"); Audio_.sfx("pop");
  }
  function weatherTick(t) {
    if (!wx.next) wx.next = t + 5 * 60 * 1000;
    if (!wx.rain && !wx.bow && t > wx.next && !dlgOpen && state.story.ch >= 3 && !festOn()) { wx.next = t + (9 + Math.random() * 8) * 60 * 1000; startRain(); }
    if (wx.rain && performance.now() > wx.rain.t0 + wx.rain.dur * 1000) { wx.rain = null; if (dayK() > .5) { wx.bow = { t0: performance.now(), dur: 50, got: false }; banner("Olha o arco-íris! Toque nele para ganhar um prêmio"); } }
    if (wx.bow && performance.now() > wx.bow.t0 + wx.bow.dur * 1000) wx.bow = null;
    Audio_.setRain(rainK());
  }
  // arco-íris preso ao mapa: nasce atrás do vulcão (ou do rochedo) e se forma da esquerda para a direita
  function bowGeo() {
    const f = ISLANDS[state.cur].fixed[0], d = f && DEFS[f.t], [cx, cy] = d ? P(f.x + d.w / 2, f.y + d.h / 2) : P(N / 2, N / 2), R = d && d.w >= 5 ? 300 : 220;
    return { cx, cy: cy + 10, R, k: 1.05, w: R * .04 };
  }
  function clickRainbow(x, y) {
    if (!wx.bow || wx.bow.got || bowK() < .3) return false;
    const [gx, gy] = toWorld(x, y), [ox, oy] = offOf(state.cur), g = bowGeo(), dx = gx - ox - g.cx, dy = gy - oy - g.cy, e = Math.hypot(dx, dy / g.k);
    if (dy > -20 || e < g.R - 7 * g.w - 14 || e > g.R + 14) return false;
    wx.bow.got = true; const lucky = Math.random() < .4, sh = 350 * state.lvl + 500;
    if (lucky) state.gold++; else state.shells += sh; state.stats.earned += lucky ? 0 : sh;
    Audio_.sfx("gift"); Sprites.fx.burst(gx, gy, "star", 36); banner(lucky ? "O arco-íris deixou 1 concha dourada!" : "O arco-íris deixou " + sh + " conchas!");
    saveGame(); refreshUI(); return true;
  }
  const BOW = ["#ff5a4f", "#ff9a3c", "#ffe14a", "#6fd85f", "#3fb6f0", "#5a6cf0", "#a45cf0"];
  function drawRainbow(c, time) {                                   // chamado no espaço da ilha atual, antes das construções (elas ficam na frente)
    const b = bowK(); if (!b) return;
    const g = bowGeo(), p = Math.min(1, (performance.now() - wx.bow.t0) / 6000), SEG = 48, sm = (a, z, v) => { const t = Math.max(0, Math.min(1, (v - a) / (z - a))); return t * t * (3 - 2 * t); };
    const base = (wx.bow.got ? .16 : .3 + .05 * Math.sin(time / 700)) * b;
    c.save(); c.lineWidth = g.w + .6; c.lineCap = "butt";
    for (let s = 0; s < SEG; s++) {
      const u0 = s / SEG, u1 = (s + 1) / SEG, um = (u0 + u1) / 2;
      const a = base * sm(0, .22, um) * sm(0, .22, 1 - um) * sm(0, .12, p * 1.15 - um);   // pontas somem no chão; a frente do arco nasce suave
      if (a < .01) continue; c.globalAlpha = a;
      BOW.forEach((col, i) => { const r = g.R - i * g.w - g.w / 2; c.strokeStyle = col; c.beginPath(); c.ellipse(g.cx, g.cy, r, r * g.k, 0, Math.PI * (1 + u0), Math.PI * (1 + u1) + .004); c.stroke(); });
    }
    c.restore();
  }
  function drawWeather(c, time) {
    const k = rainK(); if (!k && !wx.flash) return;
    c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (k) {
      c.globalCompositeOperation = "multiply"; const m = 1 - .4 * k; c.fillStyle = `rgb(${Math.round(255 * (1 - .32 * k))},${Math.round(255 * (1 - .24 * k))},${Math.round(255 * m + 20)})`; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "source-over"; c.lineWidth = 1.7; c.strokeStyle = `rgba(225,240,255,${.8 * k})`; c.beginPath();
      const n = Math.round(150 * k) + 30;
      for (let i = 0; i < n; i++) { const sp = .75 + (i % 5) * .12, x = ((((i * 137.5 - cam.x * cam.z) % (W + 80)) + W + 80) % (W + 80)) - 40 + (time * .06 * sp) % 40, y = ((((time * sp * .9 + i * 83.3 - cam.y * cam.z) % (H + 60)) + H + 60) % (H + 60)) - 30; c.moveTo(x, y); c.lineTo(x - 5, y + 16); }
      c.stroke();
      if (performance.now() > wx.thunder && wx.rain && performance.now() - wx.rain.t0 < (wx.rain.dur - 8) * 1000) { wx.thunder = performance.now() + 9000 + Math.random() * 12000; wx.flash = 1; Audio_.sfx("thunder"); }
    }
    if (wx.flash > 0) { c.globalAlpha = wx.flash * .55; c.fillStyle = "#e8f0ff"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; wx.flash = Math.max(0, wx.flash - .035); }
    c.restore();
  }


  /* ---------- equipe: funcionários que automatizam tarefas ---------- */
  const STAFF = [
    { id: "collector", n: "Carregador", ic: "chest", cost: [5000, 20000, 60000, 250000], lvl: [6, 12, 20, 40], d: ["Coleta uma arca pronta a cada 20 s", "Coleta uma arca pronta a cada 12 s", "Coleta uma arca pronta a cada 6 s", "Coleta uma arca pronta a cada 3 s"] },
    { id: "guide", n: "Guia turístico", ic: "tourist", cost: [8000, 30000, 90000, 300000], lvl: [8, 14, 22, 44], d: ["Atende um pedido de turista a cada 18 s", "Atende um pedido a cada 10 s", "Atende um pedido a cada 5 s", "Atende um pedido a cada 3 s"] },
    { id: "gardener", n: "Jardineiro", ic: "leaf", cost: [12000, 45000, 120000, 400000], lvl: [10, 16, 24, 48], d: ["Arcas ficam prontas 5% mais rápido", "Arcas ficam prontas 10% mais rápido", "Arcas ficam prontas 15% mais rápido", "Arcas ficam prontas 20% mais rápido"] }
  ];
  const stf = id => (state.staff && state.staff[id]) || 0;
  const COLL = [0, 20, 12, 6, 3], GUIDE = [0, 18, 10, 5, 3], STF_MAX = 4, stAcc = { collector: 0, guide: 0 };
  let stLast = performance.now();
  function staffTick() {
    const t = performance.now(), dt = Math.min(2, (t - stLast) / 1000); stLast = t;
    if (dlgOpen) return;
    if (stf("collector")) { stAcc.collector += dt; if (stAcc.collector >= COLL[stf("collector")]) { stAcc.collector = 0; if (!(typeof crewJob === "function" && crewJob("collector"))) { const b = state.buildings.find(isReady); if (b) collect(b); } } }
    if (stf("guide")) { stAcc.guide += dt; if (stAcc.guide >= GUIDE[stf("guide")]) { stAcc.guide = 0; if (!(typeof crewJob === "function" && crewJob("guide"))) { const a = tourists.find(x => x.need && !x.hidden && !x.dead); if (a) appease(a); } } }
  }
  function hire(id) {
    const s = STAFF.find(x => x.id === id), l = stf(id); if (l >= STF_MAX) return;
    if (state.lvl < s.lvl[l]) { toast("Precisa do nível " + s.lvl[l]); return; }
    if (state.shells < s.cost[l]) { toast("Recursos insuficientes"); return; }
    state.shells -= s.cost[l]; state.staff = state.staff || {}; state.staff[id] = l + 1; Audio_.sfx("upgrade");
    banner(s.n + (l ? " promovido(a)!" : " contratado(a)!")); saveGame(); refreshUI(); renderProg(true);
  }

  /* ---------- laço ---------- */
  let lastEv = 0;
  function giveAch() {
    for (const a of ACH) if (!state.ach[a.id] && a.c() >= a.m) {
      state.ach[a.id] = true; applyReward(a.rw); Audio_.sfx("level"); toast("Conquista: " + a.n, "#b07a00"); saveGame(); refreshUI();
    }
  }
  function storyTick() {
    const s = state.story; if (s.ch >= CHAPTERS.length || dlgOpen || tool) return;
    const ch = CHAPTERS[s.ch];
    if (s.ph === 0) { s.ph = 1; saveGame(); say(ch.intro, () => { refreshGoal(); }); return; }
    if (s.ph === 1 && ch.goal[1]() >= ch.goal[2]) {
      s.ph = 2; applyReward(ch.rw); Audio_.sfx("level"); saveGame(); refreshUI();
      say(ch.outro, () => { if (ch.fest) startFestival(ch.fest); s.ch++; s.ph = 0; saveGame(); refreshGoal(); renderProg(); });
    }
  }
  let goalSig = "";
  function refreshGoal() {
    const el = $$("goal"), s = state.story;
    const sg = s.ch + "|" + s.ph + "|" + (s.ch < CHAPTERS.length ? Math.min(CHAPTERS[s.ch].goal[1](), CHAPTERS[s.ch].goal[2]) : 0); if (sg === goalSig) return; goalSig = sg;
    document.querySelectorAll(".pulse").forEach(e => e.classList.remove("pulse"));
    if (s.ch >= CHAPTERS.length) { el.innerHTML = `<small>História concluída ★</small><div class="g">Continue construindo e conquistando!</div>`; return; }
    const ch = CHAPTERS[s.ch], [txt, cur, max] = ch.goal, c = Math.min(cur(), max);
    el.innerHTML = `<small>Capítulo ${s.ch + 1} · ${ch.t}</small><div class="g">${txt}</div><div class="bar"><i style="width:${c / max * 100}%"></i></div>`;
    if (ch.pulse && s.ph === 1 && !(state.shells < 0)) { const b = $$(ch.pulse); b && b.classList.add("pulse"); }
  }
  let busy = false;
  function tick() {
    if (busy) return; busy = true; try { tick_(); } finally { busy = false; }
  }
  function tick_() {
    $$("stars").textContent = "★".repeat(stars()) + "☆".repeat(6 - stars()) + "  ·  charme " + Math.round(charm());
    storyTick(); giveAch(); refreshGoal(); dailyCheck(); weatherTick(Date.now()); staffTick(); seasonTick(); chalEnsure(); setsTick(); regataTick(Date.now()); if (typeof tutMaybe === "function") tutMaybe();
    const n = Object.keys(state.ach).length; $$("progn").textContent = progDots() || "";
    const fb = $$("festbar"); if (festOn()) { fb.style.display = "block"; fb.textContent = "Festival " + fmtTime(state.festEnd - Date.now()); } else fb.style.display = "none";
    const t = Date.now();
    if (!ev.next) ev.next = t + 4 * 60 * 1000;
    if (t > ev.next && !dlgOpen && state.story.ch >= 2) { ev.next = t + (8 + Math.random() * 7) * 60 * 1000; if (Math.random() < .5) startFestival(90); else startCruise(); }
    if ($$("progp").classList.contains("open")) renderProg();
  }

  return {
    init() { buildUI(); state.rs = state.rs || {}; },
    afterLoad() {
      state.rs = state.rs || {}; state.ach = state.ach || {}; state.album = state.album || {}; state.albumRw = state.albumRw || {}; state.sets = state.sets || {}; state.trips = state.trips || []; state.names = state.names || {}; state.flags = state.flags || {}; Object.entries(state.names).forEach(([i, n]) => { if (ISLANDS[i]) { ISLANDS[i].orig = ISLANDS[i].orig || ISLANDS[i].name; ISLANDS[i].name = n; } }); state.gifts = state.gifts || {}; state.story = state.story || { ch: 0, ph: 0 }; state.prestige = state.prestige || 0; state.staff = state.staff || {}; state.daily = state.daily || { last: "", streak: 0 };
      if (state.story.ph === 2) { state.story.ch++; state.story.ph = 0; }
    },
    drawWeather, drawRainbow, clickRainbow, wx, startRain, STAFF, stf,
    starInfo: () => ({ sc: score(), next: STAR_T[stars()] || 0 }),
    openProg: t => { tab = t; togglePanel("progp"); renderProg(true); },
    researchReady: () => RESEARCH.filter(r => rl(r.id) < r.cost.length && state.gold >= r.cost[rl(r.id)]).map(r => r.name),
    stars, charm, score, say, askExpand, expDef, tick, renderProg, rebirth, banner, startFestival, startCruise,
    income: () => (1 + .08 * rl("income") + .25 * (state.prestige || 0) + setsBonus()) * (1 + Math.min(.5, charm() * .01)) * (festOn() ? 2 : 1) * (1 + linkBonus()) * (wx.rain ? 1.25 : 1),
    speed: () => Math.max(.4, (1 - .06 * rl("speed")) * (1 - .05 * stf("gardener"))), tipM: () => (1 + .12 * rl("tips")) * (state.cur === 1 ? 1.25 : 1) * (season() ? season().tip : 1), cap: () => 2 * rl("cap") + (state.cur === 2 ? 2 : 0), xpM: () => (1 + .08 * rl("xp")) * (state.cur === 4 ? 1.3 : 1), build: () => Math.max(.35, (1 - .08 * rl("build")) * (state.cur === 3 ? .75 : 1)),
    lighthouse: () => state.buildings.reduce((s, b) => s + (b.t === "lighthouse" && !b.upEnd ? .4 * (b.lv || 1) : 0), 0),
    kindMul: a => a.kind === "critico" ? 2.5 : a.kind === "mochileiro" ? .6 : 1,
    albReady,
    onServe(a) {
      albumSeen(a);
      if (a.kind === "critico") { addXp(12); floatW(a, "★ Elogio do crítico!"); }
      if (a.kind === "influencer") { floatW(a, "Viralizou!"); for (let i = 0; i < 2; i++) spawnTourist(); if (Math.random() < .25) { state.gold++; floatW(a, "{gold} +1"); } }
    },
    drawTags(c) {
      c.font = "bold 10px 'Trebuchet MS',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      const L = { critico: ["CRÍTICO", "#7a2fb8"], influencer: ["INFLUENCER", "#e0407a"], mochileiro: ["MOCHILEIRO", "#3f8f4a"] };
      for (const a of tourists) { if (!a.kind || a.hidden) continue; const [txt, col] = L[a.kind], [px, py] = P(a.x, a.y), w = c.measureText(txt).width + 10;
        c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(px - w / 2, py - 54, w, 14, 7) : c.rect(px - w / 2, py - 54, w, 14); c.fill(); c.fillStyle = "#fff"; c.fillText(txt, px, py - 47); }
      c.textAlign = "start"; c.textBaseline = "alphabetic";
    },
    drawBelow(c, time) { drawLocked(c, time); },
    FLAGS, setFlag, fishOpen, fishDbg: () => ({ on: fs.on, over: fs.over, score: fs.score, fish: fs.fish.map(f => ({ x: f.x, y: f.y, k: f.kind })) }), fishEnd, drawSnow, drawRegata, rg, clickRegata, drawSeasonGlow, clickGift, drawSeasonDeco(c, time, list, i) { SL = list; try { drawFlag(c, time, i); drawSeasonWorld(c, time, true); } finally { SL = null; } }, season, giftPos: () => sn.gift && [sn.gift.x, sn.gift.y], giftSoon() { sn.next = 1; sn.gift = null; }, danceSoon() { sn.dance = 1; }, regataSoon() { rg.next = 1; rg.r = null; },
    drawAbove(c, time) {
      if (ev.cruise) {
        const p = (performance.now() - ev.cruise.t0) / 60000; if (p >= 1) ev.cruise = null;
        else { (() => { const o = offOf(0), q = offOf(state.cur); c.save(); c.translate(o[0] - q[0], o[1] - q[1]); drawShip(c, cruisePos(p), 560, time); c.restore(); })(); if (p > .3 && !ev.cruise.spawned) { ev.cruise.spawned = true; for (let i = 0; i < 8; i++) setTimeout(spawnTourist, i * 700); banner("Turistas do cruzeiro desembarcaram!"); } }
      }
      drawSeasonWorld(c, time, false, true);                          // só o presente (enfeites e bandeira vão com cada prédio)
      if (festOn() && time - ev.confetti > 260) { ev.confetti = time; const a = Math.random() * 6.283, q = P(N / 2 + Math.cos(a) * 10, N / 2 + Math.sin(a) * 9); Sprites.fx.burst(q[0], q[1] - 30, "star", 4); }
    }
  };
})();
