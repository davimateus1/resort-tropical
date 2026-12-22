"use strict";
/* ============================================================
   RESORT TROPICAL — pipeline de sprites v2 (arte 100% original, desenhada em código)
   - Cada prédio tem até 3 níveis visuais (mais robusto a cada melhoria)
   - Sprites são "assados" em alta resolução: luz, contorno e sombra suave
   - Camadas ao vivo: balanço, fumaça, brilhos, obras, água, costa
   ============================================================ */
const Sprites = (() => {
  const S = 3;
  const P = (x, y) => [(x - y) * 32, (x + y) * 16];
  const hsl = (h, s, l, a) => a === undefined ? `hsl(${h} ${s}% ${l}%)` : `hsl(${h} ${s}% ${l}% / ${a})`;
  const up = (p, z) => [p[0], p[1] - z];
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const INK = "#3a2210";
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const OFF = 20000;

  /* ---------- primitivas ---------- */
  function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
  function fillQuad(c, pts, c0, c1, stroke = "rgba(40,20,5,.32)") {
    poly(c, pts);
    const ys = pts.map(p => p[1]), g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys) + .01);
    g.addColorStop(0, c0); g.addColorStop(1, c1); c.fillStyle = g; c.fill();
    if (stroke) { c.lineWidth = .7; c.strokeStyle = stroke; c.lineJoin = "round"; c.stroke(); }
  }
  function flat(c, pts, col, stroke) { poly(c, pts); c.fillStyle = col; c.fill(); if (stroke) { c.lineWidth = .7; c.strokeStyle = stroke; c.lineJoin = "round"; c.stroke(); } }
  function line(c, a, b, col, w) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.stroke(); }
  function disc(c, p, r, col) { c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fillStyle = col; c.fill(); }
  function ell(c, x, y, rx, ry, col, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = col; c.fill(); }
  function sphere(c, p, r, h, s, l) {
    const g = c.createRadialGradient(p[0] - r * .35, p[1] - r * .4, r * .1, p[0], p[1], r);
    g.addColorStop(0, hsl(h, s, l + 22)); g.addColorStop(.55, hsl(h, s, l)); g.addColorStop(1, hsl(h, s, l - 18));
    c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fillStyle = g; c.fill();
  }
  function rrect(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function star4(c, x, y, r, col) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * .28 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fillStyle = col; c.fill(); }
  function star5(c, x, y, r, col) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fillStyle = col; c.fill(); }
  function cyl(c, p, r, h, hue, sat, lig) {
    const g = c.createLinearGradient(p[0] - r, 0, p[0] + r, 0); g.addColorStop(0, hsl(hue, sat, lig + 12)); g.addColorStop(1, hsl(hue, sat, lig - 14));
    c.fillStyle = g; c.fillRect(p[0] - r, p[1] - h, r * 2, h); ell(c, p[0], p[1], r, r * .5, hsl(hue, sat, lig - 14));
    ell(c, p[0], p[1] - h, r, r * .5, hsl(hue, sat, lig + 16));
  }
  function flame(c, p, s = 1) { c.beginPath(); c.moveTo(p[0], p[1] - 9 * s); c.quadraticCurveTo(p[0] + 4.5 * s, p[1] - 3 * s, p[0], p[1] + 1 * s); c.quadraticCurveTo(p[0] - 4.5 * s, p[1] - 3 * s, p[0], p[1] - 9 * s); c.fillStyle = hsl(30, 100, 55); c.fill(); c.beginPath(); c.moveTo(p[0], p[1] - 5 * s); c.quadraticCurveTo(p[0] + 2 * s, p[1] - 1.5 * s, p[0], p[1]); c.quadraticCurveTo(p[0] - 2 * s, p[1] - 1.5 * s, p[0], p[1] - 5 * s); c.fillStyle = hsl(50, 100, 68); c.fill(); }

  /* ---------- sólidos isométricos ---------- */
  function box(c, x, y, w, h, z0, z1, hue, sat, lig) {
    const A = P(x, y), B = P(x + w, y), C = P(x + w, y + h), D = P(x, y + h);
    fillQuad(c, [up(D, z0), up(C, z0), up(C, z1), up(D, z1)], hsl(hue, sat, lig + 10), hsl(hue, sat, lig - 3));
    fillQuad(c, [up(C, z0), up(B, z0), up(B, z1), up(C, z1)], hsl(hue, sat, lig - 3), hsl(hue, sat, lig - 15));
    fillQuad(c, [up(A, z1), up(B, z1), up(C, z1), up(D, z1)], hsl(hue, sat, lig + 19), hsl(hue, sat, lig + 11));
    line(c, up(D, z1), up(C, z1), "rgba(255,255,255,.4)", 1); line(c, up(C, z1), up(B, z1), "rgba(255,255,255,.22)", 1);
  }
  function faceQ(x, y, w, h, face, u0, u1, z0, z1) {
    const B = P(x + w, y), C = P(x + w, y + h), D = P(x, y + h), [p, q] = face === "L" ? [D, C] : [C, B];
    const a = mix(p, q, u0), b = mix(p, q, u1);
    return [up(a, z0), up(b, z0), up(b, z1), up(a, z1)];
  }
  function planks(c, x, y, w, h, face, z0, z1, n, col = "rgba(60,30,10,.3)") {
    for (let i = 1; i < n; i++) { const z = z0 + (z1 - z0) * i / n, q = faceQ(x, y, w, h, face, 0, 1, z, z); line(c, q[0], q[1], col, .7); }
  }
  function beams(c, x, y, w, h, face, z0, z1, n, col = hsl(26, 40, 24)) {
    for (let i = 0; i <= n; i++) { const u = i / n, q = faceQ(x, y, w, h, face, u - .012, u + .012, z0, z1); flat(c, q, col); }
    const t = faceQ(x, y, w, h, face, 0, 1, z1 - 1.4, z1), b2 = faceQ(x, y, w, h, face, 0, 1, z0, z0 + 1.4); flat(c, t, col); flat(c, b2, col);
  }
  function stoneLines(c, x, y, w, h, face, z0, z1, rows, seed) {
    const r = rng(seed);
    for (let i = 1; i < rows; i++) { const z = z0 + (z1 - z0) * i / rows, q = faceQ(x, y, w, h, face, 0, 1, z, z); line(c, q[0], q[1], "rgba(40,30,20,.3)", .6); }
    for (let i = 0; i < rows; i++) for (let k = 0; k < 5; k++) { const u = (k + r() * .6) / 5, z = z0 + (z1 - z0) * i / rows, q = faceQ(x, y, w, h, face, u, u, z, z + (z1 - z0) / rows); line(c, q[0], q[3], "rgba(40,30,20,.25)", .6); }
  }
  function win(c, x, y, w, h, face, u0, u1, z0, z1, lit) {
    flat(c, faceQ(x, y, w, h, face, u0 - .014, u1 + .014, z0 - 1.2, z1 + 1.2), hsl(28, 40, 26));
    fillQuad(c, faceQ(x, y, w, h, face, u0, u1, z0, z1), lit ? hsl(48, 95, 80) : hsl(200, 80, 84), lit ? hsl(34, 95, 58) : hsl(208, 70, 52), null);
    flat(c, faceQ(x, y, w, h, face, u0 + (u1 - u0) * .12, u0 + (u1 - u0) * .42, z0 + (z1 - z0) * .3, z1 - (z1 - z0) * .06), "rgba(255,255,255,.38)");
    const m = (u0 + u1) / 2; flat(c, faceQ(x, y, w, h, face, m - .005, m + .005, z0, z1), hsl(28, 40, 26));
  }
  function shutters(c, x, y, w, h, face, u0, u1, z0, z1, col) {
    flat(c, faceQ(x, y, w, h, face, u0 - .09, u0 - .005, z0, z1), col, "rgba(40,20,5,.35)"); flat(c, faceQ(x, y, w, h, face, u1 + .005, u1 + .09, z0, z1), col, "rgba(40,20,5,.35)");
  }
  function pyr(x, y, w, h, zb, rh, o) {
    const e = [P(x - o, y - o), P(x + w + o, y - o), P(x + w + o, y + h + o), P(x - o, y + h + o)].map(p => up(p, zb));
    return { e, T: up(P(x + w / 2, y + h / 2), zb + rh) };
  }
  let RV = 0;
  const ROOFS = [["Padrão"], ["Vermelho", 4, 62], ["Azul", 208, 58], ["Verde", 138, 44], ["Roxo", 282, 42], ["Laranja", 24, 84], ["Rosa", 330, 55]], ROOFT = ["hut", "bar", "restaurant", "spa"];
  function thatch(c, x, y, w, h, zb, rh, hue, sat, lig, o, seed) {
    if (RV) { hue = ROOFS[RV][1]; sat = Math.max(sat, ROOFS[RV][2]); }
    const r = rng(seed), { e, T } = pyr(x, y, w, h, zb, rh, o);
    [[e[0], e[1], -16], [e[0], e[3], -9], [e[3], e[2], 8], [e[2], e[1], -3]].forEach(([p, q, d]) => fillQuad(c, [p, q, T], hsl(hue, sat, lig + d + 7), hsl(hue, sat, lig + d - 7)));
    for (const [p, q] of [[e[3], e[2]], [e[2], e[1]]]) {
      for (let i = 0; i < 16; i++) { const s = mix(p, q, (i + r()) / 16), tip = mix(s, T, .22 + r() * .4); line(c, s, tip, r() < .5 ? hsl(hue, sat, lig - 20, .55) : hsl(hue, sat, lig + 16, .55), .8); }
      for (let i = 0; i < 12; i++) { const a = mix(p, q, i / 12), b = mix(p, q, (i + 1) / 12), m = mix(a, b, .5); flat(c, [a, b, [m[0], m[1] + 3.2 + r() * 1.5]], hsl(hue, sat, lig - 6), "rgba(40,20,5,.3)"); }
    }
  }
  function tiles(c, x, y, w, h, zb, rh, hue, sat, lig, o) {
    if (RV) { hue = ROOFS[RV][1]; sat = Math.max(sat, ROOFS[RV][2]); }
    const { e, T } = pyr(x, y, w, h, zb, rh, o);
    [[e[0], e[1], -16], [e[0], e[3], -9], [e[3], e[2], 8], [e[2], e[1], -3]].forEach(([p, q, d]) => fillQuad(c, [p, q, T], hsl(hue, sat, lig + d + 7), hsl(hue, sat, lig + d - 7)));
    for (const [p, q] of [[e[3], e[2]], [e[2], e[1]]]) for (let k = 1; k <= 5; k++) { const a = mix(p, T, k / 6), b = mix(q, T, k / 6); line(c, a, b, "rgba(60,20,5,.4)", .8); }
    line(c, e[3], T, "rgba(255,255,255,.3)", 1); line(c, e[2], T, "rgba(255,255,255,.2)", 1);
  }
  function awning(c, x, y, w, h, zb, rh, colA, colB, o, n) {
    const { e, T } = pyr(x, y, w, h, zb, rh, o);
    [[e[0], e[1], 0], [e[0], e[3], 0], [e[3], e[2], 1], [e[2], e[1], 1]].forEach(([p, q, front]) => {
      for (let i = 0; i < n; i++) {
        const a = mix(p, q, i / n), b = mix(p, q, (i + 1) / n);
        flat(c, [a, b, T], i % 2 ? colA : colB, "rgba(40,20,5,.25)");
        if (front) flat(c, [a, b, [b[0], b[1] + 2.6], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3.6]], i % 2 ? colA : colB, "rgba(40,20,5,.25)");
      }
      if (front) { poly(c, [p, q, T]); c.fillStyle = "rgba(0,0,0,.1)"; c.fill(); }
    });
  }
  function bunting(c, a, b, n, sag, seed) {
    const r = rng(seed), cols = [hsl(350, 80, 60), hsl(48, 95, 60), hsl(190, 75, 55), hsl(120, 55, 52), hsl(300, 60, 62)];
    c.beginPath(); for (let i = 0; i <= 20; i++) { const t = i / 20, p = mix(a, b, t); c.lineTo(p[0], p[1] + sag * 4 * t * (1 - t)); }
    c.strokeStyle = "rgba(60,30,10,.7)"; c.lineWidth = .7; c.stroke();
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = mix(a, b, t), py = p[1] + sag * 4 * t * (1 - t); flat(c, [[p[0] - 2.4, py], [p[0] + 2.4, py], [p[0], py + 4.6]], cols[(i + (r() * 2 | 0)) % cols.length], "rgba(40,20,5,.3)"); }
  }
  function lights(c, a, b, n, sag) {
    for (let i = 0; i <= n; i++) { const t = i / n, p = mix(a, b, t), py = p[1] + sag * 4 * t * (1 - t); disc(c, [p[0], py + 1.4], 1.5, i % 2 ? hsl(48, 100, 72) : hsl(330, 90, 74)); }
  }
  function lampPost(c, p, h) { line(c, p, up(p, h), "#2a1a10", 1.6); sphere(c, up(p, h + 2.4), 2.8, 46, 98, 66); }
  function torch(c, p, h) { line(c, p, up(p, h), hsl(30, 45, 30), 2.2); for (let i = 1; i < 4; i++) line(c, up(p, h * i / 4 - 1), up(p, h * i / 4 + 1), "rgba(30,15,5,.5)", 2.4); flame(c, up(p, h + 6), 1.15); }
  function lounger(c, p, col) {
    flat(c, [[p[0] - 11, p[1] - 1], [p[0] + 3, p[1] - 8], [p[0] + 11, p[1] - 4], [p[0] - 3, p[1] + 3]], col, "rgba(40,20,5,.4)");
    flat(c, [[p[0] + 3, p[1] - 8], [p[0] + 11, p[1] - 4], [p[0] + 9, p[1] - 12], [p[0] + 1, p[1] - 16]], hsl(0, 0, 96), "rgba(40,20,5,.4)");
    line(c, [p[0] - 9, p[1] + 1], [p[0] - 9, p[1] + 5], "#555", 1.4); line(c, [p[0] + 1, p[1] + 3], [p[0] + 1, p[1] + 7], "#555", 1.4);
  }

  /* ---------- tabelas por nível ---------- */
  const FP = { palm: [1, 1], umbrella: [1, 1], fruit: [1, 1], hut: [2, 2], bar: [2, 2], garden: [2, 2], pool: [3, 3], fountain: [2, 2], dock: [2, 2], heli: [3, 3], hotel: [3, 3], volcano: [4, 4], rock: [3, 3], restaurant: [2, 2], spa: [3, 3], lighthouse: [2, 2], bench: [1, 1], lantern: [1, 1], statue: [1, 1], flowerbed: [1, 1], pathstone: [1, 1], pathwood: [1, 1], pathshell: [1, 1], pathtile: [1, 1], totem: [1, 1], tiki: [1, 1], dolphin: [1, 1], shellsculpt: [1, 1], flamingo: [1, 1], surfboards: [1, 1], hammock: [1, 1], archway: [1, 1], bonfire: [1, 1] };
  const HG = { palm: [80, 94, 110], umbrella: [62, 66, 74], fruit: [74, 80, 92], hut: [74, 90, 112], bar: [62, 78, 98], garden: [44, 52, 74], pool: [24, 34, 70], fountain: [58, 76, 104], dock: [40, 50, 66], heli: [62, 70, 70], hotel: [84, 124, 148], volcano: [175, 175, 175], rock: [50, 50, 50], restaurant: [34, 46, 62], spa: [48, 52, 66], lighthouse: [100, 130, 160], bench: [20], lantern: [46], statue: [54], flowerbed: [14], pathstone: [2], pathwood: [3], pathshell: [2], pathtile: [2], totem: [78], tiki: [56], dolphin: [62], shellsculpt: [48], flamingo: [58], surfboards: [50], hammock: [52], archway: [58], bonfire: [52] };
  const ARTLV = { palm: 3, umbrella: 3, fruit: 3, hut: 3, bar: 3, garden: 3, pool: 3, fountain: 3, dock: 3, heli: 2, hotel: 3, volcano: 1, rock: 1, restaurant: 3, spa: 3, lighthouse: 3, bench: 1, lantern: 1, statue: 1, flowerbed: 1, pathstone: 1, pathwood: 1, pathshell: 1, pathtile: 1, totem: 1, tiki: 1, dolphin: 1, shellsculpt: 1, flamingo: 1, surfboards: 1, hammock: 1, archway: 1, bonfire: 1 };
  // construções de lazer (nível 13+): arte só em pixel art (pixelart.js); sem ela usa um prédio genérico
  Object.assign(FP, { stage: [3, 3], icecream: [2, 2], kayak: [3, 3], volley: [3, 3], marina: [4, 4], waterpark: [4, 4], eventhall: [3, 3], casino: [3, 3], observatory: [2, 2], bungalow: [3, 3], cruise: [4, 4], cablecar: [3, 3] });
  Object.assign(HG, { stage: [80, 86, 90], icecream: [74, 78, 86], kayak: [50, 50, 54], volley: [70, 70, 90], marina: [100, 100, 100], waterpark: [110, 120, 130], eventhall: [90, 100, 150], casino: [118, 124, 160], observatory: [120, 148, 158], bungalow: [70, 70, 70], cruise: [130, 140, 150], cablecar: [140, 140, 140] });
  Object.assign(FP, { xmastree: [2, 2], santahut: [3, 3], arraia: [3, 3], mastro: [1, 1], trio: [3, 3], carnmask: [1, 1] });
  Object.assign(HG, { xmastree: [130], santahut: [96], arraia: [70], mastro: [90], trio: [110], carnmask: [80] });
  Object.assign(FP, { coelho: [1, 1], chocolateria: [3, 3], abobora: [1, 1], assombrada: [3, 3] }); Object.assign(HG, { coelho: [70], chocolateria: [96], abobora: [50], assombrada: [136] });
  Object.assign(ARTLV, { xmastree: 1, santahut: 1, arraia: 1, mastro: 1, trio: 1, carnmask: 1, coelho: 1, chocolateria: 1, abobora: 1, assombrada: 1 });   // temporada: sem melhorias
  for (const t of Object.keys(FP)) if (!ARTLV[t]) ARTLV[t] = 3;
  const MAXLV = {}; for (const k in ARTLV) MAXLV[k] = ARTLV[k] > 1 ? ARTLV[k] + 2 : 1;     // níveis 4 e 5: versões douradas
  const heightOf = (t, lv = 1) => HG[t][Math.min(lv, HG[t].length) - 1] + (lv > ARTLV[t] ? 10 : 0);
  // tamanho final (em tiles) das construções grandes: o desenho é ampliado a partir do tamanho base
  const GROW = { hotel: 5, spa: 4, restaurant: 3, lighthouse: 3, volcano: 7, pool: 4, heli: 4 };
  const KS = t => GROW[t] ? GROW[t] / FP[t][0] : 1;
  const EFP = t => { const k = KS(t); return [FP[t][0] * k, FP[t][1] * k]; };
  const heightB = (t, lv = 1) => heightOf(t, lv) * KS(t);
  const SIZE = new Proxy({}, { get: (_, t) => [...FP[t], HG[t][0]] });

  const ART = {};

  /* ---- palmeira: cresce a cada nível ---- */
  const PALM = [{ th: 56, N: 9, L: 31, nut: 3, tw: 4.4 }, { th: 66, N: 10, L: 35, nut: 4, tw: 5 }, { th: 78, N: 12, L: 40, nut: 6, tw: 5.7 }];
  const palmB = (x, y, lv) => { const b = P(x + .5, y + .5), k = PALM[lv - 1]; return { b, t: [b[0] + 6 + (lv - 1) * 1.5, b[1] - k.th], k }; };
  function palmTrunk(c, x, y, lv) {
    const { b, t, k } = palmB(x, y, lv), th = k.th;
    c.beginPath(); c.moveTo(b[0] - k.tw, b[1]); c.quadraticCurveTo(b[0] - 5.5 - lv, b[1] - th * .55, t[0] - k.tw * .55, t[1]);
    c.lineTo(t[0] + k.tw * .55, t[1]); c.quadraticCurveTo(b[0] + 6.5 + lv, b[1] - th * .55, b[0] + k.tw, b[1]); c.closePath();
    const g = c.createLinearGradient(b[0] - 6, 0, b[0] + 9, 0); g.addColorStop(0, hsl(32, 42, 54)); g.addColorStop(1, hsl(26, 44, 27));
    c.fillStyle = g; c.fill(); c.lineWidth = .8; c.strokeStyle = "rgba(40,20,5,.5)"; c.stroke();
    const rings = 8 + lv * 2;
    for (let i = 1; i < rings; i++) {
      const u = i / rings, px = (1 - u) * (1 - u) * b[0] + 2 * u * (1 - u) * (b[0] - 1) + u * u * t[0], py = (1 - u) * (1 - u) * b[1] + 2 * u * (1 - u) * (b[1] - th * .55) + u * u * t[1], w = k.tw - u * k.tw * .45;
      c.beginPath(); c.moveTo(px - w, py + 1); c.quadraticCurveTo(px, py + 2.8, px + w, py + .6); c.strokeStyle = "rgba(40,20,5,.38)"; c.lineWidth = .9; c.stroke();
    }
    for (let i = -2; i <= 2; i++) line(c, [b[0] + i * 2.2, b[1]], [b[0] + i * 3.8, b[1] + 2], hsl(28, 40, 30), 1.6);
  }
  function palmCrown(c, x, y, lv) {
    const { t, k } = palmB(x, y, lv), fr = [];
    for (let i = 0; i < k.N; i++) fr.push({ a: i * 2 * Math.PI / k.N + .25, L: k.L + (i % 3) * 4 });
    fr.sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    for (const f of fr) {
      const ca = Math.cos(f.a), sa = Math.sin(f.a), ex = t[0] + ca * f.L, ey = t[1] + sa * f.L * .42 + 13 + lv;
      const mx = t[0] + ca * f.L * .5, my = t[1] - 14 + sa * f.L * .2, nx = -sa * 6.5, ny = ca * 2.6, back = sa < 0;
      c.beginPath(); c.moveTo(t[0], t[1]); c.quadraticCurveTo(mx + nx, my + ny, ex, ey); c.quadraticCurveTo(mx - nx, my - ny + 2, t[0], t[1]);
      const g = c.createLinearGradient(t[0], t[1] - 14, ex, ey + 6); g.addColorStop(0, hsl(112, 58, back ? 28 : 41)); g.addColorStop(1, hsl(126, 60, back ? 22 : 30));
      c.fillStyle = g; c.fill(); c.lineWidth = .8; c.strokeStyle = "rgba(10,40,10,.55)"; c.stroke();
      c.beginPath(); c.moveTo(t[0], t[1]); c.quadraticCurveTo(mx, my + 1, ex, ey); c.strokeStyle = hsl(100, 60, back ? 38 : 53, .8); c.lineWidth = .9; c.stroke();
      for (let q = 1; q < 7; q++) { const u = q / 7, px = (1 - u) * (1 - u) * t[0] + 2 * u * (1 - u) * mx + u * u * ex, py = (1 - u) * (1 - u) * t[1] + 2 * u * (1 - u) * (my + 1) + u * u * ey; line(c, [px, py], [px + nx * .22 * (1 - u * .5), py + 3.2 + ny], "rgba(10,40,10,.35)", .7); }
    }
    const nuts = [[-3.5, 3.5], [3.5, 4.5], [0, 6.5], [-6.5, 5.5], [6.5, 7], [-1, 9]];
    for (let i = 0; i < k.nut; i++) sphere(c, [t[0] + nuts[i][0], t[1] + nuts[i][1]], 3.7, 28, 55, 28 + (i % 3) * 3);
  }
  ART.palm = { draw(c, x, y, lv) { palmTrunk(c, x, y, lv); palmCrown(c, x, y, lv); }, trunk: palmTrunk, crown: palmCrown, pivot: (x, y, lv) => palmB(x, y, lv).t };

  /* ---- guarda-sol ---- */
  function parasol(c, b, rx, h, hue) {
    const cx = b[0], cy = b[1] - h, ry = rx * .3, N = 8, cols = [hsl(hue, 80, 54), "#fff8ec"];
    line(c, b, [cx, cy], hsl(30, 25, 80), 2.4);
    const rim = a => [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry], apex = [cx, cy - rx * .56];
    for (let i = 0; i < N; i++) { const a0 = Math.PI + i * Math.PI / N, a1 = Math.PI + (i + 1) * Math.PI / N; flat(c, [apex, rim(a0), rim(a1)], i % 2 ? hsl(hue, 70, 38) : hsl(40, 20, 76), "rgba(40,20,5,.35)"); }
    for (let i = 0; i < N; i++) { const a0 = i * Math.PI / N, a1 = (i + 1) * Math.PI / N, m = rim((a0 + a1) / 2); flat(c, [apex, rim(a0), m, rim(a1)], cols[i % 2], "rgba(40,20,5,.35)"); c.beginPath(); c.arc(m[0], m[1] - .5, Math.PI * rx / N / 2 * .55, 0, Math.PI); c.fillStyle = cols[i % 2]; c.fill(); }
    disc(c, apex, 1.8, hsl(45, 90, 60));
  }
  ART.umbrella = { draw(c, x, y, lv) {
    const tw = [P(x + .2, y + .3), P(x + .8, y + .3), P(x + .8, y + .72), P(x + .2, y + .72)];
    for (let i = 0; i < 4; i++) flat(c, [mix(tw[0], tw[1], i / 4), mix(tw[0], tw[1], (i + 1) / 4), mix(tw[3], tw[2], (i + 1) / 4), mix(tw[3], tw[2], i / 4)], i % 2 ? hsl(190, 70, 70) : hsl(48, 90, 72), "rgba(40,20,5,.3)");
    if (lv >= 2) lounger(c, P(x + .1, y + .95), hsl(190, 65, 60));
    if (lv >= 3) {
      lounger(c, P(x + .95, y + .15), hsl(8, 75, 62));
      const tp = P(x + .9, y + .9); cyl(c, up(tp, 0), 4.6, 8, 30, 45, 55); ell(c, tp[0], tp[1] - 8.4, 5.6, 2.8, hsl(48, 85, 70));
      sphere(c, up(tp, 12.5), 3.2, 190, 80, 62); line(c, up(tp, 12), up(tp, 17), hsl(340, 80, 55), 1.2);
      sphere(c, up(P(x + .2, y + .35), 4), 3.8, 8, 85, 56);
    }
    parasol(c, P(x + .5, y + .5), lv >= 3 ? 28 : 23, lv >= 3 ? 40 : 36, lv >= 2 ? 190 : 8);
  } };

  /* ---- barraca de frutas ---- */
  function fruitPile(c, x, y, pts, h) { const f = [[30, 95, 55], [4, 80, 50], [95, 62, 44], [48, 95, 58], [330, 70, 55]]; pts.forEach((q, i) => sphere(c, up(P(x + q[0], y + q[1]), h), 3.6, ...f[i % f.length])); }
  ART.fruit = { draw(c, x, y, lv) {
    const hh = [7, 8, 9][lv - 1];
    if (lv === 1) { box(c, x + .22, y + .32, .56, .5, 0, hh, 30, 50, 50); planks(c, x + .22, y + .32, .56, .5, "L", 0, hh, 3); fruitPile(c, x, y, [[.38, .48], [.58, .5], [.48, .66], [.3, .66]], hh + 2); }
    else if (lv === 2) { box(c, x + .1, y + .3, .8, .6, 0, hh, 30, 50, 50); planks(c, x + .1, y + .3, .8, .6, "L", 0, hh, 3); planks(c, x + .1, y + .3, .8, .6, "R", 0, hh, 3); fruitPile(c, x, y, [[.25, .45], [.45, .5], [.62, .42], [.75, .6], [.35, .68], [.55, .72], [.2, .65]], hh + 2); }
    else { box(c, x + .06, y + .22, .5, .66, 0, hh, 30, 50, 50); box(c, x + .52, y + .4, .42, .5, 0, hh - 2, 28, 52, 46); fruitPile(c, x, y, [[.2, .4], [.38, .5], [.3, .68], [.18, .68], [.5, .56], [.66, .6], [.78, .72], [.6, .8]], hh + 2);
      cyl(c, P(x + .78, y + .5), 3.6, 8, 30, 55, 45); sphere(c, up(P(x + .78, y + .5), 10), 3, 4, 80, 50); sphere(c, up(P(x + .74, y + .46), 10.4), 2.6, 95, 62, 44); }
    const zp = [24, 27, 30][lv - 1];
    [[.05, .05], [.95, .05], [.95, .95], [.05, .95]].forEach(f => { const p = P(x + f[0], y + f[1]); line(c, p, up(p, zp), hsl(30, 45, 36), lv >= 3 ? 2.6 : 2); });
    awning(c, x - (lv - 1) * .03, y - (lv - 1) * .03, 1 + (lv - 1) * .06, 1 + (lv - 1) * .06, zp, [6, 9, 11][lv - 1], lv === 3 ? hsl(350, 72, 52) : hsl(4, 76, 54), "#fff6e6", .12 + lv * .02, lv === 1 ? 4 : lv === 2 ? 6 : 8);
    if (lv >= 2) for (let i = 0; i < 3; i++) { const p = up(P(x + .22 + i * .08, y + .98), 22 - i * 1.4); c.beginPath(); c.arc(p[0], p[1], 3.2, .2, Math.PI - .2); c.strokeStyle = hsl(50, 95, 58); c.lineWidth = 2; c.stroke(); }
    if (lv >= 3) { const s = up(P(x + .5, y + 1.02), 14); flat(c, [[s[0] - 8, s[1]], [s[0] + 8, s[1]], [s[0] + 8, s[1] + 7], [s[0] - 8, s[1] + 7]], hsl(30, 50, 62), "rgba(40,20,5,.5)"); sphere(c, [s[0], s[1] + 3.5], 2.6, 30, 95, 55); lights(c, up(P(x + .05, y + .98), 24), up(P(x + .95, y + .98), 24), 8, 2.4); }
  } };

  /* ---- cabana: 1 palha simples → 2 enxaimel com chaminé → 3 sobrado ---- */
  ART.hut = { draw(c, x, y, lv) {
    if (lv === 1) {
      box(c, x + .15, y + .15, 1.7, 1.7, 0, 2.5, 30, 8, 66);
      box(c, x + .28, y + .28, 1.44, 1.44, 2.5, 20, 28, 42, 56);
      planks(c, x + .28, y + .28, 1.44, 1.44, "L", 2.5, 20, 5); planks(c, x + .28, y + .28, 1.44, 1.44, "R", 2.5, 20, 5);
      win(c, x + .28, y + .28, 1.44, 1.44, "L", .24, .5, 8, 16, false);
      flat(c, faceQ(x + .28, y + .28, 1.44, 1.44, "R", .33, .65, 2.5, 16.5), hsl(26, 40, 22), "rgba(0,0,0,.4)");
      thatch(c, x + .28, y + .28, 1.44, 1.44, 20, 26, 42, 74, 55, .36, 11);
    } else if (lv === 2) {
      box(c, x + .1, y + .1, 1.8, 1.8, 0, 5, 30, 6, 64); stoneLines(c, x + .1, y + .1, 1.8, 1.8, "L", 0, 5, 2, 3); stoneLines(c, x + .1, y + .1, 1.8, 1.8, "R", 0, 5, 2, 4);
      box(c, x + .24, y + .24, 1.52, 1.52, 5, 28, 36, 38, 74);
      beams(c, x + .24, y + .24, 1.52, 1.52, "L", 5, 28, 3); beams(c, x + .24, y + .24, 1.52, 1.52, "R", 5, 28, 3);
      win(c, x + .24, y + .24, 1.52, 1.52, "L", .1, .3, 12, 22, true); win(c, x + .24, y + .24, 1.52, 1.52, "L", .62, .82, 12, 22, false);
      shutters(c, x + .24, y + .24, 1.52, 1.52, "L", .62, .82, 12, 22, hsl(8, 60, 46));
      fillQuad(c, faceQ(x + .24, y + .24, 1.52, 1.52, "R", .34, .66, 5, 21), hsl(28, 42, 38), hsl(28, 42, 26));
      lampPost(c, P(x + .15, y + 1.9), 16);
      thatch(c, x + .24, y + .24, 1.52, 1.52, 28, 34, 40, 76, 54, .46, 12);
      box(c, x + 1.15, y + .5, .3, .3, 40, 58, 12, 12, 52);
    } else {
      box(c, x + .1, y + .1, 1.8, 1.8, 0, 6, 30, 6, 64); stoneLines(c, x + .1, y + .1, 1.8, 1.8, "L", 0, 6, 2, 3); stoneLines(c, x + .1, y + .1, 1.8, 1.8, "R", 0, 6, 2, 4);
      box(c, x + .18, y + .18, 1.64, 1.64, 6, 30, 38, 22, 82);
      beams(c, x + .18, y + .18, 1.64, 1.64, "L", 6, 30, 4); beams(c, x + .18, y + .18, 1.64, 1.64, "R", 6, 30, 4);
      win(c, x + .18, y + .18, 1.64, 1.64, "L", .08, .22, 14, 24, true); win(c, x + .18, y + .18, 1.64, 1.64, "L", .76, .9, 14, 24, true);
      fillQuad(c, faceQ(x + .18, y + .18, 1.64, 1.64, "L", .38, .62, 6, 24), hsl(28, 42, 38), hsl(28, 42, 26));
      flat(c, faceQ(x + .18, y + .18, 1.64, 1.64, "R", .3, .7, 8, 24), hsl(200, 70, 72), "rgba(40,20,5,.4)");
      box(c, x + .15, y + .15, 1.7, 1.7, 30, 32.4, 28, 45, 40);
      box(c, x + .38, y + .38, 1.24, 1.24, 32.4, 50, 28, 44, 58); planks(c, x + .38, y + .38, 1.24, 1.24, "L", 32.4, 50, 4); planks(c, x + .38, y + .38, 1.24, 1.24, "R", 32.4, 50, 4);
      win(c, x + .38, y + .38, 1.24, 1.24, "L", .2, .45, 38, 46, true); win(c, x + .38, y + .38, 1.24, 1.24, "L", .58, .8, 38, 46, true); win(c, x + .38, y + .38, 1.24, 1.24, "R", .3, .65, 38, 46, true);
      for (const f of ["L", "R"]) { const r1 = faceQ(x + .15, y + .15, 1.7, 1.7, f, .02, .98, 38, 38); line(c, r1[0], r1[1], hsl(28, 40, 24), 1.3); for (let i = 0; i <= 10; i++) { const q = faceQ(x + .15, y + .15, 1.7, 1.7, f, i / 10, i / 10, 32.4, 38); line(c, q[0], q[3], hsl(28, 40, 24), .9); } }
      lampPost(c, P(x + .1, y + 1.9), 18); lampPost(c, P(x + 1.9, y + 1.9), 18);
      sphere(c, up(P(x + .55, y + 1.95), 4), 4, 330, 75, 60); sphere(c, up(P(x + 1.45, y + 1.95), 4), 4, 48, 90, 58);
      tiles(c, x + .38, y + .38, 1.24, 1.24, 50, 34, 14, 58, 50, .48);
      const T = up(P(x + 1, y + 1), 85); line(c, T, up(T, 14), "#e8e4dc", 1.4); flat(c, [up(T, 14), [T[0] + 10, T[1] - 11], up(T, 8)], hsl(350, 80, 52), "rgba(40,20,5,.4)");
    }
  }, overlay(c, x, y, t, lv) {
    if (lv !== 2) return;
    const p = up(P(x + 1.3, y + .65), 58);
    for (let i = 0; i < 4; i++) { const ph = ((t / 3000) + i / 4) % 1; c.globalAlpha = (1 - ph) * .5; disc(c, [p[0] + ph * 8 + Math.sin(i + t / 800) * 2, p[1] - 3 - ph * 26], 2.6 + ph * 5, hsl(0, 0, 80)); }
    c.globalAlpha = 1;
  } };

  /* ---- bar da praia: balcão → toldo+festa → tiki ---- */
  ART.bar = { draw(c, x, y, lv) {
    const bc = [hsl(140, 60, 40), hsl(30, 90, 52), hsl(350, 75, 48), hsl(190, 70, 50), hsl(280, 50, 50), hsl(48, 90, 55)];
    if (lv === 1) {
      box(c, x + .3, y + .3, 1.4, 1.4, 0, 15, 36, 44, 60); planks(c, x + .3, y + .3, 1.4, 1.4, "L", 0, 15, 4); planks(c, x + .3, y + .3, 1.4, 1.4, "R", 0, 15, 4);
      flat(c, faceQ(x + .3, y + .3, 1.4, 1.4, "L", .12, .88, 4, 12), hsl(20, 30, 20), "rgba(0,0,0,.45)");
      for (let i = 0; i < 4; i++) flat(c, faceQ(x + .3, y + .3, 1.4, 1.4, "L", .2 + i * .15, .2 + i * .15 + .05, 5, 10), bc[i], "rgba(0,0,0,.3)");
      [[.2, .2], [1.8, .2], [1.8, 1.8], [.2, 1.8]].forEach(f => { const p = P(x + f[0], y + f[1]); line(c, p, up(p, 28), hsl(30, 45, 34), 2.2); });
      awning(c, x + .1, y + .1, 1.8, 1.8, 28, 7, hsl(188, 68, 52), "#fff8ea", .1, 6);
      for (let i = 0; i < 2; i++) { const p = P(x + .75 + i * .55, y + 1.85); line(c, p, up(p, 6), "#444", 1.2); ell(c, p[0], p[1] - 7, 3.4, 1.7, hsl(8, 75, 52)); }
    } else if (lv === 2) {
      box(c, x + .2, y + .2, 1.6, 1.6, 0, 18, 36, 46, 60); planks(c, x + .2, y + .2, 1.6, 1.6, "L", 0, 18, 4); planks(c, x + .2, y + .2, 1.6, 1.6, "R", 0, 18, 4);
      box(c, x + .2, y + .2, 1.6, 1.6, 15, 18.6, 186, 60, 56);
      flat(c, faceQ(x + .2, y + .2, 1.6, 1.6, "L", .12, .88, 5, 13.5), hsl(20, 30, 20), "rgba(0,0,0,.45)");
      for (let i = 0; i < 6; i++) flat(c, faceQ(x + .2, y + .2, 1.6, 1.6, "L", .18 + i * .11, .18 + i * .11 + .05, 6, 11.5), bc[i], "rgba(0,0,0,.3)");
      [[.05, .05], [1.95, .05], [1.95, 1.95], [.05, 1.95]].forEach(f => { const p = P(x + f[0], y + f[1]); line(c, p, up(p, 36), hsl(30, 45, 34), 2.6); });
      awning(c, x - .05, y - .05, 2.1, 2.1, 36, 12, hsl(188, 68, 52), "#fff8ea", .1, 8);
      for (let i = 0; i < 3; i++) { const p = P(x + .55 + i * .45, y + 2.0); line(c, p, up(p, 6), "#444", 1.2); ell(c, p[0], p[1] - 7, 3.6, 1.8, hsl(8, 75, 52)); }
      bunting(c, up(P(x + .05, y + 1.95), 34), up(P(x + 1.95, y + 1.95), 34), 7, 3, 4); bunting(c, up(P(x + 1.95, y + 1.95), 34), up(P(x + 1.95, y + .05), 34), 7, 3, 5);
    } else {
      box(c, x + .1, y + .1, 1.8, 1.8, 0, 20, 38, 50, 56); planks(c, x + .1, y + .1, 1.8, 1.8, "L", 0, 20, 6, "rgba(60,30,10,.4)"); planks(c, x + .1, y + .1, 1.8, 1.8, "R", 0, 20, 6, "rgba(60,30,10,.4)");
      box(c, x + .1, y + .1, 1.8, 1.8, 17, 20.8, 14, 55, 40);
      flat(c, faceQ(x + .1, y + .1, 1.8, 1.8, "L", .1, .9, 5, 15), hsl(20, 30, 18), "rgba(0,0,0,.5)");
      for (let i = 0; i < 7; i++) flat(c, faceQ(x + .1, y + .1, 1.8, 1.8, "L", .14 + i * .11, .14 + i * .11 + .05, 6, 12.5), bc[i % 6], "rgba(0,0,0,.3)");
      [[0, 0], [2, 0], [2, 2], [0, 2]].forEach(f => { const p = P(x + f[0], y + f[1]); cyl(c, p, 2.6, 48, 40, 55, 52); for (let k = 1; k < 5; k++) line(c, up(p, k * 9.6 - 1), up(p, k * 9.6 + 1), "rgba(30,15,5,.45)", 4.8); });
      for (const f of [[.0, 2.0], [2.0, 2.0]]) torch(c, P(x + f[0] + (f[0] ? .35 : -.35), y + f[1] + .1), 24);
      thatch(c, x - .1, y - .1, 2.2, 2.2, 46, 28, 40, 72, 50, .55, 21);
      lights(c, up(P(x - .6, y + 2.5), 44), up(P(x + 2.5, y + 2.5), 44), 12, 3); lights(c, up(P(x + 2.5, y + 2.5), 44), up(P(x + 2.5, y - .6), 44), 12, 3);
      for (let i = 0; i < 4; i++) { const p = P(x + .45 + i * .4, y + 2.1); line(c, p, up(p, 6), "#444", 1.2); ell(c, p[0], p[1] - 7, 3.6, 1.8, hsl(i % 2 ? 190 : 8, 75, 52)); }
      const sg = faceQ(x + .1, y + .1, 1.8, 1.8, "R", .25, .75, 22, 34); fillQuad(c, sg, hsl(320, 80, 60), hsl(300, 70, 40), "rgba(255,255,255,.7)");
      const sc = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[3][1]) / 2]; c.beginPath(); c.moveTo(sc[0] - 4, sc[1] - 3); c.lineTo(sc[0] + 4, sc[1] - 3); c.lineTo(sc[0], sc[1] + 2); c.closePath(); c.fillStyle = "#fff"; c.fill(); line(c, [sc[0], sc[1] + 2], [sc[0], sc[1] + 5], "#fff", 1); line(c, [sc[0] - 2, sc[1] + 5], [sc[0] + 2, sc[1] + 5], "#fff", 1);
    }
  }, overlay(c, x, y, t, lv) { if (lv >= 3) for (const f of [[-.0, 2.0], [2.0, 2.0]]) { const p = up(P(x + f[0] + (f[0] ? .35 : -.35), y + f[1] + .1), 36); const k = .6 + .4 * Math.sin(t / 90 + f[0] * 9); c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(p[0], p[1], 1, p[0], p[1], 14); g.addColorStop(0, `rgba(255,170,60,${.4 * k})`); g.addColorStop(1, "rgba(255,120,0,0)"); c.fillStyle = g; c.fillRect(p[0] - 14, p[1] - 14, 28, 28); c.restore(); } } };

  /* ---- jardim: canteiro → jardim com sebe → caramanchão ---- */
  ART.garden = { draw(c, x, y, lv) {
    box(c, x + .06, y + .06, 1.88, 1.88, 0, lv === 1 ? 4 : 5, 28, 40, 46);
    const zt = lv === 1 ? 4 : 5;
    flat(c, [up(P(x + .2, y + .2), zt), up(P(x + 1.8, y + .2), zt), up(P(x + 1.8, y + 1.8), zt), up(P(x + .2, y + 1.8), zt)], hsl(24, 42, 26), "rgba(0,0,0,.3)");
    if (lv >= 2) flat(c, [up(P(x + .9, y + 1.2), zt + .2), up(P(x + 1.15, y + 1.2), zt + .2), up(P(x + 1.15, y + 1.8), zt + .2), up(P(x + .9, y + 1.8), zt + .2)], hsl(40, 10, 70), "rgba(0,0,0,.3)");
    const cols = [[330, 85, 62], [48, 96, 58], [285, 65, 66], [6, 86, 58], [200, 85, 66]], r = rng(21), pl = [];
    const grid = lv === 1 ? 2 : 3;
    for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) pl.push([(lv === 1 ? .6 : .42) + i * (lv === 1 ? .8 : .56), (lv === 1 ? .6 : .42) + j * (lv === 1 ? .8 : .56), (i * 3 + j) % 5]);
    if (lv >= 3) pl.push([.3, 1.6, 0], [1.6, .3, 2], [1.7, 1.7, 3]);
    pl.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    for (const [u, v, k] of pl) {
      const g = up(P(x + u, y + v), zt), h = (lv === 1 ? 6 : 8) + r() * 5, tp = up(g, h);
      line(c, g, tp, hsl(110, 55, 28), 1.6);
      ell(c, g[0] - 3, g[1] - 3.4, 3.4, 1.5, hsl(112, 55, 36), -.5); ell(c, g[0] + 3, g[1] - 3.4, 3.4, 1.5, hsl(112, 55, 32), .5);
      const col = cols[k], rr = lv >= 3 ? 3 : 2.6;
      for (let p = 0; p < 5; p++) { const a = p * 1.2566; ell(c, tp[0] + Math.cos(a) * rr, tp[1] + Math.sin(a) * rr * .85, rr * .85, rr * .85, hsl(col[0], col[1], col[2])); }
      disc(c, tp, 1.5, hsl(48, 95, 62));
    }
    if (lv >= 2) for (const f of [[.2, .2], [1.8, .2]]) for (let i = 0; i < 3; i++) sphere(c, up(P(x + f[0] + i * .12, y + f[1] + i * .1), 8), 5.2, 112, 55, 30 + i * 3);
    if (lv >= 3) {
      for (const f of [[.12, .5], [.12, 1.5]]) { const p = P(x + f[0], y + f[1]); line(c, p, up(p, 30), hsl(30, 45, 36), 2.6); }
      const a = up(P(x + .12, y + .5), 30), b = up(P(x + .12, y + 1.5), 30); line(c, a, b, hsl(30, 45, 40), 3);
      for (let i = 0; i < 9; i++) { const t = i / 8, p = mix(a, b, t); sphere(c, [p[0], p[1] + 2], 3.6, 118, 55, 32); if (i % 2) disc(c, [p[0] + 1, p[1] + 4], 1.9, hsl(330, 80, 66)); }
      lampPost(c, P(x + 1.9, y + 1.9), 14);
    }
  }, overlay(c, x, y, t, lv) {
    for (let i = 0; i < 1 + lv; i++) {
      const p = up(P(x + 1 + Math.cos(t / 1500 + i * 3) * .85, y + 1 + Math.sin(t / 1100 + i * 2) * .75), 24 + Math.sin(t / 260 + i) * 3), f = Math.abs(Math.sin(t / 85 + i * 2)) * 3.2 + .6, col = [hsl(30, 95, 58), hsl(200, 85, 62), hsl(320, 80, 66)][i % 3];
      ell(c, p[0] - f / 2, p[1] - 1, f, 2.4, col, -.4); ell(c, p[0] + f / 2, p[1] - 1, f, 2.4, col, .4); line(c, [p[0], p[1] - 2], [p[0], p[1] + 2], "#2a1a10", 1);
    }
  } };

  /* ---- piscina: simples → completa → resort com tobogã ---- */
  ART.pool = { draw(c, x, y, lv) {
    if (lv === 3) { box(c, x, y, 3, 3, 0, 3.6, 30, 46, 58); for (let i = 1; i < 12; i++) { const a = P(x + i * .25, y), b = P(x + i * .25, y + 3); line(c, up(a, 3.6), up(b, 3.6), "rgba(60,30,10,.28)", .7); } }
    else box(c, x, y, 3, 3, 0, 4, 40, 18, 86);
    const m = lv === 3 ? .5 : .28, zt = lv === 3 ? 3.6 : 4;
    const q = (a, z) => [up(P(x + a, y + a), z), up(P(x + 3 - a, y + a), z), up(P(x + 3 - a, y + 3 - a), z), up(P(x + a, y + 3 - a), z)];
    flat(c, q(m, zt), hsl(190, 70, 36), "rgba(0,0,0,.3)");
    fillQuad(c, q(m + .12, zt - .6), hsl(186, 82, 68), hsl(198, 85, 52), null);
    for (let i = 1; i < 6; i++) { const f = m + .12 + i * (3 - 2 * (m + .12)) / 6, a = P(x + f, y + m + .12), b = P(x + f, y + 3 - m - .12); line(c, up(a, zt - .6), up(b, zt - .6), "rgba(255,255,255,.16)", .7); line(c, up(P(x + m + .12, y + f), zt - .6), up(P(x + 3 - m - .12, y + f), zt - .6), "rgba(255,255,255,.12)", .7); }
    for (let i = 0; i < 3; i++) { const a = up(P(x + .9 + i * .5, y + 1 + i * .5), zt - .6); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + 5, a[1] - 1.5, a[0] + 10, a[1]); c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1; c.stroke(); }
    if (lv >= 2) {
      const lp = P(x + 2.75, y + .3);
      for (const dx of [-2.2, 2.2]) { c.beginPath(); c.moveTo(lp[0] + dx, lp[1] - 4); c.lineTo(lp[0] + dx, lp[1] - 14); c.quadraticCurveTo(lp[0] + dx, lp[1] - 18, lp[0] + dx * 2.6, lp[1] - 15); c.strokeStyle = "#dfe7ee"; c.lineWidth = 1.5; c.stroke(); }
      const rc = up(P(x + 1.55, y + 1.7), zt + .2);
      c.beginPath(); c.ellipse(rc[0], rc[1], 11, 5.5, 0, 0, 7); c.lineWidth = 4.4; c.strokeStyle = hsl(8, 80, 55); c.stroke();
      c.beginPath(); c.ellipse(rc[0], rc[1], 11, 5.5, 0, 0.3, 1.1); c.strokeStyle = "#fff"; c.stroke(); c.beginPath(); c.ellipse(rc[0], rc[1], 11, 5.5, 0, 3.4, 4.2); c.stroke();
      sphere(c, up(P(x + 1, y + 2.15), 8), 4.4, 48, 95, 60);
    }
    if (lv >= 3) {
      lounger(c, P(x + .35, y + 2.75), hsl(190, 65, 62)); lounger(c, P(x + 1.25, y + 2.85), hsl(8, 75, 62));
      parasol(c, P(x + 2.8, y + 2.7), 22, 34, 48);
      const bs = [P(x + .35, y + .35), P(x + .35, y + 1.05), P(x + 1.05, y + 1.05), P(x + 1.05, y + .35)];
      bs.forEach(p => line(c, up(p, 3.6), up(p, 46), hsl(30, 45, 36), 2.4));
      flat(c, bs.map(p => up(p, 46)), hsl(30, 45, 48), "rgba(40,20,5,.4)");
      const t1 = up(mix(bs[0], bs[2], .5), 46);
      c.beginPath(); c.moveTo(t1[0] + 2, t1[1]); c.bezierCurveTo(t1[0] + 36, t1[1] + 6, t1[0] + 60, t1[1] + 34, t1[0] + 64, t1[1] + 58); c.lineWidth = 8; c.lineCap = "round"; c.strokeStyle = hsl(48, 95, 55); c.stroke(); c.lineWidth = 5; c.strokeStyle = hsl(190, 85, 68); c.stroke();
    }
  }, overlay(c, x, y, t, lv) {
    for (let i = 0; i < 5; i++) { const a = Math.max(0, Math.sin(t / 520 + i * 1.9)) ** 3, p = up(P(x + 1 + (i * .53) % 1.8, y + 1 + (i * .79) % 1.7), 4); if (a > .05) { c.globalAlpha = a; star4(c, p[0], p[1], 3.6, "#fff"); c.globalAlpha = 1; } }
  } };

  /* ---- fonte: pedra → dourada → monumental ---- */
  ART.fountain = { draw(c, x, y, lv) {
    const gold = lv >= 2, H = gold ? [45, 85, 56] : [40, 8, 72];
    box(c, x + .05, y + .05, 1.9, 1.9, 0, 6, lv === 1 ? 40 : 42, lv === 1 ? 8 : 28, lv === 1 ? 70 : 84);
    if (lv >= 2) box(c, x + .05, y + .05, 1.9, 1.9, 5.6, 7, ...H);
    fillQuad(c, [up(P(x + .3, y + .3), 6.4), up(P(x + 1.7, y + .3), 6.4), up(P(x + 1.7, y + 1.7), 6.4), up(P(x + .3, y + 1.7), 6.4)], hsl(186, 82, 72), hsl(198, 82, 55), "rgba(0,0,0,.25)");
    const m = up(P(x + 1, y + 1), 6.4);
    for (const rr of [18, 26]) { c.beginPath(); c.ellipse(m[0], m[1] + 3, rr, rr / 2, 0, 0, 7); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = .8; c.stroke(); }
    if (lv === 1) { box(c, x + .8, y + .8, .4, .4, 6, 18, 40, 8, 68); sphere(c, up(P(x + 1, y + 1), 20), 3.2, 190, 70, 60); return; }
    box(c, x + .72, y + .72, .56, .56, 6, 20, ...H); box(c, x + .6, y + .6, .8, .8, 20, 24, 44, 85, 60);
    fillQuad(c, [up(P(x + .68, y + .68), 24.2), up(P(x + 1.32, y + .68), 24.2), up(P(x + 1.32, y + 1.32), 24.2), up(P(x + .68, y + 1.32), 24.2)], hsl(186, 82, 74), hsl(196, 80, 60), null);
    box(c, x + .88, y + .88, .24, .24, 24, 36, 44, 85, 58);
    if (lv === 2) { sphere(c, up(P(x + 1, y + 1), 40), 4.6, 46, 95, 58); return; }
    box(c, x + .8, y + .8, .4, .4, 36, 40, 44, 85, 62); box(c, x + .92, y + .92, .16, .16, 40, 56, 44, 85, 58);
    sphere(c, up(P(x + 1, y + 1), 60), 5.6, 46, 98, 60); star4(c, ...up(P(x + 1, y + 1), 69), 4.6, hsl(52, 100, 72));
    [[.05, .05], [1.75, .05], [1.75, 1.75], [.05, 1.75]].forEach(f => { box(c, x + f[0], y + f[1], .2, .2, 6, 22, 42, 25, 84); box(c, x + f[0] - .02, y + f[1] - .02, .24, .24, 22, 24, 45, 85, 56); sphere(c, up(P(x + f[0] + .1, y + f[1] + .1), 28), 3.4, 46, 98, 60); });
  }, overlay(c, x, y, t, lv) {
    const tp = up(P(x + 1, y + 1), [36, 42, 60][lv - 1]), n = [6, 12, 18][lv - 1], hh = [20, 34, 44][lv - 1];
    c.fillStyle = "rgba(205,240,255,.9)";
    for (let i = 0; i < n; i++) { const ph = ((t / 950) + i / n) % 1, vx = ((i % 6) - 2.5) * (lv === 1 ? 3.4 : 6.2), px = tp[0] + vx * ph, py = tp[1] + (-hh * ph + (hh + 12) * ph * ph); c.globalAlpha = Math.min(1, (1 - ph) * 1.6); c.beginPath(); c.arc(px, py, 1.5 - ph * .5, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  } };

  /* ---- cais ---- */

  function moorBoat(c, x, y) {                                          // barco atracado ao lado do cais (eixo maior ao longo de y)
    const cx = x + 2.75, cy = y + .95, TOP = 7, K = 14;
    const pt = (t, w, z) => { const q = P(cx + w, cy + t * .78); return [q[0], q[1] - z]; };
    const side = [], N = 14;
    for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, w = .27 * Math.pow(Math.max(0, 1 - t * t), t > 0 ? .75 : .35) + (t < -.92 ? 0 : 0); side.push([t, w]); }
    const outline = side.map(([t, w]) => [t, -w]).concat(side.slice().reverse().map(([t, w]) => [t, w]));
    const topPts = outline.map(([t, w]) => pt(t, w, TOP)), botPts = outline.map(([t, w]) => pt(t, w * .55, 0));
    flat(c, botPts, hsl(8, 70, 30));                                                                    // fundo
    for (let i = 0; i < outline.length; i++) {                                                          // costado
      const j = (i + 1) % outline.length, g = c.createLinearGradient(0, topPts[i][1], 0, botPts[i][1] + 2);
      g.addColorStop(0, hsl(8, 72, 52)); g.addColorStop(1, hsl(8, 70, 34));
      poly(c, [topPts[i], topPts[j], botPts[j], botPts[i]]); c.fillStyle = g; c.fill(); c.lineWidth = .5; c.strokeStyle = "rgba(60,20,5,.35)"; c.stroke();
    }
    const stripe = outline.map(([t, w]) => pt(t, w, TOP - 2.6));                                        // faixa branca
    c.beginPath(); stripe.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.lineWidth = 1.3; c.strokeStyle = "#fff"; c.stroke();
    flat(c, topPts, hsl(34, 48, 60), "rgba(60,30,10,.55)");                                             // deck
    const inner = outline.map(([t, w]) => pt(t * .9, w * .72, TOP));
    flat(c, inner, hsl(34, 42, 52));
    for (let k = -3; k <= 3; k++) line(c, pt(k * .22, -.2, TOP), pt(k * .22, .2, TOP), "rgba(60,30,10,.25)", .7);   // tabuas
    box(c, cx - .14, cy - .42, .28, .3, TOP, TOP + 9, 40, 30, 90);                                      // cabine
    box(c, cx - .17, cy - .45, .34, .36, TOP + 9, TOP + 11, 8, 60, 46);                                 // teto
    const m0 = pt(.22, 0, TOP), m1 = pt(.22, 0, TOP + 42);                                                // mastro e vela
    line(c, m0, m1, hsl(30, 30, 38), 1.8);
    flat(c, [[m1[0] + 1, m1[1] + 2], [m1[0] + 1, m0[1] - 6], [m1[0] + 18, m0[1] - 9]], "#fff8ea", "rgba(40,20,5,.4)");
    flat(c, [[m1[0] - 1, m1[1] + 4], [m1[0] - 1, m0[1] - 6], [m1[0] - 12, m0[1] - 4]], hsl(190, 60, 82), "rgba(40,20,5,.4)");
    flat(c, [[m1[0], m1[1]], [m1[0] + 9, m1[1] + 3], [m1[0], m1[1] + 6]], hsl(350, 80, 52));           // bandeirola
    const bow = pt(.95, 0, TOP), dk = pt(.95, 0, TOP + 1);
    disc(c, dk, 2.2, hsl(48, 90, 58));                                                                  // lampiao de proa
    line(c, pt(-.8, 0, TOP), P(x + 2.0, y + .6), "rgba(70,45,20,.9)", 1.1);                              // cabo de amarracao ate o cais
  }
  ART.dock = { draw(c, x, y, lv) {
    const A = P(x + .05, y + .05), B = P(x + 1.95, y + .05), C = P(x + 1.95, y + 1.95), D = P(x + .05, y + 1.95), zt = lv === 1 ? 3.6 : 4.4;
    box(c, x + .05, y + .05, 1.9, 1.9, 0, zt, 32, 46, 54);
    for (let i = 1; i < 8; i++) { const f = i / 8; line(c, up(mix(A, B, f), zt), up(mix(D, C, f), zt), "rgba(60,30,10,.32)", .7); }
    for (let i = 0; i < 8; i += 3) { const f = (i + .5) / 8; line(c, up(mix(A, B, f), zt), up(mix(D, C, f), zt), "rgba(255,230,180,.16)", 2.4); }
    const posts = [[.1, .1], [1.9, .1], [1.9, 1.9], [.1, 1.9]].map(f => P(x + f[0], y + f[1]));
    posts.forEach(p => { fillQuad(c, [[p[0] - 2.2, p[1] - 14], [p[0] + 2.2, p[1] - 14], [p[0] + 2.2, p[1] + 1], [p[0] - 2.2, p[1] + 1]], hsl(30, 40, 42), hsl(28, 42, 26)); ell(c, p[0], p[1] - 14, 2.2, 1.1, hsl(30, 40, 56)); });
    if (lv >= 2) { for (const [i, j] of [[3, 2], [2, 1], [0, 3]]) { const a = up(posts[i], 12), b = up(posts[j], 12); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6, b[0], b[1]); c.strokeStyle = hsl(40, 45, 70); c.lineWidth = 1.2; c.stroke(); }
      const lp = up(posts[2], 14); line(c, lp, up(lp, 12), "#2a1a10", 1.4); sphere(c, up(lp, 14), 3, 46, 98, 64);
      box(c, x + 1.15, y + .3, .45, .45, zt, 12, 28, 40, 48); planks(c, x + 1.15, y + .3, .45, .45, "L", zt, 12, 3);
      cyl(c, up(P(x + .45, y + 1.35), zt), 4.6, 8, 26, 45, 44); }
    if (lv >= 3) { box(c, x + 1.2, y + 1.0, .42, .42, zt, zt + 8, 28, 40, 50); box(c, x + 1.25, y + 1.05, .32, .32, zt + 8, zt + 15, 30, 50, 56); lampPost(c, up(posts[0], 0), 18); }
    const rp = up(posts[0], 10); c.beginPath(); c.arc(rp[0], rp[1], 4, 0, 7); c.lineWidth = 2.6; c.strokeStyle = hsl(8, 80, 55); c.stroke();
  }, overlay(c, x, y, t, lv) {
    if (lv === 3) { const bp = P(x + 2.75, y + .95); c.save(); c.translate(bp[0], bp[1]); c.rotate(Math.sin(t / 900) * .018); c.translate(-bp[0], -bp[1] + Math.sin(t / 650) * 1.8); moorBoat(c, x, y); c.restore(); }
    const p = lv === 3 ? P(x + 2.75, y + .95) : P(x + 1, y + 2.25);
    for (let i = 0; i < 2; i++) { const ph = ((t / 2200) + i * .5) % 1; c.globalAlpha = (1 - ph) * .55; c.beginPath(); c.ellipse(p[0], p[1] + 8, 10 + ph * 26, 4 + ph * 11, 0, 0, 7); c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.stroke(); }
    c.globalAlpha = 1;
  } };

  /* ---- heliponto + helicóptero ---- */
  function chopper(c, b, lv) {
    const ax = (u, v, z) => [b[0] + u * .894 - v * .447, b[1] + u * .447 + v * .2235 - z];
    ell(c, b[0] + 2, b[1] + 3, 22, 9, "rgba(0,0,0,.28)");
    for (const v of [-6, 6]) { line(c, ax(-14, v, 2.4), ax(16, v, 2.4), "#2c2c34", 2.2); line(c, ax(-8, v, 2.4), ax(-6, v * .7, 9), "#2c2c34", 1.6); line(c, ax(8, v, 2.4), ax(7, v * .7, 9), "#2c2c34", 1.6); }
    fillQuad(c, [ax(-8, -2, 15), ax(-8, 2, 15), ax(-34, 1, 21), ax(-34, -1, 21)], hsl(4, 76, 56), hsl(4, 76, 40));
    flat(c, [ax(-30, 0, 21), ax(-36, 0, 21), ax(-36, 0, 33), ax(-31, 0, 28)], hsl(4, 76, 50), "rgba(40,20,5,.4)");
    c.save(); c.translate(...ax(0, 0, 15)); c.rotate(.46);
    const g = c.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, "#fff"); g.addColorStop(.5, hsl(4, 78, 56)); g.addColorStop(1, hsl(4, 76, 36));
    c.beginPath(); c.moveTo(-14, 0); c.bezierCurveTo(-12, -10, 8, -13, 19, -2); c.bezierCurveTo(21, 4, 8, 11, -10, 9); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = .9; c.strokeStyle = "rgba(40,20,5,.55)"; c.stroke();
    c.beginPath(); c.moveTo(-12, 3); c.bezierCurveTo(0, 8, 12, 5, 19, -1); c.lineWidth = 2.2; c.strokeStyle = hsl(48, 95, 58); c.stroke();
    const gl = c.createLinearGradient(0, -12, 0, 2); gl.addColorStop(0, hsl(196, 90, 88)); gl.addColorStop(1, hsl(206, 75, 48));
    c.beginPath(); c.moveTo(3, -8); c.bezierCurveTo(10, -13, 19, -7, 19, -2); c.bezierCurveTo(14, -1, 7, -2, 3, -8); c.fillStyle = gl; c.fill(); c.strokeStyle = "rgba(40,20,5,.5)"; c.lineWidth = .7; c.stroke();
    c.beginPath(); c.moveTo(6, -10); c.quadraticCurveTo(11, -12, 14, -9); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 1.2; c.stroke();
    c.restore();
    line(c, ax(0, 0, 24), ax(0, 0, 31), "#2c2c34", 2.6); disc(c, ax(0, 0, 32), 2.4, "#3a3a44");
    if (lv >= 2) disc(c, ax(-6, 0, 20), 3.4, hsl(48, 95, 58));
  }
  const heliHub = (x, y) => { const b = up(P(x + 1.5, y + 1.5), 3.8), ax = (u, v, z) => [b[0] + u * .894 - v * .447, b[1] + u * .447 + v * .2235 - z]; return { hub: ax(0, 0, 32), tail: ax(-35, 0, 27) }; };
  ART.heli = { draw(c, x, y, lv) {
    box(c, x, y, 3, 3, 0, 3.4, 215, 8, 62);
    box(c, x + .08, y + .08, 2.84, 2.84, 3.4, 3.8, 215, 8, 56);
    const o = up(P(x + 1.5, y + 1.5), 3.8);
    c.save(); c.transform(32, 16, -32, 16, o[0], o[1]);
    c.lineWidth = .12; c.strokeStyle = hsl(48, 95, 58); c.strokeRect(-1.36, -1.36, 2.72, 2.72);
    c.beginPath(); c.arc(0, 0, 1.14, 0, 7); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = .13; c.stroke();
    c.fillStyle = "rgba(255,255,255,.92)"; c.fillRect(-.5, -.55, .17, 1.1); c.fillRect(.33, -.55, .17, 1.1); c.fillRect(-.5, -.09, 1, .17);
    c.restore();
    if (lv >= 2) {
      const w = P(x + 2.7, y + .35); line(c, w, up(w, 30), "#cfd3d9", 1.8); flat(c, [up(w, 30), [w[0] + 14, w[1] - 28], [w[0] + 14, w[1] - 22], [w[0] + 2, w[1] - 20]], hsl(24, 95, 56), "rgba(40,20,5,.4)");
      for (const f of [[.3, 2.6], [.65, 2.7]]) cyl(c, up(P(x + f[0], y + f[1]), 3.8), 4, 10, f[0] > .5 ? 8 : 210, 70, f[0] > .5 ? 48 : 40);
    }
    { const hb = up(P(x + 1.5, y + 1.5), 3.8); c.save(); c.translate(hb[0], hb[1]); c.scale(1.6, 1.6); c.translate(-hb[0], -hb[1]); chopper(c, hb, lv); c.restore(); }
  }, overlay(c, x, y, t, lv) {
    if (PIX) return;                                              // rotor e luzes já vêm animados no sprite
    const { hub, tail } = heliHub(x, y), a = t / 34;
    c.beginPath(); c.ellipse(hub[0], hub[1], 34, 11, 0, 0, 7); c.fillStyle = "rgba(255,255,255,.1)"; c.fill();
    for (let i = 0; i < 3; i++) { const ang = a + i * Math.PI * 2 / 3; line(c, hub, [hub[0] + Math.cos(ang) * 34, hub[1] + Math.sin(ang) * 11], "rgba(30,30,36,.75)", 2.2); }
    c.globalAlpha = .5; for (let i = 0; i < 6; i++) { const ang = a * 1.7 + i * Math.PI / 3; line(c, tail, [tail[0] + Math.cos(ang) * 6, tail[1] + Math.sin(ang) * 6], "rgba(30,30,36,.6)", 1.2); }
    c.globalAlpha = 1;
    const on = Math.floor(t / 450) % 2;
    for (const f of [[.12, .12], [2.88, .12], [2.88, 2.88], [.12, 2.88]]) disc(c, up(P(x + f[0], y + f[1]), 4), 1.8, on ? hsl(0, 95, 58) : hsl(48, 95, 72));
  } };

  /* ---- hotel: pousada → hotel → resort ---- */
  const hotelTop = lv => [47, 71, 95][lv - 1];
  ART.hotel = { draw(c, x, y, lv) {
    const F = [3, 5, 7][lv - 1], z1 = hotelTop(lv), r = rng(7 + lv);
    box(c, x + .06, y + .06, 2.88, 2.88, 0, 3, 40, 10, 72);
    box(c, x + .14, y + .14, 2.72, 2.72, 3, z1, lv === 1 ? 40 : 36, lv === 1 ? 50 : 58, lv === 1 ? 84 : 82);
    for (const f of ["L", "R"]) for (let fl = 0; fl < F; fl++) {
      const z0 = 15 + fl * 12;
      if (lv >= 2) { const rail = faceQ(x + .14, y + .14, 2.72, 2.72, f, .06, .94, z0 - 4, z0 - 4); line(c, rail[0], rail[1], hsl(186, 50, 40), 1.2); }
      for (let k = 0; k < 4; k++) { const u0 = .11 + k * .22; win(c, x + .14, y + .14, 2.72, 2.72, f, u0, u0 + .13, z0, z0 + 8, r() < .35); }
      if (lv >= 2) flat(c, faceQ(x + .14, y + .14, 2.72, 2.72, f, .04, .96, z0 - 4.6, z0 - 3.4), hsl(186, 55, 48), "rgba(40,20,5,.3)");
      else flat(c, faceQ(x + .14, y + .14, 2.72, 2.72, f, .04, .96, z0 - 4, z0 - 3.2), hsl(30, 30, 62));
    }
    const cc = P(x + 2.86, y + 2.86); line(c, up(cc, 3), up(cc, z1), "rgba(255,255,255,.35)", 1.4);
    fillQuad(c, faceQ(x + .14, y + .14, 2.72, 2.72, "L", .38, .62, 3, 14), hsl(200, 75, 82), hsl(205, 70, 52));
    fillQuad(c, faceQ(x + .14, y + .14, 2.72, 2.72, "L", .3, .7, 14.5, 18.5), hsl(8, 76, 52), hsl(8, 76, 42));
    box(c, x + .06, y + .06, 2.88, 2.88, z1, z1 + 6, lv === 1 ? 20 : 186, 58, 52);
    let top = z1 + 6;
    if (lv === 1) { box(c, x + 1.7, y + 1.7, .5, .5, top, top + 6, 30, 5, 62); top += 6; }
    else {
      box(c, x + .75, y + .75, 1.5, 1.5, top, top + 14, 36, 50, 84);
      for (const f of ["L", "R"]) win(c, x + .75, y + .75, 1.5, 1.5, f, .15, .85, top + 3, top + 11, true);
      box(c, x + .75, y + .75, 1.5, 1.5, top + 14, top + 17, 186, 58, 52); top += 17;
      box(c, x + 1.7, y + 1.7, .4, .4, top, top + 6, 30, 5, 62);
    }
    if (lv === 3) {
      flat(c, [up(P(x + .2, y + 2.1), z1 + 6.2), up(P(x + .7, y + 2.1), z1 + 6.2), up(P(x + .7, y + 2.8), z1 + 6.2), up(P(x + .2, y + 2.8), z1 + 6.2)], hsl(190, 85, 64), "rgba(255,255,255,.8)");
      line(c, up(P(x + 2.3, y + .5), z1 + 6), up(P(x + 2.3, y + .5), z1 + 30), "#ddd", 1.2); disc(c, up(P(x + 2.3, y + .5), z1 + 30), 1.4, hsl(0, 90, 58));
    }
    const t = P(x + 1.5, y + 1.5); line(c, up(t, top), up(t, top + 24), "#e8e4dc", 1.6); disc(c, up(t, top + 24.5), 1.5, hsl(46, 95, 62));
    c.save(); const q = faceQ(x + .14, y + .14, 2.72, 2.72, "R", .5, .5, 18.8, 18.8)[0]; c.transform(1, -.5, 0, 1, q[0], q[1]);
    c.font = "bold 7.4px 'Trebuchet MS',Verdana,sans-serif"; c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText(lv === 1 ? "POUSADA" : lv === 2 ? "HOTEL" : "RESORT", 0, 0); c.restore();
    if (lv >= 2) for (const f of [[.15, 3.05], [2.7, 3.05]]) { const p = P(x + f[0], y + f[1]); fillQuad(c, [[p[0] - 3, p[1] - 6], [p[0] + 3, p[1] - 6], [p[0] + 2.4, p[1]], [p[0] - 2.4, p[1]]], hsl(14, 55, 48), hsl(14, 55, 34)); sphere(c, [p[0], p[1] - 11], 5.6, 118, 55, 34); }
  }, overlay(c, x, y, t, lv) {
    const top = [hotelTop(1) + 12, hotelTop(2) + 23, hotelTop(3) + 23][lv - 1] + 18, b = up(P(x + 1.5, y + 1.5), top);
    c.beginPath(); c.moveTo(b[0], b[1] + 1); for (let i = 0; i <= 10; i++) { const u = i / 10; c.lineTo(b[0] + u * 15, b[1] + 1 + Math.sin(t / 160 - u * 4) * 1.8 * u + u * 1.2); }
    for (let i = 10; i >= 0; i--) { const u = i / 10; c.lineTo(b[0] + u * 15, b[1] + 7 + Math.sin(t / 160 - u * 4) * 1.8 * u + u * 1.2); }
    c.closePath(); c.fillStyle = hsl(8, 80, 54); c.fill(); c.lineWidth = .7; c.strokeStyle = "rgba(40,20,5,.5)"; c.stroke();
  } };

  /* ---- vulcão (objeto fixo): facetas, lava, floresta ---- */
  const volcCrater = (x, y) => { const m = P(x + 2, y + 2); return [m[0], m[1] - 132]; };
  ART.volcano = { draw(c, x, y) {
    const L = P(x, y + 4), Bt = P(x + 4, y + 4), R = P(x + 4, y), cr = volcCrater(x, y), r = rng(14);
    const slope = (a, b, ctl, n) => { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, px = (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * ctl[0] + t * t * b[0], py = (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * ctl[1] + t * t * b[1]; const j = (t > 0 && t < 1) ? 1 : 0; out.push([px + (r() - .5) * 5 * j, py + (r() - .5) * 4 * j]); } return out; };
    const left = slope(L, [cr[0] - 26, cr[1] + 5], [L[0] + 34, L[1] - 82], 16), right = slope([cr[0] + 26, cr[1] + 5], R, [R[0] - 34, R[1] - 82], 16);
    const rim = [[cr[0] - 21, cr[1] - 2], [cr[0] - 14, cr[1] - 6], [cr[0] - 6, cr[1] - 3], [cr[0] + 3, cr[1] - 7], [cr[0] + 12, cr[1] - 4], [cr[0] + 20, cr[1] - 1]];
    const bottom = [mix(R, Bt, .33), mix(R, Bt, .66), Bt, mix(Bt, L, .33), mix(Bt, L, .66)];
    const prof = left.concat(rim, right, bottom);
    poly(c, prof); c.fillStyle = hsl(24, 28, 40); c.fill();
    c.save(); poly(c, prof); c.clip();
    const K = 11, topPt = i => [cr[0] - 25 + 50 * i / K + (r() - .5) * 4, cr[1] + 4], basePt = i => { const t = i / K; return t < .5 ? mix(L, Bt, t * 2) : mix(Bt, R, (t - .5) * 2); };
    const tops = [], bases = [];
    for (let i = 0; i <= K; i++) { tops.push(topPt(i)); const bp = basePt(i); bases.push([bp[0] + (r() - .5) * 8, bp[1] - 2]); }
    for (let i = 0; i < K; i++) {
      const tm = (i + .5) / K, lit = 58 - 36 * tm + (r() - .5) * 7, face = [tops[i], tops[i + 1], bases[i + 1], bases[i]];
      const g = c.createLinearGradient(0, cr[1], 0, Bt[1]); g.addColorStop(0, hsl(26, 26, lit + 8)); g.addColorStop(.7, hsl(24, 30, lit - 2)); g.addColorStop(1, hsl(20, 30, lit - 12));
      poly(c, face); c.fillStyle = g; c.fill();
    }
    for (let i = 0; i <= K; i++) {
      c.beginPath(); c.moveTo(tops[i][0], tops[i][1]); c.quadraticCurveTo((tops[i][0] + bases[i][0]) / 2 + (r() - .5) * 10, (tops[i][1] + bases[i][1]) / 2, bases[i][0], bases[i][1]);
      c.strokeStyle = "rgba(25,10,0,.42)"; c.lineWidth = 1.5; c.stroke();
      c.beginPath(); c.moveTo(tops[i][0] - 1.6, tops[i][1] + 1); c.quadraticCurveTo((tops[i][0] + bases[i][0]) / 2 - 1.6, (tops[i][1] + bases[i][1]) / 2, bases[i][0] - 1.6, bases[i][1]); c.strokeStyle = "rgba(255,220,170,.22)"; c.lineWidth = .8; c.stroke();
    }
    for (const t of [.3, .52, .72]) {
      c.beginPath(); for (let i = 0; i <= K; i++) { const p = mix(tops[i], bases[i], t); c.lineTo(p[0], p[1] + Math.sin(i * 1.3 + t * 9) * 2); }
      c.strokeStyle = "rgba(20,8,0,.18)"; c.lineWidth = 1.2; c.stroke();
    }
    for (let i = 0; i < 40; i++) { const px = L[0] + 10 + r() * 236, py = cr[1] + 14 + r() * 112; ell(c, px, py, 1.5 + r() * 3, 1 + r() * 1.5, `rgba(255,220,170,${.06 + r() * .08})`, -.3); ell(c, px + 1.5, py + 1.5, 1.5 + r() * 2.5, 1 + r() * 1.2, "rgba(20,8,0,.14)", -.3); }
    const flow = (i, depth, wd) => {
      const a = mix(tops[i], tops[i + 1], .5), b = mix(a, mix(bases[i], bases[i + 1], .5), depth);
      c.beginPath(); c.moveTo(a[0], a[1]); c.bezierCurveTo(a[0] + 5, a[1] + 26, b[0] - 7, b[1] - 24, b[0], b[1]); c.bezierCurveTo(b[0] + 3, b[1] + 6, b[0] - 3, b[1] + 8, b[0] + 2, b[1] + 11);
      c.lineCap = "round"; c.shadowColor = "hsl(24 100% 55%)"; c.shadowBlur = 8; c.strokeStyle = hsl(22, 100, 48); c.lineWidth = wd + 2.6; c.stroke(); c.shadowBlur = 0; c.strokeStyle = hsl(44, 100, 62); c.lineWidth = wd; c.stroke();
      const m = mix(a, b, .5); c.beginPath(); c.moveTo(m[0] + 2, m[1]); c.quadraticCurveTo(m[0] + 14, m[1] + 12, m[0] + 18, m[1] + 28); c.shadowColor = "hsl(24 100% 55%)"; c.shadowBlur = 6; c.strokeStyle = hsl(26, 100, 52); c.lineWidth = wd * .8 + 1.4; c.stroke(); c.shadowBlur = 0;
      c.strokeStyle = hsl(46, 100, 64); c.lineWidth = wd * .7; c.stroke();
    };
    flow(2, .62, 2.8); flow(5, .8, 3.4); flow(8, .58, 2.6);
    c.restore();
    for (let i = 0; i < 7; i++) { const t = r(), p = t < .5 ? mix(L, Bt, t * 2) : mix(Bt, R, (t - .5) * 2); flat(c, [[p[0] - 5, p[1] - 3], [p[0] - 2, p[1] - 8], [p[0] + 4, p[1] - 7], [p[0] + 6, p[1] - 2]], hsl(26, 10, 40 + r() * 14), "rgba(20,8,0,.5)"); }
    const base = [];
    for (let i = 0; i < 60; i++) { const t = r(), a = t < .5 ? mix(L, Bt, t * 2) : mix(Bt, R, (t - .5) * 2); base.push([a[0] + (r() - .5) * 10, a[1] - 3 - r() * 17, r()]); }
    base.sort((p, q) => p[1] - q[1]);
    for (const [bx, by, k] of base) {
      if (k < .14) { line(c, [bx, by + 2], [bx + 2, by - 14], hsl(30, 40, 32), 2.2); for (let q = 0; q < 6; q++) { const a = q * 1.05 + .2; c.beginPath(); c.moveTo(bx + 2, by - 14); c.quadraticCurveTo(bx + 2 + Math.cos(a) * 7, by - 19 + Math.sin(a) * 2, bx + 2 + Math.cos(a) * 12, by - 11 + Math.sin(a) * 4); c.strokeStyle = hsl(118, 55, 30 + q * 2); c.lineWidth = 2.4; c.stroke(); } }
      else sphere(c, [bx, by], 5 + k * 5, 100 + k * 28, 52, 28 + k * 12);
    }
    for (let i = 0; i < 7; i++) { const t = r(), a = t < .5 ? mix(L, Bt, t * 2) : mix(Bt, R, (t - .5) * 2); disc(c, [a[0] + (r() - .5) * 14, a[1] - 5 - r() * 6], 1.7, [hsl(330, 80, 66), hsl(48, 95, 62), "#fff"][i % 3]); }
    c.beginPath(); c.ellipse(cr[0], cr[1] - 1, 23, 7.6, 0, 0, 7); c.fillStyle = hsl(18, 26, 22); c.fill(); c.lineWidth = 1.2; c.strokeStyle = "rgba(20,8,0,.6)"; c.stroke();
    ell(c, cr[0], cr[1] + .5, 17.5, 5.2, hsl(18, 100, 46)); ell(c, cr[0] - 3, cr[1], 11, 3.2, hsl(36, 100, 58)); ell(c, cr[0] - 5, cr[1] - .4, 5, 1.4, hsl(50, 100, 76));
    c.beginPath(); c.ellipse(cr[0], cr[1] - 1, 23, 7.6, 0, Math.PI, 0); c.lineWidth = 2.2; c.strokeStyle = hsl(26, 28, 58); c.stroke();
  }, overlay(c, x, y, t) {
    const cr = volcCrater(x, y);
    c.save(); c.globalCompositeOperation = "lighter";
    const pul = .3 + .14 * Math.sin(t / 420), gl = c.createRadialGradient(cr[0], cr[1], 2, cr[0], cr[1], 56);
    gl.addColorStop(0, `rgba(255,150,50,${pul + .16})`); gl.addColorStop(1, "rgba(255,80,0,0)"); c.fillStyle = gl; c.fillRect(cr[0] - 60, cr[1] - 60, 120, 120);
    c.restore();
    if (PIX) return;                                              // fumaça e brasas já vêm no sprite pixel art
    for (let i = 0; i < 11; i++) {
      const ph = ((t / 6200) + i / 11) % 1, px = cr[0] + Math.sin(i * 2.1 + t / 2200) * 6 * ph + ph * 34, py = cr[1] - 6 - ph * 96, rd = 7 + ph * 24;
      c.globalAlpha = Math.min(1, ph * 6) * (1 - ph) * .66; c.beginPath(); c.arc(px, py, rd, 0, 7); c.fillStyle = hsl(20, 6, 30 + ph * 36); c.fill();
      c.globalAlpha = Math.min(1, ph * 6) * (1 - ph) * .25; c.beginPath(); c.arc(px - rd * .25, py - rd * .25, rd * .6, 0, 7); c.fillStyle = hsl(20, 6, 70); c.fill();
    }
    c.globalAlpha = 1;
    const er = (t % 9000) < 1600 ? 1 : 0;
    for (let i = 0; i < 16; i++) {
      const lf = (t / 1300 + i * .21) % 1, ang = -Math.PI / 2 + Math.sin(i * 4.1) * .55, sp = 38 + (i % 5) * 9;
      const px = cr[0] + Math.cos(ang) * sp * lf * (er ? 1.5 : .45), py = cr[1] + Math.sin(ang) * sp * lf * (er ? 2 : .8) + 70 * lf * lf * (er ? 1.4 : .5);
      c.globalAlpha = (1 - lf) * (er ? 1 : .5); disc(c, [px, py], er ? 2 : 1.3, hsl(34, 100, 60 + lf * 14));
    }
    c.globalAlpha = 1;
  } };

  ART.rock = { draw(c, x, y) {
    const r = rng(9);
    const rockB = (u, v, w, h, z, hue) => { box(c, x + u, y + v, w, h, 0, z, hue, 8, 52); box(c, x + u + w * .12, y + v + h * .12, w * .76, h * .76, z, z + z * .5, hue, 8, 58); };
    rockB(.2, .3, 1.9, 1.7, 16, 28); rockB(1.3, 1.4, 1.4, 1.2, 12, 22); rockB(.4, 1.9, .8, .8, 7, 30);
    for (let i = 0; i < 5; i++) { const p = up(P(x + .4 + r() * 2.2, y + 2.2 + r() * .6), 0); sphere(c, p, 3 + r() * 2, 108 + r() * 20, 50, 34); }
    for (let i = 0; i < 3; i++) { const p = up(P(x + 2 + i * .22, y + 2.4), 4); disc(c, up(p, 4), 1.8, [hsl(330, 80, 66), hsl(48, 95, 60), "#fff"][i]); line(c, p, up(p, 4), hsl(110, 55, 30), 1); }
  } };

  /* ---- NOVOS: restaurante, spa, farol e decorações ---- */
  function table(c, p, col) {
    cyl(c, p, 3.4, 7, 30, 50, 52); ell(c, p[0], p[1] - 7.4, 6, 3, col);
    for (const d of [-9, 9]) { ell(c, p[0] + d, p[1] - 2, 3, 1.6, hsl(30, 40, 36)); line(c, [p[0] + d, p[1] - 2], [p[0] + d, p[1] - 7], hsl(30, 40, 36), 1.6); }
  }
  ART.restaurant = { draw(c, x, y, lv) {
    const H = [18, 22, 20][lv - 1], roofC = lv === 1 ? [188, 60, 52] : lv === 2 ? [10, 62, 48] : [14, 60, 46];
    box(c, x + .12, y + .12, 1.76, 1.76, 0, 4, 30, 8, 70);
    box(c, x + .22, y + .22, 1.56, 1.56, 4, 4 + H, 40, 45, 80); planks(c, x + .22, y + .22, 1.56, 1.56, "L", 4, 4 + H, lv === 1 ? 3 : 5, "rgba(120,80,30,.2)");
    win(c, x + .22, y + .22, 1.56, 1.56, "L", .08, .28, 10, 20, lv > 1); win(c, x + .22, y + .22, 1.56, 1.56, "L", .72, .92, 10, 20, lv > 1);
    fillQuad(c, faceQ(x + .22, y + .22, 1.56, 1.56, "L", .4, .6, 4, 18), hsl(8, 60, 40), hsl(8, 60, 28));
    win(c, x + .22, y + .22, 1.56, 1.56, "R", .2, .45, 10, 20, true); win(c, x + .22, y + .22, 1.56, 1.56, "R", .6, .85, 10, 20, lv > 1);
    if (lv >= 2) { for (const u of [.08, .72]) flat(c, faceQ(x + .22, y + .22, 1.56, 1.56, "L", u, u + .2, 7, 9.4), hsl(8, 60, 44)); for (let i = 0; i < 5; i++) for (const u of [.12, .76]) disc(c, up(mix(P(x + .22, y + 1.78), P(x + 1.78, y + 1.78), u + i * .035), 11), 1.4, hsl([330, 48, 8, 280, 50][i], 85, 62)); }
    let top = 4 + H;
    if (lv === 3) {
      box(c, x + .18, y + .18, 1.64, 1.64, top, top + 2.4, 30, 40, 40);
      box(c, x + .3, y + .3, 1.4, 1.4, top + 2.4, top + 20, 38, 40, 82);
      win(c, x + .3, y + .3, 1.4, 1.4, "L", .15, .35, top + 7, top + 16, true); win(c, x + .3, y + .3, 1.4, 1.4, "L", .65, .85, top + 7, top + 16, true); win(c, x + .3, y + .3, 1.4, 1.4, "R", .3, .7, top + 7, top + 16, true);
      for (const f of ["L", "R"]) { const r1 = faceQ(x + .18, y + .18, 1.64, 1.64, f, .02, .98, top + 10, top + 10); line(c, r1[0], r1[1], hsl(28, 40, 24), 1.2); for (let i = 0; i <= 8; i++) { const q = faceQ(x + .18, y + .18, 1.64, 1.64, f, i / 8, i / 8, top + 2.4, top + 10); line(c, q[0], q[3], hsl(28, 40, 24), .8); } }
      top += 20;
    }
    tiles(c, x + (lv === 3 ? .3 : .22), y + (lv === 3 ? .3 : .22), lv === 3 ? 1.4 : 1.56, lv === 3 ? 1.4 : 1.56, top, lv === 3 ? 22 : 18, roofC[0], roofC[1], roofC[2], .3);
    if (lv >= 2) box(c, x + 1.2, y + .5, .3, .3, top + 6, top + 22, 14, 30, 50);
    const sg = faceQ(x + .22, y + .22, 1.56, 1.56, "L", .33, .67, 22, 29); fillQuad(c, sg, hsl(48, 90, 62), hsl(40, 80, 46), "rgba(40,20,5,.6)");
    const mc = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[3][1]) / 2]; ell(c, mc[0], mc[1], 3, 2, "#fff"); line(c, [mc[0] - 5, mc[1] - 1], [mc[0] - 5, mc[1] + 2], "#555", .8); line(c, [mc[0] + 5, mc[1] - 1], [mc[0] + 5, mc[1] + 2], "#555", .8);
    awning(c, x + .15, y + 1.55, 1.7, .4, 15, 4, hsl(350, 72, 52), "#fff6e6", 0, 6);
    table(c, P(x + .55, y + 2.1), hsl(0, 0, 96)); if (lv >= 2) table(c, P(x + 1.35, y + 2.15), hsl(48, 90, 70)); if (lv >= 3) table(c, P(x + 2.1, y + 1.5), hsl(190, 70, 70));
    if (lv >= 2) { lights(c, up(P(x + .1, y + 2.35), 22), up(P(x + 1.9, y + 2.35), 22), 9, 2.4); lampPost(c, P(x + .05, y + 2.2), 16); }
  } };

  function pagoda(c, x, y, w, h, zb, rh, hue, o) { tiles(c, x, y, w, h, zb, rh, hue, 55, 46, o); }
  ART.spa = { draw(c, x, y, lv) {
    box(c, x, y, 3, 3, 0, lv === 1 ? 3 : 4, lv === 1 ? 32 : 40, lv === 1 ? 46 : 10, lv === 1 ? 56 : 70);
    for (let i = 1; i < 12; i++) { const a = P(x + i * .25, y), b = P(x + i * .25, y + 3); line(c, up(a, lv === 1 ? 3 : 4), up(b, lv === 1 ? 3 : 4), "rgba(60,30,10,.2)", .6); }
    const zt = lv === 1 ? 3 : 4, pool = (u, v, w, h, col) => { const q = [up(P(x + u, y + v), zt), up(P(x + u + w, y + v), zt), up(P(x + u + w, y + v + h), zt), up(P(x + u, y + v + h), zt)]; flat(c, q, hsl(200, 20, 30), "rgba(0,0,0,.35)"); const i = .1, q2 = [up(P(x + u + i, y + v + i), zt - .5), up(P(x + u + w - i, y + v + i), zt - .5), up(P(x + u + w - i, y + v + h - i), zt - .5), up(P(x + u + i, y + v + h - i), zt - .5)]; fillQuad(c, q2, hsl(col, 80, 74), hsl(col + 8, 80, 56), null); };
    pool(1.55, 1.7, 1.1, 1.0, 182);
    if (lv >= 2) pool(.35, 1.9, 1.0, .8, 170);
    for (const p of [[2.5, 2.8], [1.9, 2.85], [.4, 2.8]].slice(0, lv + 1)) { ell(c, ...up(P(x + p[0], y + p[1]), zt + 1), 4.4, 2.2, hsl(200, 6, 62)); }
    for (const q of [[.2, 1.6], [.2, 2.0], [.2, 2.4]]) sphere(c, up(P(x + q[0] + .1, y + q[1]), zt + 3), 2.8, 0, 0, 80);
    // pavilhão
    const bx = x + .25, by = y + .25, bw = lv === 1 ? 1.2 : 1.35;
    for (const f of [[0, 0], [bw, 0], [bw, bw], [0, bw]]) { const p = P(bx + f[0], by + f[1]); if (lv === 3) cyl(c, up(p, zt), 2.4, 26, 40, 20, 86); else line(c, up(p, zt), up(p, zt + 26), hsl(48, 50, 44), 2.6); }
    flat(c, [up(P(bx, by + bw), zt + 9), up(P(bx + bw, by + bw), zt + 9), up(P(bx + bw, by + bw), zt + 3), up(P(bx, by + bw), zt + 3)], hsl(188, 60, 82, .7));
    if (lv === 1) thatch(c, bx - .1, by - .1, bw + .2, bw + .2, zt + 26, 16, 44, 62, 54, .15, 31);
    else if (lv === 2) { pagoda(c, bx - .1, by - .1, bw + .2, bw + .2, zt + 26, 18, 188, .22); }
    else { pagoda(c, bx - .15, by - .15, bw + .3, bw + .3, zt + 26, 13, 174, .3); box(c, bx + .15, by + .15, bw - .3, bw - .3, zt + 39, zt + 45, 40, 30, 80); pagoda(c, bx + .05, by + .05, bw - .1, bw - .1, zt + 45, 18, 174, .25); sphere(c, up(P(bx + bw / 2, by + bw / 2), zt + 66), 3, 46, 95, 58);
      for (let i = 0; i < 5; i++) { const t = i / 4, a = up(P(x + 1.6 + .3, y + 1.7), zt + 18), b2 = up(P(x + 1.6 + .3, y + 1.7), zt + 2 + t * 0); line(c, [a[0] + i * 3 - 6, a[1] - 14 + 0], [a[0] + i * 3 - 6, a[1]], "rgba(190,240,255,.65)", 1.6); } }
    for (const f of [[2.85, .3], [2.85, 2.7]]) torch(c, P(x + f[0], y + f[1]), 14);
    if (lv >= 2) for (const f of [[2.0, .4], [2.4, .6], [2.6, .25]]) { const p = up(P(x + f[0], y + f[1]), zt); ell(c, p[0], p[1] - 2, 5, 2.4, hsl(330, 70, 80)); ell(c, p[0], p[1] - 3, 2.4, 1.2, hsl(48, 95, 62)); ell(c, p[0] + 5, p[1], 4, 1.8, hsl(110, 55, 38)); }
    if (lv >= 3) { sphere(c, up(P(x + .3, y + 2.9), zt + 4), 5.4, 112, 55, 32); sphere(c, up(P(x + 2.9, y + 1.5), zt + 4), 5.4, 112, 55, 32); }
  }, overlay(c, x, y, t, lv) {
    const o = up(P(x + 2.1, y + 2.2), 10);
    for (let i = 0; i < 6; i++) { const ph = ((t / 2800) + i / 6) % 1, px = o[0] + Math.sin(i * 2 + t / 700) * 5 * ph, py = o[1] - ph * 30; c.globalAlpha = (1 - ph) * .5; disc(c, [px, py], 3 + ph * 7, "#fff"); }
    c.globalAlpha = 1;
  } };

  function lhTower(c, cx, by, r0, r1, H, bands, c1, c2) {
    const r = h => r0 + (r1 - r0) * h / H;
    for (let i = 0; i < bands; i++) {
      const h0 = H * i / bands, h1 = H * (i + 1) / bands, col = i % 2 ? c2 : c1;
      c.beginPath(); c.moveTo(cx - r(h0), by - h0); c.lineTo(cx + r(h0), by - h0); c.lineTo(cx + r(h1), by - h1); c.lineTo(cx - r(h1), by - h1); c.closePath(); c.fillStyle = col; c.fill();
      c.beginPath(); c.ellipse(cx, by - h0, r(h0), r(h0) * .5, 0, 0, Math.PI); c.fillStyle = col; c.fill();
    }
    c.save(); c.beginPath(); c.moveTo(cx - r0, by); c.ellipse(cx, by, r0, r0 * .5, 0, Math.PI, 0, true); c.lineTo(cx + r1, by - H); c.lineTo(cx - r1, by - H); c.closePath(); c.clip();
    const g = c.createLinearGradient(cx - r0, 0, cx + r0, 0); g.addColorStop(0, "rgba(255,255,255,.35)"); g.addColorStop(.45, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(10,10,50,.42)"); c.fillStyle = g; c.fillRect(cx - r0 - 2, by - H - 2, r0 * 2 + 4, H + r0 + 4); c.restore();
    c.beginPath(); c.moveTo(cx - r0, by); c.lineTo(cx - r1, by - H); c.moveTo(cx + r0, by); c.lineTo(cx + r1, by - H); c.strokeStyle = "rgba(40,20,5,.4)"; c.lineWidth = .8; c.stroke();
  }
  const lhTop = (x, y, lv) => { const b = P(x + 1, y + 1); return [b[0], b[1] - [74, 104, 134][lv - 1]]; };
  ART.lighthouse = { draw(c, x, y, lv) {
    const H = [74, 104, 134][lv - 1], b = P(x + 1, y + 1), by = b[1] + 2;
    for (const [u, v, w, h, z, hu] of [[.15, .3, 1.7, 1.5, 7, 28], [.4, .9, 1.4, 1.0, 11, 26], [.3, .1, .9, .9, 13, 30]]) box(c, x + u, y + v, w, h, 0, z, hu, 8, 50);
    if (lv >= 2) { box(c, x + 1.25, y + 1.25, .65, .6, 0, 15, 34, 30, 82); win(c, x + 1.25, y + 1.25, .65, .6, "L", .25, .75, 5, 11, true); thatch(c, x + 1.25, y + 1.25, .65, .6, 15, 9, 42, 70, 52, .14, 5); }
    lhTower(c, b[0], by, 17, 10, H, lv === 1 ? 4 : 6, hsl(4, 76, 52), "#fbf4e6");
    fillQuad(c, [[b[0] - 4, by - 1], [b[0] + 4, by - 1], [b[0] + 4, by - 15], [b[0] - 4, by - 15]], hsl(28, 45, 36), hsl(28, 45, 26));
    ell(c, b[0], by - H - 1, 14, 6.5, "#2a2a30"); c.fillStyle = "#2a2a30"; c.fillRect(b[0] - 13, by - H - 2, 26, 3);
    const gl = c.createLinearGradient(b[0] - 9, 0, b[0] + 9, 0); gl.addColorStop(0, hsl(52, 100, 80)); gl.addColorStop(1, hsl(40, 100, 60)); c.fillStyle = gl; c.fillRect(b[0] - 9, by - H - 17, 18, 15);
    for (const dx of [-9, -3, 3, 9]) line(c, [b[0] + dx, by - H - 17], [b[0] + dx, by - H - 2], "#2a2a30", 1.3);
    ell(c, b[0], by - H - 17, 11, 5, "#2a2a30");
    c.beginPath(); c.moveTo(b[0] - 11, by - H - 18); c.quadraticCurveTo(b[0], by - H - 38, b[0] + 11, by - H - 18); c.closePath(); c.fillStyle = hsl(4, 76, 46); c.fill(); c.strokeStyle = "rgba(40,20,5,.5)"; c.lineWidth = .8; c.stroke();
    line(c, [b[0], by - H - 30], [b[0], by - H - 40], "#ddd", 1.4); if (lv >= 3) flat(c, [[b[0], by - H - 40], [b[0] + 10, by - H - 37], [b[0], by - H - 34]], hsl(350, 80, 52));
    if (lv >= 3) for (const f of [[.1, 1.95], [1.9, .15]]) { const p = P(x + f[0], y + f[1]); sphere(c, up(p, 5), 4.5, 112, 55, 34); }
  }, overlay(c, x, y, t, lv) {
    const [tx, ty] = lhTop(x, y, lv), ang = t / 900, len = 150, sw = Math.sin(ang);
    c.save(); c.globalCompositeOperation = "lighter";
    const g0 = c.createRadialGradient(tx, ty - 8, 1, tx, ty - 8, 26); g0.addColorStop(0, "rgba(255,230,140,.85)"); g0.addColorStop(1, "rgba(255,200,80,0)"); c.fillStyle = g0; c.fillRect(tx - 28, ty - 36, 56, 56);
    const dir = Math.cos(ang) > 0 ? 1 : -1, w = Math.abs(Math.cos(ang));
    if (w > .08) { const g = c.createLinearGradient(tx, ty - 8, tx + dir * len, ty - 8); g.addColorStop(0, `rgba(255,240,170,${.45 * w})`); g.addColorStop(1, "rgba(255,240,170,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(tx, ty - 8); c.lineTo(tx + dir * len, ty - 8 - 14 * w - 6); c.lineTo(tx + dir * len, ty - 8 + 14 * w + 18); c.closePath(); c.fill(); }
    c.restore();
  } };

  ART.bench = { draw(c, x, y) { const b = P(x + .5, y + .5); box(c, x + .15, y + .38, .7, .24, 7, 9.4, 30, 50, 56); box(c, x + .15, y + .55, .7, .08, 9, 20, 30, 50, 50); for (const u of [.2, .72]) box(c, x + u, y + .4, .08, .2, 0, 7, 28, 30, 30); } };
  ART.lantern = { draw(c, x, y) { const b = P(x + .5, y + .5); box(c, x + .3, y + .3, .4, .4, 0, 4, 30, 8, 55); line(c, up(b, 4), up(b, 34), "#2a1a10", 2.4); box(c, x + .38, y + .38, .24, .24, 34, 44, 46, 90, 70); flat(c, [up(b, 44), [b[0] - 8, b[1] - 44 + 5], [b[0] + 8, b[1] - 44 + 5]].map((p, i) => i ? p : [p[0], p[1] - 7]), hsl(4, 70, 40), "rgba(40,20,5,.5)"); }, overlay(c, x, y, t) { const b = up(P(x + .5, y + .5), 39), k = .75 + .25 * Math.sin(t / 240 + x); c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(b[0], b[1], 1, b[0], b[1], 22); g.addColorStop(0, `rgba(255,200,90,${.55 * k})`); g.addColorStop(1, "rgba(255,160,40,0)"); c.fillStyle = g; c.fillRect(b[0] - 24, b[1] - 24, 48, 48); c.restore(); } };
  ART.statue = { draw(c, x, y) { const b = P(x + .5, y + .5); box(c, x + .12, y + .12, .76, .76, 0, 6, 40, 8, 76); box(c, x + .26, y + .26, .48, .48, 6, 26, 40, 8, 70); box(c, x + .2, y + .2, .6, .6, 26, 29, 44, 70, 56);
    const t = up(b, 40); sphere(c, up(b, 36), 5, 46, 90, 56); c.beginPath(); c.moveTo(t[0] - 7, t[1] + 4); c.quadraticCurveTo(t[0], t[1] - 18, t[0] + 8, t[1] - 2); c.quadraticCurveTo(t[0] + 2, t[1] + 2, t[0] - 7, t[1] + 4); c.fillStyle = hsl(46, 92, 54); c.fill(); c.strokeStyle = "rgba(60,30,0,.6)"; c.lineWidth = .8; c.stroke(); for (let i = 0; i < 5; i++) { const a = -2.6 + i * .5; line(c, [t[0] + Math.cos(a) * 9, t[1] + Math.sin(a) * 9 - 6], [t[0] + Math.cos(a) * 14, t[1] + Math.sin(a) * 14 - 6], hsl(46, 95, 60), 1.4); } } };
  ART.flowerbed = { draw(c, x, y) { const b = P(x + .5, y + .5); c.beginPath(); c.ellipse(b[0], b[1], 26, 13, 0, 0, 7); c.fillStyle = hsl(14, 45, 42); c.fill(); c.beginPath(); c.ellipse(b[0], b[1] - 3, 26, 13, 0, 0, 7); c.fillStyle = hsl(14, 45, 56); c.fill(); c.beginPath(); c.ellipse(b[0], b[1] - 3, 21, 10, 0, 0, 7); c.fillStyle = hsl(24, 40, 24); c.fill();
    const r = rng(3), cols = [[330, 85, 62], [48, 96, 58], [285, 65, 66], [6, 86, 58], [200, 85, 66]]; for (let i = 0; i < 11; i++) { const a = r() * 6.28, d = r() * .8, p = [b[0] + Math.cos(a) * 18 * d, b[1] - 4 + Math.sin(a) * 8 * d]; line(c, p, [p[0], p[1] - 5], hsl(110, 55, 30), 1.2); const col = cols[i % 5]; for (let k = 0; k < 5; k++) { const q = k * 1.2566; disc(c, [p[0] + Math.cos(q) * 2.2, p[1] - 6 + Math.sin(q) * 2], 1.8, hsl(col[0], col[1], col[2])); } disc(c, [p[0], p[1] - 6], 1.2, hsl(48, 95, 62)); } } };

  /* ---- DECORAÇÕES TROPICAIS: pisos (caminhos), totem, esculturas ---- */
  const gq = (x, y, i = 0) => [up(P(x + i, y + i), 0.5), up(P(x + 1 - i, y + i), .5), up(P(x + 1 - i, y + 1 - i), .5), up(P(x + i, y + 1 - i), .5)];
  const gp = (x, y, u, v) => up(P(x + u, y + v), .5);
  ART.pathstone = { flat: true, draw(c, x, y) {
    flat(c, gq(x, y), hsl(36, 14, 60), "rgba(60,40,20,.4)"); const r = rng(5);
    const cells = [[.06, .06, .5, .46], [.52, .06, .42, .5], [.06, .55, .46, .39], [.5, .58, .44, .36]];
    cells.forEach(([u, v, w, h], i) => { const q = [gp(x, y, u + .02, v + .02), gp(x, y, u + w, v + .02), gp(x, y, u + w, v + h), gp(x, y, u + .02, v + h)]; fillQuad(c, q, hsl(36, 12, 74 - i * 2), hsl(34, 12, 62), "rgba(60,40,20,.45)"); disc(c, gp(x, y, u + w * .4, v + h * .4), 1, "rgba(255,255,255,.4)"); });
  } };
  ART.pathwood = { flat: true, draw(c, x, y) {
    flat(c, gq(x, y), hsl(28, 40, 34), "rgba(40,20,5,.45)");
    for (let i = 0; i < 4; i++) { const u = .04 + i * .24, q = [gp(x, y, u, .04), gp(x, y, u + .2, .04), gp(x, y, u + .2, .96), gp(x, y, u, .96)]; fillQuad(c, q, hsl(30, 48, 58 - (i % 2) * 5), hsl(28, 44, 44), "rgba(40,20,5,.45)"); disc(c, gp(x, y, u + .1, .12), .7, "#3a2210"); disc(c, gp(x, y, u + .1, .88), .7, "#3a2210"); }
  } };
  ART.pathshell = { flat: true, draw(c, x, y) {
    flat(c, gq(x, y), hsl(42, 62, 78), "rgba(120,90,40,.35)"); const r = rng(9);
    for (let i = 0; i < 14; i++) { const p = gp(x, y, .1 + r() * .8, .1 + r() * .8), w = 1.2 + r() * 1.6; ell(c, p[0], p[1], w * 1.5, w * .8, i % 3 ? "#fff" : hsl(350, 70, 84), r() * 3); }
    for (let i = 0; i < 3; i++) { const p = gp(x, y, .2 + r() * .6, .2 + r() * .6); c.beginPath(); c.arc(p[0], p[1], 2.2, Math.PI, 0); c.fillStyle = hsl(20, 60, 78); c.fill(); }
  } };
  ART.pathtile = { flat: true, draw(c, x, y) {
    flat(c, gq(x, y), hsl(0, 0, 90), "rgba(40,20,5,.4)"); const cols = [hsl(186, 70, 58), hsl(46, 92, 62), hsl(8, 76, 62), hsl(150, 55, 52)];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const u = .06 + i * .47, v = .06 + j * .47, q = [gp(x, y, u, v), gp(x, y, u + .41, v), gp(x, y, u + .41, v + .41), gp(x, y, u, v + .41)]; fillQuad(c, q, cols[(i + j * 2) % 4], cols[(i + j * 2 + 1) % 4], "rgba(40,20,5,.35)"); star4(c, ...gp(x, y, u + .205, v + .205), 2, "rgba(255,255,255,.7)"); }
  } };
  function carved(c, x, y, z0, z1, hue, face) {
    box(c, x + .3, y + .3, .4, .4, z0, z1, hue, 62, 52);
    const mz = (z0 + z1) / 2, fq = (u0, u1, a, b) => faceQ(x + .3, y + .3, .4, .4, "L", u0, u1, z0 + (z1 - z0) * a, z0 + (z1 - z0) * b);
    flat(c, fq(.18, .4, .55, .8), "#fff", "rgba(0,0,0,.5)"); flat(c, fq(.6, .82, .55, .8), "#fff", "rgba(0,0,0,.5)");
    const e1 = fq(.18, .4, .55, .8), e2 = fq(.6, .82, .55, .8); disc(c, [(e1[0][0] + e1[1][0]) / 2, (e1[0][1] + e1[3][1]) / 2], 1.5, "#222"); disc(c, [(e2[0][0] + e2[1][0]) / 2, (e2[0][1] + e2[3][1]) / 2], 1.5, "#222");
    flat(c, fq(.25, .75, .15, .38), face ? hsl(0, 0, 14) : hsl(350, 80, 40), "rgba(0,0,0,.5)");
    for (let k = 0; k < 4; k++) flat(c, fq(.3 + k * .11, .36 + k * .11, .15, .38), "#fff");
  }
  ART.totem = { draw(c, x, y) {
    box(c, x + .12, y + .12, .76, .76, 0, 6, 30, 8, 60); carved(c, x, y, 6, 22, 8, 1); carved(c, x, y, 22, 38, 48, 0); carved(c, x, y, 38, 54, 186, 1);
    const b = P(x + .5, y + .5), w = up(b, 46);
    for (const s of [-1, 1]) { flat(c, [[w[0] + s * 6, w[1] - 2], [w[0] + s * 24, w[1] - 10], [w[0] + s * 20, w[1] - 2], [w[0] + s * 26, w[1] + 5], [w[0] + s * 6, w[1] + 8]], s < 0 ? hsl(8, 76, 52) : hsl(46, 92, 56), "rgba(40,20,5,.55)"); }
    const t = up(b, 54); flat(c, [[t[0] - 7, t[1]], [t[0] + 7, t[1]], [t[0] + 5, t[1] - 10], [t[0], t[1] - 17], [t[0] - 5, t[1] - 10]], hsl(150, 60, 42), "rgba(40,20,5,.55)"); flat(c, [[t[0] - 2, t[1] - 10], [t[0] + 2, t[1] - 10], [t[0], t[1] - 6]], hsl(46, 95, 58)); disc(c, [t[0] - 2, t[1] - 12], 1.1, "#fff");
  } };
  ART.tiki = { draw(c, x, y) {
    const b = P(x + .5, y + .5); ell(c, b[0], b[1], 8, 4, hsl(30, 10, 50)); line(c, b, up(b, 38), hsl(34, 50, 34), 3.4); for (let i = 1; i < 5; i++) line(c, up(b, i * 7), up(b, i * 7 + 1), "rgba(30,15,5,.5)", 3.6);
    c.beginPath(); c.moveTo(b[0] - 7, b[1] - 38); c.quadraticCurveTo(b[0], b[1] - 30, b[0] + 7, b[1] - 38); c.lineTo(b[0] + 4, b[1] - 40); c.lineTo(b[0] - 4, b[1] - 40); c.closePath(); c.fillStyle = hsl(30, 40, 30); c.fill(); c.strokeStyle = "rgba(20,10,0,.6)"; c.lineWidth = .8; c.stroke(); flame(c, up(b, 42), 1.1);
  }, overlay(c, x, y, t) { const b = up(P(x + .5, y + .5), 46), k = .7 + .3 * Math.sin(t / 80 + x * 5); c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(b[0], b[1], 1, b[0], b[1], 20); g.addColorStop(0, `rgba(255,170,60,${.5 * k})`); g.addColorStop(1, "rgba(255,120,0,0)"); c.fillStyle = g; c.fillRect(b[0] - 22, b[1] - 22, 44, 44); c.restore(); } };
  ART.dolphin = { draw(c, x, y) {
    const b = P(x + .5, y + .5); box(c, x + .1, y + .1, .8, .8, 0, 6, 40, 8, 74); cyl(c, up(b, 6), 11, 5, 196, 70, 62);
    c.save(); c.translate(b[0], b[1] - 14); c.beginPath(); c.moveTo(-20, -6); c.bezierCurveTo(-18, -30, 6, -42, 16, -26); c.bezierCurveTo(22, -20, 24, -14, 28, -16); c.bezierCurveTo(26, -8, 20, -6, 14, -8); c.bezierCurveTo(6, -4, -8, 2, -20, -6); c.closePath();
    const g = c.createLinearGradient(0, -42, 0, 0); g.addColorStop(0, hsl(200, 40, 66)); g.addColorStop(1, hsl(205, 45, 40)); c.fillStyle = g; c.fill(); c.strokeStyle = "rgba(10,30,50,.6)"; c.lineWidth = .9; c.stroke();
    c.beginPath(); c.moveTo(-4, -30); c.lineTo(2, -44); c.lineTo(6, -28); c.fillStyle = hsl(205, 45, 38); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-20, -6); c.lineTo(-30, -14); c.lineTo(-26, 0); c.closePath(); c.fillStyle = hsl(205, 45, 40); c.fill(); c.stroke(); disc(c, [12, -24], 1.6, "#102030"); c.restore();
    for (let i = 0; i < 4; i++) disc(c, [b[0] - 10 + i * 8, b[1] - 8 - (i % 2) * 4], 1.6, "rgba(200,240,255,.9)");
  } };
  ART.shellsculpt = { draw(c, x, y) {
    const b = P(x + .5, y + .5); box(c, x + .15, y + .15, .7, .7, 0, 7, 40, 8, 72); const o = up(b, 8);
    for (let i = 0; i < 9; i++) { const a0 = Math.PI + i * Math.PI / 9, a1 = a0 + Math.PI / 9; c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(o[0] + Math.cos(a0) * 22, o[1] + Math.sin(a0) * 34); c.lineTo(o[0] + Math.cos(a1) * 22, o[1] + Math.sin(a1) * 34); c.closePath(); c.fillStyle = i % 2 ? hsl(340, 70, 86) : hsl(25, 80, 88); c.fill(); c.strokeStyle = "rgba(120,60,60,.55)"; c.lineWidth = .8; c.stroke(); }
    c.beginPath(); c.arc(o[0], o[1], 22, Math.PI, 0); c.scale(1, 1); c.strokeStyle = "rgba(120,60,60,.7)"; c.lineWidth = 1; c.stroke(); ell(c, o[0], o[1] - 1, 7, 3, hsl(20, 60, 70)); sphere(c, [o[0], o[1] - 8], 3, 0, 0, 96);
  } };
  ART.flamingo = { draw(c, x, y) {
    for (const [dx, dy, s] of [[.3, .55, 1], [.72, .35, .8]]) { const b = P(x + dx, y + dy); ell(c, b[0], b[1], 5, 2.4, hsl(30, 10, 52)); const k = s;
      line(c, [b[0] - 1, b[1]], [b[0] - 1, b[1] - 20 * k], hsl(340, 60, 62), 1.4); line(c, [b[0] + 2, b[1]], [b[0] + 3, b[1] - 18 * k], hsl(340, 60, 62), 1.4);
      ell(c, b[0], b[1] - 25 * k, 9 * k, 6 * k, hsl(345, 80, 70)); ell(c, b[0] + 2, b[1] - 24 * k, 5 * k, 3 * k, hsl(345, 70, 82));
      c.beginPath(); c.moveTo(b[0] - 6 * k, b[1] - 27 * k); c.bezierCurveTo(b[0] - 14 * k, b[1] - 36 * k, b[0] - 4 * k, b[1] - 46 * k, b[0] - 8 * k, b[1] - 50 * k); c.strokeStyle = hsl(345, 80, 70); c.lineWidth = 2.4 * k; c.stroke(); disc(c, [b[0] - 8 * k, b[1] - 51 * k], 2.4 * k, hsl(345, 80, 70));
      flat(c, [[b[0] - 10 * k, b[1] - 52 * k], [b[0] - 15 * k, b[1] - 49 * k], [b[0] - 9 * k, b[1] - 50 * k]], "#222"); }
  } };
  ART.surfboards = { draw(c, x, y) {
    const b = P(x + .5, y + .5); box(c, x + .15, y + .2, .7, .6, 0, 4, 30, 40, 40);
    [[-9, hsl(186, 80, 56), 38, -.12], [0, hsl(8, 80, 60), 44, 0], [9, hsl(48, 92, 60), 36, .12]].forEach(([dx, col, h, rot]) => { c.save(); c.translate(b[0] + dx, b[1] - 4); c.rotate(rot); c.beginPath(); c.ellipse(0, -h / 2, 5.6, h / 2, 0, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = "rgba(30,15,5,.6)"; c.lineWidth = .9; c.stroke(); line(c, [0, -h + 4], [0, -3], "rgba(255,255,255,.8)", 1.2); line(c, [-5, -h * .55], [5, -h * .55], "rgba(255,255,255,.6)", 1.6); c.restore(); });
    line(c, [b[0] - 14, b[1] - 24], [b[0] + 14, b[1] - 24], hsl(30, 45, 30), 2);
  } };
  ART.hammock = { draw(c, x, y) {
    const a = P(x + .12, y + .5), z = P(x + .88, y + .5);
    for (const [p, s] of [[a, -1], [z, 1]]) { line(c, p, [p[0] + s * 2, p[1] - 38], hsl(32, 44, 34), 3); for (let i = 0; i < 5; i++) { const ang = i * 1.1 + .2 + (s > 0 ? 3 : 0); c.beginPath(); c.moveTo(p[0] + s * 2, p[1] - 38); c.quadraticCurveTo(p[0] + s * 2 + Math.cos(ang) * 9, p[1] - 44 + Math.sin(ang) * 3, p[0] + s * 2 + Math.cos(ang) * 15, p[1] - 34 + Math.sin(ang) * 5); c.strokeStyle = hsl(118, 55, 32 + i * 2); c.lineWidth = 3; c.stroke(); } }
    c.beginPath(); c.moveTo(a[0] + 1, a[1] - 30); c.quadraticCurveTo((a[0] + z[0]) / 2, a[1] - 8, z[0] - 1, z[1] - 30); c.lineWidth = 7; c.lineCap = "round"; c.strokeStyle = hsl(350, 75, 58); c.stroke(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.setLineDash([5, 5]); c.stroke(); c.setLineDash([]);
  } };
  ART.archway = { draw(c, x, y) {
    const p1 = P(x + .08, y + .95), p2 = P(x + .92, y + .95);
    for (const p of [p1, p2]) { line(c, p, up(p, 36), hsl(30, 40, 90), 3.4); for (let i = 0; i < 5; i++) disc(c, [p[0] + (i % 2 ? 2 : -2), p[1] - 6 - i * 6], 2, hsl([330, 48, 280, 8, 190][i], 85, 62)); }
    const t1 = up(p1, 36), t2 = up(p2, 36), m = [(t1[0] + t2[0]) / 2, (t1[1] + t2[1]) / 2 - 16];
    c.beginPath(); c.moveTo(t1[0], t1[1]); c.quadraticCurveTo(m[0], m[1] - 10, t2[0], t2[1]); c.lineWidth = 6; c.lineCap = "round"; c.strokeStyle = hsl(118, 55, 30); c.stroke();
    for (let i = 0; i <= 9; i++) { const u = i / 9, px = (1 - u) * (1 - u) * t1[0] + 2 * u * (1 - u) * m[0] + u * u * t2[0], py = (1 - u) * (1 - u) * t1[1] + 2 * u * (1 - u) * (m[1] - 10) + u * u * t2[1]; const col = [[330, 85, 66], [48, 96, 60], [285, 65, 70], [8, 86, 62]][i % 4]; disc(c, [px, py], 3.2, hsl(col[0], col[1], col[2])); disc(c, [px, py], 1.2, hsl(48, 95, 66)); }
  } };
  ART.bonfire = { draw(c, x, y) {
    const b = P(x + .5, y + .5);
    for (let i = 0; i < 9; i++) { const a = i * .698; sphere(c, [b[0] + Math.cos(a) * 12, b[1] + Math.sin(a) * 6], 3.4, 30, 8, 52 + (i % 3) * 4); }
    for (const a of [.4, 1.7, 2.9]) line(c, [b[0] + Math.cos(a) * 9, b[1] + Math.sin(a) * 4 - 2], [b[0] - Math.cos(a) * 9, b[1] - Math.sin(a) * 4 - 6], hsl(28, 40, 24), 3.4);
    flame(c, [b[0], b[1] - 4], 1.8);
  }, overlay(c, x, y, t) { const b = P(x + .5, y + .5); for (let i = 0; i < (PIX ? 0 : 3); i++) { const k = (Math.sin(t / 70 + i * 2) + 1) / 2, h = 12 + k * 10 + i * 2; c.beginPath(); c.moveTo(b[0] + (i - 1) * 5 - 3, b[1] - 4); c.quadraticCurveTo(b[0] + (i - 1) * 5 + Math.sin(t / 100 + i) * 3, b[1] - h * .6, b[0] + (i - 1) * 4, b[1] - h); c.quadraticCurveTo(b[0] + (i - 1) * 5 + 4, b[1] - h * .5, b[0] + (i - 1) * 5 + 3, b[1] - 4); c.fillStyle = `hsl(${28 + i * 8} 100% ${52 + k * 12}% / .85)`; c.fill(); }
    c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(b[0], b[1] - 8, 2, b[0], b[1] - 8, 34); g.addColorStop(0, "rgba(255,150,40,.4)"); g.addColorStop(1, "rgba(255,100,0,0)"); c.fillStyle = g; c.fillRect(b[0] - 36, b[1] - 44, 72, 72); c.restore(); } };

  /* ---------- andaimes ---------- */
  function scaffold(c, w, h, H) {
    const A = P(0, 0), B = P(w, 0), C = P(w, h), D = P(0, h), wood = hsl(30, 45, 46), dark = hsl(28, 45, 28), lv = [H * .34, H * .67, H];
    const pole = p => { line(c, p, up(p, H), dark, 2.4); line(c, up(p, 0), up(p, H), wood, 1.4); };
    [A, B].forEach(pole);
    for (const z of lv) { line(c, up(A, z), up(B, z), wood, 1.8); line(c, up(A, z), up(D, z), wood, 1.8); }
    for (const z of lv.slice(0, 2)) flat(c, [up(D, z), up(C, z), up(mix(C, B, .08), z - 1.5), up(mix(D, A, .08), z - 1.5)], hsl(36, 50, 62), "rgba(40,20,5,.45)");
    [D, C].forEach(pole);
    for (const z of lv) { line(c, up(D, z), up(C, z), wood, 2); line(c, up(C, z), up(B, z), wood, 2); }
    for (let i = 0; i < 3; i++) { const z0 = i ? lv[i - 1] : 0, z1 = lv[i]; line(c, up(D, z0), up(C, z1), dark, 1.1); line(c, up(C, z0), up(B, z1), dark, 1.1); }
    flat(c, [up(mix(C, B, .1), lv[0] + 2), up(mix(C, B, .9), lv[0] + 2), up(mix(C, B, .9), lv[1] - 2), up(mix(C, B, .1), lv[1] - 2)], "rgba(70,150,90,.55)", "rgba(20,60,30,.5)");
    const sg = mix(D, C, .5);
    fillQuad(c, [up([sg[0] - 15, sg[1]], lv[0] + 10), up([sg[0] + 15, sg[1]], lv[0] + 10), up([sg[0] + 15, sg[1]], lv[0] + 21), up([sg[0] - 15, sg[1]], lv[0] + 21)], hsl(48, 100, 56), hsl(44, 100, 46));
    for (let i = 0; i < 5; i++) flat(c, [up([sg[0] - 15 + i * 6, sg[1]], lv[0] + 10), up([sg[0] - 11 + i * 6, sg[1]], lv[0] + 10), up([sg[0] - 8 + i * 6, sg[1]], lv[0] + 21), up([sg[0] - 12 + i * 6, sg[1]], lv[0] + 21)], "rgba(30,30,30,.85)");
  }

  /* ---------- assador ---------- */
  function mk(w, h) { const cv = document.createElement("canvas"); cv.width = Math.ceil(w); cv.height = Math.ceil(h); return cv; }
  function outline(src, r, col = INK) {
    if (!r) return src;
    const o = mk(src.width, src.height), oc = o.getContext("2d"), t = mk(src.width, src.height), tc = t.getContext("2d");
    tc.drawImage(src, 0, 0); tc.globalCompositeOperation = "source-in"; tc.fillStyle = col; tc.fillRect(0, 0, t.width, t.height);
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; oc.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); }
    oc.drawImage(src, 0, 0);
    return o;
  }
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.slice().reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  /* ---------- pixel art (Codixel): a arte desenhada acima vira a referência e é pixelizada ----------
     ?nopixel na URL volta para a arte vetorial antiga. */
  const PIX = typeof window !== "undefined" && window.PixelArt && !/nopixel/.test(location.search) ? window.PixelArt : null;
  const FXP = PIX && PIX.FX;
  function pixelate(cv, bb, w, h, opt) {
    const X = PIX.P, big = new X.Buf(cv.width, cv.height);
    big.px.set(new Uint32Array(cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data.buffer));
    // a fonte é vetor limpo: sem cleanup/smoothEdge, que apagariam postes e cordas de 1 px
    const b = X.quantize(X.resize(big, w, h), w * h > 15000 ? 40 : w * h > 5000 ? 28 : 20).buf;
    const o = new X.Buf(w, h), ink = opt.gold ? [138, 82, 0] : [58, 34, 16], at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : b.px[y * w + x];
    if (opt.shadow) {                                      // sombra chapada e translúcida, no mesmo lugar da antiga
      const sh = opt.shadow, dx = sh.cast, dy = sh.cast * .4, moved = sh.pts.map(p => [p[0] + dx + 3, p[1] + dy + 2]);
      o.poly(hull(sh.pts.concat(moved)).map(p => [p[0] - bb.x0, p[1] - bb.y0]), (56 << 24) | (5 << 16) | (15 << 8) | 25);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = b.px[y * w + x];
      if (c >>> 24) { o.px[y * w + x] = c; continue; }
      if (opt.r === 0) continue;                           // contorno de 1 px: o vizinho escurecido rumo à tinta
      const n = at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1);
      if (n >>> 24) o.px[y * w + x] = X.col(X.mix(X.unpack(n), ink, .82));
    }
    const one = mk(w, h), out = mk(w * S, h * S), oc = out.getContext("2d");
    X.blit(o, one.getContext("2d")); oc.imageSmoothingEnabled = false; oc.drawImage(one, 0, 0, w * S, h * S);
    return { cv: out, x: bb.x0, y: bb.y0, w, h };
  }
  function bake(drawFn, bb, opt = {}) {
    const w = Math.ceil(bb.x1 - bb.x0), h = Math.ceil(bb.y1 - bb.y0), cv = mk(w * S, h * S), c = cv.getContext("2d");
    c.scale(S, S); c.translate(-bb.x0, -bb.y0); drawFn(c);
    if (opt.light !== false) {
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop";
      const g = c.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, "rgba(255,246,208,.17)"); g.addColorStop(.55, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(20,30,70,.17)");
      c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height); c.restore();
    }
    if (opt.gold) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; c.fillStyle = `rgba(255,196,50,${.1 + .09 * opt.gold})`; c.fillRect(0, 0, cv.width, cv.height); c.restore(); }
    if (PIX) return pixelate(cv, bb, w, h, opt);
    const out = outline(cv, (opt.r === undefined ? 1.25 : opt.r) * S, opt.gold ? "#8a5200" : INK);
    if (opt.shadow) {
      const oc = out.getContext("2d"), sh = opt.shadow;
      oc.save(); oc.globalCompositeOperation = "destination-over"; oc.setTransform(S, 0, 0, S, -bb.x0 * S - OFF, -bb.y0 * S);
      oc.shadowColor = "rgba(25,15,5,.3)"; oc.shadowBlur = 5 * S; oc.shadowOffsetX = OFF; oc.fillStyle = "#000";
      const dx = sh.cast, dy = sh.cast * .4, moved = sh.pts.map(p => [p[0] + dx + 3, p[1] + dy + 2]);
      poly(oc, hull(sh.pts.concat(moved))); oc.fill(); oc.restore();
    }
    return { cv: out, x: bb.x0, y: bb.y0, w, h };
  }

  const bcache = {};
  const EXT = { palm: { l: 26, r: 30 }, dock: { l: 14, r: 80, b: 40, t: 36 }, volcano: { l: 20, r: 40 }, pool: { l: 12, r: 90, b: 40, t: 20 }, umbrella: { l: 20, r: 22 }, bar: { l: 24, r: 24, t: 14 }, fruit: { l: 14, r: 16 }, hut: { l: 22, r: 22 } };
  function bbFor(t, lv) {
    const [w, h] = FP[t], hg = heightOf(t, lv), e = EXT[t] || {};
    let l = 18 + (e.l || 0), r = 18 + (e.r || 0), top = 30 + (e.t || 0), bt = 20 + (e.b || 0);
    r += Math.min(34, hg * .22) + 24; bt += 22;
    return { x0: P(0, h)[0] - l, x1: P(w, 0)[0] + r, y0: -hg - top, y1: P(w, h)[1] + bt };
  }
  function shadowFor(t, lv) { const [w, h] = FP[t], hg = heightOf(t, lv), i = .12; return { pts: [P(-i, -i), P(w + i, -i), P(w + i, h + i), P(-i, h + i)], cast: Math.min(30, hg * .2) }; }
  function spr(t, lv, part, rv) {
    lv = Math.min(lv || 1, MAXLV[t]); rv = ROOFT.includes(t) && rv > 0 && rv < ROOFS.length ? rv : 0;
    if (PIX && t === "palm" && part) return PIX.palm(lv, part);                 // feitos à mão em pixel art (pixelart.js)
    if (PIX && !part) { const h = PIX.building(t, lv, rv ? [ROOFS[rv][1], ROOFS[rv][2]] : null); if (h) return h; }
    const key = t + lv + (part || "") + (rv ? "r" + rv : ""); if (bcache[key]) return bcache[key];
    if (rv) { RV = rv; try { return bcache[key] = sprBake(t, lv, part); } finally { RV = 0; } }
    return bcache[key] = sprBake(t, lv, part);
  }
  function sprBake(t, lv, part) {
    const art = ART[t] || ART.hotel, bb = bbFor(t, lv), al = Math.min(lv, ARTLV[t]), gold = lv - al;   // sem arte vetorial: usa o hotel
    if (part) return bake(c => art[part](c, 0, 0, al), bb, { gold, shadow: part === "trunk" ? shadowFor(t, lv) : undefined });
    if (art.flat) return bake(c => art.draw(c, 0, 0, al), bb, { light: false, r: .7 });
    return bake(c => art.draw(c, 0, 0, al), bb, { gold, shadow: shadowFor(t, lv) });
  }
  function scafSpr(t, lv, fr = 0) {
    lv = Math.min(lv, MAXLV[t]);
    const key = "scaf" + t + lv; if (bcache[key]) return bcache[key];
    const [w, h] = FP[t], H = heightOf(t, lv) * .8 + 6, bb = bbFor(t, lv);
    if (FXP) return FXP.scaffold(t, w, h, Math.round(H), fr);
    return bcache[key] = bake(c => scaffold(c, w, h, H), bb, { light: false, r: 1 });
  }
  const pops = new WeakMap();
  const pop = (b, now) => pops.set(b, now ?? performance.now());
  const easeOutBack = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
  const lvOf = b => Math.min(b.lv || 1, MAXLV[b.t]);

  function drawWorker(c, x, y, time, k) {
    const sp = personSprite(13, k % 2 ? 1 : 0, "cheer", Math.floor(time / 180 + k) % 2), [px, py] = P(x, y);
    c.drawImage(sp.cv, px + sp.x, py + sp.y, sp.w, sp.h);
  }
  function drawBuilding(c, b, time, alpha) {
    const art = ART[b.t] || ART.hotel, lv = lvOf(b), [px, py] = P(b.x, b.y), [w, h] = EFP(b.t), ks = KS(b.t), grow = () => { if (ks !== 1) { c.translate(px, py); c.scale(ks, ks); c.translate(-px, -py); } };
    c.save();
    if (alpha !== undefined) c.globalAlpha = alpha;
    const born = pops.get(b);
    if (born !== undefined) {
      const age = performance.now() - born;
      if (age < 800) { const e = .25 + .75 * easeOutBack(age / 800), [ax, ay] = P(b.x + w / 2, b.y + h / 2); c.translate(ax, ay); c.scale(1 + (1 - e) * .35, e); c.translate(-ax, -ay); c.globalAlpha *= Math.min(1, age / 150); }
      else pops.delete(b);
    }
    c.save();
    if (b.flip) { const fx0 = P(b.x + w / 2, b.y + h / 2)[0]; c.translate(fx0, 0); c.scale(-1, 1); c.translate(-fx0, 0); }
    if (lv >= 5 && !b.upEnd) { const cc = P(b.x + w / 2, b.y + h / 2), k = .5 + .5 * Math.sin(time / 500 + b.x); c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(cc[0], cc[1] + 6, 4, cc[0], cc[1] + 6, 26 + w * 22); g.addColorStop(0, `rgba(255,210,80,${.28 + .16 * k})`); g.addColorStop(1, "rgba(255,170,30,0)"); c.fillStyle = g; c.fillRect(cc[0] - 90, cc[1] - 60, 180, 140); c.restore(); }
    c.save(); grow();
    if (art.crown) {
      const sway = Math.sin(time / 1000 + b.x * 1.7 + b.y * .9), pix = PIX;
      const tr = spr(b.t, lv, "trunk"), cr = pix ? pix.palm(lv, "crown", sway) : spr(b.t, lv, "crown");
      if (pix) c.imageSmoothingEnabled = false;                // pixel art: pixels nítidos, o vento troca o quadro da copa
      c.drawImage(tr.cv, px + tr.x, py + tr.y, tr.w, tr.h);
      if (!pix) { const pv = art.pivot(b.x, b.y, Math.min(lv, ARTLV[b.t])); c.translate(pv[0], pv[1]); c.rotate(sway * .035); c.translate(-pv[0], -pv[1]); }
      c.drawImage(cr.cv, px + cr.x, py + cr.y, cr.w, cr.h);
    } else {
      const rv = ROOFT.includes(b.t) && b.roof > 0 && b.roof < ROOFS.length ? b.roof : 0;   // pixel art animada: cada prédio numa fase
      const hs = PIX && PIX.building(b.t, lv, rv ? [ROOFS[rv][1], ROOFS[rv][2]] : null, Math.floor(time / 150 + b.x * 3 + b.y * 5));
      const s = hs || spr(b.t, lv, undefined, b.roof); if (hs) c.imageSmoothingEnabled = false; c.drawImage(s.cv, px + s.x, py + s.y, s.w, s.h);
    }
    if (art.overlay) art.overlay(c, b.x, b.y, time, Math.min(lv, ARTLV[b.t]));
    c.restore();
    if (lv >= 4 && !b.upEnd) {                              // galhardetes dourados no topo
      const tp = up(P(b.x + w / 2, b.y + h / 2), heightB(b.t, lv) + 4), sw = Math.sin(time / 190 + b.x) * 2;
      if (FXP) { const pn = FXP.pennant(Math.floor(time / 120 + b.x) % 8); c.drawImage(pn.cv, Math.round(tp[0] + pn.x), Math.round(tp[1] + pn.y)); if (lv >= 5) for (let i = 0; i < 3; i++) { const a = Math.max(0, Math.sin(time / 420 + i * 2.1 + b.y)) ** 3; if (a > .2) { const sp = FXP.spark(a > .6 ? 4 : 2, true); c.drawImage(sp.cv, Math.round(tp[0] + Math.cos(i * 2.3 + time / 2000) * 22 + sp.x), Math.round(tp[1] + 10 + Math.sin(i * 1.7) * 14 + sp.y)); } } }
      else {
      line(c, tp, up(tp, 16), "#7a4a00", 1.6); flat(c, [up(tp, 16), [tp[0] + 11, tp[1] - 13 + sw], [tp[0] + 9, tp[1] - 8 + sw], up(tp, 8)], hsl(46, 96, 56), "rgba(90,50,0,.6)");
      if (lv >= 5) for (let i = 0; i < 3; i++) { const a = Math.max(0, Math.sin(time / 420 + i * 2.1 + b.y)) ** 3; if (a > .1) { c.globalAlpha = a; star4(c, tp[0] + Math.cos(i * 2.3 + time / 2000) * 22, tp[1] + 10 + Math.sin(i * 1.7) * 14, 3.8, "#fff6b0"); c.globalAlpha = 1; } }
      }
    }
    c.restore();
    if (b.upEnd) {
      const to = Math.min(b.upTo || lv + 1, MAXLV[b.t]), sc = scafSpr(b.t, to, Math.floor(time / 160) % 8);
      c.save(); grow(); c.drawImage(sc.cv, px + sc.x, py + sc.y, sc.w, sc.h); c.restore();
      drawWorker(c, b.x + w + .05, b.y + h * .25, time, 0); drawWorker(c, b.x + w * .3, b.y + h + .15, time, 1);
      const left = b.upEnd - Date.now(), tot = (b.upEnd - (b.upStart || b.upEnd - 1)) || 1, f = Math.max(0, Math.min(1, 1 - left / tot));
      const tp = up(P(b.x + w / 2, b.y + h / 2), heightB(b.t, to) + 12);
      rrect(c, tp[0] - 22, tp[1] - 4, 44, 8, 4); c.fillStyle = "rgba(30,20,10,.75)"; c.fill();
      rrect(c, tp[0] - 20.5, tp[1] - 2.5, 41 * f, 5, 2.5); c.fillStyle = hsl(46, 96, 56); c.fill();
    } else if (lv >= 2) {
      const C = P(b.x + w, b.y + h);
      for (let i = 0; i < lv - 1; i++) { const sx = C[0] + (i - (lv - 2) / 2) * 9, sy = C[1] + 7; star5(c, sx, sy + .8, 4.6, "rgba(30,15,5,.7)"); star5(c, sx, sy, 3.9, hsl(46, 98, 58)); }
    }
    c.restore();
  }
  function buildingSprite(t, lv = 1) { return t === "palm" ? Object.assign({}, spr("palm", lv, "trunk"), { crown: spr("palm", lv, "crown") }) : spr(t, lv); }

  /* ---------- água, costa e terreno ---------- */
  const TW = 68, TH = 38, tiles_ = {};
  function tileBake(key, fn) { if (tiles_[key]) return tiles_[key]; const cv = mk(TW * S, TH * S), c = cv.getContext("2d"); c.scale(S, S); c.translate(34, 2); fn(c); return tiles_[key] = PIX ? pixelate(cv, { x0: 0, y0: 0 }, TW, TH, { r: 0 }).cv : cv; }
  const DIA = [[0, 0], [32, 16], [0, 32], [-32, 16]];
  function topTile(kind, v) {
    if (PIX && PIX.tile) return PIX.tile(kind, v);
    return tileBake(kind + v, c => {
      const r = rng(v * 131 + (kind === "grass" ? 7 : 91));
      c.save(); poly(c, DIA); c.clip();
      if (kind === "grass") {
        const g = c.createLinearGradient(-20, 0, 20, 32); g.addColorStop(0, hsl(98, 54, 51 + (v % 3) * 1.4)); g.addColorStop(1, hsl(104, 52, 43 + (v % 2) * 2));
        c.fillStyle = g; c.fillRect(-34, 0, 68, 34);
        for (let i = 0; i < 3; i++) ell(c, -14 + r() * 28, 8 + r() * 16, 5 + r() * 5, 2 + r() * 2, hsl(92, 55, 58, .32));
        for (let i = 0; i < 4; i++) { const u = .14 + r() * .72, w = .14 + r() * .72, p = P(u, w), dk = r() < .5; for (let k = -1; k <= 1; k++) line(c, [p[0] + k * 1.5, p[1]], [p[0] + k * 2.4, p[1] - 3 - r() * 2], dk ? hsl(112, 55, 28) : hsl(90, 62, 62), .9); }
        if (v === 0 || v === 4) { const p = P(.3 + r() * .4, .3 + r() * .4); for (let k = 0; k < 5; k++) { const a = k * 1.2566; disc(c, [p[0] + Math.cos(a) * 1.4, p[1] + Math.sin(a) * 1.1 - 2], 1.2, v === 0 ? hsl(48, 96, 62) : "#fff"); } disc(c, [p[0], p[1] - 2], .9, hsl(40, 95, 55)); }
        if (v === 3) { const p = P(.2 + r() * .6, .2 + r() * .6); ell(c, p[0], p[1], 2.8, 1.4, hsl(30, 8, 62)); ell(c, p[0] - .6, p[1] - .4, 1.6, .7, hsl(30, 8, 78)); }
      } else {
        const g = c.createLinearGradient(-20, 0, 20, 32); g.addColorStop(0, hsl(44, 66, 80)); g.addColorStop(1, hsl(40, 58, 69 + (v % 2) * 2));
        c.fillStyle = g; c.fillRect(-34, 0, 68, 34);
        for (let i = 0; i < 3; i++) { const p = P(.2 + r() * .6, .2 + r() * .6); c.beginPath(); c.moveTo(p[0] - 5, p[1]); c.quadraticCurveTo(p[0], p[1] - 2, p[0] + 5, p[1]); c.strokeStyle = "rgba(150,110,50,.28)"; c.lineWidth = .8; c.stroke(); }
        for (let i = 0; i < 12; i++) { const p = P(.1 + r() * .8, .1 + r() * .8); disc(c, p, .5 + r() * .5, r() < .5 ? "rgba(120,80,30,.35)" : "rgba(255,255,255,.55)"); }
        if (v % 4 === 2) { const p = P(.4 + r() * .3, .4 + r() * .3); ell(c, p[0], p[1], 2.6, 1.6, hsl(20, 60, 82)); c.beginPath(); c.moveTo(p[0] - 2, p[1]); c.lineTo(p[0] + 2, p[1]); c.strokeStyle = hsl(20, 40, 62); c.lineWidth = .6; c.stroke(); }
      }
      c.restore();
    });
  }
  const DP = 15;
  function wallTile(kind, side, v) {
    if (PIX && PIX.wall) return PIX.wall(kind, side, v);
    return tileBake("wall" + kind + side + v, c => {
      const r = rng(v * 17 + (side === "L" ? 3 : 8)), a = side === "L" ? [-32, 16] : [0, 32], b = side === "L" ? [0, 32] : [32, 16], q = [a, b, [b[0], b[1] + DP], [a[0], a[1] + DP]];
      const rock = kind === "rock", sh = side === "L" ? 0 : -9;
      fillQuad(c, q, rock ? hsl(30, 36, 46 + sh) : hsl(38, 44, 66 + sh), rock ? hsl(26, 36, 26 + sh) : hsl(34, 42, 50 + sh), "rgba(40,20,5,.3)");
      c.save(); poly(c, q); c.clip();
      for (let i = 0; i < 4; i++) { const t = i / 4 + r() * .1; line(c, mix(q[0], q[3], t + .1), mix(q[1], q[2], t + .1), rock ? "rgba(20,8,0,.22)" : "rgba(120,80,30,.22)", .7); }
      for (let i = 0; i < 6; i++) { const p = mix(q[0], q[1], r()), pp = mix(p, [p[0], p[1] + DP], .2 + r() * .7); line(c, pp, [pp[0], pp[1] + 2 + r() * 3], "rgba(20,8,0,.25)", .8); }
      if (rock) for (let i = 0; i < 5; i++) { const p = mix(q[0], q[1], r()); disc(c, [p[0], p[1] + 1 + r() * 2], 1.5 + r(), hsl(105, 50, 38 + r() * 10)); }
      const gr = c.createLinearGradient(0, q[0][1], 0, q[3][1]); gr.addColorStop(.6, "rgba(0,40,60,0)"); gr.addColorStop(1, "rgba(0,60,90,.35)"); poly(c, q); c.fillStyle = gr; c.fill();
      c.restore();
    });
  }
  // halo de água rasa suave, assado uma vez por mapa
  const halos = new WeakMap();
  function pxStroke(c, pts, w, dash, off) {                          // traço em pixels (sem antialias), com tracejado opcional
    c.fillStyle = c.strokeStyle; c.globalAlpha = Math.round(c.globalAlpha * 4) / 4; if (!c.globalAlpha) return;
    let L = -(off || 0); const per = dash ? dash[0] + dash[1] : 0;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))), sl = Math.hypot(b[0] - a[0], b[1] - a[1]) / n;
      for (let j = 0; j < n; j++) { L += sl; if (dash && ((L % per) + per) % per > dash[0]) continue; c.fillRect(Math.round(a[0] + (b[0] - a[0]) * j / n), Math.round(a[1] + (b[1] - a[1]) * j / n), w, w); } }
  }
  function haloFor(terrain) {
    let h = halos.get(terrain); if (h) return h;
    const N = terrain.length, HX = 32 * N + 140, HY = 120, cv = mk(HX * 2, 32 * N + HY * 2 + 40), c = cv.getContext("2d");
    c.translate(HX, HY);
    const shape = infl => { c.beginPath(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (terrain[y][x] > 0) { const p = P(x, y); c.moveTo(p[0] - OFF, p[1] - infl); c.lineTo(p[0] + 32 + infl - OFF, p[1] + 16); c.lineTo(p[0] - OFF, p[1] + 32 + infl); c.lineTo(p[0] - 32 - infl - OFF, p[1] + 16); c.closePath(); } };
    const pass = (blur, col, infl) => { c.save(); c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetX = OFF; c.fillStyle = "#000"; shape(infl); c.fill(); c.restore(); };
    pass(70, "rgba(40,150,200,.5)", 14); pass(44, "rgba(70,200,225,.6)", 10); pass(26, "rgba(130,235,240,.7)", 7); pass(12, "rgba(210,252,250,.85)", 3);
    if (FXP) {                                                       // pixel art: degradê vira faixas com dither ordenado
      const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data, BT = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const i = (y * cv.width + x) * 4, a = d[i + 3] / 255 * 4, k = Math.floor(a), f = a - k; d[i + 3] = Math.min(4, k + (f > (BT[(y & 3) * 4 + (x & 3)] + .5) / 16 ? 1 : 0)) * 255 / 4; for (let j = 0; j < 3; j++) d[i + j] = Math.round(d[i + j] / 24) * 24; }
      c.putImageData(im, 0, 0);
    }
    h = { cv, HX, HY }; halos.set(terrain, h); return h;
  }
  let causticPat = null;
  function causticTile() {
    const cv = mk(256, 256), c = cv.getContext("2d"), r = rng(77);
    c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,.9)"; c.shadowColor = "rgba(255,255,255,.8)"; c.shadowBlur = 3;
    for (let i = 0; i < 46; i++) {
      const x = r() * 256, y = r() * 256, a = r() * 6.28, l = 14 + r() * 26;
      for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { c.lineWidth = .8 + r() * 1.1; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + Math.cos(a + 1) * l, y + oy + Math.sin(a + 1) * l, x + ox + Math.cos(a) * l * 1.5, y + oy + Math.sin(a) * l * 1.5); c.stroke(); }
    }
    return cv;
  }
  function drawWater(c, time, view) {
    const w = view.x1 - view.x0, h = view.y1 - view.y0;
    if (!causticPat) causticPat = c.createPattern(FXP ? FXP.caustic() : causticTile(), "repeat");
    if (causticPat.setTransform && !view.eco && !view.low) {
      c.save(); c.globalCompositeOperation = "lighter";
      causticPat.setTransform(new DOMMatrix().translate(Math.round(time * .014), Math.round(time * .007)).scale(FXP ? 2 : 1.5)); c.globalAlpha = .1; c.fillStyle = causticPat; c.fillRect(view.x0, view.y0, w, h);
      causticPat.setTransform(new DOMMatrix().translate(Math.round(-time * .01), Math.round(time * .013)).scale(FXP ? 1 : .95)); c.globalAlpha = .08; c.fillRect(view.x0, view.y0, w, h);
      c.restore();
    }
    const G = 170, gx0 = Math.floor(view.x0 / G), gx1 = Math.floor(view.x1 / G), gy0 = Math.floor(view.y0 / G), gy1 = Math.floor(view.y1 / G);
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const hh = hash(gx + 1000, gy + 1000), px = gx * G + (hh % 140), py = gy * G + ((hh >> 8) % 140), a = Math.max(0, Math.sin(time / (520 + hh % 400) + hh)) ** 4;
      if (a > .08) { if (FXP) { const sp = FXP.spark(a > .5 ? 3 + (hh % 2) : 2); c.globalAlpha = a > .3 ? 1 : .5; c.drawImage(sp.cv, Math.round(px + sp.x), Math.round(py + sp.y)); } else { c.globalAlpha = a * .85; star4(c, px, py, 3 + (hh % 3), "#fff"); } }
    }
    c.globalAlpha = 1; c.lineCap = "round"; c.lineWidth = 2;
    if (FXP) { for (let i = 0; i < 40; i++) { const hh = hash(i, 77), x = (hh % 2400) - 1200, y = ((hh >> 6) % 1300) - 100, a = .1 + .12 * Math.sin(time / 800 + i); if (a < .12) continue; const cr = FXP.crest(hh % 3); c.globalAlpha = a > .18 ? .55 : .3; c.drawImage(cr.cv, Math.round(x), Math.round(y - 2)); } c.globalAlpha = 1; return; }
    for (let i = 0; i < 40; i++) { const hh = hash(i, 77), x = (hh % 2400) - 1200, y = ((hh >> 6) % 1300) - 100, a = .1 + .12 * Math.sin(time / 800 + i); c.strokeStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - 5, x + 26, y); c.stroke(); }
  }
  // rio (terreno 3) e ponte (terreno 4)
  function riverTile(c, p, x, y, time) {
    const y0 = p[1] + DP;
    if (FXP) { c.drawImage(FXP.river(Math.floor(time / 330 + hash(x, y) % 8) % 8), p[0] - 34, y0 - 2); return; }
    poly(c, [[p[0], y0], [p[0] + 32, y0 + 16], [p[0], y0 + 32], [p[0] - 32, y0 + 16]]);
    const g = c.createLinearGradient(p[0] - 32, y0, p[0] + 32, y0 + 32); g.addColorStop(0, "#58cde0"); g.addColorStop(1, "#2e9fcb"); c.fillStyle = g; c.fill();
    c.lineCap = "round";
    for (let k = 0; k < 4; k++) {
      const ph = ((time / 2600) + (hash(x + k * 7, y * 3 + k) % 100) / 100) % 1, u = .12 + ((hash(x * 3 + k, y + k * 5) >> 3) % 76) / 100, q = P(x + u, y + ph), a = [q[0], q[1] + DP];
      c.globalAlpha = Math.sin(Math.PI * ph) * .75; line(c, a, [a[0] - 8, a[1] + 4], "#fff", 1.5);
    }
    c.globalAlpha = 1;
  }
  function bridgeTile(c, p, x, y, time, tv) {
    riverTile(c, p, x, y, time);
    if (FXP) { const d = (k) => c.drawImage(FXP.bridge(k), p[0] - 34, p[1] - 16); if (tv(x, y + 1) !== 4) d("L"); if (tv(x + 1, y) !== 4) d("R"); d("deck"); if (tv(x, y - 1) !== 4) d("top"); if (tv(x, y + 1) !== 4) d("bot"); return; }
    const T = 5, A = [p[0], p[1]], B = [p[0] + 32, p[1] + 16], C = [p[0], p[1] + 32], D = [p[0] - 32, p[1] + 16];
    poly(c, [[D[0], D[1] + DP], [C[0], C[1] + DP], [B[0], B[1] + DP], [A[0], A[1] + DP]]); c.fillStyle = "rgba(0,40,70,.22)"; c.fill();
    if (tv(x, y + 1) !== 4) fillQuad(c, [D, C, [C[0], C[1] + T], [D[0], D[1] + T]], hsl(30, 40, 40), hsl(28, 42, 28));
    if (tv(x + 1, y) !== 4) fillQuad(c, [C, B, [B[0], B[1] + T], [C[0], C[1] + T]], hsl(28, 42, 32), hsl(26, 42, 22));
    fillQuad(c, [A, B, C, D], hsl(34, 48, 62), hsl(30, 44, 50));
    for (let i = 1; i < 6; i++) { const f = i / 6; line(c, P(x + f, y), P(x + f, y + 1), "rgba(60,30,10,.3)", .7); }
    for (let i = 0; i < 6; i++) { const f = (i + .5) / 6; line(c, P(x + f, y), P(x + f, y + 1), "rgba(255,230,180,.14)", 2); }
    const rail = (a, b, h) => {
      line(c, a, [a[0], a[1] - h], hsl(30, 40, 30), 2.4); line(c, b, [b[0], b[1] - h], hsl(30, 40, 30), 2.4);
      line(c, [a[0], a[1] - h], [b[0], b[1] - h], hsl(32, 45, 52), 2); line(c, [a[0], a[1] - h * .5], [b[0], b[1] - h * .5], hsl(32, 45, 42), 1.4);
      disc(c, [a[0], a[1] - h - 1], 2, hsl(34, 50, 60)); disc(c, [b[0], b[1] - h - 1], 2, hsl(34, 50, 60));
    };
    if (tv(x, y - 1) !== 4) rail(A, B, 12);
    if (tv(x, y + 1) !== 4) rail(D, C, 12);
  }
  const tbake = new WeakMap();
  function tilesBake(terrain, shallow) {                              // blocos fixos do terreno pré-renderizados (zoom baixo)
    let k = tbake.get(terrain); if (k) return k;
    const N = terrain.length, sc = .7, HX = 32 * N + 160, HY = 130, cv = document.createElement("canvas");
    cv.width = Math.ceil(HX * 2 * sc); cv.height = Math.ceil((32 * N + HY * 2 + 60) * sc);
    const g = cv.getContext("2d"); g.scale(sc, sc); g.translate(HX, HY);
    drawGround(g, terrain, shallow, 0, { mode: "tiles" });
    tbake.set(terrain, k = { cv, HX, HY, sc }); return k;
  }
  // opt: mode "tiles" | "foam" (padrão: os dois), low = zoom baixo (menos detalhe), view = área visível (coords locais)
  function drawGround(c, terrain, shallow, time, opt) {
    opt = opt || {}; const doT = opt.mode !== "foam", doF = opt.mode !== "tiles", low = !!opt.low, V = opt.view;
    const out = p => V && (p[0] < V.x0 - 90 || p[0] > V.x1 + 90 || p[1] < V.y0 - 110 || p[1] > V.y1 + 90);
    const N = terrain.length, land = (x, y) => x >= 0 && y >= 0 && x < N && y < N && terrain[y][x] > 0;
    const tv = (x, y) => x >= 0 && y >= 0 && x < N && y < N ? terrain[y][x] : 0, solid = (x, y) => { const v = tv(x, y); return v === 1 || v === 2 || v === 4; };
    if (doT && low && opt.mode !== "tiles") { const k = tilesBake(terrain, shallow); c.drawImage(k.cv, -k.HX, -k.HY, k.cv.width / k.sc, k.cv.height / k.sc); }
    else if (doT) { const hl = haloFor(terrain); c.drawImage(hl.cv, -hl.HX, -hl.HY); }
    if (doT && !(low && opt.mode !== "tiles")) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = terrain[y][x]; if (!t) continue;
      const p = P(x, y); if (out(p)) continue; const kind = t === 1 ? "sand" : "grass", h = hash(x, y);
      if (t === 3) { riverTile(c, p, x, y, time); continue; }
      if (t === 4) { bridgeTile(c, p, x, y, time, tv); continue; }
      if (!solid(x, y + 1)) c.drawImage(wallTile(t === 1 ? "sand" : "rock", "L", h % 2), p[0] - 34, p[1] - 2, TW, PIX ? 54 : TH);
      if (!solid(x + 1, y)) c.drawImage(wallTile(t === 1 ? "sand" : "rock", "R", h % 2), p[0] - 34, p[1] - 2, TW, PIX ? 54 : TH);
      c.drawImage(topTile(kind, kind === "grass" ? h % 7 : h % 4), p[0] - 34, p[1] - 2, TW, TH);
    }
    if (doT && PIX && PIX.fringe && !(low && opt.mode !== "tiles")) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {   // grama avançando sobre a areia vizinha
      if (terrain[y][x] !== 2) continue; const p = P(x, y); if (out(p)) continue; const h = hash(x, y);
      for (const [e, nx, ny] of [["ne", x, y - 1], ["nw", x - 1, y], ["sw", x, y + 1], ["se", x + 1, y]]) if (tv(nx, ny) === 1) c.drawImage(PIX.fringe(e, h % 3), p[0] - 34, p[1] - 2, TW, TH);
    }
    c.lineCap = "round"; c.lineJoin = "round";
    if (doF) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = terrain[y][x]; if (!t || t > 2) continue;
      const p = P(x, y); if (out(p)) continue; const A = [p[0], p[1]], B = [p[0] + 32, p[1] + 16], C = [p[0], p[1] + 32], D = [p[0] - 32, p[1] + 16];
      const rv = (a, b) => tv(a, b) === 3;
      const edges = [[!land(x, y - 1), A, B, .894, -.447, 0], [!land(x - 1, y), A, D, -.894, -.447, 0], [!land(x, y + 1) || rv(x, y + 1), D, C, -.894, .447, DP], [!land(x + 1, y) || rv(x + 1, y), C, B, .894, .447, DP]];
      for (const [wet, a, b, nx, ny, dy] of edges) {
        if (!wet) continue;
        if (t === 1 && !dy) {
          c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0] - nx * 7, b[1] - ny * 7); c.lineTo(a[0] - nx * 7, a[1] - ny * 7); c.closePath(); c.fillStyle = "rgba(120,86,40,.22)"; c.fill();
          line(c, [a[0] - nx * 7, a[1] - ny * 7], [b[0] - nx * 7, b[1] - ny * 7], "rgba(255,255,255,.14)", 1);
        }
        const ph0 = (x * 7 + y * 13) % 10 / 10, hh = hash(x * 5 + 1, y * 9 + 2);
        // deslocamento ondulado, contínuo entre tiles (depende da posição no mundo)
        const wv = (px, py, k, ph) => Math.sin(px * .09 + py * .13 + time / 620 + k * 2.1) * 2.6 + Math.sin(px * .21 - py * .17 - time / 410 + k + ph * 6) * 1.5 + Math.sin(px * .05 + time / 1300) * 2;
        let pp = [];
        const SEG = low ? 5 : 10, path = (off, k, ph) => {
          c.beginPath(); pp = [];
          for (let s2 = 0; s2 <= SEG; s2++) { const f = s2 / SEG, bx = a[0] + (b[0] - a[0]) * f, by = a[1] + (b[1] - a[1]) * f + dy, w2 = off + wv(bx, by, k, ph); const px = bx + nx * w2, py = by + ny * w2; pp.push([px, py]); s2 ? c.lineTo(px, py) : c.moveTo(px, py); }
        };
        for (let k = 0; k < (low ? 1 : 3); k++) {          // frentes de onda avançando e sumindo
          const ph = ((time / 3400) + ph0 + k / 3) % 1, off = 1 + ph * 12, al = Math.sin(Math.PI * ph) * (.6 - k * .12);
          c.globalAlpha = al; c.strokeStyle = "#fff"; c.lineWidth = 2.8 * (1 - ph * .55); if (!low) { c.setLineDash([10 + (hh % 7), 3 + k * 2]); c.lineDashOffset = -time / 90 * (k + 1); }
          path(off, k, ph0); if (FXP) pxStroke(c, pp, c.lineWidth > 2 ? 2 : 1, low ? null : [10 + (hh % 7), 3 + k * 2], -time / 90 * (k + 1)); else c.stroke();
        }
        if (!low) c.setLineDash([]);
        c.globalAlpha = .55; c.strokeStyle = "#fff"; c.lineWidth = 1.8; path(.8, 7, ph0); if (FXP) pxStroke(c, pp, 1); else c.stroke();
        c.globalAlpha = .55; c.fillStyle = "#fff"; for (let k = 0; k < 4; k++) { const f = ((hh >> (k * 4)) % 10) / 10, bx = a[0] + (b[0] - a[0]) * f, by = a[1] + (b[1] - a[1]) * f + dy, w2 = 3.5 + wv(bx, by, k, 0) + Math.sin(time / 700 + hh + k) * 1.2; if (FXP) c.fillRect(Math.round(bx + nx * w2), Math.round(by + ny * w2), 1 + (k % 2), 1 + (k % 2)); else { c.beginPath(); c.arc(bx + nx * w2, by + ny * w2, .9 + (k % 2) * .5, 0, 7); c.fill(); } }
      }
    }
    c.globalAlpha = 1;
  }
  const cloudC = [];
  function ambient(c, time) {
    if (FXP) { for (let i = 0; i < 5; i++) { if (!cloudC[i]) { const rx = 150 + i * 14, ry = 40 + i * 6, cv = mk(rx * 2, ry * 2), g = cv.getContext("2d"); g.fillStyle = "rgb(10,40,70)"; for (let y = 0; y < ry * 2; y++) for (let x = 0; x < rx * 2; x++) { const q = ((x - rx) / rx) ** 2 + ((y - ry) / ry) ** 2; if (q < 1 && ((x + y) & 1) && (q < .7 || (x & 2))) g.fillRect(x, y, 1, 1); } cloudC[i] = cv; }
      const x = ((time / 55 + i * 430) % 2400) - 1200, y = 60 + i * 150 + Math.sin(i * 3) * 40, cv = cloudC[i]; c.globalAlpha = .1; c.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height / 2)); } c.globalAlpha = 1; return; }
    for (let i = 0; i < 5; i++) { const x = ((time / 55 + i * 430) % 2400) - 1200, y = 60 + i * 150 + Math.sin(i * 3) * 40; c.beginPath(); c.ellipse(x, y, 150 + i * 14, 40 + i * 6, -.2, 0, 7); c.fillStyle = "rgba(10,40,70,.055)"; c.fill(); }
  }
  function drawGulls(c, time) {
    for (let i = 0; i < 5; i++) {
      const sp = .03 + i * .006, x = ((time * sp + i * 520) % 2800) - 1400, y = 100 + i * 58 + Math.sin(time / 1200 + i * 2) * 14, fl = Math.sin(time / (130 + i * 14) + i) * 4;
      if (FXP) { const g = FXP.gull(Math.floor(time / (130 + i * 14) + i) % 4); c.drawImage(g.cv, Math.round(x + g.x), Math.round(y + g.y)); continue; }
      c.save(); c.translate(x, y); c.lineCap = "round"; c.lineJoin = "round";
      for (const [col, w] of [["rgba(40,30,30,.9)", 3.4], ["#fff", 1.8]]) { c.beginPath(); c.moveTo(-9, fl); c.quadraticCurveTo(-4, -3 - fl * .4, 0, 0); c.quadraticCurveTo(4, -3 - fl * .4, 9, fl); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
      c.restore();
    }
  }

  /* ---------- personagens ---------- */
  const LOOKS = [
    { skin: [28, 55, 80], hair: [30, 40, 20], style: 0, shirt: [200, 70, 55], pants: [220, 35, 32], hat: 0 },
    { skin: [26, 50, 68], hair: [40, 60, 35], style: 1, shirt: [340, 70, 62], pants: [40, 40, 70], hat: 2 },
    { skin: [24, 45, 52], hair: [25, 50, 12], style: 2, shirt: [48, 90, 58], pants: [200, 50, 40], hat: 0 },
    { skin: [22, 40, 38], hair: [20, 30, 10], style: 0, shirt: [150, 55, 45], pants: [30, 30, 35], hat: 1 },
    { skin: [28, 55, 78], hair: [48, 80, 60], style: 1, shirt: [8, 78, 58], pants: [210, 40, 40], hat: 3 },
    { skin: [26, 50, 64], hair: [0, 0, 15], style: 0, shirt: [280, 50, 60], pants: [45, 50, 62], hat: 1 },
    { skin: [24, 45, 50], hair: [20, 60, 28], style: 2, shirt: [180, 65, 45], pants: [0, 0, 30], hat: 0 },
    { skin: [22, 40, 34], hair: [0, 0, 8], style: 1, shirt: [30, 90, 55], pants: [200, 40, 35], hat: 2 },
    { skin: [28, 55, 82], hair: [18, 70, 40], style: 0, shirt: [100, 55, 45], pants: [220, 30, 30], hat: 3 },
    { skin: [26, 50, 70], hair: [35, 40, 50], style: 2, shirt: [320, 60, 55], pants: [210, 35, 45], hat: 0 },
    { skin: [24, 45, 56], hair: [0, 0, 20], style: 0, shirt: [210, 80, 50], pants: [45, 40, 55], hat: 1 },
    { skin: [22, 40, 40], hair: [25, 35, 15], style: 1, shirt: [60, 80, 52], pants: [260, 30, 35], hat: 2 },
    { skin: [28, 55, 76], hair: [45, 70, 70], style: 1, shirt: [46, 96, 54], pants: [0, 0, 95], hat: 2, vip: true },
    { skin: [26, 50, 66], hair: [25, 40, 18], style: 0, shirt: [26, 96, 52], pants: [215, 45, 34], hat: 4 }
  ];
  const H = a => hsl(a[0], a[1], a[2]);
  function drawPersonArt(c, L, dir, pose, fr) {
    const side = dir === 0 || dir === 3 ? 1 : -1, front = dir < 2, MV = [[.9, .45], [-.9, .45], [-.9, -.45], [.9, -.45]][dir], ph = fr * Math.PI / 2;
    let sw = 0, bob = 0, cheer = false;
    if (pose === "walk") { sw = Math.sin(ph) * 4.4; bob = Math.abs(Math.cos(ph)) * 1.4; } else if (pose === "cheer") { cheer = true; bob = (fr % 2) * 1.5; }
    const skin = H(L.skin), shirt = L.shirt, pants = H(L.pants), hip = -12 - bob;
    for (const s of [-1, 1]) { const off = sw * -s, hx = s * 2.7, fx = hx + MV[0] * off, fy = MV[1] * off - Math.max(0, off) * .3; line(c, [hx, hip], [fx, fy - 1.2], pants, 4.4); ell(c, fx + side * .9, fy - .5, 3.4, 1.9, "#2f2420"); }
    rrect(c, -5.8, -25.5 - bob, 11.6, 14.5, 4.2);
    const g = c.createLinearGradient(0, -25 - bob, 0, -11 - bob); g.addColorStop(0, hsl(shirt[0], shirt[1], shirt[2] + 9)); g.addColorStop(1, hsl(shirt[0], shirt[1], shirt[2] - 9));
    c.fillStyle = g; c.fill(); c.lineWidth = .7; c.strokeStyle = "rgba(30,15,5,.4)"; c.stroke();
    if (L.hat === 4) { c.beginPath(); c.moveTo(-3.6, -25 - bob); c.lineTo(-3.6, -11 - bob); c.moveTo(3.6, -25 - bob); c.lineTo(3.6, -11 - bob); c.strokeStyle = "rgba(255,255,160,.85)"; c.lineWidth = 1.4; c.stroke(); }
    else if (L.style !== 1) { c.beginPath(); c.moveTo(-5.6, -19 - bob); c.lineTo(5.6, -19 - bob); c.strokeStyle = hsl(shirt[0], shirt[1], shirt[2] + 22, .7); c.lineWidth = 1.6; c.stroke(); }
    if (front) { c.beginPath(); c.moveTo(-2, -25 - bob); c.lineTo(0, -22 - bob); c.lineTo(2, -25 - bob); c.fillStyle = skin; c.fill(); }
    for (const s of [-1, 1]) {
      const sh = [s * 6, -23.4 - bob], hand = cheer ? [s * 8.8, -34 - bob + Math.sin(fr * 2.2 + s) * 1.2] : [sh[0] + MV[0] * sw * s * .9 + s * .6, sh[1] + 9.5 + MV[1] * sw * s * .9], el = mix(sh, hand, .45);
      line(c, sh, el, H(shirt), 4.2); line(c, el, hand, skin, 3); disc(c, hand, 2, skin);
    }
    const hc = [side * .9, -33 - bob];
    if (L.style === 1) ell(c, hc[0] - side * .6, hc[1] + 5.6, 8.4, 9.2, H(L.hair));
    const gh = c.createRadialGradient(hc[0] - 2, hc[1] - 2.6, 1, hc[0], hc[1], 8); gh.addColorStop(0, hsl(L.skin[0], L.skin[1], L.skin[2] + 6)); gh.addColorStop(1, skin);
    c.beginPath(); c.arc(hc[0], hc[1], 7.6, 0, 7); c.fillStyle = gh; c.fill(); c.lineWidth = .7; c.strokeStyle = "rgba(30,15,5,.4)"; c.stroke();
    const hairC = H(L.hair);
    if (front) {
      c.beginPath(); c.arc(hc[0], hc[1] - .6, 7.9, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(hc[0] + 7.4, hc[1] - 2); c.quadraticCurveTo(hc[0] + side * 1, hc[1] - 5.4, hc[0] - 7.4, hc[1] - 2); c.closePath(); c.fillStyle = hairC; c.fill();
      const ex = hc[0] + side * 1.6;
      disc(c, [ex - 2.6, hc[1] + .6], 1.15, "#2a1a10"); disc(c, [ex + 2.6, hc[1] + .6], 1.15, "#2a1a10");
      disc(c, [ex - 4.6, hc[1] + 2.8], 1.5, "rgba(255,110,110,.35)"); disc(c, [ex + 4.6, hc[1] + 2.8], 1.5, "rgba(255,110,110,.35)");
      if (cheer) ell(c, ex, hc[1] + 3.8, 1.9, 1.5, "#5a1a1a"); else { c.beginPath(); c.arc(ex, hc[1] + 2.4, 1.8, .15, Math.PI - .15); c.strokeStyle = "#5a2a1a"; c.lineWidth = .9; c.stroke(); }
      if (L.vip) { ell(c, ex - 2.8, hc[1] + .4, 2.6, 1.8, "#1a1a22"); ell(c, ex + 2.8, hc[1] + .4, 2.6, 1.8, "#1a1a22"); line(c, [ex - .4, hc[1] + .3], [ex + .4, hc[1] + .3], "#1a1a22", .9); }
    } else { c.beginPath(); c.arc(hc[0], hc[1], 7.8, 0, 7); c.fillStyle = hairC; c.fill(); }
    if (L.style === 2) sphere(c, [hc[0] - side * 1, hc[1] - 8.4], 3.4, L.hair[0], L.hair[1], L.hair[2] + 4);
    if (L.hat === 1) { c.beginPath(); c.arc(hc[0], hc[1] - 1.4, 8.3, Math.PI, 0); c.fillStyle = hsl(L.shirt[0] + 150, 70, 52); c.fill(); c.strokeStyle = "rgba(30,15,5,.4)"; c.stroke(); if (front) ell(c, hc[0] + side * 4.2, hc[1] - 1.4, 5.6, 1.6, hsl(L.shirt[0] + 150, 70, 42)); }
    else if (L.hat === 4) { c.beginPath(); c.arc(hc[0], hc[1] - 1.6, 8.4, Math.PI, 0); c.fillStyle = hsl(50, 98, 54); c.fill(); c.strokeStyle = "rgba(30,15,5,.45)"; c.lineWidth = .8; c.stroke(); ell(c, hc[0], hc[1] - 1.4, 9.8, 2, hsl(48, 98, 46)); }
    else if (L.hat >= 2) {
      const straw = L.hat === 3 || L.vip, col = straw ? hsl(46, 70, 70) : hsl(L.shirt[0] + 180, 70, 66);
      ell(c, hc[0], hc[1] - 4.6, 13, 4.4, col); c.beginPath(); c.arc(hc[0], hc[1] - 5, 6.8, Math.PI, 0); c.fillStyle = col; c.fill();
      c.beginPath(); c.ellipse(hc[0], hc[1] - 4.6, 13, 4.4, 0, 0, 7); c.strokeStyle = "rgba(30,15,5,.4)"; c.lineWidth = .7; c.stroke();
      c.beginPath(); c.moveTo(hc[0] - 6.8, hc[1] - 5.4); c.lineTo(hc[0] + 6.8, hc[1] - 5.4); c.strokeStyle = hsl(8, 76, 54); c.lineWidth = 1.8; c.stroke();
    }
  }
  const pcache = new Map(), pshadow = (() => { const a = []; for (let i = 0; i < 12; i++) a.push([Math.cos(i * .5236) * 8, Math.sin(i * .5236) * 4]); return a; })();
  function personSprite(look, dir, pose, fr) {
    const key = look + "|" + dir + "|" + pose + "|" + fr; let s = pcache.get(key); if (s) return s;
    if (PIX && PIX.person) { s = PIX.person(LOOKS[look], dir, pose, fr); pcache.set(key, s); return s; }
    s = bake(c => drawPersonArt(c, LOOKS[look], dir, pose, fr), { x0: -20, x1: 20, y0: -58, y1: 12 }, { r: 1.05, shadow: { pts: pshadow, cast: 0 } });
    pcache.set(key, s); return s;
  }
  const PS = .85;
  function drawPerson(c, a, time) {
    const [px, py] = P(a.x, a.y), moving = a.state === "walk" || a.state === "leave";
    let pose = "idle", fr = 0;
    if (moving) { pose = "walk"; fr = Math.floor(time / 115 + a.id) % 4; } else if (a.state === "dance") { pose = "cheer"; fr = Math.floor(time / 170 + a.id) % 2; } else if (a.state === "sit") { pose = "sit"; fr = Math.floor(time / 900 + a.id) % 2; } else if (a.state === "use" || a.happy > 92) { pose = "cheer"; fr = Math.floor(time / 220 + a.id) % 2; }
    const sp = personSprite(a.look, a.dir === undefined ? 1 : a.dir, pose, fr), br = pose === "idle" || pose === "sit" ? Math.sin(time / 500 + a.id) * .5 : 0;
    const ps = sp.px ? 1 : PS; if (sp.px) c.imageSmoothingEnabled = false; c.drawImage(sp.cv, px + sp.x * ps, py + sp.y * ps + Math.round(br) + (pose === "sit" ? a.sitDy || 0 : 0), sp.w * ps, sp.h * ps);        // PS: pessoas ~15% menores, ancoradas nos pés
  }

  /* ---------- ícones ---------- */
  const ICONS = {
    coco(c) { sphere(c, [32, 34], 20, 28, 50, 32); for (const p of [[26, 26], [38, 26], [32, 38]]) disc(c, p, 3, "#1e120a"); c.beginPath(); c.arc(25, 25, 9, 3.6, 4.7); c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 3; c.stroke(); },
    manga(c) { c.save(); c.translate(32, 36); c.rotate(-.5); const g = c.createRadialGradient(-6, -8, 2, 0, 0, 24); g.addColorStop(0, hsl(52, 95, 68)); g.addColorStop(.5, hsl(30, 95, 54)); g.addColorStop(1, hsl(8, 80, 48)); c.beginPath(); c.ellipse(0, 0, 17, 22, 0, 0, 7); c.fillStyle = g; c.fill(); c.restore(); c.beginPath(); c.ellipse(36, 12, 10, 5, .5, 0, 7); c.fillStyle = hsl(118, 55, 38); c.fill(); line(c, [30, 17], [34, 13], hsl(30, 40, 28), 2.2); },
    hibisco(c) { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; c.save(); c.translate(32 + Math.cos(a) * 11, 32 + Math.sin(a) * 11); c.rotate(a + 1.57); c.beginPath(); c.ellipse(0, 0, 11, 14, 0, 0, 7); const g = c.createRadialGradient(0, 8, 1, 0, 0, 14); g.addColorStop(0, hsl(350, 90, 40)); g.addColorStop(1, hsl(345, 88, 62)); c.fillStyle = g; c.fill(); c.restore(); } line(c, [32, 32], [42, 16], hsl(48, 90, 55), 2.4); for (const p of [[42, 15], [38, 17], [44, 19]]) disc(c, p, 2.4, hsl(46, 98, 58)); disc(c, [32, 32], 4, hsl(350, 90, 32)); },
    drink(c) { poly(c, [[18, 22], [46, 22], [40, 54], [24, 54]]); c.fillStyle = "rgba(210,240,255,.9)"; c.fill(); poly(c, [[20, 30], [44, 30], [40, 54], [24, 54]]); c.fillStyle = hsl(24, 96, 56); c.fill(); line(c, [36, 26], [44, 8], hsl(340, 80, 55), 3); ell(c, 24, 20, 8, 4, hsl(52, 95, 62)); line(c, [46, 24], [52, 8], "#6a4a2a", 1.6); poly(c, [[44, 10], [58, 10], [51, 2]]); c.fillStyle = hsl(190, 75, 55); c.fill(); },
    snack(c) { ell(c, 32, 40, 16, 20, hsl(40, 92, 52)); c.save(); c.beginPath(); c.ellipse(32, 40, 16, 20, 0, 0, 7); c.clip(); for (let i = -4; i < 5; i++) { line(c, [20 + i * 8, 20], [44 + i * 8, 64], "rgba(120,60,0,.4)", 1.4); line(c, [44 + i * 8, 20], [20 + i * 8, 64], "rgba(120,60,0,.4)", 1.4); } c.restore(); for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(32 + i * 5, 14 - Math.abs(i) * 1.5, 3.6, 11, i * .35, 0, 7); c.fillStyle = hsl(122, 58, 36 + Math.abs(i) * 3); c.fill(); } },
    shade(c) { const apex = [32, 8]; for (let i = 0; i < 8; i++) { const a0 = i * Math.PI / 8, a1 = (i + 1) * Math.PI / 8; flat(c, [apex, [32 - Math.cos(a0) * 26, 40 + Math.sin(a0) * 8], [32 - Math.cos(a1) * 26, 40 + Math.sin(a1) * 8]], i % 2 ? "#fff8ec" : hsl(8, 80, 54)); } line(c, [32, 40], [32, 58], hsl(30, 30, 40), 3); },
    swim(c) { c.beginPath(); c.arc(32, 30, 17, 0, 7); c.lineWidth = 10; c.strokeStyle = hsl(8, 82, 54); c.stroke(); for (const a of [0.2, 2.3, 4.4]) { c.beginPath(); c.arc(32, 30, 17, a, a + 1); c.strokeStyle = "#fff"; c.stroke(); } for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(6, 54 + i * 6); for (let k = 0; k < 4; k++) c.quadraticCurveTo(12 + k * 14, 48 + i * 6, 20 + k * 14, 54 + i * 6); c.strokeStyle = hsl(196, 85, 58); c.lineWidth = 3; c.stroke(); } },
    rest(c) { c.beginPath(); c.arc(30, 32, 20, 0, 7); c.fillStyle = hsl(48, 95, 64); c.fill(); c.beginPath(); c.arc(38, 28, 17, 0, 7); c.globalCompositeOperation = "destination-out"; c.fill(); c.globalCompositeOperation = "source-over"; star5(c, 46, 16, 7, hsl(52, 98, 70)); star5(c, 52, 40, 4, hsl(52, 98, 70)); },
    flowers(c) { for (let i = 0; i < 6; i++) { const a = i * 1.0472; c.beginPath(); c.ellipse(32 + Math.cos(a) * 12, 30 + Math.sin(a) * 12, 9, 6, a, 0, 7); c.fillStyle = i % 2 ? "#fff" : hsl(330, 85, 80); c.fill(); } disc(c, [32, 30], 7, hsl(46, 98, 58)); line(c, [32, 40], [32, 60], hsl(115, 55, 34), 3); ell(c, 40, 52, 8, 3.4, hsl(115, 55, 38), -.5); },
    tourist(c) { disc(c, [32, 20], 12, hsl(28, 55, 72)); c.beginPath(); c.arc(32, 19, 13, Math.PI, 0); c.fillStyle = hsl(20, 50, 22); c.fill(); rrect(c, 12, 36, 40, 24, 12); c.fillStyle = hsl(200, 75, 52); c.fill(); },
    smile(c) { disc(c, [32, 32], 24, hsl(48, 98, 58)); disc(c, [24, 26], 3.4, "#3a2210"); disc(c, [40, 26], 3.4, "#3a2210"); c.beginPath(); c.arc(32, 34, 13, .2, Math.PI - .2); c.strokeStyle = "#3a2210"; c.lineWidth = 3.6; c.stroke(); },
    angry(c) { disc(c, [32, 32], 24, hsl(8, 82, 56)); disc(c, [24, 28], 3.2, "#2a1008"); disc(c, [40, 28], 3.2, "#2a1008"); line(c, [17, 20], [28, 25], "#2a1008", 3.2); line(c, [47, 20], [36, 25], "#2a1008", 3.2); c.beginPath(); c.arc(32, 47, 11, Math.PI + .3, -.3); c.strokeStyle = "#2a1008"; c.lineWidth = 3.4; c.stroke(); },
    shop(c) { rrect(c, 12, 28, 40, 28, 3); c.fillStyle = hsl(30, 50, 56); c.fill(); for (let i = 0; i < 6; i++) flat(c, [[8 + i * 8, 14], [16 + i * 8, 14], [16 + i * 8, 28], [8 + i * 8, 28]], i % 2 ? "#fff8ec" : hsl(8, 80, 54)); rrect(c, 20, 36, 24, 20, 2); c.fillStyle = hsl(28, 40, 30); c.fill(); sphere(c, [28, 33], 4, 30, 95, 55); sphere(c, [36, 33], 4, 4, 80, 52); },
    bag(c) { rrect(c, 14, 18, 36, 40, 12); c.fillStyle = hsl(150, 55, 42); c.fill(); rrect(c, 20, 38, 24, 14, 5); c.fillStyle = hsl(150, 55, 30); c.fill(); c.beginPath(); c.arc(32, 18, 10, Math.PI, 0); c.lineWidth = 4; c.strokeStyle = hsl(30, 40, 30); c.stroke(); line(c, [32, 40], [32, 46], hsl(48, 90, 60), 3); },
    scroll(c) { rrect(c, 14, 10, 36, 44, 4); c.fillStyle = hsl(44, 70, 84); c.fill(); for (let i = 0; i < 4; i++) line(c, [20, 22 + i * 8], [44, 22 + i * 8], hsl(30, 40, 40), 2); ell(c, 32, 10, 20, 5, hsl(30, 55, 40)); ell(c, 32, 54, 20, 5, hsl(30, 55, 40)); },
    map(c) { poly(c, [[8, 16], [24, 10], [40, 16], [56, 10], [56, 50], [40, 56], [24, 50], [8, 56]]); c.fillStyle = hsl(44, 72, 82); c.fill(); line(c, [24, 10], [24, 50], hsl(30, 40, 60), 1.4); line(c, [40, 16], [40, 56], hsl(30, 40, 60), 1.4); ell(c, 30, 34, 8, 6, hsl(110, 50, 55)); line(c, [42, 26], [52, 40], hsl(0, 80, 50), 3.4); line(c, [52, 26], [42, 40], hsl(0, 80, 50), 3.4); },
    gift(c) { rrect(c, 12, 26, 40, 30, 3); c.fillStyle = hsl(350, 75, 54); c.fill(); rrect(c, 8, 18, 48, 12, 3); c.fillStyle = hsl(350, 75, 62); c.fill(); rrect(c, 28, 18, 8, 38, 1); c.fillStyle = hsl(48, 95, 60); c.fill(); ell(c, 24, 14, 9, 5, hsl(48, 95, 60), -.4); ell(c, 40, 14, 9, 5, hsl(48, 95, 60), .4); },
    chest(c) { rrect(c, 8, 30, 48, 26, 3); c.fillStyle = hsl(28, 55, 36); c.fill(); c.beginPath(); c.ellipse(32, 30, 24, 14, 0, Math.PI, 0); c.fillStyle = hsl(28, 55, 46); c.fill(); rrect(c, 8, 38, 48, 5, 0); c.fillStyle = hsl(46, 90, 56); c.fill(); rrect(c, 28, 24, 8, 22, 2); c.fillStyle = hsl(46, 90, 56); c.fill(); disc(c, [32, 40], 3.4, hsl(50, 100, 76)); },
    star(c) { star5(c, 32, 33, 26, hsl(46, 98, 58)); star5(c, 32, 33, 14, hsl(52, 98, 72)); },
    shell(c) { c.beginPath(); c.arc(32, 32, 24, 0, 7); const g = c.createRadialGradient(24, 22, 3, 32, 32, 26); g.addColorStop(0, "#fff"); g.addColorStop(.6, "#d9dfe6"); g.addColorStop(1, "#8f9bab"); c.fillStyle = g; c.fill(); c.beginPath(); c.arc(32, 32, 12, 0, 7); c.strokeStyle = "rgba(90,100,120,.5)"; c.lineWidth = 3; c.stroke(); },
    gold(c) { c.beginPath(); c.arc(32, 32, 24, 0, 7); const g = c.createRadialGradient(24, 22, 3, 32, 32, 26); g.addColorStop(0, "#fff7c2"); g.addColorStop(.6, "#ffd23a"); g.addColorStop(1, "#c98a00"); c.fillStyle = g; c.fill(); c.beginPath(); c.arc(32, 32, 12, 0, 7); c.strokeStyle = "rgba(150,90,0,.5)"; c.lineWidth = 3; c.stroke(); },
    eat(c) { ell(c, 32, 40, 24, 12, "#e9edf2"); ell(c, 32, 38, 18, 8, "#fff"); line(c, [8, 14], [8, 34], "#888", 3); line(c, [56, 14], [56, 34], "#888", 3); ell(c, 32, 36, 9, 5, hsl(30, 80, 56)); sphere(c, [28, 34], 3.4, 100, 60, 42); },
    relax(c) { for (let i = 0; i < 5; i++) { const a = (i - 2) * .42; c.save(); c.translate(32, 50); c.rotate(a); c.beginPath(); c.ellipse(0, -18, 7, 20, 0, 0, 7); c.fillStyle = i % 2 ? hsl(330, 75, 78) : hsl(330, 80, 70); c.fill(); c.restore(); } ell(c, 32, 54, 20, 5, hsl(110, 50, 40)); },
    trophy(c) { poly(c, [[16, 10], [48, 10], [44, 34], [20, 34]]); c.fillStyle = hsl(46, 96, 54); c.fill(); c.beginPath(); c.arc(14, 18, 7, 1.4, 4.6); c.lineWidth = 3.4; c.strokeStyle = hsl(46, 90, 46); c.stroke(); c.beginPath(); c.arc(50, 18, 7, 4.8, 1.8); c.stroke(); rrect(c, 28, 34, 8, 12, 1); c.fillStyle = hsl(46, 90, 46); c.fill(); rrect(c, 18, 46, 28, 8, 2); c.fillStyle = hsl(30, 55, 38); c.fill(); star5(c, 32, 22, 6, "#fff6b0"); },
    book(c) { rrect(c, 10, 12, 44, 40, 3); c.fillStyle = hsl(210, 60, 42); c.fill(); rrect(c, 14, 16, 36, 32, 2); c.fillStyle = hsl(44, 70, 88); c.fill(); line(c, [32, 16], [32, 48], hsl(30, 40, 50), 1.6); for (let i = 0; i < 4; i++) { line(c, [18, 24 + i * 6], [29, 24 + i * 6], hsl(30, 30, 50), 1.4); line(c, [35, 24 + i * 6], [46, 24 + i * 6], hsl(30, 30, 50), 1.4); } },
    flask(c) { poly(c, [[26, 8], [38, 8], [38, 26], [54, 54], [10, 54], [26, 26]]); c.fillStyle = "rgba(210,240,255,.9)"; c.fill(); poly(c, [[20, 40], [44, 40], [54, 54], [10, 54]]); c.fillStyle = hsl(150, 70, 50); c.fill(); disc(c, [28, 46], 3, "#fff"); disc(c, [38, 36], 2.4, "#fff"); },
    crown(c) { poly(c, [[10, 46], [10, 20], [22, 32], [32, 14], [42, 32], [54, 20], [54, 46]]); c.fillStyle = hsl(46, 96, 54); c.fill(); rrect(c, 10, 46, 44, 8, 2); c.fillStyle = hsl(46, 90, 44); c.fill(); for (const p of [[10, 20], [32, 14], [54, 20]]) disc(c, p, 4, hsl(350, 80, 52)); },
    heart(c) { c.beginPath(); c.moveTo(32, 54); c.bezierCurveTo(4, 34, 12, 8, 32, 22); c.bezierCurveTo(52, 8, 60, 34, 32, 54); c.fillStyle = hsl(350, 80, 56); c.fill(); },
    lock(c) { rrect(c, 14, 28, 36, 28, 5); c.fillStyle = hsl(46, 70, 50); c.fill(); c.beginPath(); c.arc(32, 28, 10, Math.PI, 0); c.lineWidth = 5; c.strokeStyle = "#8a8a94"; c.stroke(); disc(c, [32, 41], 4, "#3a2a10"); },
    up(c) { disc(c, [32, 32], 26, hsl(130, 60, 42)); flat(c, [[32, 12], [50, 34], [39, 34], [39, 52], [25, 52], [25, 34], [14, 34]], "#fff"); },
    hammer(c) { line(c, [14, 50], [40, 24], hsl(30, 45, 40), 7); rrect(c, 30, 8, 26, 16, 3); c.fillStyle = hsl(210, 10, 62); c.fill(); rrect(c, 30, 8, 26, 6, 3); c.fillStyle = hsl(210, 10, 80); c.fill(); },
    camera(c) {
      rrect(c, 22, 10, 20, 12, 3); c.fillStyle = hsl(210, 14, 62); c.fill();
      rrect(c, 6, 17, 52, 38, 9); let g = c.createLinearGradient(0, 17, 0, 55); g.addColorStop(0, hsl(205, 20, 94)); g.addColorStop(1, hsl(210, 16, 70)); c.fillStyle = g; c.fill();
      rrect(c, 6, 17, 52, 13, 7); c.fillStyle = hsl(8, 80, 56); c.fill(); rrect(c, 6, 26, 52, 5, 0); c.fillStyle = hsl(8, 80, 56); c.fill();
      disc(c, [32, 38], 15, hsl(215, 28, 26)); disc(c, [32, 38], 11.5, hsl(198, 82, 52)); disc(c, [32, 38], 6, hsl(220, 70, 24)); disc(c, [27.5, 33.5], 3.2, "rgba(255,255,255,.9)");
      disc(c, [50, 24], 3, hsl(48, 98, 62));
    },
    soundon(c) {
      poly(c, [[6, 24], [19, 24], [35, 10], [35, 54], [19, 40], [6, 40]]); let g = c.createLinearGradient(6, 0, 35, 0); g.addColorStop(0, hsl(44, 90, 74)); g.addColorStop(1, hsl(38, 88, 56)); c.fillStyle = g; c.fill();
      c.lineCap = "round"; for (const r of [10, 19]) { c.beginPath(); c.arc(35, 32, r, -.9, .9); c.strokeStyle = hsl(188, 85, 52); c.lineWidth = 5.5; c.stroke(); }
    },
    soundoff(c) {
      poly(c, [[6, 24], [19, 24], [35, 10], [35, 54], [19, 40], [6, 40]]); c.fillStyle = hsl(28, 10, 70); c.fill();
      c.lineCap = "round"; line(c, [43, 23], [58, 41], hsl(4, 86, 54), 6.5); line(c, [58, 23], [43, 41], hsl(4, 86, 54), 6.5);
    },
    zoomin(c) {
      line(c, [41, 41], [56, 56], hsl(26, 55, 36), 10); disc(c, [27, 27], 20, hsl(28, 62, 46)); disc(c, [27, 27], 15, hsl(196, 72, 84)); disc(c, [20, 19], 4.5, "rgba(255,255,255,.85)");
      line(c, [18, 27], [36, 27], hsl(6, 82, 52), 5); line(c, [27, 18], [27, 36], hsl(6, 82, 52), 5);
    },
    zoomout(c) {
      line(c, [41, 41], [56, 56], hsl(26, 55, 36), 10); disc(c, [27, 27], 20, hsl(28, 62, 46)); disc(c, [27, 27], 15, hsl(196, 72, 84)); disc(c, [20, 19], 4.5, "rgba(255,255,255,.85)");
      line(c, [18, 27], [36, 27], hsl(6, 82, 52), 5);
    },
    rotate(c) {
      c.lineCap = "round"; c.beginPath(); c.arc(32, 33, 17, -.5, 4.3); c.strokeStyle = hsl(186, 78, 50); c.lineWidth = 9; c.stroke();
      const a = 4.3, ex = 32 + 17 * Math.cos(a), ey = 33 + 17 * Math.sin(a), tx = -Math.sin(a), ty = Math.cos(a), px = Math.cos(a), py = Math.sin(a);
      poly(c, [[ex + tx * 13, ey + ty * 13], [ex + px * 11, ey + py * 11], [ex - px * 11, ey - py * 11]]); c.fillStyle = hsl(186, 78, 50); c.fill();
      c.lineJoin = "round"; c.strokeStyle = hsl(186, 78, 50); c.lineWidth = 3; c.stroke();
    },
    compass(c) {
      disc(c, [32, 32], 26, hsl(40, 60, 62)); disc(c, [32, 32], 21, hsl(42, 38, 94)); disc(c, [32, 32], 17, hsl(196, 55, 76));
      poly(c, [[32, 11], [38.5, 32], [25.5, 32]]); c.fillStyle = hsl(4, 82, 54); c.fill(); poly(c, [[32, 53], [38.5, 32], [25.5, 32]]); c.fillStyle = hsl(0, 0, 97); c.fill();
      disc(c, [32, 32], 3.6, hsl(46, 92, 54));
    },
    gear(c) {
      for (let i = 0; i < 8; i++) { c.save(); c.translate(32, 32); c.rotate(i * Math.PI / 4); rrect(c, -6, -27, 12, 14, 2.5); c.fillStyle = hsl(30, 12, 66); c.fill(); c.restore(); }
      disc(c, [32, 32], 20, hsl(30, 12, 72)); disc(c, [32, 32], 15, hsl(30, 12, 82));
      c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(32, 32, 7.5, 0, 7); c.fill(); c.restore();
    },
    lvl(c) {
      disc(c, [32, 32], 29, hsl(40, 96, 52)); disc(c, [32, 32], 25, hsl(34, 92, 38));
      c.beginPath(); c.arc(32, 32, 22, 0, 7); const g = c.createRadialGradient(24, 21, 2, 32, 32, 24); g.addColorStop(0, hsl(200, 95, 70)); g.addColorStop(.6, hsl(210, 88, 50)); g.addColorStop(1, hsl(222, 80, 34)); c.fillStyle = g; c.fill();
      c.beginPath(); c.ellipse(26, 18, 10, 5, -.5, 0, 7); c.fillStyle = "rgba(255,255,255,.4)"; c.fill();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; disc(c, [32 + Math.cos(a) * 27, 32 + Math.sin(a) * 27], 1.6, hsl(50, 100, 82)); }
    },
    sparkle(c) { star5(c, 32, 33, 26, hsl(190, 90, 66)); star5(c, 32, 33, 13, "#fff"); },
    swap(c) { line(c, [10, 22], [48, 22], hsl(186, 78, 50), 8); poly(c, [[46, 10], [60, 22], [46, 34]]); c.fillStyle = hsl(186, 78, 50); c.fill(); line(c, [54, 42], [16, 42], hsl(20, 85, 58), 8); poly(c, [[18, 30], [4, 42], [18, 54]]); c.fillStyle = hsl(20, 85, 58); c.fill(); },
    coin(c) { c.beginPath(); c.arc(32, 32, 24, 0, 7); c.fillStyle = hsl(46, 96, 56); c.fill(); },
    bulb(c) {
      c.beginPath(); c.arc(32, 26, 18, 0, 7); const g = c.createRadialGradient(26, 19, 3, 32, 26, 20); g.addColorStop(0, hsl(54, 100, 86)); g.addColorStop(1, hsl(44, 96, 56)); c.fillStyle = g; c.fill();
      poly(c, [[22, 38], [42, 38], [38, 48], [26, 48]]); c.fillStyle = hsl(46, 90, 60); c.fill();
      rrect(c, 24, 47, 16, 6, 2.5); c.fillStyle = hsl(210, 10, 60); c.fill(); rrect(c, 27, 52, 10, 5, 2.5); c.fillStyle = hsl(210, 10, 44); c.fill();
      c.beginPath(); c.arc(32, 28, 7, Math.PI * 1.1, Math.PI * 1.9, true); c.strokeStyle = hsl(30, 70, 50); c.lineWidth = 2; c.stroke();
      disc(c, [25, 19], 3.2, "rgba(255,255,255,.8)"); c.lineCap = "round"; for (const a of [-2.5, -1.57, -.64]) line(c, [32 + Math.cos(a) * 24, 26 + Math.sin(a) * 24], [32 + Math.cos(a) * 29, 26 + Math.sin(a) * 29], hsl(44, 96, 56), 3);
    },
    sun(c) { c.lineCap = "round"; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(c, [32 + Math.cos(a) * 19, 32 + Math.sin(a) * 19], [32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28], hsl(40, 96, 56), 5); } disc(c, [32, 32], 15, hsl(46, 98, 60)); disc(c, [27, 27], 5, "rgba(255,255,255,.6)"); },
    moon(c) { c.beginPath(); c.arc(30, 32, 22, 0, 7); c.fillStyle = hsl(48, 80, 78); c.fill(); c.save(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(42, 25, 19, 0, 7); c.fill(); c.restore(); disc(c, [22, 38], 3.4, hsl(44, 40, 66)); disc(c, [27, 26], 2.2, hsl(44, 40, 66)); },
    dusk(c) { c.beginPath(); c.arc(32, 44, 20, Math.PI, 0); c.fillStyle = hsl(24, 96, 58); c.fill(); rrect(c, 6, 44, 52, 7, 3.5); c.fillStyle = hsl(200, 70, 48); c.fill(); for (let i = 0; i < 5; i++) { const a = Math.PI + (i + .5) * Math.PI / 5; line(c, [32 + Math.cos(a) * 25, 44 + Math.sin(a) * 25], [32 + Math.cos(a) * 31, 44 + Math.sin(a) * 31], hsl(36, 96, 58), 4); } },
    boat(c) { poly(c, [[6, 36], [58, 36], [48, 52], [16, 52]]); c.fillStyle = hsl(210, 70, 40); c.fill(); rrect(c, 22, 20, 22, 16, 3); c.fillStyle = hsl(0, 0, 96); c.fill(); rrect(c, 26, 24, 5, 6, 1); c.fillStyle = hsl(200, 80, 60); c.fill(); rrect(c, 35, 24, 5, 6, 1); c.fillStyle = hsl(200, 80, 60); c.fill(); rrect(c, 28, 8, 9, 12, 2); c.fillStyle = hsl(44, 92, 56); c.fill(); rrect(c, 6, 36, 52, 5, 2); c.fillStyle = hsl(6, 78, 54); c.fill(); },
    bridge(c) { c.lineCap = "round"; line(c, [4, 30], [60, 30], hsl(28, 50, 38), 5); line(c, [4, 44], [60, 44], hsl(28, 50, 38), 5); poly(c, [[2, 36], [62, 36], [62, 46], [2, 46]]); c.fillStyle = hsl(34, 58, 58); c.fill(); for (let i = 0; i < 6; i++) line(c, [8 + i * 10, 36], [8 + i * 10, 46], hsl(28, 45, 36), 1.6); for (let i = 0; i < 4; i++) line(c, [10 + i * 15, 30], [10 + i * 15, 46], hsl(28, 50, 38), 3.4); },
    helic(c) { c.lineCap = "round"; line(c, [8, 14], [56, 14], hsl(210, 10, 40), 4); line(c, [32, 14], [32, 22], hsl(210, 10, 40), 3.4); ell(c, 30, 34, 18, 12, hsl(6, 80, 52)); line(c, [46, 32], [60, 26], hsl(6, 70, 40), 5); ell(c, 38, 31, 7, 6, hsl(200, 80, 82)); line(c, [18, 50], [44, 50], hsl(210, 10, 40), 3.6); line(c, [24, 44], [24, 50], hsl(210, 10, 40), 3); line(c, [38, 44], [38, 50], hsl(210, 10, 40), 3); },
    leaf(c) { c.beginPath(); c.moveTo(10, 50); c.bezierCurveTo(8, 20, 30, 8, 54, 10); c.bezierCurveTo(56, 34, 40, 54, 10, 50); c.closePath(); c.fillStyle = hsl(112, 56, 46); c.fill(); line(c, [12, 48], [44, 20], hsl(96, 60, 70), 3); line(c, [26, 36], [26, 24], hsl(96, 60, 70), 2.2); line(c, [34, 29], [46, 31], hsl(96, 60, 70), 2.2); },
    mapicon(c) { disc(c, [32, 32], 4, "#fff"); }
  };
  const icons = {}, urls = {};
  function icon(name) { if (icons[name]) return icons[name]; if (PIX && PIX.icon) { const h = PIX.icon(name); if (h) return icons[name] = h; } const cv = mk(64, 64), c = cv.getContext("2d"); (ICONS[name] || ICONS.star)(c); return icons[name] = PIX ? pixelate(cv, { x0: 0, y0: 0 }, 20, 20, {}).cv : outline(cv, 2.2); }
  function iconURL(name) { return urls[name] || (urls[name] = icon(name).toDataURL()); }

  /* ---------- baú e partículas ---------- */
  function chestSprite() {
    return bcache.chest || (bcache.chest = bake(c => {
      fillQuad(c, [[-13, -2], [13, -2], [13, 11], [-13, 11]], hsl(28, 56, 42), hsl(28, 56, 28));
      c.beginPath(); c.moveTo(-13, -2); c.quadraticCurveTo(-13, -12, 0, -12); c.quadraticCurveTo(13, -12, 13, -2); c.closePath(); fillQuad(c, [[-13, -12], [13, -12], [13, -2], [-13, -2]], hsl(28, 56, 52), hsl(28, 56, 38));
      c.fillStyle = hsl(28, 56, 48); c.fill(); c.strokeStyle = "rgba(40,20,5,.45)"; c.lineWidth = .8; c.stroke();
      flat(c, [[-13, 3], [13, 3], [13, 6.2], [-13, 6.2]], hsl(46, 90, 56), "rgba(40,20,5,.35)");
      flat(c, [[-2.6, -12], [2.6, -12], [2.6, 11], [-2.6, 11]], hsl(46, 90, 60), "rgba(40,20,5,.35)");
      sphere(c, [0, 4.6], 2.6, 50, 100, 68); line(c, [-9, -7], [-4, -9], "rgba(255,255,255,.5)", 1.2);
    }, { x0: -24, x1: 24, y0: -28, y1: 20 }, { r: 1.2 }));
  }
  function drawChest(c, x, y, time) {
    const s = chestSprite(), pul = .3 + .12 * Math.sin(time / 280 + x), g = c.createRadialGradient(x, y, 2, x, y, 26);
    g.addColorStop(0, `rgba(255,236,120,${pul + .15})`); g.addColorStop(1, "rgba(255,236,120,0)"); c.fillStyle = g; c.fillRect(x - 28, y - 28, 56, 56);
    if (FXP) { const ch = FXP.chest(), k = Math.max(0, Math.sin(time / 330 + x * .3)) ** 4; c.drawImage(ch.cv, Math.round(x + ch.x), Math.round(y + ch.y)); if (k > .2) { const sp = FXP.spark(k > .6 ? 4 : 2); c.drawImage(sp.cv, Math.round(x + 10 + sp.x), Math.round(y - 12 + sp.y)); } return; }
    c.drawImage(s.cv, x + s.x, y + s.y, s.w, s.h);
    const k = Math.max(0, Math.sin(time / 330 + x * .3)) ** 4; if (k > .05) { c.globalAlpha = k; star4(c, x + 10, y - 12, 4.4, "#fff"); c.globalAlpha = 1; }
  }
  const fx = {
    list: [],
    burst(x, y, kind, n = 12) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, sp = kind === "dust" ? 10 + Math.random() * 30 : 30 + Math.random() * 70;
        this.list.push({ x, y, vx: Math.cos(a) * sp, vy: kind === "dust" ? Math.sin(a) * sp * .35 - 8 : Math.sin(a) * sp - 40, age: 0, max: kind === "dust" ? .7 + Math.random() * .4 : .8 + Math.random() * .7, kind, size: kind === "dust" ? 4 + Math.random() * 5 : 2.5 + Math.random() * 3, hue: kind === "star" ? Math.random() * 360 : 48 });
      }
    },
    step(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i]; p.age += dt; if (p.age >= p.max) { this.list.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind !== "dust") p.vy += 140 * dt; else { p.vx *= .96; p.vy *= .96; } } },
    draw(c) {
      for (const p of this.list) {
        const u = p.age / p.max;
        if (FXP) { const q = p.kind === "dust" ? FXP.dust(Math.round(p.size * (1 + u * 1.2))) : p.kind === "star" ? FXP.star(Math.round(p.size * (1 - u * .4)), p.hue) : FXP.spark(Math.round(p.size * (1 - u * .4)), true); c.globalAlpha = Math.ceil((p.kind === "dust" ? (1 - u) * .7 : 1 - u * u) * 4) / 4; c.drawImage(q.cv, Math.round(p.x + q.x), Math.round(p.y + q.y)); continue; }
        if (p.kind === "dust") { c.globalAlpha = (1 - u) * .55; c.beginPath(); c.arc(p.x, p.y, p.size * (1 + u * 1.2), 0, 7); c.fillStyle = "#e6d6b4"; c.fill(); }
        else { c.globalAlpha = 1 - u * u; (p.kind === "star" ? star5 : star4)(c, p.x, p.y, p.size * (1 - u * .4), p.kind === "star" ? hsl(p.hue, 95, 62) : hsl(48, 100, 66)); }
      }
      c.globalAlpha = 1;
    }
  };

  return { ROOFS, ROOFT, PS, S, ART, ARTLV, SIZE, FP, MAXLV, LOOKS, P, heightOf, heightB, EFP, KS, drawBuilding, buildingSprite, drawWater, drawGround, ambient, drawGulls, drawPerson, personSprite, icon, iconURL, ICONS, drawChest, fx, pop,
    warm() { Object.keys(ART).forEach(t => { for (let lv = 1; lv <= ARTLV[t]; lv++) { if (t === "palm") { spr(t, lv, "trunk"); spr(t, lv, "crown"); } else spr(t, lv); } }); chestSprite(); } };
})();
