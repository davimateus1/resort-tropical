/* Modo online (Supabase): conta, save na nuvem, ranking e amigos.
   Endereço e chave ficam em online-config.js. Sem eles (ou sem internet) o jogo segue só local.
   Usa do jogo: state, saveGame, SAVE_KEY, toast, $ (globais do script principal). */
const Online = (() => {
  const cfg = window.ONLINE || {}, ready = !!(cfg.url && cfg.key && window.supabase);
  const sb = ready ? window.supabase.createClient(cfg.url, cfg.key) : null;
  const OWNER = "ilha-owner", SYNC = "ilha-sync", PRIZE = "ilha-premio";   // de quem é o save deste aparelho / último "seen" sincronizado
  let user = null, uname = "", synced = null, busy = false, status = "", view = "rank", scope = "geral", metric = "nivel", mode = "entrar", msg = "";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
  const local = () => { saveGame(); try { return JSON.parse(ls.get(SAVE_KEY)); } catch (e) { return null; } };
  const home = () => /^https?:/.test(location.protocol) ? location.origin + location.pathname : undefined;
  const isOpen = () => { const p = $("accp"); return p && p.classList.contains("open"); };
  const setStatus = s => { status = s; const e = $("accst"); if (e) e.textContent = s; };
  const ERR = [[/invalid login/i, "E-mail ou senha incorretos"], [/not confirmed/i, "Confirme seu e-mail antes de entrar (veja sua caixa de entrada)"],
    [/already registered|already exists/i, "Esse e-mail já tem conta. Use \"Entrar\""], [/rate limit|too many/i, "Muitas tentativas. Espere um pouco"],
    [/password/i, "Senha fraca: use pelo menos 8 caracteres"], [/database error saving new user/i, "Esse nome de usuário não pode ser usado"], [/fetch|network/i, "Sem conexão com a internet"]];
  const fail = m => Object.assign(new Error(m), { pt: true });      // mensagem do próprio jogo: mostra como está
  const tr = e => { if (e && e.pt) return e.message; const m = (e && e.message) || String(e); for (const [r, t] of ERR) if (r.test(m)) return t; return "Algo deu errado: " + m; };

  // ---------- save na nuvem ----------
  function applyCloud(data) {                                       // troca o jogo deste aparelho pelo da conta
    window.__importing = true; ls.set(SAVE_KEY, JSON.stringify(data)); ls.set(OWNER, user.id); ls.set(SYNC, String(data.seen || 0)); location.reload();
  }
  async function firstSync() {
    if (VISITA || !user || synced === user.id) return; synced = user.id;
    const { data: row, error } = await sb.from("saves").select("data").eq("user_id", user.id).maybeSingle();
    if (error) { synced = null; setStatus("Sem conexão com a nuvem; o jogo continua salvando neste aparelho"); return; }
    const mine = local(), owner = ls.get(OWNER);
    if (!row) { ls.set(OWNER, user.id); return upload(true); }       // conta nova: leva o jogo deste aparelho
    const cloud = row.data;
    if (owner === user.id) return String(cloud.seen) !== ls.get(SYNC) ? applyCloud(cloud) : upload();   // a nuvem mudou em outro aparelho?
    if (owner || !mine || (mine.lvl || 1) <= 2) return applyCloud(cloud);   // jogo de outra conta ou quase vazio: usa o da conta
    if (confirm(`Este aparelho tem um jogo no nível ${mine.lvl} e a sua conta tem um no nível ${cloud.lvl}.\n\nOK = continuar o jogo da CONTA\nCancelar = mandar o jogo DESTE APARELHO para a conta (o da conta será substituído)`)) return applyCloud(cloud);
    ls.set(OWNER, user.id); upload(true);
  }
  async function upload(first) {
    if (VISITA || !user || busy || ls.get(OWNER) !== user.id) return;
    const data = local(); if (!data) return;
    busy = true;
    try {
      let res;
      if (first) res = await sb.from("saves").upsert({ user_id: user.id, data }).select("user_id");
      else {                                                         // só grava se ninguém mexeu na nuvem desde a última vez (outro aparelho)
        res = await sb.from("saves").update({ data }).eq("user_id", user.id).eq("data->>seen", ls.get(SYNC) || "").select("user_id");
        if (!res.error && !res.data.length) {
          const { data: row } = await sb.from("saves").select("data").eq("user_id", user.id).maybeSingle();
          if (row) { toast("Seu jogo foi atualizado em outro aparelho. Carregando a versão mais nova…", "#1d8a98"); return applyCloud(row.data); }
          res = await sb.from("saves").insert({ user_id: user.id, data }).select("user_id");
        }
      }
      if (res.error) { if (!/seguidas/.test(res.error.message)) setStatus("Não consegui salvar na nuvem agora; tento de novo em instantes"); return; }
      ls.set(SYNC, String(data.seen)); if (first) render();           // o ranking já inclui o jogador
      setStatus("Salvo na nuvem às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    } catch (e) { setStatus("Sem conexão com a nuvem; o jogo continua salvando neste aparelho"); }
    finally { busy = false; }
  }

  // ---------- conta ----------
  async function signIn(email, pw) { const { error } = await sb.auth.signInWithPassword({ email, password: pw }); if (error) throw error; }
  async function signUp(email, pw, name) {
    name = name.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,16}$/.test(name)) throw fail("Nome de usuário: 3 a 16 letras minúsculas, números ou _");
    if (pw.length < 8) throw new Error("password");
    const { data: okName } = await sb.rpc("name_ok", { name });
    if (okName === false) throw fail("Esse nome de usuário não é permitido. Escolha outro.");
    const { data: free, error: e1 } = await sb.rpc("username_available", { name }); if (e1) throw e1;
    if (!free) throw fail("Esse nome de usuário já está em uso");
    const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { username: name }, emailRedirectTo: home() } });
    if (error) throw error;
    if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error("already registered");
    if (!data.session) { mode = "entrar"; return "Pronto! Enviamos um e-mail de confirmação. Abra o link e depois entre aqui."; }
  }
  async function signOut() { await upload(); await sb.auth.signOut(); user = null; uname = ""; synced = null; setStatus(""); toast("Você saiu da conta. O jogo continua salvando neste aparelho."); }
  async function deleteAccount() {
    if (!confirm("Apagar sua conta para sempre? O progresso salvo na nuvem, o ranking e os amigos serão apagados. O jogo deste aparelho continua.")) return;
    if (prompt('Para confirmar, digite: APAGAR') !== "APAGAR") return;
    const { error } = await sb.rpc("delete_account"); if (error) return toast(tr(error), "#d33a2c");
    await sb.auth.signOut(); ls.del(OWNER); ls.del(SYNC); user = null; uname = ""; synced = null; toast("Conta apagada.", "#2b8f3a"); render();
  }

  // ---------- painel ----------
  function render() {
    const el = $("accp"); if (!el || !isOpen()) return;
    if (!ready) { el.innerHTML = `<h3>Conta online</h3><small>${window.supabase ? "O modo online ainda não foi configurado (arquivo online-config.js)." : "Sem internet: o modo online não carregou."} O jogo continua salvando neste aparelho.</small>`; return; }
    if (!user) return renderLogin(el);
    el.innerHTML = `<h3>Olá, ${esc(uname || "jogador")}!</h3><small id="accst">${esc(status)}</small>
      <div class="tabs"><button class="btn ${view === "rank" ? "k-primary" : "k-wood"}" data-v="rank">Ranking</button><button class="btn ${view === "friends" ? "k-primary" : "k-wood"}" data-v="friends">Amigos</button></div>
      <div id="accbody"><small>Carregando…</small></div>
      <div class="row2"><button class="btn k-wood" id="accout">Sair</button><button class="btn k-coral" id="accdel">Apagar conta</button></div>
      <small><a href="privacidade.html" target="_blank" rel="noopener">Privacidade e dados</a></small>`;
    el.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { view = b.dataset.v; render(); });
    $("accout").onclick = () => signOut().then(render); $("accdel").onclick = deleteAccount;
    (view === "rank" ? renderRank : renderFriends)($("accbody"));
  }
  const redraw = () => $("gate") ? gate(true) : render();
  function gate(show) {                                              // tela de entrada: aparece ao abrir o jogo sem estar logado
    let g = $("gate");
    if (!show) { if (g) g.remove(); return; }
    if (!g) { document.body.insertAdjacentHTML("beforeend", `<div id="gate"><div class="card gbox" id="gatebox"></div></div>`); g = $("gate"); }
    renderLogin($("gatebox"), true);
  }
  function renderLogin(el, inGate) {
    const f = { entrar: ["Entrar", "Entrar"], criar: ["Criar conta", "Criar conta"], esqueci: ["Recuperar senha", "Enviar link"] }[mode];
    el.innerHTML = (inGate ? `<h2 class="gtitle">Resort Tropical</h2>` : "") + `<h3>${f[0]}</h3><small>Com uma conta, seu resort fica salvo na nuvem: troque de navegador ou de aparelho sem perder nada, entre no ranking e adicione amigos.</small>
      <form id="accf" autocomplete="on">
        ${mode === "criar" ? `<input id="accu" placeholder="Nome de usuário (aparece no ranking)" maxlength="16" autocomplete="username" required>` : ""}
        <input id="acce" type="email" placeholder="E-mail" autocomplete="email" required>
        ${mode !== "esqueci" ? `<input id="accp1" type="password" placeholder="Senha (mínimo 8 caracteres)" minlength="8" autocomplete="${mode === "criar" ? "new-password" : "current-password"}" required>` : ""}
        <button class="btn k-primary" type="submit">${f[1]}</button>
      </form><small id="accmsg" class="accmsg">${esc(msg)}</small>
      <div class="row2">${mode !== "entrar" ? `<button class="btn k-wood" data-m="entrar">Já tenho conta</button>` : `<button class="btn k-wood" data-m="criar">Criar conta</button>`}${mode !== "esqueci" ? `<button class="btn k-wood" data-m="esqueci">Esqueci a senha</button>` : ""}</div>
      ${inGate ? `<button class="btn k-wood gskip" id="gskip">Jogar sem conta (salva só neste aparelho)</button>` : ""}
      <small><a href="privacidade.html" target="_blank" rel="noopener">Privacidade e dados</a></small>`;
    el.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mode = b.dataset.m; msg = ""; redraw(); });
    if (inGate) $("gskip").onclick = () => { try { sessionStorage.setItem("ilha-semconta", "1"); } catch (e) {} gate(false); };
    $("accf").onsubmit = async e => {
      e.preventDefault(); const btn = e.target.querySelector("button"); btn.disabled = true; $("accmsg").textContent = "Aguarde…";
      const email = $("acce").value.trim(), pw = $("accp1") ? $("accp1").value : "";
      try {
        if (mode === "entrar") { await signIn(email, pw); msg = ""; }
        else if (mode === "criar") msg = (await signUp(email, pw, $("accu").value)) || "";
        else { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: home() }); if (error) throw error; msg = "Se esse e-mail tiver conta, chegou um link para criar uma senha nova."; mode = "entrar"; }
      } catch (err) { msg = tr(err); }
      btn.disabled = false; redraw();
    };
  }
  async function renderRank(box) {
    const ilhas = metric === "ilhas", { data, error } = await sb.rpc(ilhas ? "ranking_islands" : "ranking", { scope });
    if (!box.isConnected) return;
    const tab = (k, v, txt) => `<button class="btn ${(k === "s" ? scope : metric) === v ? "k-primary" : "k-wood"}" data-${k}="${v}">${txt}</button>`;
    const tabs = `<div class="tabs sm">${tab("m", "nivel", "Nível")}${tab("m", "ilhas", "Ilhas (estrelas e charme)")}</div><div class="tabs sm">${tab("s", "geral", "Geral")}${tab("s", "amigos", "Amigos")}</div>`;
    const val = r => ilhas ? `<i title="${r.stars} estrelas · charme ${r.charm}">${"★".repeat(r.stars) + "☆".repeat(6 - r.stars)} · ${r.charm}</i>`
      : `<i>Nível ${r.lvl}${r.prestige ? " · " + "✦".repeat(Math.min(r.prestige, 5)) : ""}</i>`;
    box.innerHTML = tabs + (error ? `<small>${esc(tr(error))}</small>` : `<div class="rank wide">${data.map(r =>
      `<div class="rk ${r.me ? "me" : ""}"><b>${r.pos}º</b><span>${esc(r.username)}</span>${val(r)}${r.me ? "" : `<button class="btn k-green sm" data-ver="${esc(r.username)}">Ver resort</button>`}</div>`).join("") || "<small>Ninguém aqui ainda.</small>"}</div>
      <small>${ilhas ? "Ilhas: estrelas do resort e charme de todas as suas ilhas, calculados pelo servidor a partir das construções." : "Nível: ✦ = renascimentos."} O ranking só conta o progresso verificado, que sobe no ritmo possível jogando.</small>`);
    box.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { scope = b.dataset.s; renderRank(box); });
    box.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { metric = b.dataset.m; renderRank(box); });
    box.querySelectorAll("[data-ver]").forEach(b => b.onclick = () => visit(null, b.dataset.ver, b));
  }
  async function renderFriends(box) {
    const { data, error } = await sb.rpc("my_friends");
    if (!box.isConnected) return;
    if (error) { box.innerHTML = `<small>${esc(tr(error))}</small>`; return; }
    const g = k => data.filter(f => f.kind === k), row = (f, btns) => `<div class="rk"><span>${esc(f.username)}</span>${btns}</div>`;
    box.innerHTML = `<form id="addf" class="addf"><input id="addn" placeholder="Nome de usuário do amigo" maxlength="16"><button class="btn k-green" type="submit">Adicionar</button></form>
      <div class="rank wide">
      ${g("recebido").length ? "<b>Pedidos recebidos</b>" + g("recebido").map(f => row(f, `<button class="btn k-green sm" data-ok="${f.id}">Aceitar</button><button class="btn k-wood sm" data-no="${f.id}">Recusar</button>`)).join("") : ""}
      <b>Amigos (${g("amigo").length})</b>${g("amigo").map(f => row(f, `<button class="btn k-green sm" data-vis="${f.id}" data-nome="${esc(f.username)}">Visitar</button><button class="btn k-wood sm" data-rm="${f.id}">Remover</button>`)).join("") || "<small>Adicione amigos pelo nome de usuário deles.</small>"}
      ${g("enviado").length ? "<b>Esperando resposta</b>" + g("enviado").map(f => row(f, `<button class="btn k-wood sm" data-rm="${f.id}">Cancelar</button>`)).join("") : ""}
      </div>`;
    const act = p => p.then(({ error }) => { if (error) toast(tr(error), "#d33a2c"); renderFriends(box); });
    box.querySelectorAll("[data-ok]").forEach(b => b.onclick = () => act(sb.rpc("respond_friend", { other: b.dataset.ok, accept: true })));
    box.querySelectorAll("[data-no]").forEach(b => b.onclick = () => act(sb.rpc("respond_friend", { other: b.dataset.no, accept: false })));
    box.querySelectorAll("[data-vis]").forEach(b => b.onclick = () => visit(b.dataset.vis, b.dataset.nome, b));
    box.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { if (confirm("Tem certeza?")) act(sb.rpc("remove_friend", { other: b.dataset.rm })); });
    $("addf").onsubmit = async e => {
      e.preventDefault(); const n = $("addn").value.trim(); if (!n) return;
      const { data: m, error: er } = await sb.rpc("send_friend_request", { target: n });
      toast(er ? tr(er) : m, er ? "#d33a2c" : "#2b8f3a"); renderFriends(box);
    };
  }

  // ---------- aviso: quem visitou a minha ilha ----------
  async function checkVisitors() {
    if (VISITA || !user || window.__importing) return;
    const { data } = await sb.rpc("my_visitors");
    if (!data || !data.length) return;
    const nomes = [...new Set(data.map(v => v.username))], quem = nomes.length === 1 ? nomes[0] + " visitou" : nomes.length === 2 ? nomes.join(" e ") + " visitaram" : nomes.slice(0, 2).join(", ") + " e mais " + (nomes.length - 2) + " amigo" + (nomes.length > 3 ? "s" : "") + " visitaram";
    Audio_.sfx("gift"); G2.say([["iris", quem + " a sua ilha! Retribua a visita na aba Amigos (botão do bonequinho): cada visita dá um presente."]]);
  }

  // ---------- visitar a ilha de um amigo ----------
  async function visit(id, nome, btn) {                            // id = amigo (vale presente); sem id = alguém do ranking (só olhar)
    const txt = btn.textContent; btn.disabled = true; btn.textContent = "Abrindo…";
    const { data, error } = await (id ? sb.rpc("friend_island", { other: id }) : sb.rpc("public_island", { name: nome }));
    if (error || !data) { btn.disabled = false; btn.textContent = txt; return toast(error ? tr(error) : nome + " ainda não salvou nenhuma ilha na nuvem.", "#d33a2c"); }
    let nota = "Só olhando: o presente de visita é para amigos";
    if (id) {
      const { data: gift } = await sb.rpc("claim_visit", { other: id });   // o servidor diz se esta visita vale presente hoje
      if (gift) { const pz = { sh: 50 + 10 * state.lvl, k: Object.keys(RES)[Math.random() * 3 | 0], nome }; ls.set(PRIZE, JSON.stringify(pz)); nota = "Presente da visita: +" + pz.sh + " conchas e 1 " + RES[pz.k].name + " (você recebe ao voltar)"; }
      else nota = "Presente da visita: 1 por amigo por dia";
    }
    await upload();                                                  // o seu jogo fica salvo antes de sair
    window.__importing = true; ls.set("ilha-visita", JSON.stringify(data)); ls.set("ilha-visita-nota", nota);
    location.href = location.pathname + "?visita=" + encodeURIComponent(nome);
  }
  if (!VISITA) {                                                     // de volta da visita: entrega o presente no seu jogo
    let pz = null; try { pz = JSON.parse(ls.get(PRIZE)); } catch (e) {}
    if (pz && pz.sh > 0 && RES[pz.k]) {
      ls.del(PRIZE); gain(pz.sh); state.res[pz.k] += 1; saveGame(); refreshUI(); Audio_.sfx("gift");
      setTimeout(() => toast("Presente da visita a " + pz.nome + ": +" + pz.sh + " conchas e 1 " + RES[pz.k].name + "!", "#2b8f3a"), 800);
    }
  }

  // ---------- início ----------
  if (ready) {
    sb.auth.onAuthStateChange((ev, session) => {
      user = session ? session.user : null;
      setTimeout(async () => {                                       // fora do callback (recomendação do Supabase)
        if (ev === "PASSWORD_RECOVERY") {
          const pw = prompt("Digite a sua nova senha (mínimo 8 caracteres):");
          if (pw) { const { error } = await sb.auth.updateUser({ password: pw }); toast(error ? tr(error) : "Senha trocada!", error ? "#d33a2c" : "#2b8f3a"); }
        }
        if (user || VISITA) gate(false);
        else if (ev === "INITIAL_SESSION" && !(() => { try { return sessionStorage.getItem("ilha-semconta"); } catch (e) { return null; } })()) { mode = ls.get(OWNER) ? "entrar" : "criar"; gate(true); }
        if (user) { if (!uname) { const { data } = await sb.rpc("my_username"); uname = data || ""; } await firstSync(); checkVisitors(); }
        render();
      }, 0);
    });
    setInterval(() => upload(), 30000);
    setInterval(checkVisitors, 120000);                              // avisa visitas que chegam enquanto você joga
    addEventListener("visibilitychange", () => { if (document.hidden) upload(); });
  }
  return { render, get user() { return user; } };
})();
