"use strict";
/* RESORT TROPICAL — som 100% sintetizado em código (Web Audio): ondas, música generativa e efeitos. Nada de arquivos externos. */
const Audio_ = (() => {
  let ac = null, master, sfxG, musG, started = false;
  let muted = localStorage.getItem("ilha-mute") === "1";
  const vol = { sfx: +(localStorage.getItem("ilha-vsfx") || 1), mus: +(localStorage.getItem("ilha-vmus") || 1) };
  const setVol = (k, v) => { vol[k] = v; localStorage.setItem("ilha-v" + k, v); if (ac) (k === "sfx" ? sfxG : musG).gain.setTargetAtTime((k === "sfx" ? .55 : .32) * v, ac.currentTime, .05); };
  const M = f => 440 * Math.pow(2, (f - 69) / 12);

  function init() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ac.destination);
    sfxG = ac.createGain(); sfxG.gain.value = .55 * vol.sfx; sfxG.connect(master);
    musG = ac.createGain(); musG.gain.value = .32 * vol.mus; musG.connect(master);
    ambient(); music(); weather();
  }
  let rainG, crickG;
  function weather() {                                    // chuva (ruído agudo) e grilos (trinado agudo pulsante)
    const src = ac.createBufferSource(); src.buffer = noiseBuf(); src.loop = true;
    const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400; const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
    rainG = ac.createGain(); rainG.gain.value = 0; src.connect(hp); hp.connect(lp); lp.connect(rainG); rainG.connect(master); src.start();
    const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = 4300; const am = ac.createGain(); am.gain.value = 0;
    const lfo = ac.createOscillator(); lfo.type = "square"; lfo.frequency.value = 7.5; const lg = ac.createGain(); lg.gain.value = .5; const off = ac.createConstantSource ? ac.createConstantSource() : null;
    crickG = ac.createGain(); crickG.gain.value = 0;
    lfo.connect(lg); lg.connect(am.gain); if (off) { off.offset.value = .5; off.connect(am.gain); off.start(); }
    o.connect(am); am.connect(crickG); crickG.connect(master); o.start(); lfo.start();
  }
  const setRain = v => { if (rainG) rainG.gain.setTargetAtTime(muted ? 0 : v * .12, ac.currentTime, .6); };
  const setNight = v => { if (crickG) crickG.gain.setTargetAtTime(muted ? 0 : v * .012, ac.currentTime, 1.2); };
  function noiseBuf() {
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
    let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; }
    return b;
  }
  function ambient() {                                   // marulho: ruído filtrado com maré lenta
    const src = ac.createBufferSource(); src.buffer = noiseBuf(); src.loop = true;
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 650;
    const g = ac.createGain(); g.gain.value = .0;
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .11; lg.gain.value = .07; lfo.connect(lg); lg.connect(g.gain);
    const base = ac.createConstantSource ? ac.createConstantSource() : null; if (base) { base.offset.value = .11; base.connect(g.gain); base.start(); }
    const lf2 = ac.createOscillator(), lg2 = ac.createGain(); lf2.frequency.value = .07; lg2.gain.value = 260; lf2.connect(lg2); lg2.connect(f.frequency);
    src.connect(f); f.connect(g); g.connect(master); src.start(); lfo.start(); lf2.start();
  }
  function tone(t, freq, dur, type = "sine", vol = .2, dest = sfxG, attack = .005) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05);
  }
  function mallet(t, midi, vol) {                        // som de marimba/steel drum
    const f = M(midi); tone(t, f, .9, "sine", vol, musG, .004); tone(t, f * 2.01, .35, "sine", vol * .35, musG, .002); tone(t, f * 3.98, .12, "triangle", vol * .12, musG, .001);
  }
  function burst(t, dur, freq, vol, dest = sfxG) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf(); const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur);
  }

  /* música generativa: acordes de pentatônica em ritmo de calipso */
  const CH = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];          // C Am F G
  const PENT = [0, 2, 4, 7, 9];
  let step = 0, nextT = 0, prev = 72;
  function music() {
    nextT = ac.currentTime + .3;
    setInterval(() => {
      if (muted || document.hidden) { nextT = Math.max(nextT, ac.currentTime + .1); return; }
      while (nextT < ac.currentTime + .6) { schedule(nextT, step++); nextT += 60 / 96 / 2; }
    }, 150);
  }

  /* camada de festa por cima da música base (só toca durante a temporada) */
  let seasonId = null;
  const setSeason = id => { seasonId = id || null; };
  function seasonLayer(t, n, b, bar, ch) {
    if (seasonId === "natal") {                                            // sinos de trenó + celesta
      if (b % 2 === 0) { for (let i = 0; i < 3; i++) { const f = [2637, 3136, 3951][i]; tone(t + i * .035, f, .22, "sine", .022, musG, .002); } burst(t, .07, 5200, .035, musG); }
      if (b === 0 || b === 5) mallet(t + .02, ch[0] + 24 + [0, 7, 4, 12][bar % 4], .07);
    } else if (seasonId === "junina") {                                    // forró: zabumba, triângulo, sanfona leve, fogueira
      if (b === 0 || b === 4) tone(t, 95, .22, "sine", .22, musG, .004);
      if (b === 2 || b === 6) { tone(t, 140, .09, "triangle", .1, musG, .002); burst(t, .05, 1800, .07, musG); }
      if (b % 2 === 1) tone(t, 6200, .06, "triangle", .035, musG, .001);       // triângulo no contratempo
      if (b === 0) ch.forEach((m, i) => tone(t + i * .015, M(m - 12), 2.4, "sawtooth", .012, musG, .18));
      if (Math.random() < .35) burst(t + Math.random() * .3, .03, 2500 + Math.random() * 2500, .05, musG);   // estalos da fogueira
    } else if (seasonId === "carnaval") {                                  // samba: surdo, tamborim, agogô
      if (b === 0 || b === 4) tone(t, 70, .3, "sine", b === 4 ? .3 : .2, musG, .003);
      if ([0, 1, 3, 4, 6, 7].includes(b)) burst(t, .05, 3500, .09, musG);
      if ([0, 2, 3, 5, 7].includes(b)) tone(t, [0, 3, 5].includes(b) ? 1180 : 790, .12, "triangle", .05, musG, .002);
    } else if (seasonId === "halloween") {                                 // Halloween: órgão grave, sino distante e pizzicato misterioso
      if (b === 0) ch.forEach((m, i) => tone(t + i * .03, M(m - 24), 2.6, "triangle", .018, musG, .4));
      if (b === 4 && bar % 2 === 0) tone(t, M(ch[0] + 7), 1.6, "sine", .025, musG, .005);
      if (b === 2 || b === 6) tone(t, M(ch[1] + 1), .14, "triangle", .028, musG, .002);   // nota "torta" de meio tom
    } else if (seasonId === "pascoa") {                                    // Páscoa: caixinha de música saltitante + pizzicato
      if (b % 2 === 0) mallet(t, ch[(b / 2) % 3] + 24, .06);
      if (b === 1 || b === 5) tone(t, M(ch[0] + 12), .12, "triangle", .03, musG, .002);
      if (b === 3 || b === 7) tone(t, M(ch[2] + 12), .1, "sine", .03, musG, .002);
    }
  }
  function schedule(t, n) {
    const bar = Math.floor(n / 8) % 4, ch = CH[bar], b = n % 8;
    if (seasonId) seasonLayer(t, n, b, bar, ch);
    if (b === 0) { ch.forEach((m, i) => tone(t + i * .02, M(m), 3.2, "sine", .05, musG, .25)); mallet(t, ch[0] - 12, .16); }
    if (b === 4) mallet(t, ch[2] - 12, .1);
    if (b === 3 || b === 7) mallet(t, ch[1] - 12, .07);
    if ([0, 3, 4, 6, 7].includes(b) && Math.random() < .72) {                       // melodia
      const base = [60, 57, 53, 55][bar]; let best = prev;
      const opts = []; for (let o = 0; o < 3; o++) for (const p of PENT) opts.push(base + 12 + p + (o - 1) * 12 % 24);
      const near = opts.filter(x => Math.abs(x - prev) <= 5 && x >= 64 && x <= 86); best = near[Math.random() * near.length | 0] ?? 72; prev = best;
      mallet(t + (Math.random() < .3 ? .03 : 0), best, .1);
    }
  }

  const SFX = {
    click: t => { tone(t, 660, .07, "triangle", .12); },
    coin: t => { tone(t, M(83), .09, "square", .07); tone(t + .07, M(88), .22, "square", .07); },
    chest: t => [76, 80, 83, 88].forEach((m, i) => tone(t + i * .05, M(m), .3, "triangle", .1)),
    small: t => tone(t, M(86), .12, "triangle", .06),
    build: t => { tone(t, 90, .18, "sine", .35); burst(t, .25, 600, .25); tone(t + .12, 140, .12, "triangle", .15); },
    hammer: t => { for (let i = 0; i < 3; i++) { tone(t + i * .14, 300 - i * 20, .08, "square", .08); burst(t + i * .14, .06, 2200, .12); } },
    upgrade: t => [72, 76, 79, 84, 88].forEach((m, i) => { tone(t + i * .09, M(m), .5, "triangle", .13); tone(t + i * .09, M(m - 12), .5, "sine", .08); }),
    level: t => { [72, 76, 79, 84].forEach((m, i) => tone(t + i * .11, M(m), .6, "square", .06)); [60, 64, 67, 72].forEach((m, i) => tone(t + i * .11, M(m), .6, "triangle", .1)); },
    pop: t => { tone(t, 520, .09, "sine", .16); tone(t + .05, 780, .1, "sine", .14); },
    err: t => { tone(t, 150, .18, "sawtooth", .09); tone(t + .1, 120, .2, "sawtooth", .09); },
    thunder: t => { burst(t, 1.6, 140, .9); burst(t + .15, 2.2, 90, .7); tone(t, 55, 1.8, "sawtooth", .12); },
    gift: t => [79, 83, 86, 91].forEach((m, i) => tone(t + i * .08, M(m), .4, "sine", .12)),
    party: t => { [72, 76, 79, 84, 88].forEach((m, i) => tone(t + i * .07, M(m), .35, "triangle", .1)); burst(t + .3, .25, 4200, .18); burst(t + .38, .2, 3000, .12); }
  };
  const last = {};
  function sfx(name) {
    if (!ac || muted) return;
    const t = ac.currentTime; if (last[name] && t - last[name] < .05) return; last[name] = t;
    SFX[name] && SFX[name](t);
  }
  function setMuted(m) {
    muted = m; localStorage.setItem("ilha-mute", m ? "1" : "0");
    if (master) master.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .05);
  }
  addEventListener("pointerdown", () => { if (!started) { started = true; } init(); }, { passive: true });
  addEventListener("keydown", init);
  return { sfx, setVol, vol, setSeason, setRain, setNight, setMuted, get muted() { return muted; }, init };
})();
