"use strict";
/* ============================================================
   RESORT TROPICAL — sprites em pixel art (feitos com a skill Codixel, core em pixel.js)
   Gerados no navegador ao abrir o jogo: nada de arquivos de imagem.
   Precisa de pixel.js carregado antes (globalThis.P). Em Node: require("./pixelart.js").
   ============================================================ */
const PixelArt = (() => {
  const P = typeof module !== "undefined" ? require("./pixel.js") : globalThis.P;

  const BR = P.hueRamp(6, { hue: 30, sat: 0.42, light: [0.14, 0.62], shift: 35 });   // tronco
  const GR = P.hueRamp(7, { hue: 112, sat: 0.62, light: [0.1, 0.56] });              // folhas
  const NU = P.hueRamp(5, { hue: 24, sat: 0.5, light: [0.12, 0.46], shift: 30 });   // cocos
  const rampOf = new Map(); [BR, GR, NU].forEach(r => r.forEach(c => rampOf.set(c, r)));
  const qb = (a, c, b, u) => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]];

  /* ---------- palmeira (base = (0,0), y para cima negativo) ---------- */
  const LV = [{ th: 56, N: 9, L: 31, nut: 3, tw: 4.4 }, { th: 66, N: 10, L: 35, nut: 4, tw: 5 }, { th: 78, N: 12, L: 40, nut: 6, tw: 5.7 }];
  const tipOf = lv => [6 + (lv - 1) * 1.5, -LV[lv - 1].th];
  const mk = () => { const b = new P.Buf(130, 154); b.ox = -62; b.oy = -118; return b; };

  function trunk(lv) {
    const b = mk(), k = LV[lv - 1], t = tipOf(lv), ctrl = [-1, -k.th * 0.55], rings = 8 + lv * 2, rows = new Map();
    for (let i = 0; i <= 600; i++) {
      const u = i / 600, p = qb([0, 0], ctrl, t, u), y = Math.round(p[1]);
      let w = k.tw * (1 - 0.45 * u); if (u < 0.07) w *= 1 + (0.07 - u) / 0.07 * 0.45;
      if (!rows.has(y)) rows.set(y, { cx: p[0], w, u });
    }
    for (const [y, { cx, w, u }] of rows) for (let x = Math.floor(cx - w); x <= Math.ceil(cx + w); x++) {
      const s = (x + 0.5 - cx) / w; if (Math.abs(s) > 1) continue;
      let i = P.band(0.62 - 0.5 * s - 0.25 * s * s, BR.length, x, y);     // cilindro com luz da esquerda
      const ph = (u * rings + 0.18 * (1 - s * s)) % 1;                    // anéis curvos
      if (ph < 1 / (k.th / rings) * 1.1 && u > 0.04) i = Math.max(0, i - 1);
      b.pset(x, y, BR[i]);
    }
    return b;
  }

  function crown(lv, wind) {
    const b = mk(), k = LV[lv - 1], t = tipOf(lv), r = P.rng(lv * 97), fr = [];
    for (let i = 0; i < k.N; i++) fr.push({ a: i * 2 * Math.PI / k.N + 0.25 + (r() - 0.5) * 0.25, L: k.L + (i % 3) * 4 + r() * 3 });
    fr.sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
    const frond = f => {
      const ca = Math.cos(f.a), sa = Math.sin(f.a), back = sa < -0.2, sw = wind * (0.6 + 0.4 * ca);
      const end = [t[0] + ca * f.L + sw, t[1] + sa * f.L * (sa > 0 ? 0.25 : 0.42) + 21 - 6 * Math.max(0, sa) + lv + Math.abs(sw) * 0.3];
      const ctl = [t[0] + ca * f.L * 0.5 + sw * 0.4, t[1] - 13 + sa * f.L * 0.2];
      const W = 1.5 + 1.9 * Math.abs(ca) + 1.2 * Math.max(0, sa);           // frondes de lado mostram mais largura
      const px = new Map(), put = (x, y, c) => px.set(Math.round(x) + "," + Math.round(y), c), rib = [];
      let s = 0, prev = t;
      for (let i = 0; i <= 240; i++) {
        const u = i / 240, p = qb(t, ctl, end, u), tx = p[0] - prev[0], ty = p[1] - prev[1], tl = Math.hypot(tx, ty) || 1; s += tl; prev = p;
        let nx = -ty / tl, ny = tx / tl; if (ny < 0 || (ny === 0 && nx * ca < 0)) { nx = -nx; ny = -ny; }
        const dl = Math.hypot(nx * 0.7, ny * 0.7 + 0.3), ux = nx * 0.7 / dl, uy = (ny * 0.7 + 0.3) / dl;  // folíolos: normal puxada para baixo
        const prof = Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.7, saw = (s / 3.1) % 1;
        const up = W * 0.45 * prof, dn = W * prof * (0.2 + 1.1 * saw);    // folíolos pendurados, pontas serrilhadas
        const v = 0.22 + 0.55 * Math.min(1, u * 1.6) - (back ? 0.28 : 0);
        for (let d = -up; d <= dn; d += 0.5) {
          const x = p[0] + d * ux, y = p[1] + d * uy, vv = v + (d < 0 ? 0.14 : -0.1 * (d / (W + 0.01)));
          put(x, y, GR[P.band(vv, GR.length, Math.round(x), Math.round(y))]);
        }
        if (u > 0.04 && u < 0.92) rib.push([Math.round(p[0]), Math.round(p[1])]);
      }
      for (const [x, y] of rib) put(x, y, back ? GR[3] : GR[5]);
      for (const [key, c] of px) {                                       // contorno próprio da fronde: separa uma da outra
        const [x, y] = key.split(",").map(Number), has = (dx, dy) => px.has((x + dx) + "," + (y + dy));
        let col = c;
        if (!has(0, 1) || !has(1, 0) || !has(-1, 0)) col = GR[back ? 0 : 1];
        else if (!has(0, -1)) col = GR[back ? 3 : 4];
        b.pset(x, y, col);
      }
    };
    fr.forEach(frond);
    const nuts = [[-3.5, 3.5], [3.5, 4.5], [0, 6.5], [-6.5, 5.5], [6.5, 7], [-1, 9]];
    for (let i = 0; i < k.nut; i++) {
      const cx = t[0] + nuts[i][0], cy = t[1] + nuts[i][1] + 2;
      for (let y = Math.floor(cy - 3); y <= cy + 3; y++) for (let x = Math.floor(cx - 3); x <= cx + 3; x++) {
        const dx = (x + 0.5 - cx) / 3, dy = (y + 0.5 - cy) / 3, q = dx * dx + dy * dy; if (q > 1) continue;
        b.pset(x, y, NU[P.band(0.55 - 0.45 * (dx + dy) / 1.4 - 0.2 * q, NU.length, x, y)]);
      }
    }
    return b;
  }

  // contorno com a cor mais escura da rampa do vizinho (nada de preto)
  function inkline(buf) {
    const W = buf.w + 2, H = buf.h + 2, o = new P.Buf(W, H); o.ox = buf.ox - 1; o.oy = buf.oy - 1;
    for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) o.px[(y + 1) * W + x + 1] = buf.px[y * buf.w + x];
    const src = o.px.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (src[y * W + x] >>> 24) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H) continue;
        const c = src[(y + dy) * W + x + dx]; if (!(c >>> 24)) continue;
        const r = rampOf.get(c); o.px[y * W + x] = r ? r[0] : c; break;
      }
    }
    return o;
  }

  // níveis 4 e 5: puxa todas as cores para o dourado (cada cor vira uma só: a paleta continua pequena)
  function goldify(buf, gold) {
    const k = 0.16 + 0.12 * gold, memo = new Map();
    for (let i = 0; i < buf.px.length; i++) {
      const c = buf.px[i]; if ((c >>> 24) !== 255) continue;
      if (!memo.has(c)) { const o = P.unpack(c), L = (0.3 * o[0] + 0.59 * o[1] + 0.11 * o[2]) / 255, g = [255, 196, 50].map(v => Math.min(255, v * Math.min(1.35, L / 0.72 + 0.05)));   // ouro com o mesmo brilho do pixel: sombra vira bronze, luz vira ouro
        memo.set(c, P.col(P.mix(o, g, k))); }
      buf.px[i] = memo.get(c);
    }
    return buf;
  }

  // sombra no chão em dois tons translúcidos, deslocada para a direita como a do resto do jogo
  function shadow(lv) {
    const b = new P.Buf(132, 156); b.ox = -63; b.oy = -119;
    const hg = LV[lv - 1].th + 24, cast = Math.min(30, hg * 0.2), cx = cast * 0.5 + 2, cy = cast * 0.2 + 1;
    const outer = (60 << 24) | (5 << 16) | (15 << 8) | 25, inner = (95 << 24) | (5 << 16) | (15 << 8) | 25;
    for (let y = -14; y <= 14; y++) for (let x = -32; x <= 32; x++) {
      const q = (x / 30) ** 2 + (y / 13) ** 2; if (q > 1) continue;
      b.pset(cx + x, cy + y, q < 0.45 ? inner : outer);
    }
    return b;
  }

  const toSprite = buf => {
    const cv = typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (cv) { cv.width = buf.w; cv.height = buf.h; P.blit(buf, cv.getContext("2d")); }
    return { cv, buf, x: buf.ox, y: buf.oy + 16, w: buf.w, h: buf.h };   // +16: base da palmeira fica no centro do tile
  };

  const WIND = 5, cache = {};
  // part: "trunk" | "crown"; sway: -1..1 (vento), escolhe um dos 5 quadros da copa
  function palm(lv, part, sway = 0) {
    const al = Math.min(lv, 3), gold = lv - al;
    const wi = part === "crown" ? Math.round((P.clamp(sway, -1, 1) + 1) / 2 * (WIND - 1)) : 0, key = lv + part + wi;
    if (cache[key]) return cache[key];
    let buf;
    if (part === "trunk") {
      const tr = inkline(P.smoothEdge(trunk(al))), sh = shadow(al);
      if (gold) goldify(tr, gold);
      for (let i = 0; i < tr.px.length; i++) if (tr.px[i] >>> 24) sh.px[i] = tr.px[i];
      buf = sh;
    } else {
      buf = inkline(P.smoothEdge(crown(al, (wi / (WIND - 1) * 2 - 1) * 1.5)));
      if (gold) goldify(buf, gold);
    }
    return cache[key] = toSprite(buf);
  }

  /* ============================================================
     Construções desenhadas à mão em pixel. Mundo: tile 64x32, iso(x, y, z) como o P() do jogo,
     origem = canto de cima do tile. Luz de cima à esquerda: face L (frente-esquerda) clara, face R escura.
     ============================================================ */
  let SC = 1;                                                    // escala de prédios que o jogo amplia (GROW): desenhados já no tamanho final
  const iso = (x, y, z = 0) => [(x - y) * 32 * SC, ((x + y) * 16 - z) * SC];
  const ramp = (n, hue, sat, light, shift = 45) => { const r = P.hueRamp(n, { hue, sat, light, shift }); r.forEach(c => rampOf.set(c, r)); return r; };
  const WOOD = ramp(6, 27, 0.45, [0.16, 0.62], 16), STRAW = ramp(6, 36, 0.7, [0.2, 0.64], 12), STONE = ramp(5, 35, 0.1, [0.3, 0.8], 20);
  const CLOTH = ramp(4, 40, 0.35, [0.62, 0.96], 15), RED = ramp(5, 2, 0.72, [0.24, 0.62], 25), TEAL = ramp(5, 188, 0.6, [0.25, 0.7], 25);
  const GLASS = ramp(4, 200, 0.6, [0.35, 0.85], 20), POLE = ramp(4, 30, 0.12, [0.45, 0.9], 15), SUN = ramp(4, 46, 0.9, [0.45, 0.8], 15);
  const FRUIT = [ramp(4, 30, 0.9, [0.3, 0.65]), ramp(4, 2, 0.75, [0.25, 0.6]), ramp(4, 95, 0.6, [0.22, 0.55]), ramp(4, 50, 0.9, [0.35, 0.7]), ramp(4, 330, 0.65, [0.3, 0.68])];
  const SKN = ramp(4, 24, 0.55, [0.4, 0.78], 15);

  /* materiais da skill: cada paleta tem um relevo que P.surface ilumina com a luz da cena */
  let TT = 0;                                                    // fase da animação (0..1), um laço por ciclo
  const FR = 16;                                                  // quadros por laço
  const wave = (k = 1, ph = 0) => Math.sin((TT * k + ph) * Math.PI * 2);
  const MAT = new Map();
  function heightFor(mat, k, seed) {                              // k: inclinação das tábuas/fileiras na tela (+0.5 face L, -0.5 face R)
    if (mat === "wood") return (x, y) => { const v = (y - k * x) / 4, id = Math.floor(v), f = v - id; return (f < 0.22 ? -0.55 : 0) + 0.3 * P.fbm(x * 0.09 + id * 5.3, v * 1.5, 2, seed) + 0.18 * P.hash(id, 3, seed); };
    if (mat === "stone") return P.rockHeight({ sx: 9, sy: 5, seed, crack: 0.16, warp: 2, sub: 0.2 });
    if (mat === "rock") return P.rockHeight({ sx: 18, sy: 10, seed });
    if (mat === "plaster") return (x, y) => 0.1 * P.fbm(x * 0.18, y * 0.18, 2, seed);
    return null;
  }
  const surfCache = new Map();
  function surf(b, pts, R, h, target, tag = "") {                 // pinta o polígono com o material iluminado, centrado no tom "target" (0..1)
    const key = tag + R[0] + ":" + target.toFixed(3) + ":" + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
    const hit = surfCache.get(key);                                // as faces não mudam entre quadros: calcula uma vez só
    if (hit) { for (let i = 0; i < hit.length; i += 3) b.pset(hit[i], hit[i + 1], hit[i + 2]); return; }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), rec = [], tap = { ox: b.ox, oy: b.oy, w: b.w, h: b.h, pset: (x, y, c) => { rec.push(x, y, P.col(c)); b.pset(x, y, c); } };
    P.surface(tap, { height: h, cols: R, relief: 3, dither: 0.1, gain: Math.max(0.2, target) / 0.5, mask: (x, y) => inPoly(pts, x + 0.5, y + 0.5),
      x0: Math.floor(Math.min(...xs)), x1: Math.ceil(Math.max(...xs)) + 1, y0: Math.floor(Math.min(...ys)), y1: Math.ceil(Math.max(...ys)) + 1 });
    surfCache.set(key, rec);
  }
  function inPoly(pts, x, y) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function fill(b, pts, fn) {                                    // varredura por linha: mesma regra de centro de pixel do inPoly
    let y0 = Infinity, y1 = -Infinity; for (const p of pts) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    const xs = [];
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const cy = y + 0.5; xs.length = 0;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], c = pts[j]; if ((a[1] > cy) !== (c[1] > cy)) xs.push(a[0] + (cy - a[1]) * (c[0] - a[0]) / (c[1] - a[1])); }
      xs.sort((a, c) => a - c);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x + 0.5 < xs[k + 1]; x++) { const c = fn(x, y); if (c != null) b.pset(x, y, c); }
    }
  }

  // degradê vertical em faixas (dither só na emenda), de v0 em cima a v1 embaixo
  const grad = (R, v0, v1, pts) => { const ys = pts.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return (x, y) => R[P.band(v0 + (v1 - v0) * P.clamp((y - y0) / Math.max(1, y1 - y0)), R.length, x, y)]; };
  const faceQ = (x, y, w, h, side, u0, u1, z0, z1) => side === "L"
    ? [iso(x + w * u0, y + h, z0), iso(x + w * u1, y + h, z0), iso(x + w * u1, y + h, z1), iso(x + w * u0, y + h, z1)]
    : [iso(x + w, y + h - h * u0, z0), iso(x + w, y + h - h * u1, z0), iso(x + w, y + h - h * u1, z1), iso(x + w, y + h - h * u0, z1)];
  function box(b, x, y, w, h, z0, z1, R, v = { L: [0.72, 0.55], R: [0.42, 0.28], T: 0.85 }) {
    const L = faceQ(x, y, w, h, "L", 0, 1, z0, z1), Rf = faceQ(x, y, w, h, "R", 0, 1, z0, z1);
    const T = [iso(x, y, z1), iso(x + w, y, z1), iso(x + w, y + h, z1), iso(x, y + h, z1)];
    // cor chapada por face (topo claro, esquerda média, direita escura) + arestas de luz de 1 px
    const n = R.length - 1, ix = a => Math.max(0, Math.min(n, Math.round(a * n))), iL = ix((v.L[0] + v.L[1]) / 2), iR = ix((v.R[0] + v.R[1]) / 2), iT = ix(v.T);
    const mat = MAT.get(R), sd = Math.round(x * 17 + y * 29 + z0 * 3);
    if (mat) { surf(b, L, R, heightFor(mat, 0.5, sd), iL / n, "L" + sd); surf(b, Rf, R, heightFor(mat, -0.5, sd + 1), iR / n, "R" + sd); surf(b, T, R, heightFor(mat, 0.5, sd + 2), iT / n, "T" + sd); }
    else { fill(b, L, () => R[iL]); fill(b, Rf, () => R[iR]); fill(b, T, () => R[iT]); }
    const hl = R[Math.min(n, iT + 1)], a = iso(x, y + h, z1), c = iso(x + w, y + h, z1), d = iso(x + w, y, z1), f0 = iso(x + w, y + h, z0);
    b.line(a[0], a[1], c[0], c[1], hl); b.line(c[0], c[1], d[0], d[1], hl);
    if (f0[1] - c[1] > 4) b.line(c[0], c[1] + 1, f0[0], f0[1] - 1, R[Math.min(n, iL + 1)]);
  }
  // linhas de tábua: uma cor fixa, um degrau mais escura que a face
  function planks() {}                                            // as tábuas agora vêm do material "wood" (P.surface)
  function post(b, p, z, R) { for (let k = 0; k < 2; k++) b.line(p[0] + k, p[1], p[0] + k, p[1] - z, R[k ? 1 : 3]); }
  function sphere(b, cx, cy, r, R) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / r, q = dx * dx + dy * dy; if (q > 1) continue;
      b.pset(x, y, R[P.band(q < 0.12 && dx < 0 && dy < 0 ? 1 : 0.62 - 0.42 * (dx + dy) / 1.4 - 0.25 * q, R.length, x, y)]);
    }
  }
  // telhado de 4 águas. kind "thatch": palha com fios e franja; "stripes": toldo listrado com aba
  function roof(b, x, y, w, h, zb, rh, o, R, kind, R2) {
    const e = [iso(x - o, y - o, zb), iso(x + w + o, y - o, zb), iso(x + w + o, y + h + o, zb), iso(x - o, y + h + o, zb)], T = iso(x + w / 2, y + h / 2, zb + rh);
    const stripe = (px, py) => Math.floor((Math.atan2(py - T[1], px - T[0]) + 7) / 0.32) % 2;
    const faces = [[e[0], e[1], 0.5], [e[0], e[3], 0.78], [e[2], e[1], 0.42], [e[3], e[2], 0.7]];
    for (const [p, q, v] of faces) {
      const tri = [p, q, T], fix = Math.round(v * (R.length - 1));
      if (kind === "stripes") { fill(b, tri, (px, py) => (stripe(px, py) ? R2 : R)[fix]); continue; }
      const ex = q[0] - p[0], ey = q[1] - p[1], el = Math.hypot(ex, ey), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, sx0 = T[0] - mx, sy0 = T[1] - my, sl = Math.hypot(sx0, sy0);
      const across = (px, py) => ((px - p[0]) * ex + (py - p[1]) * ey) / el, along = (px, py) => ((px - mx) * sx0 + (py - my) * sy0) / sl, sd = Math.round(x * 13 + rh);
      const h = kind === "thatch"
        ? (px, py) => { const a = along(px, py) / 3.2, f = a - Math.floor(a); return f * 0.7 + 0.45 * P.fbm(across(px, py) * 0.7, a * 0.4, 2, sd); }   // feixes em camadas + fios
        : (px, py) => { const a = along(px, py) / 6, row = Math.floor(a), c = (across(px, py) + (row & 1) * 4) / 8, fc = c - Math.floor(c); return (a - row < 0.25 ? -0.5 : (a - row) * 0.5) + Math.sin(fc * Math.PI) * 0.35; };  // fileiras de telha com juntas
      surf(b, tri, R, h, v, kind);
    }
    if (kind !== "stripes") { b.line(e[2][0], e[2][1], T[0], T[1], R[R.length - 1]); b.line(e[3][0], e[3][1], T[0], T[1], R[R.length - 2]); b.line(e[1][0], e[1][1], T[0], T[1], R[1]); }   // espigões: luz à esquerda, sombra à direita
    if (kind === "thatch") {
      const r = P.rng(Math.round(x * 31 + w * 7 + rh));
    }
    for (const [p, q] of [[e[3], e[2]], [e[2], e[1]]]) {                               // franja (palha) ou aba (toldo) na beirada da frente
      const n = Math.round(Math.abs(q[0] - p[0]));
      for (let i = 0; i <= n; i++) {
        const px = Math.round(p[0] + (q[0] - p[0]) * i / n), py = Math.round(p[1] + (q[1] - p[1]) * i / n);
        const drop = kind === "stripes" ? 2 + (((i + Math.round(TT * 12)) % 6) > 1 && ((i + Math.round(TT * 12)) % 6) < 5 ? 1 : 0) : kind === "tiles" ? 1 : 1 + ((i >> 1) & 1);
        for (let d = 1; d <= drop; d++) b.pset(px, py + d, kind === "stripes" ? (stripe(px, py - 3) ? R2 : R)[d === drop ? 1 : 2] : R[d === drop ? 0 : 1]);
      }
    }
  }
  // guarda-sol: cone visto de cima, cada pixel acha o gomo da frente pelo raio que sai do topo
  function parasol(b, cx, base, rx, hgt, R) {
    const cy = base - hgt, ry = rx * 0.3, ax = cx, ay = cy - rx * 0.56, N = 16;
    post(b, [cx, base], hgt, POLE);
    for (let y = Math.floor(ay); y <= cy + ry + 3; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const dx = x + 0.5 - ax, dy = y + 0.5 - ay, A = (dx / rx) ** 2 + (dy / ry) ** 2, Bq = 2 * (dy * (ay - cy) / (ry * ry)), C = ((ay - cy) / ry) ** 2 - 1;
      const disc = Bq * Bq - 4 * A * C; if (disc < 0 || !A) continue;
      const s = (-Bq + Math.sqrt(disc)) / (2 * A), rxp = (ax + dx * s - cx) / rx, ryp = (ay + dy * s - cy) / ry, a = Math.atan2(ryp, rxp);
      const seg = Math.floor(((a + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI / N)), ph = (((a + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI / N)) % 1;
      const scal = a > 0 ? 0.07 * Math.sin(ph * Math.PI) : 0;                               // barra recortada na frente
      if (s < 1 / (1 + scal)) continue;
      const v = 0.6 - 0.28 * rxp + (a < 0 ? -0.12 : 0) + 0.15 / s;
      b.pset(x, y, (seg % 2 ? R : CLOTH)[P.band(v, 4, x, y)]);
    }
    sphere(b, ax, ay, 1.6, SUN);
  }
  function fruitPile(b, x, y, pts, z) { pts.forEach((q, i) => { const p = iso(x + q[0], y + q[1], z); sphere(b, p[0], p[1], 3, FRUIT[i % FRUIT.length]); }); }

  /* ---------- peças de detalhe ---------- */
  const PLASTER = ramp(5, 38, 0.3, [0.55, 0.93], 20), BRICK = ramp(5, 12, 0.5, [0.22, 0.58], 25), TERRA = ramp(6, 14, 0.6, [0.22, 0.62], 25);
  const RED2 = ramp(5, 350, 0.68, [0.2, 0.55], 25), LIT = ramp(4, 40, 0.95, [0.5, 0.82], 15), PINK = ramp(4, 330, 0.7, [0.35, 0.72], 20);
  const FL = (x, y, w, h) => ({ x, y, w, h });
  const fq = (X, side, u0, u1, z0, z1) => faceQ(X.x, X.y, X.w, X.h, side, u0, u1, z0, z1);
  function win(b, X, side, u0, u1, z0, z1, lit) {
    fill(b, fq(X, side, u0 - 0.03, u1 + 0.03, z0 - 1, z1 + 1), () => WOOD[0]);
    const g = fq(X, side, u0, u1, z0, z1); fill(b, g, grad(lit ? LIT : GLASS, 0.9, 0.3, g));
    const m = fq(X, side, (u0 + u1) / 2, (u0 + u1) / 2, z0, z1); b.line(m[0][0], m[0][1], m[3][0], m[3][1], WOOD[0]);
    const h = fq(X, side, u0, u0, z0 + (z1 - z0) * 0.6, z1 - 1); b.pset(h[0][0] + (side === "L" ? 1 : -1), h[0][1], (lit ? LIT : GLASS)[3]);   // brilho no vidro
  }
  function door(b, X, side, u0, u1, z0, z1, R = WOOD) {
    fill(b, fq(X, side, u0 - 0.03, u1 + 0.03, z0, z1 + 1), () => R[0]);
    const d = fq(X, side, u0, u1, z0, z1); fill(b, d, grad(R, 0.45, 0.2, d));
    const k = fq(X, side, u1 - 0.06, u1 - 0.06, (z0 + z1) / 2, (z0 + z1) / 2); b.pset(k[0][0], k[0][1], SUN[2]);
  }
  function shutters(b, X, side, u0, u1, z0, z1, R) {
    for (const [a, c] of [[u0 - 0.1, u0 - 0.03], [u1 + 0.03, u1 + 0.1]]) { const q = fq(X, side, a, c, z0, z1); fill(b, q, grad(R, 0.65, 0.4, q)); }
  }
  function beams(b, X, side, z0, z1, n) {
    for (let i = 0; i <= n; i++) { const q = fq(X, side, i / n, i / n, z0, z1); b.line(q[0][0], q[0][1], q[3][0], q[3][1], WOOD[1]); }
    for (const z of [z0 + 1, z1 - 1]) { const q = fq(X, side, 0, 1, z, z); b.line(q[0][0], q[0][1], q[1][0], q[1][1], WOOD[1]); }
  }
  function stones(b, X, side, z0, z1, seed) {
    const r = P.rng(seed), mid = (z0 + z1) / 2, q = fq(X, side, 0, 1, mid, mid); b.line(q[0][0], q[0][1], q[1][0], q[1][1], STONE[1]);
    for (let i = 0; i < 9; i++) { const u = (i + 0.3 + r() * 0.4) / 9, lo = i % 2 ? z0 : mid, j = fq(X, side, u, u, lo, lo + (mid - z0)); b.line(j[0][0], j[0][1], j[3][0], j[3][1], STONE[1]); }
  }
  // cilindro em pé: luz da esquerda, tampa mais clara
  function cyl(b, p, r, h, R) {
    for (let x = Math.floor(p[0] - r); x <= p[0] + r; x++) {
      const s = (x + 0.5 - p[0]) / r; if (Math.abs(s) > 1) continue;
      const e = Math.sqrt(1 - s * s) * r * 0.5, c = R[P.band(0.62 - 0.45 * s, R.length, x, 0)];
      for (let y = Math.round(p[1] - h - e); y <= Math.round(p[1] + e); y++) b.pset(x, y, c);
    }
    for (let y = Math.floor(p[1] - h - r * 0.5); y <= p[1] - h + r * 0.5; y++) for (let x = Math.floor(p[0] - r); x <= p[0] + r; x++) {
      const dx = (x + 0.5 - p[0]) / r, dy = (y + 0.5 - (p[1] - h)) / (r * 0.5); if (dx * dx + dy * dy <= 1) b.pset(x, y, R[R.length - 1]);
    }
  }
  function lounger(b, p, R, k = 1.7) {                                                   // espreguiçadeira na escala do turista (~1,9 m): pés, assento de ripas, encosto inclinado
    const q = (dx, dy) => [p[0] + dx * k, p[1] + dy * k];
    for (const [dx, dy] of [[-9, 1], [1, 3], [-1, -3], [9, -1]]) { const a = q(dx, dy); b.line(a[0], a[1] - 1, a[0], a[1] + 3 * k, POLE[0]); }
    const seat = [q(-11, -1), q(3, -8), q(11, -4), q(-3, 3)];
    fill(b, [seat[3], seat[2], [seat[2][0], seat[2][1] + 2], [seat[3][0], seat[3][1] + 2]], () => R[1]);             // espessura da frente
    fill(b, seat, (x, y) => R[((x + y * 2) >> 2) & 1 ? 2 : 3]);
    const back = [q(3, -8), q(11, -4), q(9, -12), q(1, -16)];
    fill(b, back, grad(CLOTH, 0.9, 0.5, back)); b.line(back[2][0], back[2][1], back[3][0], back[3][1], CLOTH[1]);
  }
  function sunbather(b, p, L, k = 1.7) {                                                // banhista deitado de barriga pra cima na espreguiçadeira, cabeça apoiada no encosto
    const d = [0.894, -0.447], w = [0.894, 0.447], f = [p[0] - 8 * k, p[1] - 0.5 * k - 2];
    stampLie(b, f, L, [w[0] * 0.85, w[1] * 0.85], [d[0] * 1.3, d[1] * 1.3], null, 0, -17);
    const hx = Math.round(f[0] + d[0] * 26), hy = Math.round(f[1] + d[1] * 26) - 4; stampP(b, [hx, hy + 26], L, 0, "idle", 0, -18);
    b.line(hx - 5, hy - 1, hx + 5, hy - 1, SUN[2]);                                  // armação dourada: aparece em qualquer tom de pele
    for (const ox of [-4, 2]) { b.rect(hx + 1 + ox - 1, hy, hx + 1 + ox + 2, hy + 2, DARK[0]); b.pset(hx + ox, hy, CLOTH[3]); }   // lentes escuras com reflexo
  }
  function lamp(b, p, h) { b.line(p[0], p[1], p[0], p[1] - h, WOOD[0]); sphere(b, p[0], p[1] - h - 2.5, 2.6, SUN); }
  function stringLights(b, a, c, n, sag) {
    for (let i = 0; i <= 40; i++) { const t = i / 40; b.pset(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + sag * 4 * t * (1 - t), WOOD[0]); }
    for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t + sag * 4 * t * (1 - t) + 1; b.rect(x, y, x + 2, y + 2, ((i + Math.floor(TT * 4)) % 2 ? PINK : SUN)[(i + Math.floor(TT * 8)) % 3 ? 3 : 2]); }
  }
  function rail(b, X, side, z0, z1, n) {
    const t = fq(X, side, 0.02, 0.98, z1, z1); b.line(t[0][0], t[0][1], t[1][0], t[1][1], WOOD[1]);
    for (let i = 0; i <= n; i++) { const q = fq(X, side, i / n, i / n, z0, z1); b.line(q[0][0], q[0][1], q[3][0], q[3][1], WOOD[1]); }
  }
  function bananas(b, p) { for (let a = 0.3; a < Math.PI - 0.3; a += 0.25) b.rect(p[0] + Math.cos(a) * 3, p[1] + Math.sin(a) * 3, p[0] + Math.cos(a) * 3 + 1, p[1] + Math.sin(a) * 3 + 2, SUN[a < 1.5 ? 3 : 2]); }

  // ---------- vulcão: terreno 3D de verdade (campo de altura iluminado), lava nos sulcos, cratera, selva na base ----------
  const BAS = ramp(8, 16, 0.16, [0.06, 0.56], 26), ASHR = ramp(6, 28, 0.12, [0.2, 0.66], 18), HOTR = ramp(5, 10, 0.6, [0.1, 0.4], 22);
  const VEG = ramp(7, 104, 0.5, [0.08, 0.5], 28), DIRT = ramp(5, 30, 0.35, [0.14, 0.44], 16), LVR = ramp(7, 14, 1, [0.22, 0.86], 34);
  const JUN = ramp(7, 118, 0.55, [0.07, 0.52], 30), BARK = ramp(4, 24, 0.4, [0.12, 0.34], 14);
  const VH = 132, VR = 2.02, VRC = 0.36, FLOWS = [[0.2, 0.78, 0.07], [0.95, 0.98, 0.085], [1.62, 0.6, 0.06]];   // [ângulo, alcance, largura]
  function vLava(u, v) {                                         // em que fluxo de lava (u,v) está: {k, t ao longo, s através}
    const du = u - 2, dv = v - 2, r = Math.hypot(du, dv), th = Math.atan2(dv, du), t = (r - VRC) / (VR - VRC);
    if (t < 0) return null;
    for (let k = 0; k < FLOWS.length; k++) {
      const [a, reach, w0] = FLOWS[k]; if (t > reach) continue;
      const c = a + 0.2 * Math.sin(t * 5 + k * 2) + (P.fbm(t * 3, k, 2, 51) - 0.5) * 0.3, tip = t > reach - 0.1 ? Math.sqrt((reach - t) / 0.1) : 1;
      let d = th - c; d = Math.atan2(Math.sin(d), Math.cos(d)); const s = d * r / (w0 * (1 + 0.5 * t) * tip + 1e-6);
      if (Math.abs(s) < 1.9) return { k, t: t / reach, s };
    }
    return null;
  }
  function vHeight(u, v) {
    const du = u - 2, dv = v - 2, r = Math.hypot(du, dv), th = Math.atan2(dv, du);
    const Rr = VRC * (1 + (P.fbm(Math.cos(th) * 1.4 + 3, Math.sin(th) * 1.4 + 3, 3, 21) - 0.5) * 0.4);
    if (r < Rr) { const k = r / Rr; return Math.max(VH - 17, VH - 2 - 30 * (1 - k) ** 1.3); }
    const t = (r - Rr) / (VR - Rr);
    if (t >= 1) return Math.max(0, 2.5 - (t - 1 - (P.fbm(u * 3, v * 3, 2, 5) - 0.5) * 0.12) * 30);   // borda irregular da encosta
    let z = VH * (1 - t) ** 1.7 + 3 * Math.exp(-t * 18) + 6 * (1 - t) * t;
    const a = th * 9 + (P.fbm(u * 0.7, v * 0.7, 2, 33) - 0.5) * 6 + t * 1.5;
    z += (Math.abs(Math.sin(a)) - 0.6) * 11 * Math.sin(Math.PI * Math.min(1, t * 1.15));               // cristas e ravinas radiais
    z += (P.fbm(u * 2.2, v * 2.2, 3, 7) - 0.5) * 16 * t * (1 - t) + (P.fbm(u * 8, v * 8, 2, 9) - 0.5) * 3 * (1 - t);
    const L = vLava(u, v); if (L) z += Math.abs(L.s) < 1 ? -2.2 * (1 - L.s * L.s) : 1.6 * (1.9 - Math.abs(L.s));   // canal com diques
    return Math.max(z, 0);
  }
  let volcStatic = null;
  function volcBake(b) {
    const W = b.w, H = b.h, px = new Uint32Array(W * H), id = new Int32Array(W * H).fill(-1), info = [];
    const put = (x, y, c, i) => { x = Math.round(x) - b.ox; y = Math.round(y) - b.oy; if (x < 0 || y < 0 || x >= W || y >= H) return; px[y * W + x] = c; id[y * W + x] = i; };
    const Lx = -0.78, Ly = 0.3, Lz = 0.95, ln = Math.hypot(Lx, Ly, Lz), E = 0.02;
    const N = 300, st = 4 / N, rr = P.rng(77), trees = [];
    for (let i = 0; i < 260; i++) {                                 // selva: anel da base e cantos planos
      const u = rr() * 4, v = rr() * 4, r = Math.hypot(u - 2, v - 2), t = (r - VRC) / (VR - VRC);
      if (t < 0.8 + rr() * 0.15 || vLava(u, v) || trees.some(q => Math.hypot(q.u - u, q.v - v) < 0.2)) continue;
      trees.push({ u, v, s: Math.round((u + v) / st), sz: 0.7 + rr() * 0.6, seed: i });
    }
    trees.sort((p, q) => p.s - q.s); let ti = 0;
    const drawTree = q => {
      const z = vHeight(q.u, q.v), g = iso(q.u, q.v, z), sz = q.sz * SC;
      const pb = { ox: b.ox, oy: b.oy, w: W, h: H, pset: (x, y, c) => put(x, y, c, -1) };
      P.tree(pb, { x: g[0], base: g[1], h: 13 * sz, rx: 7 * sz, ry: 5.5 * sz, trunk: 1.2 * sz, cols: JUN, bark: BARK, seed: q.seed, branches: false, clumps: 14, clumpR: [2.2 * sz, 3.6 * sz], leaf: 0.6 });
    };
    for (let s = 0; s <= 2 * N; s++) {
      while (ti < trees.length && trees[ti].s <= s) drawTree(trees[ti++]);
      for (let i = Math.max(0, s - N); i <= Math.min(N, s); i++) {
        const u = i * st, v = (s - i) * st, z = vHeight(u, v), r = Math.hypot(u - 2, v - 2), t = (r - VRC) / (VR - VRC);
        if (z <= 0) continue;
        const p = iso(u, v, z), L = vLava(u, v), pool = r < VRC * 0.62 && z <= VH - 16.5;
        if (pool || (L && Math.abs(L.s) < 1)) { info.push(pool ? { pool: 1 } : L); const k = info.length - 1; for (let d = 0; d < 5; d++) put(p[0], p[1] + d, LVR[3], k); continue; }
        const dzu = (vHeight(u + E, v) - vHeight(u - E, v)) / (2 * E * 36), dzv = (vHeight(u, v + E) - vHeight(u, v - E)) / (2 * E * 36);
        const nl = Math.hypot(dzu, dzv, 1), dif = Math.max(0, (-dzu * Lx - dzv * Ly + Lz) / (nl * ln));
        const cur = z - (vHeight(u + 0.06, v) + vHeight(u - 0.06, v) + vHeight(u, v + 0.06) + vHeight(u, v - 0.06)) / 4;
        const lum = P.clamp((0.2 + 0.85 * dif) * P.clamp(0.75 + cur * 0.22, 0.45, 1.15));
        const veg = t + (P.fbm(u * 1.6, v * 1.6, 3, 41) - 0.5) * 0.45 - (cur < -0.6 ? -0.08 : 0);
        let R = BAS, l = lum;
        if (L) { R = HOTR; l = P.clamp(lum * 0.6 + 0.45 * (1 - L.t)); }
        else if (t < 0 || t < 0.12 + (P.fbm(u * 3, v * 3, 2, 3) - 0.5) * 0.12) R = ASHR;
        else if (veg > 0.72) R = VEG; else if (veg > 0.62) R = DIRT;
        const c = R[P.ditherIndex(l, R.length, Math.round(p[0]), Math.round(p[1]), 0.22)];
        for (let d = 0; d < 5; d++) put(p[0], p[1] + d, c, -1);
      }
    }
    while (ti < trees.length) drawTree(trees[ti++]);
    return { px, id, info };
  }
  function volcano(b) {
    if (!volcStatic || volcStatic.px.length !== b.px.length) volcStatic = volcBake(b);
    const { px, id, info } = volcStatic; b.px.set(px);
    for (let k = 0; k < px.length; k++) {
      const i = id[k]; if (i < 0) continue;
      const q = info[i], x = (k % b.w) + b.ox, y = Math.floor(k / b.w) + b.oy;
      let v;
      if (q.pool) { const n = P.loopNoise(x * 0.11, y * 0.22, TT, 1, 0.5, 3, 61); v = Math.abs(n - 0.5) < 0.05 ? 0.95 : 0.45 + (n - 0.5) * 0.8; }
      else { const n = P.loopNoise(q.s * 1.2 + q.k * 5, q.t * 7, TT, 1, 1.5, 3, 63); v = 0.95 - q.s * q.s * 0.45 - q.t * 0.35 + (n - 0.5) * 1.1; if (n < 0.34 + q.t * 0.12) v = 0.12; }   // crosta escura descendo
      b.px[k] = LVR[P.ditherIndex(P.clamp(v), LVR.length, x, y, 0.12)];
    }
    b.post = o => {                                                // depois do contorno: fumaça translúcida e brasas
      const cr = iso(2, 2, VH - 6), Hs = 190;
      for (let y = Math.floor(cr[1] - Hs); y < cr[1]; y++) {
        const h = (cr[1] - y) / Hs, cx = cr[0] + h * h * 60 + Math.sin(h * 5) * 4, w = 9 + h * 38;
        for (let x = Math.floor(cx - w * 1.4); x <= cx + w * 1.4; x++) {
          const dx = (x - cx) / w, n = P.loopNoise(x * 0.05, y * 0.045, TT, 1, -2.2, 3, 71);
          const val = ((1 - dx * dx) * 0.8 + (n - 0.5) * 1.6 - h * 0.55) * P.clamp((1 - h) / 0.4);   // some aos poucos antes do topo
          if (val < 0.12) continue;
          const al = [0.3, 0.5, 0.7, 0.85][P.ditherIndex(P.clamp(val * 1.4), 4, x, y, 0.4)], lit = P.clamp(0.25 + h * 0.6 - dx * 0.25 + (n - 0.5) * 0.4);
          const rgb = P.mix(P.mix([60, 46, 44], [205, 200, 198], lit), [255, 120, 40], Math.max(0, 0.35 - h * 3));
          const ix = (y - o.oy) * o.w + x - o.ox; if (ix < 0 || ix >= o.px.length || x < o.ox || x >= o.ox + o.w) continue;
          const c = o.px[ix]; o.px[ix] = c >>> 24 ? P.col(P.mix(P.unpack(c), rgb, al)) : ((Math.round(al * 255) << 24) | (P.col(rgb) & 0xffffff)) >>> 0;
        }
      }
      const rr = P.rng(5);
      for (let i = 0; i < 9; i++) {                                // brasas em arco, laço perfeito
        const ph = (TT + i / 9) % 1, ang = -Math.PI / 2 + (rr() - 0.5) * 1.6, sp = 30 + rr() * 30, x = cr[0] + Math.cos(ang) * sp * ph, y = cr[1] + 4 + Math.sin(ang) * sp * 1.4 * ph + 70 * ph * ph;
        o.pset(x, y, LVR[ph < 0.5 ? 6 : 4]); if (ph < 0.3) o.pset(x, y + 1, LVR[3]);
      }
    };
  }
  // ---------- rochedo: pedras arredondadas com relevo de verdade (campo de altura + facetas de rocha), musgo no topo ----------
  const stat = new Map();                                        // camadas estáticas: desenha uma vez, copia nos 16 quadros
  function cached(key, b, draw) { let px = stat.get(key); if (!px || px.length !== b.px.length) { draw(b); stat.set(key, b.px.slice()); } else b.px.set(px); }
  function rocks(b) {
    cached("rock", b, b => {
      const BLD = [[1.1, 1.0, 0.95, 0.8, 30], [2.0, 1.9, 0.7, 0.65, 22], [0.9, 2.2, 0.5, 0.45, 13], [2.3, 0.8, 0.45, 0.4, 10]], rh = P.rockHeight({ sx: 14, sy: 9, seed: 4, crack: 0.12 });
      const Hf = (u, v) => { let z = 0; for (const [cu, cv, ru, rv, h] of BLD) { const d = ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2; if (d < 1) z = Math.max(z, h * Math.sqrt(1 - d) ** 0.7); } return z > 0 ? z + rh(u * 36, v * 36) * 3.5 : 0; };
      const N = 200, st = 3 / N, E = 0.02, Lx = -0.78, Ly = 0.3, Lz = 0.95, ln = Math.hypot(Lx, Ly, Lz);
      for (let s2 = 0; s2 <= 2 * N; s2++) for (let i = Math.max(0, s2 - N); i <= Math.min(N, s2); i++) {
        const u = i * st, v = (s2 - i) * st, z = Hf(u, v); if (z <= 0.3) continue;
        const dzu = (Hf(u + E, v) - Hf(u - E, v)) / (2 * E * 36), dzv = (Hf(u, v + E) - Hf(u, v - E)) / (2 * E * 36), nl = Math.hypot(dzu, dzv, 1);
        const lum = P.clamp(0.15 + 0.9 * Math.max(0, (-dzu * Lx - dzv * Ly + Lz) / (nl * ln))), p = iso(u, v, z), up = 1 / nl;
        const R = up > 0.8 && P.fbm(u * 4, v * 4, 3, 41) > 0.55 ? VEG : ROCK, c = R[P.ditherIndex(lum, R.length, Math.round(p[0]), Math.round(p[1]), 0.2)];
        for (let d = 0; d <= z * SC; d++) b.pset(p[0], p[1] + d, d < 4 ? c : R[Math.max(0, R.indexOf(c) - (d > 8 ? 2 : 1))]);
      }
      const r = P.rng(9);
      for (let i = 0; i < 6; i++) { const p = iso(0.3 + r() * 2.4, 2.3 + r() * 0.5); bush(b, p, 3 + r() * 2); }
    });
    for (let i = 0; i < 3; i++) {                                 // flores balançando ao vento
      const p = iso(2 + i * 0.22, 2.55, 0), sw = Math.round(wave(1, i / 3)); b.line(p[0], p[1], p[0] + sw, p[1] - 4, LEAF[1]); b.rect(p[0] - 1 + sw, p[1] - 6, p[0] + 2 + sw, p[1] - 4, [PINK, SUN, CLOTH][i][3]);
    }
  }
  const crateR = ramp(5, 33, 0.5, [0.3, 0.72], 14);
  const HAND = {
    umbrella: {
      1: b => { towel(b); sandcastle(b, iso(1.02, 0.46)); flops(b, iso(0.3, 0.86)); const p = iso(0.5, 0.5); parasol(b, p[0], p[1], 23, 46, RED); towelSitter(b, p, 46, MUS[2]); },
      2: b => { towel(b); lounger(b, iso(0.1, 0.95), TEAL); sandcastle(b, iso(1.02, 0.46)); const p = iso(0.5, 0.5); parasol(b, p[0], p[1], 23, 46, TEAL); towelSitter(b, p, 46, MUS[0]); },
      3: b => {
        towel(b); lounger(b, iso(0.1, 0.95), TEAL); lounger(b, iso(0.95, 0.15), RED); sunbather(b, iso(0.95, 0.15), MUS[3]);
        const tp = iso(0.9, 0.9); cyl(b, tp, 4.6, 8, WOOD); sphere(b, tp[0], tp[1] - 12.5, 3, TEAL); b.line(tp[0] + 1, tp[1] - 13, tp[0] + 3, tp[1] - 18, PINK[2]);
        const bl = iso(0.2, 0.35, 4); sphere(b, bl[0], bl[1], 3.8, RED);
        const p = iso(0.5, 0.5); parasol(b, p[0], p[1], 28, 50, TEAL);
      },
    },
    fruit: {
      1: b => {
        box(b, 0.22, 0.32, 0.56, 0.5, 0, 12, WOOD); planks(b, 0.22, 0.32, 0.56, 0.5, "L", 0, 12, 4, WOOD[1]);
        fruitPile(b, 0, 0, [[0.38, 0.48], [0.58, 0.5], [0.48, 0.66], [0.3, 0.66]], 14);
        melonCrate(b, 1.02, 0.72);
        [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]].forEach(f => post(b, iso(f[0], f[1]), 38, WOOD));
        roof(b, 0, 0, 1, 1, 38, 6, 0.14, RED, "stripes", CLOTH); fruitVendor(b);
      },
      2: b => {
        box(b, 0.1, 0.3, 0.8, 0.6, 0, 12, WOOD); planks(b, 0.1, 0.3, 0.8, 0.6, "L", 0, 12, 4, WOOD[1]); planks(b, 0.1, 0.3, 0.8, 0.6, "R", 0, 12, 4, WOOD[0]);
        fruitPile(b, 0, 0, [[0.25, 0.45], [0.45, 0.5], [0.62, 0.42], [0.75, 0.6], [0.35, 0.68], [0.55, 0.72], [0.2, 0.65]], 14);
        melonCrate(b, 1.02, 0.72);
        [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]].forEach(f => post(b, iso(f[0], f[1]), 40, WOOD));
        roof(b, -0.03, -0.03, 1.06, 1.06, 40, 9, 0.16, RED, "stripes", CLOTH); fruitVendor(b);
        for (let i = 0; i < 3; i++) bananas(b, iso(0.22 + i * 0.08, 0.98, 35 - i * 1.4));
        fruitBuyer(b, 0.18, 1.14);
      },
      3: b => {
        box(b, 0.06, 0.22, 0.5, 0.66, 0, 13, WOOD); planks(b, 0.06, 0.22, 0.5, 0.66, "L", 0, 13, 4, WOOD[1]);
        box(b, 0.52, 0.4, 0.42, 0.5, 0, 10, WOOD, { L: [0.6, 0.45], R: [0.35, 0.22], T: 0.75 });
        fruitPile(b, 0, 0, [[0.2, 0.4], [0.38, 0.5], [0.3, 0.68], [0.18, 0.68]], 15); fruitPile(b, 0, 0, [[0.5, 0.56], [0.66, 0.6], [0.78, 0.72], [0.6, 0.8]], 12);
        const br = iso(0.78, 0.5, 10); cyl(b, br, 3.6, 8, WOOD); sphere(b, br[0], br[1] - 10, 2.6, FRUIT[1]); sphere(b, br[0] - 2, br[1] - 10.5, 2.2, FRUIT[2]);
        melonCrate(b, 1.02, 0.72);
        [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]].forEach(f => post(b, iso(f[0], f[1]), 42, WOOD));
        roof(b, -0.06, -0.06, 1.12, 1.12, 42, 11, 0.18, RED2, "stripes", CLOTH); fruitVendor(b);
        const s = iso(0.5, 1.02, 22); fill(b, [[s[0] - 8, s[1]], [s[0] + 8, s[1]], [s[0] + 8, s[1] + 7], [s[0] - 8, s[1] + 7]], (x, y) => WOOD[y === Math.round(s[1]) ? 5 : 4]);
        sphere(b, s[0], s[1] + 3.5, 2.4, FRUIT[0]);
        stringLights(b, iso(0.05, 0.98, 36), iso(0.95, 0.98, 36), 7, 4);
        fruitBuyer(b, 0.12, 1.16);
      },
    },
    hut: {
      1: (b, rr) => {
        const W1 = FL(0.28, 0.28, 1.44, 1.44);
        box(b, 0.15, 0.15, 1.7, 1.7, 0, 3, STONE);
        box(b, W1.x, W1.y, W1.w, W1.h, 3, 20, WOOD);
        planks(b, W1.x, W1.y, W1.w, W1.h, "L", 3, 20, 3, WOOD[2]); planks(b, W1.x, W1.y, W1.w, W1.h, "R", 3, 20, 3, WOOD[0]);
        win(b, W1, "L", 0.24, 0.5, 8, 16, false); door(b, W1, "R", 0.37, 0.61, 3, 15);
        roof(b, W1.x, W1.y, W1.w, W1.h, 20, 24, 0.14, rr || STRAW, "thatch");
        const br = iso(1.25, 1.95); cyl(b, br, 3.2, 7, WOOD); ringE(b, br[0], br[1] - 4, 3.3, 1.6, 1, (a, top) => (top ? null : METAL[2]));   // barril
        const vs = iso(0.2, 1.95); cyl(b, vs, 2.6, 4, TERRA); sphere(b, vs[0], vs[1] - 7, 4, LEAF); b.pset(vs[0] - 1, vs[1] - 9, FLW[0][2]);
        hutExtras(b, 1);
      },
      2: (b, rr) => {
        const B0 = FL(0.1, 0.1, 1.8, 1.8), W1 = FL(0.24, 0.24, 1.52, 1.52);
        box(b, 0.1, 0.1, 1.8, 1.8, 0, 5, STONE); stones(b, B0, "L", 0, 5, 3); stones(b, B0, "R", 0, 5, 4);
        box(b, W1.x, W1.y, W1.w, W1.h, 5, 28, PLASTER); beams(b, W1, "L", 5, 28, 3); beams(b, W1, "R", 5, 28, 3);
        win(b, W1, "L", 0.1, 0.3, 12, 22, true); win(b, W1, "L", 0.62, 0.82, 12, 22, false); shutters(b, W1, "L", 0.62, 0.82, 12, 22, RED);
        door(b, W1, "R", 0.36, 0.64, 5, 20);
        lamp(b, iso(0.15, 1.9), 16);
        roof(b, W1.x, W1.y, W1.w, W1.h, 28, 34, 0.46, rr || STRAW, "thatch");
        box(b, 1.15, 0.5, 0.3, 0.3, 40, 58, BRICK);
        { const c = iso(1.3, 0.65, 58); for (let i = 0; i < 5; i++) { const f = (TT + i / 5) % 1; if (f < 0.9) ellF(b, Math.round(c[0] + Math.sin(f * 6 + i) * 2 + f * 6), Math.round(c[1] - 2 - f * 22), 1.5 + f * 2.5, 1 + f * 1.6, CLOTH[f < 0.5 ? 3 : 2]); } }   // fumaça da chaminé
        hutExtras(b, 2);
      },
      3: (b, rr) => {
        const B0 = FL(0.1, 0.1, 1.8, 1.8), W1 = FL(0.18, 0.18, 1.64, 1.64), BAL = FL(0.15, 0.15, 1.7, 1.7), W2 = FL(0.38, 0.38, 1.24, 1.24);
        box(b, 0.1, 0.1, 1.8, 1.8, 0, 6, STONE); stones(b, B0, "L", 0, 6, 3); stones(b, B0, "R", 0, 6, 4);
        box(b, W1.x, W1.y, W1.w, W1.h, 6, 30, PLASTER); beams(b, W1, "L", 6, 30, 4); beams(b, W1, "R", 6, 30, 4);
        win(b, W1, "L", 0.08, 0.22, 14, 24, true); win(b, W1, "L", 0.76, 0.9, 14, 24, true); door(b, W1, "L", 0.4, 0.6, 6, 24);
        win(b, W1, "R", 0.3, 0.7, 9, 24, false);
        box(b, BAL.x, BAL.y, BAL.w, BAL.h, 30, 32, WOOD, { L: [0.4, 0.35], R: [0.25, 0.2], T: 0.55 });
        box(b, W2.x, W2.y, W2.w, W2.h, 32, 50, WOOD); planks(b, W2.x, W2.y, W2.w, W2.h, "L", 32, 50, 4, WOOD[2]); planks(b, W2.x, W2.y, W2.w, W2.h, "R", 32, 50, 4, WOOD[0]);
        win(b, W2, "L", 0.2, 0.45, 38, 46, true); win(b, W2, "L", 0.58, 0.8, 38, 46, true); win(b, W2, "R", 0.3, 0.65, 38, 46, true);
        rail(b, BAL, "L", 32, 38, 10); rail(b, BAL, "R", 32, 38, 10);
        lamp(b, iso(0.1, 1.9), 18); lamp(b, iso(1.9, 1.9), 18);
        for (const [u, R] of [[0.55, PINK], [1.45, SUN]]) { const q = iso(u, 1.98, 3); box(b, u - 0.14, 1.9, 0.28, 0.14, 0, 4, WOOD); sphere(b, q[0], q[1] - 7, 4, LEAF); for (let k = 0; k < 5; k++) b.rect(q[0] - 4 + k * 2, q[1] - 10 + (k & 1) * 3, q[0] - 3 + k * 2, q[1] - 9 + (k & 1) * 3, R[3]); }   // floreiras na frente
        hutExtras(b, 3);
        roof(b, W2.x, W2.y, W2.w, W2.h, 50, 34, 0.48, rr || TERRA, "tiles");
        const T = iso(1, 1, 85); b.line(T[0], T[1], T[0], T[1] - 14, POLE[3]);
        fill(b, [[T[0] + 1, T[1] - 14], [T[0] + 6, T[1] - 13 + wave(1)], [T[0] + 11, T[1] - 11 + wave(1, 0.25) * 1.5], [T[0] + 6, T[1] - 9 + wave(1)], [T[0] + 1, T[1] - 8]], (x, y) => RED[y < T[1] - 11 + wave(1) ? 3 : 2]);
      },
    },
  };
  function hutExtras(b, lv) {                                                           // vida em volta da cabana: lenha, galinhas ciscando, banco
    if (lv <= 2) { const p = iso(1.92, 0.55, 0); for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) { const x = p[0] - 7 + k * 5 + r * 2.5, y = p[1] - 3 - r * 4; ellF(b, x, y, 2.6, 2.2, WOOD[1]); ellF(b, x - 0.5, y, 1.4, 1.2, WOOD[3]); b.pset(x - 0.5, y, WOOD[2]); } }   // pilha de lenha
    if (lv === 1) for (let i = 0; i < 2; i++) { const p = iso(0.75 + i * 0.5, 2.05 + i * 0.1, 0), peck = (Math.floor(TT * 4) + i) % 3 === 0, x = p[0], y = p[1];   // galinhas
      ellF(b, x, y - 4, 4, 3, (xx, yy) => CLOTH[yy < y - 4 ? 3 : 2]); ellF(b, x - 4, y - 6, 1.6, 2.5, CLOTH[2]); const hx = x + 3, hy = y - (peck ? 3 : 8); ellF(b, hx, hy, 2, 2, CLOTH[3]); b.pset(hx + 2, hy, SUN[3]); b.pset(hx, hy - 2, RED[3]); b.pset(hx + 1, hy - 2, RED[3]); b.pset(hx + 1, hy - 1, DARK[0]); b.line(x - 1, y - 1, x - 1, y, SUN[2]); b.line(x + 1, y - 1, x + 1, y, SUN[2]); }
    if (lv >= 2) { for (const v of [0.74, 1.62]) box(b, 1.9, v, 0.1, 0.07, 0, 5, WOOD); box(b, 1.86, 0.7, 0.18, 1.0, 5, 7, WOOD); const q = quadZ(1.86, 0.7, 2.04, 1.7, 7); for (const t of [0.33, 0.66]) { const a = lerp2(q[0], q[1], t), c = lerp2(q[3], q[2], t); b.line(a[0], a[1], c[0], c[1], WOOD[1]); }
      const sp = iso(1.97, 1.02, 7); stampP(b, [sp[0], sp[1] + 4], { skin: [26, 40, 62], hair: [0, 0, 86], style: 3, shirt: [30, 45, 55], pants: [30, 25, 35], hat: 0 }, 0, "sit", frm(2));   // vovô sentado tomando a fresca
      const m = iso(1.95, 1.5, 7); ellF(b, m[0], m[1] - 2, 2.2, 2, (x, y) => TERRA[y < m[1] - 2 ? 3 : 2]); b.line(m[0] - 1, m[1] - 4, m[0] + 1, m[1] - 7, LEAF[3]); }   // banco ao lado da porta
  }
  function barDeco(b) {                                                                 // prancha de surfe encostada e cavalete com cardápio de drinques na lateral
    { const p = iso(2.08, 0.75); for (let y = -30; y <= 0; y++) { const t = (y + 30) / 30, w = Math.max(0, Math.sin(t * Math.PI) * 4.2), x0 = p[0] + Math.round(-y * 0.18); for (let x = -w; x <= w; x++) b.pset(Math.round(x0 + x), p[1] + y, Math.abs(x) < 0.8 ? RED[2] : (x < 0 ? SUN[3] : SUN[2])); } }
    { const e = iso(2.05, 1.45); b.line(e[0] - 3, e[1], e[0] - 1, e[1] - 12, WOOD[0]); b.line(e[0] + 3, e[1], e[0] + 1, e[1] - 12, WOOD[0]); b.rect(e[0] - 4, e[1] - 13, e[0] + 4, e[1] - 4, WOOD[1]); b.rect(e[0] - 3, e[1] - 12, e[0] + 3, e[1] - 5, DARK[0]);
      b.pset(e[0] - 2, e[1] - 11, PINK[3]); b.pset(e[0] - 1, e[1] - 11, PINK[3]); for (const y of [-9, -7]) b.line(e[0] - 2, e[1] + y, e[0] + 2, e[1] + y, CLOTH[2]); }
  }
  function sandcastle(b, p) {                                                           // castelinho de areia com balde e pazinha
    const x = p[0], y = p[1], SL = SANDW.slice(2);
    ellF(b, x, y, 12, 5, (X, Y) => SANDW[Y < y - 1 ? 4 : 3]); ellF(b, x, y + 2, 12, 3.5, (X, Y) => (Y > y + 2 ? SANDW[2] : b.get(X, Y)));   // montinho de areia
    const tw = (dx, dy, r, h) => { const g = [x + dx, y + dy]; cyl(b, g, r, h, SL); for (let i = -1; i <= 1; i += 2) b.pset(g[0] + i * Math.round(r * 0.6), g[1] - h - r * 0.4 - 1, SANDW[4]); b.pset(g[0], g[1] - h - r * 0.4 - 1, SANDW[5]); };
    tw(-6, -1, 2.6, 6); tw(6, -1, 2.6, 6); tw(0, 1, 3.4, 10); b.rect(x - 1, y - 2, x + 1, y + 1, SANDW[1]);   // torres e portinha
    b.line(x, y - 12, x, y - 19, WOOD[1]); const w = frm(2); b.rect(x + 1, y - 19, x + 4, y - 17 + w, RED[3]);   // bandeirinha
    const k = [x + 13, y + 2]; fill(b, [[k[0] - 3, k[1] - 7], [k[0] + 3, k[1] - 7], [k[0] + 2, k[1]], [k[0] - 2, k[1]]], (X) => TEAL[X < k[0] ? 3 : 2]); b.line(k[0] - 3, k[1] - 7, k[0] + 3, k[1] - 7, TEAL[4] || TEAL[3]);
    b.line(k[0] - 2, k[1] - 8, k[0], k[1] - 10, TEAL[1]); b.line(k[0], k[1] - 10, k[0] + 2, k[1] - 8, TEAL[1]);   // alça
    b.line(x - 11, y + 2, x - 15, y - 6, SUN[2]); fill(b, [[x - 12, y + 1], [x - 9, y + 1], [x - 9, y + 4], [x - 12, y + 4]], () => SUN[3]);   // pazinha
  }
  function towelSitter(b, base, hgt, L) {                                              // banhista sentado na toalha, à sombra: fica na frente do mastro e por baixo da aba do guarda-sol
    const pp = iso(0.62, 0.62), top = Math.round(base[1] - hgt + 23 * 0.3 + 3 - pp[1]) + 1; stampP(b, pp, L, 0, "sit", frm(2), 99, top);
    const h = [pp[0] + 6, pp[1] - 12]; b.rect(h[0], h[1] - 4, h[0] + 2, h[1], CLOTH[3]); b.line(h[0], h[1] - 4, h[0] + 2, h[1] - 4, SUN[3]); }   // copo de suco na mão
  function flops(b, p) { for (const dx of [-3, 3]) { ellF(b, p[0] + dx, p[1] + (dx > 0 ? 1 : 0), 1.8, 3, (x, y) => PINK[y < p[1] ? 3 : 2]); b.pset(p[0] + dx, p[1] - 1 + (dx > 0 ? 1 : 0), CLOTH[3]); } }   // chinelos
  function fruitBuyer(b, u, v) { const p = iso(u, v); stampP(b, p, MUS[1], 2, "idle", frm(2)); const h = [p[0] - 8, p[1] - 15]; fill(b, [[h[0] - 4, h[1]], [h[0] + 4, h[1]], [h[0] + 3, h[1] + 5], [h[0] - 3, h[1] + 5]], (x) => STRAW[x < h[0] ? 3 : 2]); sphere(b, h[0] - 1, h[1] - 1, 2, FRUIT[0]); sphere(b, h[0] + 2, h[1] - 1, 1.8, FRUIT[2]); b.line(h[0] - 4, h[1], h[0], h[1] - 5, STRAW[1]); b.line(h[0], h[1] - 5, h[0] + 4, h[1], STRAW[1]); }   // cliente de costas com cestinha
  const VENDOR = { skin: [26, 50, 55], hair: [20, 40, 15], style: 1, shirt: [140, 40, 50], pants: [215, 40, 30], hat: 3 };
  function fruitVendor(b) { const p = iso(1.24, 0.2); stampP(b, p, VENDOR, 1, "idle", frm(2)); const h = [p[0] - 8, p[1] - 14]; sphere(b, h[0], h[1], 2.6, FRUIT[1]); b.pset(h[0], h[1] - 3, LEAF[3]); }   // feirante do lado de fora da lona, oferecendo uma fruta
  function melonCrate(b, u, v) {                                                        // caixote de melancias no chão, à frente da barraca
    box(b, u - 0.16, v - 0.16, 0.24, 0.24, 0, 7, WOOD); planks(b, u - 0.16, v - 0.16, 0.24, 0.24, "L", 0, 7, 2, WOOD[1]);
    for (const [du, dv] of [[-0.09, -0.09], [0.02, -0.07], [-0.07, 0.02]]) { const q = iso(u + du, v + dv, 9); ellF(b, q[0], q[1], 5.2, 3.8, (x, y) => (((x - q[0] + 20) >> 1) % 2 ? LEAF[3] : LEAF[1])); ellF(b, q[0] - 1.5, q[1] - 1.5, 1.6, 1, LEAF[4] || LEAF[3]); }   // melancias listradas
    const c = iso(u + 0.04, v + 0.06, 9); ellF(b, c[0], c[1], 4, 2.2, (x, y) => (y < c[1] - 0.5 ? RED[3] : RED[2])); ringE(b, c[0], c[1], 4, 2.2, 1, (a, top) => (top ? CLOTH[3] : LEAF[1])); for (const dx of [-2, 0, 2]) b.pset(c[0] + dx, c[1] - 1 + (dx ? 1 : 0), DARK[0]);   // fatia aberta com sementes
  }
  function towel(b) {
    const tw = [iso(0.2, 0.3), iso(0.8, 0.3), iso(0.8, 0.72), iso(0.2, 0.72)];
    fill(b, tw, (x, y) => (Math.floor(((x - tw[0][0]) + (y - tw[0][1]) * 2) / 7) & 1 ? TEAL : SUN)[2]);
  }
  const FPB = { umbrella: 1, fruit: 1, hut: 2 }, HGT = { umbrella: [62, 66, 74], fruit: [74, 80, 92], hut: [74, 90, 112] };
  /* ---------- lote 3: bar, jardim, piscina, fonte, cais ---------- */
  const SANDW = ramp(6, 34, 0.44, [0.22, 0.7], 14), LEAF = ramp(5, 112, 0.55, [0.14, 0.5]), SOIL = ramp(4, 24, 0.42, [0.14, 0.32]);
  const WATER = ramp(5, 192, 0.75, [0.35, 0.8], 20), TILEW = ramp(5, 40, 0.16, [0.6, 0.94], 15), GOLD = ramp(5, 45, 0.85, [0.3, 0.74], 20);
  const CREAM = ramp(5, 42, 0.3, [0.62, 0.92], 15), ROPE = ramp(3, 40, 0.45, [0.5, 0.75], 10), DARK = ramp(3, 20, 0.2, [0.12, 0.3], 10);
  const BOT = [ramp(3, 140, 0.6, [0.25, 0.55]), ramp(3, 30, 0.9, [0.35, 0.6]), ramp(3, 350, 0.75, [0.3, 0.55]), ramp(3, 190, 0.7, [0.3, 0.6]), ramp(3, 280, 0.5, [0.3, 0.6]), ramp(3, 48, 0.9, [0.4, 0.65])];
  const FLW = [ramp(3, 330, 0.85, [0.5, 0.75]), ramp(3, 48, 0.96, [0.45, 0.7]), ramp(3, 285, 0.65, [0.5, 0.75]), ramp(3, 6, 0.86, [0.45, 0.7]), ramp(3, 200, 0.85, [0.5, 0.75])];
  const ellF = (b, cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) b.pset(x, y, typeof c === "function" ? c(x, y) : c); };
  const quadZ = (x0, y0, x1, y1, z) => [iso(x0, y0, z), iso(x1, y0, z), iso(x1, y1, z), iso(x0, y1, z)];
  const lerp2 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
  function thick(b, f, w, col, n = 120) { for (let i = 0; i <= n; i++) { const p = f(i / n); ellF(b, p[0], p[1], w / 2, w / 2, col); } }
  function ringE(b, cx, cy, rx, ry, w, colFn) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const q = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2, qi = ((x + 0.5 - cx) / (rx - w)) ** 2 + ((y + 0.5 - cy) / (ry - w * 0.5)) ** 2;
      if (q <= 1 && qi >= 1) { const c = colFn(Math.atan2(y + 0.5 - cy, x + 0.5 - cx), y < cy); if (c != null) b.pset(x, y, c); }
    }
  }
  function bunting(b, a, c, n, sag) {
    const at = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + (sag + wave(1) * 0.8) * 4 * t * (1 - t)];
    for (let i = 0; i <= 40; i++) { const p = at(i / 40); b.pset(p[0], p[1], WOOD[1]); }
    const cols = [RED, SUN, TEAL, LEAF, PINK];
    for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); fill(b, [[p[0] - 2.5, p[1]], [p[0] + 2.5, p[1]], [p[0], p[1] + 5]], () => cols[i % cols.length][2]); }
  }
  function torch(b, p, h) {
    b.line(p[0], p[1], p[0], p[1] - h, WOOD[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - h, WOOD[2]);
    const fh = 8 + wave(2) * 1.5 + wave(3, 0.3) * 0.8, lean = wave(1, 0.1) * 1.2;      // chama tremendo
    fill(b, [[p[0] - 2, p[1] - h], [p[0] + 3, p[1] - h], [p[0] + 0.5 + lean, p[1] - h - fh]], (x, y) => (y > p[1] - h - 3 ? RED[3] : y > p[1] - h - fh * 0.6 ? SUN[2] : SUN[3]));
  }
  function stool(b, p, R) { b.line(p[0], p[1], p[0], p[1] - 6, DARK[1]); ellF(b, p[0], p[1] - 7, 3.5, 1.8, (x, y) => R[y < p[1] - 7 ? 3 : 2]); }
  function bottles(b, X, n, u0, du, z0, z1) { for (let i = 0; i < n; i++) { const q = fq(X, "L", u0 + i * du, u0 + i * du + 0.05, z0, z1); fill(b, q, (x, y) => BOT[i % 6][y < q[3][1] + 2 ? 2 : 1]); } }
  function flower(b, g, h, R, big) {
    const tp = [g[0], g[1] - h]; b.line(g[0], g[1], tp[0], tp[1], LEAF[1]);
    ellF(b, g[0] - 3, g[1] - 3.5, 3, 1.4, LEAF[2]); ellF(b, g[0] + 3, g[1] - 3.5, 3, 1.4, LEAF[1]);
    const r = big ? 2.4 : 2;
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; ellF(b, tp[0] + Math.cos(a) * r, tp[1] + Math.sin(a) * r * 0.85, 1.5, 1.3, R[k < 2 ? 2 : 1]); }
    b.pset(tp[0], tp[1], SUN[3]);
  }

  Object.assign(HAND, {
    bar: {
      1: b => {
        const X = FL(0.3, 0.3, 1.4, 1.4);
        box(b, X.x, X.y, X.w, X.h, 0, 15, SANDW); planks(b, X.x, X.y, X.w, X.h, "L", 0, 15, 4, SANDW[2]); planks(b, X.x, X.y, X.w, X.h, "R", 0, 15, 4, SANDW[0]);
        fill(b, fq(X, "L", 0.12, 0.88, 4, 12), () => DARK[0]); bottles(b, X, 4, 0.2, 0.15, 5, 10);
        [[0.2, 0.2], [1.8, 0.2], [1.8, 1.8], [0.2, 1.8]].forEach(f => post(b, iso(f[0], f[1]), 28, WOOD));
        roof(b, 0.1, 0.1, 1.8, 1.8, 28, 7, 0.1, TEAL, "stripes", CLOTH);
        for (let i = 0; i < 2; i++) stool(b, iso(0.75 + i * 0.55, 1.85), RED);
        barDeco(b);
      },
      2: b => {
        const X = FL(0.2, 0.2, 1.6, 1.6);
        box(b, X.x, X.y, X.w, X.h, 0, 18, SANDW); planks(b, X.x, X.y, X.w, X.h, "L", 0, 15, 4, SANDW[2]); planks(b, X.x, X.y, X.w, X.h, "R", 0, 15, 4, SANDW[0]);
        box(b, X.x, X.y, X.w, X.h, 15, 18.6, TEAL);
        fill(b, fq(X, "L", 0.12, 0.88, 5, 13.5), () => DARK[0]); bottles(b, X, 6, 0.18, 0.11, 6, 11.5);
        [[0.05, 0.05], [1.95, 0.05], [1.95, 1.95], [0.05, 1.95]].forEach(f => post(b, iso(f[0], f[1]), 36, WOOD));
        roof(b, -0.05, -0.05, 2.1, 2.1, 36, 12, 0.1, TEAL, "stripes", CLOTH);
        for (let i = 0; i < 3; i++) stool(b, iso(0.55 + i * 0.45, 2.0), RED);
        for (const [u, k, d] of [[1.2, 0, 0]]) { const p = iso(u, 2.35); stampP(b, p, MUS[k], d, "idle", frm(2)); const h = [p[0] + (d ? -7 : 7), p[1] - 17]; ellF(b, h[0], h[1], 2.6, 2.4, (x, y) => WOOD[y < h[1] ? 2 : 1]); b.line(h[0] + 1, h[1] - 2, h[0] + 3, h[1] - 6, SUN[3]); b.pset(h[0] - 1, h[1] - 3, LEAF[3]); }   // clientes no balcão com coco gelado
        barDeco(b);
        bunting(b, iso(0.05, 1.95, 34), iso(1.95, 1.95, 34), 7, 3); bunting(b, iso(1.95, 1.95, 34), iso(1.95, 0.05, 34), 7, 3);
      },
      3: (b, rr) => {
        const X = FL(0.1, 0.1, 1.8, 1.8);
        box(b, X.x, X.y, X.w, X.h, 0, 20, SANDW); planks(b, X.x, X.y, X.w, X.h, "L", 0, 17, 6, SANDW[2]); planks(b, X.x, X.y, X.w, X.h, "R", 0, 17, 6, SANDW[0]);
        box(b, X.x, X.y, X.w, X.h, 17, 20.8, TERRA);
        fill(b, fq(X, "L", 0.1, 0.9, 5, 15), () => DARK[0]); bottles(b, X, 7, 0.14, 0.11, 6, 12.5);
        [[0, 0], [2, 0], [2, 2], [0, 2]].forEach(f => { const p = iso(f[0], f[1]); cyl(b, p, 2.6, 48, SANDW); for (let k = 1; k < 5; k++) b.rect(p[0] - 2, p[1] - k * 9.6 - 1, p[0] + 3, p[1] - k * 9.6 + 1, WOOD[1]); });
        torch(b, iso(-0.35, 2.1), 24); torch(b, iso(2.35, 2.1), 24);
        const sg = fq(X, "R", 0.3, 0.7, 6, 15.5); fill(b, sg, grad(PINK, 0.85, 0.35, sg));
        const sc = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[3][1]) / 2];
        fill(b, [[sc[0] - 4, sc[1] - 3], [sc[0] + 4, sc[1] - 3], [sc[0], sc[1] + 2]], () => CLOTH[3]); b.line(sc[0], sc[1] + 2, sc[0], sc[1] + 5, CLOTH[3]); b.line(sc[0] - 2, sc[1] + 5, sc[0] + 2, sc[1] + 5, CLOTH[3]);
        for (let i = 0; i < 4; i++) stool(b, iso(0.45 + i * 0.4, 2.1), i % 2 ? TEAL : RED);
        for (const [u, k, d] of [[0.62, 3, 0], [1.5, 1, 1]]) { const p = iso(u, 2.35); stampP(b, p, MUS[k], d, "idle", frm(2)); const h = [p[0] + (d ? -7 : 7), p[1] - 17]; ellF(b, h[0], h[1], 2.6, 2.4, (x, y) => WOOD[y < h[1] ? 2 : 1]); b.line(h[0] + 1, h[1] - 2, h[0] + 3, h[1] - 6, SUN[3]); b.pset(h[0] - 1, h[1] - 3, LEAF[3]); }   // clientes no balcão com coco gelado
        roof(b, -0.1, -0.1, 2.2, 2.2, 46, 28, 0.55, rr || STRAW, "thatch");
        stringLights(b, iso(-0.6, 2.5, 44), iso(2.5, 2.5, 44), 12, 3); stringLights(b, iso(2.5, 2.5, 44), iso(2.5, -0.6, 44), 12, 3);
      },
    },
    garden: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      const zt = lv === 1 ? 4 : 5;
      box(b, 0.06, 0.06, 1.88, 1.88, 0, zt, WOOD);
      const s = quadZ(0.2, 0.2, 1.8, 1.8, zt); fill(b, s, (x, y) => SOIL[P.band(0.55 + 0.25 * P.fbm(x * 0.2, y * 0.3, 2, 5), 4, x, y)]);
      for (let i = 0; i < 6; i++) { const a = iso(0.25, 0.32 + i * 0.27, zt), c = iso(1.75, 0.32 + i * 0.27, zt); b.line(a[0], a[1], c[0], c[1], SOIL[0]); b.line(a[0], a[1] - 1, c[0], c[1] - 1, SOIL[3]); }   // sulcos
      for (let i = 0; i < 5; i++) { const p = iso(0.95 + (i % 2) * 0.08, 0.3 + i * 0.32, zt); ellF(b, p[0], p[1], 3.5, 1.8, (x, y) => STONE[y < p[1] ? 4 : 2]); }   // pedras do caminho
      for (let i = 0; i < 7; i++) { const p = iso(0.12 + i * 0.27, 0.12, zt + 4); sphere(b, p[0], p[1], 4.6, LEAF); }               // sebe ao fundo
      const r = P.rng(21), pl = [], grid = lv === 1 ? 2 : 3;
      for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) pl.push([(lv === 1 ? 0.6 : 0.42) + i * (lv === 1 ? 0.8 : 0.56), (lv === 1 ? 0.6 : 0.42) + j * (lv === 1 ? 0.8 : 0.56), (i * 3 + j) % 5]);
      if (lv >= 3) pl.push([0.3, 1.6, 0], [1.6, 0.3, 2], [1.72, 1.05, 3]);
      pl.sort((a, c) => a[0] + a[1] - c[0] - c[1]);
      const gardener = () => { const g = iso(1.0, 1.82, zt), Lk = { skin: [28, 50, 60], hair: [25, 40, 20], style: 0, shirt: [110, 35, 45], pants: [215, 35, 35], hat: 3 };   // jardineiro regando
        stampP(b, g, Lk, 0, "idle", 0); const h = [g[0] + 9, g[1] - 17]; fill(b, [[h[0] - 3, h[1] - 3], [h[0] + 3, h[1] - 3], [h[0] + 3, h[1] + 2], [h[0] - 3, h[1] + 2]], (x) => TEAL[x < h[0] ? 3 : 2]); b.line(h[0] + 3, h[1] - 2, h[0] + 7, h[1] - 5, TEAL[2]);
        for (let k = 0; k < 5; k++) { const f = (TT * 2 + k / 5) % 1; b.pset(h[0] + 8 + k % 2, Math.round(h[1] - 4 + f * 14), WATER[4]); } };
      for (const [u, v, k] of pl) { flower(b, ((g) => [g[0] + Math.round(wave(1, u + v) * 0.6), g[1]])(iso(u, v, zt)), (lv === 1 ? 6 : 8) + Math.round(r() * 5), FLW[k], lv >= 3); }
      gardener();                                                                   // jardineiro na ponta do caminho, na frente do canteiro (nada passa por cima dele)
      for (let i = 0; i < 2; i++) { const a = TT * Math.PI * 4 + i * 3, c = iso(0.6 + i * 0.8, 0.8 + i * 0.5, zt + 14), x = Math.round(c[0] + Math.cos(a) * 6), y = Math.round(c[1] + Math.sin(a * 1.5) * 3); b.pset(x, y, SUN[3]); b.pset(x + 1, y, DARK[0]); b.pset(x, y - 1, CLOTH[3]); }   // abelhas
      for (let i = 0; i < lv; i++) { const t = TT * Math.PI * 2 + i * 2.4, p = iso(1 + Math.cos(t) * 0.5, 1 + Math.sin(t * 2) * 0.35, zt + 22 + Math.sin(t * 3) * 4), x = Math.round(p[0]), y = Math.round(p[1]), op = Math.floor(TT * 16 + i) % 2, R = [SUN, PINK, TEAL][i % 3];   // borboletas voando sobre as flores
        b.pset(x, y, DARK[0]); b.pset(x, y + 1, DARK[0]); for (const d of [-1, 1]) { b.pset(x + d, y - (op ? 1 : 0), R[3]); if (!op) { b.pset(x + d * 2, y - 1, R[2]); b.pset(x + d, y + 1, R[2]); } } }
      if (lv >= 2) for (const f of [[0.2, 0.2], [1.8, 0.2]]) for (let i = 0; i < 3; i++) { const p = iso(f[0] + i * 0.12, f[1] + i * 0.1, 8); sphere(b, p[0], p[1], 5, LEAF); }
      if (lv >= 3) {
        for (const f of [[0.12, 0.5], [0.12, 1.5]]) post(b, iso(f[0], f[1]), 30, WOOD);
        const a = iso(0.12, 0.5, 30), c = iso(0.12, 1.5, 30); thick(b, t => lerp2(a, c, t), 3, WOOD[2], 40);
        for (let i = 0; i < 9; i++) { const p = lerp2(a, c, i / 8); sphere(b, p[0], p[1] + 2, 3.4, LEAF); if (i % 2) b.rect(p[0], p[1] + 3, p[0] + 2, p[1] + 5, PINK[3]); }
        lamp(b, iso(1.92, 1.25), 14);
      }
    }])),
    pool: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      const zt = lv === 3 ? 3.6 : 4, m = lv === 3 ? 0.5 : 0.28;
      if (lv === 3) { box(b, 0, 0, 3, 3, 0, zt, WOOD); for (let i = 1; i < 12; i++) { const a = iso(i * 0.25, 0, zt), c = iso(i * 0.25, 3, zt); b.line(a[0], a[1], c[0], c[1], WOOD[2]); } }
      else box(b, 0, 0, 3, 3, 0, zt, TILEW);
      const q = (a, z) => quadZ(a, a, 3 - a, 3 - a, z);
      fill(b, q(m, zt), () => WATER[0]);
      const wq = q(m + 0.12, zt - 0.6), ys = wq.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
      fill(b, wq, (x, y) => WATER[(((x - 2 * y) + Math.round(TT * 32)) % 32 + 32) % 32 < 4 ? 3 : y < y0 + (y1 - y0) * 0.18 ? 1 : 2]);   // água chapada com reflexos diagonais
      for (let i = 0; i < 3; i++) { const a = iso(0.9 + i * 0.5, 1 + i * 0.5, zt); for (let k = 0; k < 10; k++) b.pset(a[0] + k, a[1] - Math.round(Math.sin(k / 9 * Math.PI) * 1.5), WATER[4]); }
      if (lv === 1) { const p = iso(1.6, 1.3, zt - 0.6), sw = frm(2), x = p[0] + Math.round(wave(1) * 6); stampP(b, [x, p[1] + 16], MUS[3], 1, "idle", 0, -17); b.line(x + (sw ? -8 : 6), p[1] - 14, x + (sw ? -5 : 9), p[1] - 8, SKN[2]); ellF(b, x + (sw ? -8 : 8), p[1] - 1, 5, 1.6, WATER[4]); ringE(b, x, p[1] - 1, 10, 3, 1, (a, top) => (top ? null : CLOTH[3])); }   // nadador dando braçadas
      if (lv >= 2) {                                                                     // trampolim saindo da borda do fundo
        const A = [iso(0.1, 1.35, zt + 3), iso(0.1, 1.6, zt + 3), iso(0.85, 1.6, zt + 3 + wave(2) * 0.6), iso(0.85, 1.35, zt + 3 + wave(2) * 0.6)]; box(b, 0.05, 1.33, 0.2, 0.3, zt, zt + 3, METAL);
        fill(b, A, (x, y) => CLOTH[y < (A[0][1] + A[2][1]) / 2 ? 3 : 2]); b.line(A[1][0], A[1][1] + 1, A[2][0], A[2][1] + 1, TEAL[2]); }
      {
        const lp = iso(2.75, 0.3);
        for (const dx of [-2, 2]) { b.line(lp[0] + dx, lp[1] - 4, lp[0] + dx, lp[1] - 15, POLE[3]); b.pset(lp[0] + dx * 1.6, lp[1] - 16, POLE[3]); b.pset(lp[0] + dx * 2.3, lp[1] - 15, POLE[3]); }
        for (let k = 0; k < 3; k++) b.line(lp[0] - 2, lp[1] - 6 - k * 3, lp[0] + 2, lp[1] - 6 - k * 3, POLE[2]);
        if (lv >= 2) { const rc = iso(1.55, 1.7, zt + 0.2); ringE(b, rc[0], rc[1], 11, 5.5, 4, (a, top) => ((a > 0.3 && a < 1.1) || (a > -2.9 && a < -2.1) ? CLOTH : RED)[top ? 2 : 3]);
        const bl = iso(1, 2.15, 8 + wave(1) * 1.2); sphere(b, bl[0], bl[1], 4.4, SUN); }
      }
      if (lv >= 2) for (const [u, v, k, d] of [[1.25, 0.95, 2, 0], [2.05, 1.2, 0, 1]].slice(0, lv - 1)) { const p = iso(u, v, zt - 0.6), bob = Math.round(wave(1, u) * 1); stampP(b, [p[0], p[1] + 14 + bob], MUS[k], d, "cheer", frm(2), -14); ringE(b, p[0], p[1] - 1, 8, 2.6, 1, (aa, top) => (top ? null : WATER[4])); }   // banhistas brincando na água
      if (lv >= 3) {
        lounger(b, iso(0.35, 2.75), TEAL); sunbather(b, iso(0.35, 2.75), MUS[1]); lounger(b, iso(1.25, 2.85), RED);
        const pp = iso(2.8, 2.7); parasol(b, pp[0], pp[1], 22, 34, SUN);
        // torre de madeira no canto do deck: 4 pés, escada, plataforma com guarda-corpo e toldo listrado
        const T0 = 0.06, T1 = 0.5, TZ = 46, TW = FL(T0, T0, T1 - T0, T1 - T0);
        for (const f of [[T0, T0], [T0, T1], [T1, T1], [T1, T0]]) post(b, iso(f[0], f[1], zt), (TZ - zt) * SC, WOOD);
        for (let z = zt + 10; z < TZ - 4; z += 12) { const q = fq(TW, "R", 0, 1, z, z), p = fq(TW, "R", 0, 1, z + 9, z + 9); b.line(q[0][0], q[0][1], p[1][0], p[1][1], WOOD[2]); }   // travessas em X
        for (const u of [0.22, 0.78]) { const q = fq(TW, "L", u, u, zt, TZ); b.line(q[0][0], q[0][1], q[3][0], q[3][1], WOOD[1]); b.line(q[0][0] + 1, q[0][1], q[3][0] + 1, q[3][1], WOOD[3]); }
        for (let z = zt + 4; z < TZ - 1; z += 4) { const q = fq(TW, "L", 0.22, 0.78, z, z); b.line(q[0][0] + 1, q[0][1], q[1][0], q[1][1], WOOD[4]); }
        box(b, T0 - 0.04, T0 - 0.04, T1 - T0 + 0.08, T1 - T0 + 0.08, TZ, TZ + 2, WOOD);
        const TP = FL(T0 - 0.04, T0 - 0.04, T1 - T0 + 0.08, T1 - T0 + 0.08);
        for (const f of [[T0, T0], [T1, T0], [T1, T1], [T0, T1]]) post(b, iso(f[0], f[1], TZ + 2), 15 * SC, POLE);
        rail(b, TP, "L", TZ + 2, TZ + 8, 3);
        roof(b, T0, T0, T1 - T0, T1 - T0, TZ + 17, 7, 0.06, RED, "stripes", CLOTH);
        // tobogã: calha em meia-cana que faz uma curva aberta descendo até a piscina, com água correndo
        const bz = (a, c, d, e, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * c + 3 * m * t * t * d + t * t * t * e; };
        const PU = [T1 + 0.02, 2.2, 2.95, 2.15], PV = [0.28, 0.12, 0.85, 1.3], zA = TZ + 1, zB = zt + 0.6;
        const C = t => [bz(...PU, t), bz(...PV, t), zB + (zA - zB) * (1 - t) ** 1.35];
        const NS = 46, W = 0.085, H = 3.4, seg = [];
        for (let i = 0; i < NS; i++) {
          const t0 = i / NS, t1 = (i + 1) / NS, c0 = C(t0), c1 = C(t1), du = c1[0] - c0[0], dv = c1[1] - c0[1], l = Math.hypot(du, dv) || 1, nu = -dv / l * W, nv = du / l * W;
          const side = (c, sg, dz = 0) => iso(c[0] + nu * sg, c[1] + nv * sg, c[2] + dz), near = nu + nv > 0 ? 1 : -1;
          seg.push({ d: c0[0] + c1[0] + c0[1] + c1[1], i, c0, c1, side, near });
        }
        for (let i = 3; i < NS - 3; i += 6) { const c = C(i / NS), inPool = c[0] > m && c[0] < 3 - m && c[1] > m && c[1] < 3 - m, g = iso(c[0], c[1], inPool ? zt - 1 : zt); post(b, g, (c[2] - (inPool ? zt - 1 : zt)) * SC - 2, POLE); }   // pilares
        seg.sort((a, c) => a.d - c.d);
        for (const { i, c0, c1, side, near } of seg) {
          const f = -near;
          fill(b, [side(c0, f, H), side(c1, f, H), side(c1, f), side(c0, f)], () => SUN[3]);                                           // parede interna do fundo
          fill(b, [side(c0, f, 0.3), side(c1, f, 0.3), side(c1, near, 0.3), side(c0, near, 0.3)], (x, y) => WATER[((x + 2 * y + Math.round(TT * 24)) % 12 + 12) % 12 < 3 ? 4 : 3]);   // água descendo
          const band = ((i >> 2) & 1) ? SUN : RED;                                                                                        // listras na face externa
          fill(b, [side(c0, near, -1.6), side(c1, near, -1.6), side(c1, near, H), side(c0, near, H)], (x, y) => band[y < side(c0, near, H)[1] + 2 ? 3 : 2]);
          const a = side(c0, near, H), e = side(c1, near, H); b.line(a[0], a[1], e[0], e[1], band === SUN ? SUN[3] : RED[4]);           // borda clara
        }
        { const tt = TT, c = C(tt), p = iso(c[0], c[1], c[2] + 2.2), k = 1 + 0.6 * tt;          // banhista escorregando (sai do topo e cai na água a cada ciclo)
          if (tt < 0.97) { ellF(b, p[0] + 1, p[1] + 1, 3.6 * k, 2 * k, (x, y) => (y < p[1] + 1 ? FRUIT[0] : TEAL)[2]); sphere(b, p[0] - 1, p[1] - 3 * k, 2.6 * k, SKN); } }
        const sp = iso(PU[3] - 0.05, PV[3] + 0.08, zt);                                          // respingo onde cai na água
        ellF(b, sp[0], sp[1], 10, 4.5, WATER[4]); ellF(b, sp[0], sp[1], 6, 2.5, CLOTH[3]);
        for (let k = 0; k < 9; k++) { const a = Math.PI * (0.1 + 0.8 * k / 8), r2 = 5 + 3 * wave(1, k * 0.13), h = 4 + 5 * Math.abs(wave(1, k * 0.21)); b.rect(sp[0] + Math.cos(a) * r2 * 1.7, sp[1] - Math.sin(a) * r2 - h, sp[0] + Math.cos(a) * r2 * 1.7 + 1, sp[1] - Math.sin(a) * r2 - h + 1, CLOTH[3]); }
      }
    }])),
    fountain: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      const G = lv >= 2 ? GOLD : STONE, base = lv === 1 ? STONE : CREAM;
      if (lv === 1) { const c = iso(1, 1); cyl(b, c, 38 * SC, 7, STONE); const w = iso(1, 1, 7.2); ellF(b, w[0], w[1], 33 * SC, 16 * SC, (x, y) => WATER[((((x - 2 * y) + Math.round(TT * 30)) % 30) + 30) % 30 < 3 ? 4 : y < w[1] - 4 ? 3 : 2]); const ph = TT; for (const k of [0, 0.5]) { const f = (ph + k) % 1; ringE(b, w[0], w[1] + 1, 6 + f * 14, 3 + f * 7, 1, () => WATER[f < 0.6 ? 4 : 3]); } }
      else box(b, 0.05, 0.05, 1.9, 1.9, 0, 6, base);
      if (lv >= 2) box(b, 0.05, 0.05, 1.9, 1.9, 5.6, 7, GOLD);
      const wq = quadZ(0.3, 0.3, 1.7, 1.7, 6.4); if (lv > 1) fill(b, wq, (x, y) => WATER[(((x - 2 * y) + Math.round(TT * 30)) % 30 + 30) % 30 < 4 ? 3 : 2]);
      const m = iso(1, 1, 6.4); if (lv > 1) for (const rr of [18, 26]) ringE(b, m[0], m[1] + 3, rr, rr / 2, 1, () => WATER[4]);
      if (lv === 1) {                                                // fonte redonda: coluna, tigela e jatos em arco
        const tp = iso(1, 1, 24); cyl(b, iso(1, 1, 7), 3.6, 17, STONE); ellF(b, tp[0], tp[1] + 1, 10, 4.2, (x, y) => STONE[y < tp[1] + 1 ? 4 : 1]); ellF(b, tp[0], tp[1], 8, 3, (x, y) => WATER[((x + Math.round(TT * 16)) & 7) ? 3 : 4]);
        cyl(b, [tp[0], tp[1] - 1], 1.4, 6, STONE);
        for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) { const f = (TT + k / 6) % 1, a = j * Math.PI / 2 + Math.PI / 4, x = tp[0] + Math.cos(a) * (2 + f * 18), y = tp[1] - 7 + Math.sin(a) * (1 + f * 8) - Math.sin(f * Math.PI) * 9 + f * 12; b.pset(x, y, WATER[f < 0.5 ? 4 : 3]); }
        return;
      }
      box(b, 0.72, 0.72, 0.56, 0.56, 6, 20, G); box(b, 0.6, 0.6, 0.8, 0.8, 20, 24, GOLD);
      const uq = quadZ(0.68, 0.68, 1.32, 1.32, 24.2); fill(b, uq, () => WATER[3]);
      for (const [ua, va, ub, vb, du, dv] of [[0.62, 1.4, 1.38, 1.4, 0, 1], [1.4, 0.62, 1.4, 1.38, 1, 0]]) { const n = 40; for (let i = 0; i <= n; i++) { const t = i / n, u = ua + (ub - ua) * t, v = va + (vb - va) * t, A = iso(u + du * 0.03, v + dv * 0.03, 20), B = iso(u + du * 0.16, v + dv * 0.16, 6.6), x = Math.round(A[0]); if (x === Math.round(iso(ua + (ub - ua) * (i - 1) / n, va + (vb - va) * (i - 1) / n, 20)[0]) && i) continue;
          for (let y = Math.round(A[1]); y <= B[1]; y++) { const ff = (y - A[1]) / Math.max(1, B[1] - A[1]), xx = Math.round(A[0] + (B[0] - A[0]) * ff * ff), ph = (y - Math.floor(TT * 24) + x * 3) % 6; if ((x + y) & 1 || ph < 2) b.pset(xx, y, WATER[ph < 2 ? 4 : 3]); }
          if (i % 4 === 0) { const sp = Math.floor(TT * 8 + i) % 3; b.pset(Math.round(B[0]) + sp - 1, Math.round(B[1]) - 1, WATER[4]); } } }   // cortinas de água caindo das bordas da taça
      box(b, 0.88, 0.88, 0.24, 0.24, 24, 36, GOLD);
      if (lv === 2) { const t = iso(1, 1, 40); sphere(b, t[0], t[1], 4.6, GOLD); return; }
      box(b, 0.8, 0.8, 0.4, 0.4, 36, 40, GOLD); box(b, 0.92, 0.92, 0.16, 0.16, 40, 56, GOLD);
      const t = iso(1, 1, 60); sphere(b, t[0], t[1], 5.6, GOLD);
      const s = iso(1, 1, 69); for (let k = -4; k <= 4; k++) { b.pset(s[0] + k, s[1], SUN[3 - (Math.abs(k) > 2 ? 1 : 0)]); b.pset(s[0], s[1] + k, SUN[3 - (Math.abs(k) > 2 ? 1 : 0)]); }
      [[0.05, 0.05], [1.75, 0.05], [1.75, 1.75], [0.05, 1.75]].forEach(f => { box(b, f[0], f[1], 0.2, 0.2, 6, 22, CREAM); box(b, f[0] - 0.02, f[1] - 0.02, 0.24, 0.24, 22, 24, GOLD); const p = iso(f[0] + 0.1, f[1] + 0.1, 28); sphere(b, p[0], p[1], 3.4, GOLD); });
    }])),
    dock: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      const CRATE = crateR;
      const zt = 9, N = 11, r = P.rng(21);
      // estacas (atrás primeiro) com ondinhas animadas na base
      const piles = [[0.08, 0.08], [1.0, 0.08], [1.92, 0.08], [0.08, 1.0], [0.08, 1.92], [1.0, 1.92], [1.92, 1.92], [1.92, 1.0]].sort((p, q) => p[0] + p[1] - q[0] - q[1]);
      const pile = ([u, v]) => { const g = iso(u, v); ellF(b, g[0] + 1, g[1] + 1, 5, 2.2, (x, y) => SANDW[y > g[1] + 1 ? 1 : 2]); cyl(b, g, 2.4, zt, WOOD); ellF(b, g[0], g[1] + 1, 3.2, 1.2, (x, y) => SANDW[x < g[0] ? 4 : 3]); };   // estaca fincada na areia
      piles.filter(p => p[0] + p[1] < 2.5).forEach(pile);
      // viga e tábuas: cada tábua com tom próprio, fresta escura, veio e pregos
      box(b, 0.04, 0.04, 1.92, 1.92, zt - 3, zt - 1, WOOD, { L: [0.3, 0.3], R: [0.18, 0.18], T: 0.3 });
      for (let i = 0; i < N; i++) {
        const v0 = 0.04 + i * 1.92 / N, v1 = v0 + 1.92 / N - 0.02, k = [3, 4, 3, 2, 4][Math.floor(r() * 5)], q = quadZ(0.04, v0, 1.96, v1, zt);
        fill(b, q, (x, y) => WOOD[P.hash(Math.floor(x / 7), i, 3) < 0.15 ? k - 1 : k]);
        const a = lerp2(q[0], q[3], 0.5), c = lerp2(q[1], q[2], 0.5); for (let t = 0.1; t < 0.9; t += 0.06) if (P.hash(Math.round(t * 50), i, 5) < 0.35) b.pset(Math.round(a[0] + (c[0] - a[0]) * t), Math.round(a[1] + (c[1] - a[1]) * t), WOOD[k - 1]);
        for (const u of [0.1, 1.9]) { const n = iso(u, (v0 + v1) / 2, zt); b.pset(Math.round(n[0]), Math.round(n[1]), WOOD[0]); }
        const e0 = iso(0.04, v1, zt), e1 = iso(1.96, v1, zt); b.line(e0[0], e0[1], e1[0], e1[1], WOOD[1]);                // fresta
        const f = faceQ(1.96, v0, 0, v1 - v0, "R", 0, 1, zt - 1.6, zt); fill(b, [iso(1.96, v0, zt), iso(1.96, v1, zt), iso(1.96, v1, zt - 1.6), iso(1.96, v0, zt - 1.6)], () => WOOD[k - 2]);   // ponta da tábua
      }
      fill(b, [iso(0.04, 1.96, zt), iso(1.96, 1.96, zt), iso(1.96, 1.96, zt - 1.6), iso(0.04, 1.96, zt - 1.6)], () => WOOD[2]);   // tábua lateral
      piles.filter(p => p[0] + p[1] >= 2.5).forEach(pile);
      const post = (u, v, h) => { const g = iso(u, v, zt); cyl(b, g, 2.2, h, WOOD); return [g[0], g[1] - h]; };
      // cabeço com corda enrolada
      const bo = iso(1.6, 1.75, zt); cyl(b, bo, 2.2, 3, METAL); ellF(b, bo[0] - 6, bo[1] + 1, 4, 2, ROPE[1]); ringE(b, bo[0] - 6, bo[1] + 1, 4, 2, 1, (a, top) => ROPE[top ? 2 : 0]); ellF(b, bo[0] - 6, bo[1] + 1, 1.5, 0.8, ROPE[0]);
      const lb = post(0.15, 0.15, 14); ringE(b, lb[0], lb[1] + 5, 5, 5, 2, (a, top) => ((Math.floor((a + 3.2) / 0.785) & 1) ? CLOTH : RED)[top ? 3 : 2]);   // boia
      if (lv >= 2) {
        const p2 = post(0.15, 1.85, 14), p3 = post(1.85, 1.85, 14), p4 = post(1.85, 0.15, 14);
        for (const [a, c] of [[lb, p2], [p2, p3], [p3, p4]]) { const sag = 3 + wave(1, a[0] * 0.01) * 0.6; for (let k = 0; k <= 48; k++) { const t = k / 48; b.pset(a[0] + (c[0] - a[0]) * t, a[1] + 2 + (c[1] - a[1]) * t + sag * 4 * t * (1 - t), ROPE[k % 3 ? 1 : 2]); } }   // corda balançando
        const crate = (u, v, s, z0) => { box(b, u, v, s, s, z0, z0 + s * 22, CRATE); const X = FL(u, v, s, s); for (const sd of ["L", "R"]) { const q = fq(X, sd, 0.08, 0.92, z0 + 1, z0 + s * 22 - 1); b.line(q[0][0], q[0][1], q[2][0], q[2][1], WOOD[1]); b.line(q[1][0], q[1][1], q[3][0], q[3][1], WOOD[1]); } };
        crate(1.2, 0.3, 0.42, zt); crate(1.25, 0.35, 0.32, zt + 9.2);
        const br = iso(0.55, 1.3, zt); cyl(b, br, 4.4, 10, WOOD); for (const h of [2, 8]) ringE(b, br[0], br[1] - h, 4.6, 2.2, 1, (a, top) => (top ? null : METAL[2]));
        const fl = 0.75 + 0.25 * wave(3); lamp(b, [p3[0], p3[1]], 10); if (fl > 0.9) b.pset(p3[0], p3[1] - 13, CLOTH[3]);
      }
      if (lv >= 3) {
        const bob = Math.round(wave(1) * 1.2), h = iso(2.45, 0.95, 0); h[1] += bob;                                    // bote amarrado
        fill(b, [[h[0] - 16, h[1] - 10], [h[0] + 8, h[1] + 2], [h[0] + 14, h[1] - 2], [h[0] + 12, h[1] + 4], [h[0] + 4, h[1] + 8], [h[0] - 14, h[1] - 3]], (x, y) => RED[y < h[1] - 2 - (x - h[0]) * 0.45 ? 3 : 1]);
        fill(b, [[h[0] - 13, h[1] - 9], [h[0] + 8, h[1] + 0.5], [h[0] + 12, h[1] - 1.5], [h[0] - 9, h[1] - 10]], () => WOOD[1]);
        b.line(h[0] - 4, h[1] - 6, h[0] + 6, h[1] - 9, WOOD[3]); b.line(h[0] - 14, h[1] - 3, h[0] + 12, h[1] + 4, CLOTH[3]);
        const rr = iso(1.9, 1.0, zt); for (let k = 0; k <= 20; k++) { const t = k / 20; b.pset(rr[0] + (h[0] - 14 - rr[0]) * t, rr[1] + (h[1] - 6 - rr[1]) * t + 3 * 4 * t * (1 - t), ROPE[1]); }
        const fp = iso(0.4, 0.4, zt); b.line(fp[0], fp[1], fp[0], fp[1] - 30, WOOD[1]);                               // bandeira tremulando
        for (let k = 0; k < 12; k++) { const w = Math.round(wave(1, -k / 14) * 1.5); for (let j = 0; j < 6; j++) b.pset(fp[0] + 1 + k, fp[1] - 30 + j + w, (j < 3 ? RED : TEAL)[k < 6 ? 3 : 2]); }
      }
      { const p = iso(1.72, 0.3, zt), sw = frm(2), FISH = { skin: [28, 50, 62], hair: [25, 35, 20], style: 1, shirt: [200, 45, 50], pants: [35, 30, 45], hat: 3 };   // pescador na ponta do cais
        stampP(b, p, FISH, 0, "idle", sw); const hd = [p[0] + 7, p[1] - 16], tip = [hd[0] + 22, hd[1] - 22 + Math.round(wave(1) * 1)];
        b.line(hd[0], hd[1], tip[0], tip[1], WOOD[3]); b.line(hd[0] + 1, hd[1], tip[0] + 1, tip[1], WOOD[1]); b.pset(hd[0] + 3, hd[1] - 2, DARK[0]);
        const bob = Math.round(wave(1, 0.3) * 1.2), bb = [tip[0] + 9, iso(2.3, 0.3, 0)[1] + 4 + bob]; for (let k = 0; k <= 20; k++) { const t = k / 20; b.pset(tip[0] + (bb[0] - tip[0]) * t, tip[1] + (bb[1] - tip[1]) * t * t, CLOTH[2]); }
        ellF(b, bb[0], bb[1], 1.6, 1.6, (x, y) => (y < bb[1] ? RED[3] : CLOTH[3])); if (frm(4) === 0) ringE(b, bb[0], bb[1] + 1, 4, 1.5, 1, (a, top) => (top ? null : CLOTH[3]));
        const bk = iso(1.45, 0.4, zt); cyl(b, bk, 3.8, 5, TEAL); ringE(b, bk[0], bk[1] - 5, 3.8, 1.6, 1, (a, top) => TEAL[top ? 3 : 1]); ellF(b, bk[0], bk[1] - 5, 2.8, 1, WATER[3]); if (sw) b.line(bk[0] - 1, bk[1] - 6, bk[0] + 1, bk[1] - 8, METAL[3]); }   // balde com o peixe pulando
      if (lv < 3) { const g = iso(1.92, 1.92, zt), x = g[0], y = g[1] - 1; ellF(b, x, y - 3, 3, 2, CLOTH[3]); b.line(x - 3, y - 3, x + 1, y - 3, METAL[2]); ellF(b, x + 2, y - 6, 1.6, 1.6, CLOTH[3]); b.pset(x + 4, y - 6, SUN[3]); b.pset(x + 2, y - 7, DARK[0]); b.line(x, y - 1, x, y, SUN[2]); }   // gaivota pousada na estaca
    }])),
  });
  Object.assign(FPB, { bar: 2, garden: 2, pool: 3, fountain: 2, dock: 2 });
  Object.assign(HGT, { bar: [62, 78, 98], garden: [44, 52, 74], pool: [24, 34, 70], fountain: [58, 76, 104], dock: [48, 56, 70] });
  /* ---------- lote 4: heliponto, hotel, vulcão, rocha, restaurante, spa, farol ---------- */
  const ASPH = ramp(5, 215, 0.08, [0.3, 0.68], 10), ROCK = ramp(6, 26, 0.12, [0.18, 0.62], 25), LAVA = ramp(4, 24, 1, [0.4, 0.72], 22);
  const AQUA = ramp(5, 182, 0.55, [0.3, 0.78], 20), LOTUS = ramp(3, 330, 0.7, [0.6, 0.85], 10), METAL = ramp(4, 220, 0.1, [0.14, 0.4], 10);
  // elipse girada com cor por ponto local (u em -1..1 ao longo, v em -1..1 de lado)
  function ellR(b, cx, cy, rx, ry, rot, fn) {
    const c = Math.cos(rot), s = Math.sin(rot), R = Math.max(rx, ry);
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
      if (u * u + v * v <= 1) b.pset(x, y, fn(u, v));
    }
  }
  function flatPool(b, u, v, w, h, zt, R) {
    fill(b, quadZ(u, v, u + w, v + h, zt), () => ASPH[0]);
    const q = quadZ(u + 0.1, v + 0.1, u + w - 0.1, v + h - 0.1, zt - 0.5); fill(b, q, (x, y) => R[(((x - 2 * y) + Math.round(TT * 30)) % 30 + 30) % 30 < 4 ? 3 : 2]);
  }
  function table(b, p, R) {
    for (const d of [-9, 9]) { b.line(p[0] + d, p[1] - 2, p[0] + d, p[1] - 6, WOOD[1]); ellF(b, p[0] + d, p[1] - 6.5, 3, 1.5, WOOD[2]); }
    cyl(b, p, 3, 7, WOOD); ellF(b, p[0], p[1] - 7.4, 6, 3, (x, y) => R[y < p[1] - 8 ? 3 : 2]);
  }
  function bush(b, p, r) { sphere(b, p[0], p[1], r, LEAF); }
  // texto pequeno inclinado na face R (sobe para a direita 1 px a cada 2)
  function faceText(b, X, side, u, z, str, col) {
    const t = new P.Buf(str.length * 6 + 2, 8), tw = P.text(t, 0, 0, str, [255, 255, 255], 1) - 1;
    const o = fq(X, side, u, u, z, z)[0], k = side === "R" ? -0.5 : 0.5;
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (t.px[y * t.w + x] >>> 24) { const dx = x - (tw >> 1), lc = Math.floor(x / 4) * 4 + 1 - (tw >> 1); b.pset(o[0] + dx, o[1] - 4 + y + Math.round(lc * k), col); }   // cada letra sobe em bloco: o glifo não deforma
  }

  Object.assign(HAND, {
    heli: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      box(b, 0, 0, 3, 3, 0, 3.4, ASPH); box(b, 0.08, 0.08, 2.84, 2.84, 3.4, 3.8, ASPH, { L: [0.4, 0.4], R: [0.3, 0.3], T: 0.55 });
      const pad = (u, v) => iso(1.5 + u, 1.5 + v, 3.8);
      for (let i = 0; i < 4; i++) { const cs = [[-1.36, -1.36], [1.36, -1.36], [1.36, 1.36], [-1.36, 1.36]], a = pad(...cs[i]), c = pad(...cs[(i + 1) % 4]); thick(b, t => lerp2(a, c, t), 2, SUN[2], 60); }
      for (let i = 0; i < 200; i++) { const a = i / 200 * 6.283, p = pad(Math.cos(a) * 1.14, Math.sin(a) * 1.14); b.rect(p[0], p[1], p[0] + 2, p[1] + 1, CLOTH[3]); }
      for (const q of [[-0.5, -0.55, -0.33, 0.55], [0.33, -0.55, 0.5, 0.55], [-0.5, -0.09, 0.5, 0.08]]) fill(b, [pad(q[0], q[1]), pad(q[2], q[1]), pad(q[2], q[3]), pad(q[0], q[3])], () => CLOTH[3]);
      if (lv >= 2) {
        const w = iso(2.7, 0.35); b.line(w[0], w[1], w[0], w[1] - 30, POLE[2]);
        fill(b, [[w[0] + 1, w[1] - 30], [w[0] + 14, w[1] - 28], [w[0] + 14, w[1] - 22], [w[0] + 1, w[1] - 20]], (x, y) => (((x - w[0]) >> 2) & 1 ? CLOTH : FRUIT[0])[2]);
        cyl(b, iso(0.3, 2.6, 3.8), 4, 10, ramp(4, 210, 0.7, [0.3, 0.6])); cyl(b, iso(0.65, 2.7, 3.8), 4, 10, RED);
      }
      // helicóptero em volume (P.solid), alinhado ao eixo u do mapa; rotor e luzes animados
      const hb = iso(1.66, 1.66, 3.8), s = 1.4 * SC, DU = [0.894, 0.447], DV = [-0.894, 0.447], at = (u, v, z) => [hb[0] + (DU[0] * u + DV[0] * v) * s, hb[1] + (DU[1] * u + DV[1] * v - z) * s];
      const darken = (x, y) => { const c = b.get(x, y), R = rampOf.get(c); return R ? R[Math.max(0, R.indexOf(c) - ((x + y) & 1 ? 1 : 2))] : c; };   // sombra = um/dois tons abaixo do que já está pintado
      ellF(b, hb[0] - 4 * s, hb[1] + 1, 21 * s, 7.5 * s, darken);
      for (const v of [-4.6, 4.6]) {                                                          // esquis com ponta curvada + suportes
        const a = at(-8, v, 0.6), c = at(9, v, 0.6), cu = at(11.5, v, 2.4); thick(b, t => lerp2(a, c, t), 1.8, METAL[1], 40); thick(b, t => lerp2(c, cu, t), 1.8, METAL[1], 10);
        for (const u of [-4.5, 4.5]) { const p = at(u, v, 0.6), q = at(u, v * 0.45, 7.5); thick(b, t => lerp2(p, q, t), 1.4, METAL[0], 16); }
      }
      const body = at(1, 0, 11);
      P.solid(b, [P.cap(...at(-6, 0, 12.5), ...at(-25, 0, 14), 2.8 * s, 1.1 * s)], RED, { gloss: 0.3 });     // cauda fina
      fill(b, [at(-21, -4.5, 14), at(-19, -4.5, 14), at(-19, 4.5, 14), at(-21, 4.5, 14)], () => RED[2]);       // estabilizador horizontal
      fill(b, [at(-23, 0, 13), at(-25.5, 0, 13), at(-28.5, 0, 23), at(-27, 0, 23.5)], (x, y) => RED[x & 1 ? 3 : 2]);   // deriva inclinada
      { const e = at(-26.5, 0.6, 16), ta = TT * Math.PI * 2 * 4; for (let i = 0; i < 2; i++) { const a = ta + i * Math.PI; b.line(e[0], e[1], e[0] + Math.cos(a) * 4.5 * s, e[1] + Math.sin(a) * 4.5 * s, METAL[0]); } ellF(b, e[0], e[1], 1.2, 1.2, METAL[2]); }   // rotor de cauda
      P.solid(b, [P.ell(body[0], body[1], 11 * s, 7.2 * s, 0.46), P.ell(...at(-4, 0, 13), 7 * s, 5.4 * s, 0.46), P.ell(...at(-1.5, 0, 17.5), 5 * s, 3 * s, 0.46)], RED, { gloss: 0.5 });
      for (let y = Math.floor(body[1] - 12 * s); y < body[1] + 10 * s; y++) for (let x = Math.floor(body[0] - 15 * s); x < body[0] + 13 * s; x++) {   // barriga branca + faixa amarela
        const c = b.get(x, y); if (!RED.includes(c)) continue; const d = (y - body[1]) - (x - body[0]) * 0.5, i = RED.indexOf(c);
        if (d > 3.8 * s) b.pset(x, y, CLOTH[Math.max(0, Math.min(3, i - 1))]); else if (d > 2.2 * s) b.pset(x, y, SUN[i > 2 ? 3 : 2]);
      }
      { const ex = at(-6, 2.4, 16); ellF(b, ex[0], ex[1], 1.6 * s, 1.1 * s, METAL[0]); ellF(b, ex[0] - 0.4, ex[1] - 0.3, 0.9 * s, 0.6 * s, DARK[0]); }   // escape
      P.solid(b, [P.ell(...at(6.5, 0, 12.5), 6 * s, 5 * s, 0.46)], GLASS, { gloss: 0.9 });                                                  // cabine de vidro
      { const f = at(6, 4, 12.5); b.line(f[0] - 3 * s, f[1] - 3 * s, f[0] - 3 * s, f[1] + 2 * s, RED[1]); }                                // montante da porta
      const wd = at(-1, 3.6, 12); fill(b, [[wd[0] - 2 * s, wd[1] - 2 * s], [wd[0] + 2 * s, wd[1] - 4 * s], [wd[0] + 2 * s, wd[1] - 1 * s], [wd[0] - 2 * s, wd[1] + 1 * s]], (x, y) => GLASS[y < wd[1] - 2 * s ? 3 : 1]);   // janela da porta
      const m0 = at(-1.5, 0, 19), hub = at(-1.5, 0, 23); thick(b, t => lerp2(m0, hub, t), 2.4, METAL[1], 10);
      const L = 23, rx = L * s * 1.264, ry = L * s * 0.632;          // disco do rotor girando: brilho translúcido só sobre o que já está pintado
      for (let y = Math.floor(hub[1] - ry); y <= hub[1] + ry; y++) for (let x = Math.floor(hub[0] - rx); x <= hub[0] + rx; x++) {
        const q = ((x - hub[0]) / rx) ** 2 + ((y - hub[1]) / ry) ** 2, c = b.get(x, y); if (q > 1 || !(c >>> 24)) continue;
        const al = q > 0.86 ? 0.32 : 0.16; b.pset(x, y, P.col(P.mix(P.unpack(c), [230, 234, 242], al)));
      }
      const ra = -0.6 + TT * Math.PI * 2 / 2;                               // 2 pás: meia volta por ciclo = laço perfeito
      for (let i = 0; i < 2; i++) for (const [off, col, w] of [[-0.22, METAL[3], 1], [-0.11, METAL[2], 1], [0, METAL[0], 2]]) { const a = ra + i * Math.PI + off, e = [hub[0] + (DU[0] * Math.cos(a) + DV[0] * Math.sin(a)) * L * s, hub[1] + (DU[1] * Math.cos(a) + DV[1] * Math.sin(a)) * L * s]; if (w === 1) b.line(hub[0], hub[1], e[0], e[1], col); else thick(b, t => lerp2(hub, e, t), 2, col, 50); }
      ellF(b, hub[0], hub[1], 2.6, 1.7, METAL[2]); b.pset(hub[0] - 1, hub[1] - 1, METAL[3]);
      const on = TT < 0.5; [[0.12, 0.12], [2.88, 0.12], [2.88, 2.88], [0.12, 2.88]].forEach(([u, v], i) => { const p = iso(u, v, 4); b.rect(p[0] - 1, p[1] - 2, p[0] + 1, p[1], (on === !!(i % 2) ? RED : SUN)[3]); });   // luzes do heliponto
      for (let i = 1; i < 6; i++) for (const [u, v] of [[i / 2, 0.12], [2.88, i / 2], [i / 2, 2.88], [0.12, i / 2]]) { const p = iso(u, v, 4), k = (i + Math.floor(TT * 6)) % 6 === 0; b.rect(p[0] - 1, p[1] - 1, p[0], p[1], k ? CLOTH[3] : LEAF[3]); b.pset(p[0] - 1, p[1] + 1, DARK[1]); }   // balizas verdes na borda, com o pulso de luz correndo em volta
      if (lv >= 2) { const pl = iso(2.15, 2.6, 3.8); stampP(b, pl, { skin: [28, 50, 62], hair: [25, 30, 15], style: 0, shirt: [210, 15, 92], pants: [220, 35, 22], hat: 1 }, 1, "idle", 0);   // piloto acenando e passageira com mala
        const ps = iso(2.7, 2.05, 3.8); stampP(b, ps, MUS[1], 1, "cheer", frm(2)); box(b, 2.62, 2.2, 0.12, 0.08, 3.8, 9, ramp(4, 200, 0.5, [0.25, 0.55], 10)); }
    }])),
    hotel: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      const F = [3, 5, 7][lv - 1], z1 = [47, 71, 95][lv - 1], r = P.rng(7 + lv), X = FL(0.14, 0.14, 2.72, 2.72);
      const WALL = lv === 1 ? CREAM : ramp(5, 36, 0.5, [0.6, 0.9], 15), TRIM = lv === 1 ? TERRA : TEAL;
      box(b, 0.06, 0.06, 2.88, 2.88, 0, 3, STONE); box(b, X.x, X.y, X.w, X.h, 3, z1, WALL);
      for (const f of ["L", "R"]) for (let fl = 0; fl < F; fl++) {
        const z0 = 15 + fl * 12;
        { const bq = fq(X, f, 0, 1, z0 - 3.2, z0 - 1.8); fill(b, bq, () => (lv >= 2 ? TEAL : WALL)[lv >= 2 ? 2 : 1]); const sq = fq(X, f, 0, 1, z0 - 3.2, z0 - 3.2); b.line(sq[0][0], sq[0][1] + 1, sq[1][0], sq[1][1] + 1, WALL[0]); }   // laje entre andares (no vão entre janelas) + sombra
        for (let kk = 0; kk < 4; kk++) { const u0 = 0.11 + kk * 0.22; win(b, X, f, u0, u0 + 0.13, z0, z0 + 7, r() < 0.35);
          if (lv === 1) { const fb = fq(X, f, u0 - 0.02, u0 + 0.15, z0 - 2.6, z0 - 0.6); fill(b, fb, (x, y) => TERRA[y < fb[3][1] + 2 ? 3 : 1]); for (let i = 0; i < 6; i++) { const q = fq(X, f, u0 + i * 0.026, u0 + i * 0.026, z0 + 0.4, z0 + 0.4)[0]; b.rect(q[0], q[1], q[0] + 1, q[1] + 1, LEAF[i & 1 ? 2 : 3]); if (i % 2 === 0) b.rect(q[0], q[1] - 2, q[0] + 1, q[1] - 1, (i & 2 ? PINK : RED)[3]); } }   // floreira sob a janela da pousada
          else { const sl = fq(X, f, u0 - 0.03, u0 + 0.16, z0 - 1.3, z0 - 1.3); b.line(sl[0][0], sl[0][1], sl[1][0], sl[1][1], CLOTH[3]); b.line(sl[0][0], sl[0][1] + 1, sl[1][0], sl[1][1] + 1, WALL[0]);   // sacada: piso, corrimão e balaústres de vidro
            const gq = fq(X, f, u0 - 0.03, u0 + 0.16, z0 - 1, z0 + 2.4); fill(b, gq, (x, y) => (((x + y) & 3) ? null : GLASS[3])); const tr = fq(X, f, u0 - 0.03, u0 + 0.16, z0 + 2.6, z0 + 2.6); b.line(tr[0][0], tr[0][1], tr[1][0], tr[1][1], METAL[2]);
            for (const uu of [u0 - 0.03, u0 + 0.065, u0 + 0.16]) { const q = fq(X, f, uu, uu, z0 - 1, z0 + 2.6); b.line(q[0][0], q[0][1], q[3][0], q[3][1], METAL[1]); } }
        }
      }
      const dq = fq(X, "L", 0.38, 0.62, 3, 9.4); fill(b, dq, (x, y) => GLASS[y < dq[3][1] + 4 ? 3 : 2]); { const m = fq(X, "L", 0.5, 0.5, 3, 9.4); b.line(m[0][0], m[0][1], m[3][0], m[3][1], METAL[1]); }
      for (const f of ["L", "R"]) for (const [u0, u1] of (f === "L" ? [[0.08, 0.3], [0.7, 0.92]] : [[0.08, 0.3], [0.7, 0.92]])) win(b, X, f, u0, u1, 3.5, 9, true);   // vitrines do térreo
      { const ye = X.y + X.h, ux = u => X.x + X.w * u, A = [iso(ux(0.32), ye, 12.4), iso(ux(0.68), ye, 12.4), iso(ux(0.68), ye + 0.1, 10.6), iso(ux(0.32), ye + 0.1, 10.6)];   // marquise saindo da parede
        fill(b, A, (x, y) => RED[(Math.floor((x - A[0][0]) / 5) & 1) ? 4 : 2]);
        for (let i = 0; i <= 8; i++) { const p = iso(ux(0.32 + 0.36 * i / 8), ye + 0.1, 10.6); b.rect(p[0], p[1], p[0] + 1, p[1] + 1 + (i & 1), RED[i & 1 ? 1 : 3]); }   // franja
        for (const u of [0.33, 0.67]) { const p = iso(ux(u), ye + 0.09, 3), q = iso(ux(u), ye + 0.09, 10.6); b.line(p[0], p[1], q[0], q[1], METAL[1]); } }
      { const ye = X.y + X.h, ux = u => X.x + X.w * u;                                            // tapete na entrada, hóspede chegando com mala e mensageiro
        if (lv >= 2) { const cq = quadZ(ux(0.43), ye, ux(0.57), ye + 0.28, 3.05); fill(b, cq, (x, y) => RED[((x + y) & 7) ? 2 : 1]); b.line(cq[3][0], cq[3][1], cq[2][0], cq[2][1], GOLD[2]); }
        const g = iso(ux(0.28), ye + 0.3, 3); stampP(b, g, MUS[0], 1, "idle", 0); box(b, ux(0.2), ye + 0.36, 0.07, 0.04, 3, 7, ramp(4, 200, 0.5, [0.25, 0.55], 10)); { const h = iso(ux(0.235), ye + 0.38, 7.6); b.line(h[0] - 1, h[1], h[0] + 1, h[1], DARK[1]); }
        if (lv >= 2) { const m = iso(ux(0.72), ye + 0.26, 3); stampP(b, m, { skin: [26, 45, 50], hair: [20, 30, 12], style: 0, shirt: [0, 70, 38], pants: [0, 0, 15], hat: 1 }, 0, "idle", 0); } }
      box(b, 0.06, 0.06, 2.88, 2.88, z1, z1 + 6, TRIM);
      { const zr = z1 + 6, gq = quadZ(0.2, 0.2, 2.8, 2.8, zr);                                  // laje com mureta: brita, sombra da mureta, ar-condicionado e caixa d'água
        fill(b, gq, (x, y) => STONE[P.hash(x, y, 9) < 0.05 ? 1 : P.hash(x, y, 4) < 0.05 ? 4 : 3]);
        const a = iso(0.2, 2.8, zr), c = iso(0.2, 0.2, zr), d = iso(2.8, 0.2, zr); b.line(a[0], a[1], c[0], c[1], STONE[0]); b.line(c[0], c[1], d[0], d[1], STONE[0]); b.line(a[0], a[1] + 1, c[0], c[1] + 1, STONE[1]); b.line(c[0], c[1] + 1, d[0], d[1] + 1, STONE[1]);
        for (const [u, v] of [[0.32, 0.34], [0.32, 0.72], [0.72, 0.34]]) {
          box(b, u, v, 0.26, 0.26, zr, zr + 5, METAL);
          const f = iso(u + 0.13, v + 0.13, zr + 5); ellF(b, f[0], f[1], 4.5, 2.2, METAL[0]);
          const ang = TT * Math.PI * 2 * 2; for (let k = 0; k < 2; k++) { const an = ang + k * Math.PI; b.line(f[0], f[1], Math.round(f[0] + Math.cos(an) * 4), Math.round(f[1] + Math.sin(an) * 2), METAL[2]); }
        }
        if (lv === 3) { flatPool(b, 0.45, 2.34, 1.7, 0.36, zr + 0.2, WATER); const l0 = iso(2.1, 2.4, zr); for (const dx of [-2, 2]) b.line(l0[0] + dx, l0[1], l0[0] + dx, l0[1] - 7, POLE[3]); }   // piscina de raia no terraço, antes da cobertura
        const tk = iso(2.4, 0.5, zr), lg = 7 * SC; for (const [dx, dy] of [[-6, -1], [6, -1], [0, 3]]) b.line(tk[0] + dx * SC, tk[1] + dy, tk[0] + dx * SC, tk[1] + dy - lg, METAL[0]);
        cyl(b, [tk[0], tk[1] - lg], 8 * SC, 10 * SC, TEAL); for (let k = 1; k < 3; k++) { const yy = tk[1] - lg - k * 3.4 * SC; for (let x = -8 * SC + 1; x < 8 * SC; x++) b.pset(tk[0] + x, yy + Math.round(Math.sqrt(1 - (x / (8 * SC)) ** 2) * 4 * SC), TEAL[1]); }
      }
      let top = z1 + 6;
      const STR = FL(1.7, 1.7, 0.5, 0.5), stair = (h) => { box(b, STR.x, STR.y, STR.w, STR.h, top, top + h, WALL); door(b, STR, "L", 0.3, 0.7, top, top + h - 2, METAL); box(b, STR.x - 0.03, STR.y - 0.03, STR.w + 0.06, STR.h + 0.06, top + h, top + h + 1, TRIM); };   // casa de máquinas da escada, com porta
      if (lv === 1) { stair(7); top += 8; }
      else {
        const PH = FL(0.75, 0.75, 1.5, 1.5); box(b, PH.x, PH.y, PH.w, PH.h, top, top + 14, WALL);
        for (const f of ["L", "R"]) win(b, PH, f, 0.15, 0.85, top + 3, top + 11, true);
        box(b, PH.x, PH.y, PH.w, PH.h, top + 14, top + 17, TRIM); top += 17;
        stair(7);
      }
      if (lv === 3) {                                                                            // terraço: espreguiçadeiras e guarda-sol ao lado da raia
        const zr = z1 + 6; for (const v of [1.05, 1.6]) lounger(b, iso(2.52, v, zr), v < 1.3 ? TEAL : SUN); sunbather(b, iso(2.52, 1.6, zr), MUS[2]);
        const pp = iso(2.58, 2.05, zr); parasol(b, pp[0], pp[1], 11, 16, RED);
      }
      const t = iso(1.5, 1.5, top); b.line(t[0], t[1], t[0], t[1] - 24, POLE[3]); b.rect(t[0] - 1, t[1] - 26, t[0] + 2, t[1] - 23, (TT < 0.5 ? RED : SUN)[3]);
      faceText(b, X, "R", 0.5, 7.5, lv === 1 ? "POUSADA" : lv === 2 ? "HOTEL" : "RESORT", CLOTH[3]);
      if (lv >= 2) for (const f of [[0.15, 3.05], [2.7, 3.05]]) { const p = iso(f[0], f[1]); fill(b, [[p[0] - 3, p[1] - 6], [p[0] + 3, p[1] - 6], [p[0] + 2, p[1]], [p[0] - 2, p[1]]], (x) => TERRA[x < p[0] ? 3 : 2]); bush(b, [p[0], p[1] - 11], 5.5); }
    }])),
    volcano: { 1: volcano },
    rock: { 1: rocks },
    restaurant: Object.fromEntries([1, 2, 3].map(lv => [lv, (b, rr) => {
      const H = [18, 22, 20][lv - 1], RC = rr || (lv === 1 ? TEAL : TERRA), X = FL(0.22, 0.22, 1.56, 1.56);
      box(b, 0.12, 0.12, 1.76, 1.76, 0, 4, STONE); box(b, X.x, X.y, X.w, X.h, 4, 4 + H, CREAM); planks(b, X.x, X.y, X.w, X.h, "L", 4, 4 + H, lv === 1 ? 3 : 5, CREAM[1]);
      win(b, X, "L", 0.08, 0.28, 10, 20, lv > 1); win(b, X, "L", 0.72, 0.92, 10, 20, lv > 1); door(b, X, "L", 0.4, 0.6, 4, 15, RED);
      { const sg = fq(X, "R", 0.12, 0.46, 10, 19); fill(b, fq(X, "R", 0.1, 0.48, 9.2, 19.8), () => WOOD[0]); fill(b, sg, (x, y) => RED[y < sg[3][1] + 3 ? 3 : 2]);   // placa na parede, acima da porta (antes do beiral)
        const mc = [(sg[0][0] + sg[1][0]) / 2, (sg[0][1] + sg[3][1]) / 2]; ellF(b, mc[0], mc[1], 3, 2, CLOTH[3]); b.line(mc[0] - 5, mc[1] - 1, mc[0] - 5, mc[1] + 2, METAL[1]); b.line(mc[0] + 5, mc[1] - 1, mc[0] + 5, mc[1] + 2, METAL[1]); }
      win(b, X, "R", 0.58, 0.86, 10, 20, true);
      if (lv >= 2) for (const u of [0.08, 0.72]) { fill(b, fq(X, "L", u, u + 0.2, 7, 9.4), () => RED[1]); for (let i = 0; i < 5; i++) { const p = fq(X, "L", u + 0.02 + i * 0.035, u + 0.02 + i * 0.035, 10.5, 10.5)[0]; b.rect(p[0], p[1], p[0] + 2, p[1] + 2, [PINK, SUN, RED, LOTUS, SUN][i][2]); } }
      let top = 4 + H, RX = X;
      if (lv === 3) {
        box(b, 0.18, 0.18, 1.64, 1.64, top, top + 2.4, WOOD); RX = FL(0.3, 0.3, 1.4, 1.4);
        box(b, RX.x, RX.y, RX.w, RX.h, top + 2.4, top + 20, CREAM);
        win(b, RX, "L", 0.15, 0.35, top + 7, top + 16, true); win(b, RX, "L", 0.65, 0.85, top + 7, top + 16, true); win(b, RX, "R", 0.3, 0.7, top + 7, top + 16, true);
        rail(b, FL(0.18, 0.18, 1.64, 1.64), "L", top + 2.4, top + 10, 8); rail(b, FL(0.18, 0.18, 1.64, 1.64), "R", top + 2.4, top + 10, 8);
        top += 20;
      }
      roof(b, RX.x, RX.y, RX.w, RX.h, top, lv === 3 ? 22 : 18, lv === 3 ? 0.16 : 0.12, RC, "tiles");
      if (lv >= 2) box(b, 1.2, 0.5, 0.3, 0.3, top + 6, top + 22, BRICK);
      { const ye = X.y + X.h, ux = u => X.x + X.w * u, D = 0.3 * SC / SC;                       // toldo listrado inclinado saindo da fachada, com sanefa e dois suportes
        const A = [iso(ux(0.04), ye, 15.6), iso(ux(0.96), ye, 15.6), iso(ux(0.96), ye + 0.2, 13.2), iso(ux(0.04), ye + 0.2, 13.2)];
        fill(b, A, (x, y) => ((Math.floor((x + 2 * y) / (7 * SC)) & 1) ? CLOTH[3] : RED[3]));
        for (let i = 0; i <= 24; i++) { const u = 0.04 + 0.92 * i / 24, p = iso(ux(u), ye + 0.2, 13.2), red = (Math.floor((p[0] + 2 * p[1]) / (7 * SC)) & 1) === 0; b.rect(p[0], p[1], p[0] + 1, p[1] + 2 + (i & 1), red ? RED[2] : CLOTH[2]); }
        for (const u of [0.04, 0.96]) { const p = iso(ux(u), ye + 0.2, 4), q = iso(ux(u), ye + 0.2, 13.2); b.line(p[0], p[1], q[0], q[1], METAL[0]); } }
      { const T = [[0.55, 2.1, CLOTH, MUS[1]], [1.35, 2.15, SUN, MUS[2]], [2.1, 1.5, TEAL, null]].slice(0, lv);   // mesas com cliente sentado atrás, prato e copo
        for (const [u, v, R, L] of T) { const p = iso(u, v); if (L) stampP(b, [p[0], p[1] + 2], L, 0, "idle", 0, -11); table(b, p, R);
          ellF(b, p[0] - 2, p[1] - 8, 2.2, 1, CLOTH[3]); b.pset(p[0] - 2, p[1] - 8, (u > 1 ? RED : LEAF)[2]); b.rect(p[0] + 2, p[1] - 11, p[0] + 3, p[1] - 8, GLASS[3]); b.pset(p[0] + 2, p[1] - 9, SUN[2]); } }
      { const e = iso(1.72, 1.98);                                                               // cavalete com cardápio de giz ao lado da porta
        b.line(e[0] - 3, e[1], e[0] - 1, e[1] - 12, WOOD[0]); b.line(e[0] + 3, e[1], e[0] + 1, e[1] - 12, WOOD[0]);
        b.rect(e[0] - 4, e[1] - 13, e[0] + 4, e[1] - 4, WOOD[1]); b.rect(e[0] - 3, e[1] - 12, e[0] + 3, e[1] - 5, DARK[0]);
        for (const [y, w] of [[-11, 5], [-9, 4], [-7, 5]]) b.line(e[0] - 2, e[1] + y, e[0] - 2 + w, e[1] + y, CLOTH[y === -11 ? 3 : 2]); }
      if (lv >= 2) { const c = iso(1.35, 0.65, top + 22); for (let i = 0; i < 5; i++) { const f = (TT + i / 5) % 1, x = Math.round(c[0] + Math.sin(f * 6 + i) * 2 + f * 5), y = Math.round(c[1] - 2 - f * 20); if (f < 0.9) ellF(b, x, y, 1.5 + f * 2, 1 + f * 1.4, ramp(3, 0, 0, [0.7, 0.92], 5)[f < 0.5 ? 1 : 2]); } }   // fumaça da chaminé
      if (lv >= 2) { stringLights(b, iso(0.1, 2.35, 22), iso(1.9, 2.35, 22), 9, 2.4); lamp(b, iso(0.05, 2.2), 16); }
    }])),
    spa: Object.fromEntries([1, 2, 3].map(lv => [lv, (b, rr) => {
      const zt = lv === 1 ? 3 : 4, D = lv === 1 ? WOOD : TILEW;
      box(b, 0, 0, 3, 3, 0, zt, D); for (let i = 1; i < 12; i++) { const a = iso(i * 0.25, 0, zt), c = iso(i * 0.25, 3, zt); b.line(a[0], a[1], c[0], c[1], D[lv === 1 ? 2 : 3]); }
      flatPool(b, 1.6, 1.75, 1.0, 0.85, zt, AQUA); if (lv >= 2) flatPool(b, 0.35, 1.9, 1.0, 0.8, zt, ramp(5, 170, 0.5, [0.3, 0.78], 20));
      for (const p of [[2.5, 2.8], [1.9, 2.85], [0.4, 2.8]].slice(0, lv + 1)) { const q = iso(p[0], p[1], zt + 1); ellF(b, q[0], q[1], 4.4, 2.2, (x, y) => STONE[y < q[1] ? 4 : 2]); }
      for (const q of [[0.2, 1.6], [0.2, 2.0], [0.2, 2.4]]) { const p = iso(q[0] + 0.1, q[1], zt + 3); sphere(b, p[0], p[1], 2.8, CLOTH); }
      const bx = 0.25, by = 0.25, bw = lv === 1 ? 1.2 : 1.35;
      for (const f of [[0, 0], [bw, 0], [bw, bw], [0, bw]]) { const p = iso(bx + f[0], by + f[1], zt); if (lv === 3) cyl(b, p, 2.4, 26, CREAM); else post(b, p, 26, WOOD); }
      fill(b, [iso(bx, by + bw, zt + 9), iso(bx + bw, by + bw, zt + 9), iso(bx + bw, by + bw, zt + 3), iso(bx, by + bw, zt + 3)], (x, y) => GLASS[((x - 2 * y) & 15) < 3 ? 3 : 2]);
      if (lv === 1) roof(b, bx - 0.1, by - 0.1, bw + 0.2, bw + 0.2, zt + 26, 16, 0.15, rr || STRAW, "thatch");
      else if (lv === 2) roof(b, bx - 0.1, by - 0.1, bw + 0.2, bw + 0.2, zt + 26, 18, 0.22, rr || TEAL, "tiles");
      else {
        roof(b, bx - 0.15, by - 0.15, bw + 0.3, bw + 0.3, zt + 26, 13, 0.3, rr || AQUA, "tiles");
        box(b, bx + 0.15, by + 0.15, bw - 0.3, bw - 0.3, zt + 39, zt + 45, CREAM);
        roof(b, bx + 0.05, by + 0.05, bw - 0.1, bw - 0.1, zt + 45, 18, 0.25, rr || AQUA, "tiles");
        const s = iso(bx + bw / 2, by + bw / 2, zt + 66); sphere(b, s[0], s[1], 3, GOLD);
      }
      for (const f of [[2.85, 0.3], [2.85, 2.7]]) torch(b, iso(f[0], f[1]), 14);
      if (lv >= 2) for (const f of [[2.0, 0.4], [2.4, 0.6], [2.6, 0.25]]) { const p = iso(f[0], f[1], zt); ellF(b, p[0] + 5, p[1], 4, 1.8, LEAF[2]); ellF(b, p[0], p[1] - 2, 5, 2.4, (x, y) => LOTUS[y < p[1] - 2 ? 2 : 1]); b.rect(p[0] - 1, p[1] - 4, p[0] + 2, p[1] - 2, SUN[3]); }
      if (lv >= 3) { bush(b, iso(0.3, 2.9, zt + 4), 5.4); bush(b, iso(2.9, 1.5, zt + 4), 5.4); }
      // espreguiçadeiras com toalha enrolada no deque livre à direita
      for (const [u, v, k] of [[2.05, 0.95, 0], [2.55, 1.2, 1]].slice(0, lv >= 2 ? 2 : 1)) { const T = [TEAL, PINK][k]; box(b, u, v, 0.42, 0.2, zt, zt + 4, WOOD); fill(b, quadZ(u + 0.03, v + 0.02, u + 0.39, v + 0.18, zt + 4), (x, y) => T[((x + y) >> 1) & 1 ? 3 : 2]); fill(b, [iso(u + 0.03, v + 0.02, zt + 4), iso(u + 0.03, v + 0.18, zt + 4), iso(u + 0.03, v + 0.18, zt + 10), iso(u + 0.03, v + 0.02, zt + 10)], () => T[3]); const r = iso(u + 0.32, v + 0.1, zt + 6); ellF(b, r[0], r[1], 2.6, 1.6, (x, y) => CLOTH[y < r[1] ? 3 : 2]); }
      // banhistas relaxando nas piscinas (só cabeça e ombros para fora da água) e vapor da piscina quente
      { const p = iso(2.0, 2.15, zt), q = iso(2.3, 2.3, zt); stampP(b, [p[0], p[1] + 12], MUS[1], 0, "idle", 0, -16); if (lv >= 2) stampP(b, [q[0], q[1] + 12], MUS[2], 1, "idle", 0, -16); for (const c of [p, q].slice(0, lv >= 2 ? 2 : 1)) ringE(b, c[0], c[1] - 3, 9, 3, 1, (a, top) => (top ? null : AQUA[4])); }
      if (lv >= 2) { const c = iso(0.85, 2.3, zt); stampP(b, [c[0], c[1] + 12], MUS[3], 0, "idle", 0, -16); for (let i = 0; i < 6; i++) { const f = (TT + i / 6) % 1, x = Math.round(c[0] - 14 + (i * 7) % 28 + Math.sin(f * 7 + i) * 2), y = Math.round(c[1] - 4 - f * 22); if (f < 0.85) { b.pset(x, y, CLOTH[3]); b.pset(x + 1, y, CLOTH[f < 0.5 ? 3 : 2]); b.pset(x, y - 1, CLOTH[2]); } } }
    }])),
    lighthouse: Object.fromEntries([1, 2, 3].map(lv => [lv, (b, rr) => {
      const H = [74, 104, 134][lv - 1] * SC, bp = iso(0.95, 0.95, 7), by = bp[1] + 2 * SC;   // torre apoiada no topo da rocha
      for (const [u, v, w, h, z] of [[0.15, 0.3, 1.7, 1.5, 7], [0.4, 0.9, 1.4, 1.0, 11], [0.3, 0.1, 0.9, 0.9, 13]]) box(b, u, v, w, h, 0, z, ROCK);
      const r0 = 17 * SC, r1 = 10 * SC, bands = lv === 1 ? 4 : 6, rad = h => r0 + (r1 - r0) * h / H;
      for (let y = Math.floor(by - H); y <= by + r0 * 0.5; y++) for (let x = Math.floor(bp[0] - r0); x <= bp[0] + r0; x++) {   // torre listrada: cilindro afinando
        const dx = x + 0.5 - bp[0], h0 = by - y, rr2 = rad(Math.max(0, Math.min(H, h0))); if (Math.abs(dx) > rr2) continue;
        const s = dx / rr2, curve = Math.sqrt(1 - s * s) * rr2 * 0.5, hh = h0 + curve; if (hh < 0 || h0 > H) continue;
        const band = Math.min(bands - 1, Math.floor(hh / H * bands)), Rm = band % 2 ? CLOTH : RED;
        b.pset(x, y, Rm[s < -0.45 ? 3 : s < 0.35 ? 2 : 1]);
      }
      ellF(b, bp[0], by - 15, 5, 3, STONE[1]); ellF(b, bp[0], by - 15, 4, 2.5, WOOD[0]); fill(b, [[bp[0] - 5, by], [bp[0] + 5, by], [bp[0] + 5, by - 15], [bp[0] - 5, by - 15]], () => STONE[1]);   // porta em arco com moldura e degrau
      fill(b, [[bp[0] - 4, by - 1], [bp[0] + 4, by - 1], [bp[0] + 4, by - 15], [bp[0] - 4, by - 15]], (x) => WOOD[x < bp[0] ? 1 : 0]); ellF(b, bp[0], by - 15, 3.6, 2.2, WOOD[1]); b.pset(bp[0] + 2, by - 8, SUN[2]); ellF(b, bp[0], by + 1, 7, 2.2, (x, y) => STONE[y < by + 1 ? 3 : 2]);
      for (const [hf, dx] of [[0.32, -3], [0.56, 2], [0.8, -2]].slice(0, lv + 0)) { const h0 = H * hf, y = by - h0, w = 2 * SC, hh = 4 * SC; b.rect(bp[0] + dx * SC - w / 2 - 1, y - hh - 1, bp[0] + dx * SC + w / 2, y, STONE[1]); b.rect(bp[0] + dx * SC - w / 2, y - hh, bp[0] + dx * SC + w / 2 - 1, y - 1, GLASS[1]); b.pset(bp[0] + dx * SC - w / 2, y - hh, GLASS[3]); }   // janelinhas da escada
      if (lv >= 2) { const KH = FL(1.38, 1.32, 0.44, 0.44); box(b, KH.x, KH.y, KH.w, KH.h, 7, 19, CREAM); win(b, KH, "L", 0.25, 0.75, 10, 15, true); door(b, KH, "R", 0.3, 0.65, 7, 15); roof(b, KH.x, KH.y, KH.w, KH.h, 19, 8, 0.08, rr || STRAW, "thatch"); }   // casa do faroleiro na frente, sobre a rocha
      const g = by - H; ellF(b, bp[0], g - 1, 14 * SC, 6.5 * SC, METAL[1]); b.rect(bp[0] - 13 * SC, g - 2, bp[0] + 13 * SC, g + 1, METAL[0]);
      fill(b, [[bp[0] - 9 * SC, g - 17 * SC], [bp[0] + 9 * SC, g - 17 * SC], [bp[0] + 9 * SC, g - 2], [bp[0] - 9 * SC, g - 2]], (x) => SUN[Math.floor(TT * 4) % 2 ? (x < bp[0] ? 3 : 2) : (x < bp[0] ? 2 : 1)]);
      for (const dx of [-9, -3, 3, 9]) b.line(bp[0] + dx * SC, g - 17 * SC, bp[0] + dx * SC, g - 2, METAL[0]);
      ellF(b, bp[0], g - 17 * SC, 11 * SC, 5 * SC, METAL[1]);
      fill(b, [[bp[0] - 11 * SC, g - 18 * SC], [bp[0] - 6 * SC, g - 27 * SC], [bp[0], g - 30 * SC], [bp[0] + 6 * SC, g - 27 * SC], [bp[0] + 11 * SC, g - 18 * SC]], (x) => RED[x < bp[0] ? 3 : 2]);
      for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, x = Math.round(bp[0] + Math.cos(a) * 13.5 * SC), y = Math.round(g - 1 + Math.sin(a) * 6 * SC); b.line(x, y, x, y - 4 * SC, CLOTH[i % 2 ? 2 : 3]); }   // guarda-corpo da galeria (metade da frente)
      for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI; b.pset(Math.round(bp[0] + Math.cos(a) * 13.5 * SC), Math.round(g - 1 - 4 * SC + Math.sin(a) * 6 * SC), CLOTH[3]); }
      { const BEAM = P.col([255, 247, 205]), a = TT * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), L = (14 + 46 * Math.abs(c)) * SC, sx = c < 0 ? -1 : 1, ly = g - 9 * SC;   // facho de luz girando (translúcido, mais fraco na ponta)
        for (let d = 0; d < L; d++) { const half = 2 * SC + d * 0.22, x = Math.round(bp[0] + sx * (9 * SC + d)), al = 0.55 * (1 - d / L) * (sn > 0 ? 1 : 0.6);
          for (let y = Math.floor(ly - half + d * 0.12 * sn); y <= ly + half + d * 0.12 * sn; y++) { const cc = b.get(x, y); const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] / 16; if (BY < al) b.pset(x, y, cc >>> 24 ? P.col(P.mix(P.unpack(cc), [255, 248, 210], 0.55)) : BEAM); } } }
      b.line(bp[0], g - 30 * SC, bp[0], g - 40 * SC, POLE[3]);
      if (lv >= 3) { fill(b, [[bp[0] + 1, g - 40 * SC], [bp[0] + 11, g - 37 * SC], [bp[0] + 1, g - 34 * SC]], () => RED[2]); for (const f of [[0.45, 1.55], [1.6, 0.5]]) bush(b, iso(f[0], f[1], 7), 4.5); }
    }])),
  });
  Object.assign(FPB, { heli: 3, hotel: 3, volcano: 4, rock: 3, restaurant: 2, spa: 3, lighthouse: 2 });
  Object.assign(HGT, { heli: [62, 70, 70], hotel: [84, 124, 148], volcano: [290, 290, 290], rock: [50, 50, 50], restaurant: [34, 46, 62], spa: [48, 52, 66], lighthouse: [100, 130, 160] });
  [[WOOD, "wood"], [SANDW, "wood"], [STONE, "stone"], [BRICK, "stone"], [TILEW, "stone"], [ROCK, "rock"], [PLASTER, "plaster"], [CREAM, "plaster"]].forEach(([R, m]) => MAT.set(R, m));
  const GROW = { pool: 4 / 3, hotel: 5 / 3, spa: 4 / 3, restaurant: 3 / 2, lighthouse: 3 / 2, volcano: 7 / 4, heli: 4 / 3 };
  const handCache = {};
  // sprite de construção feito à mão, ou null se ainda não existe (o jogo usa a versão pixelizada)
  // ---------- lote 5: decorações (1 tile) e pisos. Toda peça tem algo vivo: chama, água, brilho, vento ou borboleta ----------
  const FLM = ramp(5, 346, 0.72, [0.42, 0.86], 16), DOL = ramp(6, 206, 0.38, [0.22, 0.78], 20), SHL = ramp(5, 18, 0.72, [0.58, 0.93], 14);
  const MARB = ramp(5, 40, 0.07, [0.5, 0.95], 12), BOARD = [ramp(5, 186, 0.75, [0.3, 0.75], 18), ramp(5, 8, 0.8, [0.35, 0.72], 18), ramp(5, 48, 0.92, [0.42, 0.8], 14)];
  /* ---------- lote 9: palco e construções de nível alto (15 a 50) ---------- */
  const PST = ramp(5, 340, 0.55, [0.55, 0.93], 14), MINT = ramp(4, 150, 0.45, [0.55, 0.85], 12), CHOC = ramp(4, 20, 0.45, [0.2, 0.5], 12);
  const PURP = ramp(6, 275, 0.45, [0.12, 0.55], 22), NEON = ramp(4, 320, 0.95, [0.5, 0.8], 10), LAG = ramp(5, 178, 0.7, [0.35, 0.8], 18);
  const MUS = [
    { skin: [28, 55, 70], hair: [20, 40, 15], style: 0, shirt: [0, 75, 50], pants: [220, 30, 25], hat: 0 },
    { skin: [24, 45, 45], hair: [10, 30, 10], style: 1, shirt: [280, 60, 55], pants: [240, 30, 25], hat: 0 },
    { skin: [30, 60, 78], hair: [45, 70, 55], style: 2, shirt: [48, 90, 55], pants: [200, 40, 30], hat: 0 },
    { skin: [22, 40, 35], hair: [20, 20, 10], style: 0, shirt: [170, 60, 40], pants: [30, 25, 20], hat: 1 }
  ];
  const stampP = (b, p, L, dir, pose, fr, clip = 99, top = -99) => { const s = person(L, dir, pose, fr).buf; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.px[y * s.w + x]; if ((c >>> 24) === 255 && y + s.oy <= clip && y + s.oy >= top) b.pset(Math.round(p[0]) + x + s.ox, Math.round(p[1]) + y + s.oy, c); } };
  // turista deitado: o sprite em pé é mapeado num eixo (cabeça→pés) com curvatura opcional; ax = direção da largura, ay = direção pés→cabeça (por px do sprite)
  const stampLie = (b, p, L, ax, ay, bend, fr = 0, cut = -99) => { const s = person(L, 0, "idle", fr).buf, det = ax[0] * ay[1] - ax[1] * ay[0];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [sx, sy] of [[s.ox, s.oy], [s.ox + s.w, s.oy], [s.ox, s.oy + s.h], [s.ox + s.w, s.oy + s.h]]) { const X = p[0] + sx * ax[0] - sy * ay[0], Y = p[1] + sx * ax[1] - sy * ay[1]; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    for (let Y = Math.floor(y0) - 8; Y <= y1 + 8; Y++) for (let X = Math.floor(x0); X <= x1; X++) { const dx = X - p[0], dy = Y - p[1] - (bend ? bend(X) : 0), sx = (dx * ay[1] - dy * ay[0]) / det, sy = -(ax[0] * dy - ax[1] * dx) / det;
      const ix = Math.round(sx) - s.ox, iy = Math.round(sy) - s.oy; if (ix < 0 || iy < 0 || ix >= s.w || iy >= s.h || iy + s.oy > -2 || iy + s.oy < cut) continue; const c = s.px[iy * s.w + ix]; if ((c >>> 24) === 255) b.pset(X, Y, c); } };
  const frm = k => Math.floor(TT * k) % 2;
  // tubo de tobogã: pontos no mundo (u, v, z) viram cápsulas sombreadas fundidas
  function tube(b, pts, r, R) { const caps = []; for (let i = 0; i < pts.length - 1; i++) { const a = iso(...pts[i]), c = iso(...pts[i + 1]); caps.push(P.cap(a[0], a[1], c[0], c[1], r, r)); } P.solid(b, caps, R, { gloss: 0.6 }); }
  // barco alinhado ao eixo u (proa para +u); balança na água
  // barco alinhado ao eixo u (proa em +u): casco com tosado (proa mais alta), proa afilada, popa reta, faixa e linha d'água;
  // veleiro com vela grande inflada (testa no mastro, esteira na retranca, valuma curva), buja e estais; lancha/iate com cabine e para-brisa inclinado
  function boat(b, u0, u1, vc, hw, H, R, kind, acc = RED) {
    const bob = wave(1, u0) * 0.8, z = 1 + bob, L = u1 - u0, N = 26;
    const half = t => hw * (t < 0.55 ? 0.82 + 0.18 * Math.sin(t / 0.55 * Math.PI / 2) : Math.cos((t - 0.55) / 0.45 * Math.PI / 2) ** 0.8);   // meia-boca ao longo do casco
    const sheer = t => H + 3 * t * t, uu = t => u0 + L * t;
    const edge = (s, zz) => { const p = []; for (let i = 0; i <= N; i++) { const t = i / N; p.push(iso(uu(t), vc + s * half(t), zz === "d" ? z + sheer(t) : zz)); } return p; };
    const nearTop = edge(1, "d"), nearBot = edge(0.78, z - 1), farTop = edge(-1, "d");
    fill(b, [...nearTop, ...nearBot.slice().reverse()], (x, y) => CLOTH[3]);                                  // costado (lado de cá)
    { const a = edge(1, z + 2.2), c = edge(1, z + 0.6); fill(b, [...a, ...c.slice().reverse()], () => kind === "sail" ? acc[1] : TEAL[1]); }   // faixa da linha d'água
    { const a = edge(1, "d"); for (let i = 0; i < N; i++) { const p = a[i], q = a[i + 1]; b.line(p[0], p[1] + 3, q[0], q[1] + 3, kind === "yacht" ? TEAL[2] : kind === "motor" ? RED[2] : TEAL[2]); } }   // friso
    fill(b, [iso(u0, vc - hw * 0.82, z + H), iso(u0, vc + hw * 0.82, z + H), iso(u0, vc + hw * 0.7, z), iso(u0, vc - hw * 0.7, z)], () => CLOTH[1]);   // espelho de popa
    fill(b, [...nearTop, ...farTop.slice().reverse()], (x, y) => kind === "sail" ? WOOD[((x + 2 * y) >> 2) & 1 ? 4 : 3] : CLOTH[3]);   // convés
    { for (let i = 0; i < N; i++) { b.line(nearTop[i][0], nearTop[i][1], nearTop[i + 1][0], nearTop[i + 1][1], CLOTH[2]); b.line(farTop[i][0], farTop[i][1], farTop[i + 1][0], farTop[i + 1][1], CLOTH[1]); } }   // borda
    { const a = iso(u0, vc + hw, 0.6), c = iso(u1, vc, 0.6); for (let k = 0; k <= 24; k++) { const t = k / 24; if ((k + frm(4)) % 3) b.pset(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + 2, WATER[4]); } }   // marola
    if (kind === "sail") {
      const mu = u0 + L * 0.58, zd = z + sheer(0.58), MH = Math.round(55 + L * 40), mz = zd + MH, bz = zd + 9, bu = u0 + L * 0.06;
      // cabine baixa com vigias
      box(b, u0 + L * 0.2, vc - hw * 0.5, L * 0.3, hw, zd - 1, zd + 6, CLOTH); for (let k = 0; k < 3; k++) { const p = iso(u0 + L * (0.25 + k * 0.09), vc + hw * 0.5, zd + 3); b.rect(p[0], p[1], p[0] + 1, p[1] + 1, GLASS[0]); }
      const ph = wave(1) * 0.015;                                                       // vela respira com o vento
      const main = []; for (let k = 0; k <= 20; k++) { const s = k / 20; main.push(iso(mu, vc, bz + (mz - 4 - bz) * s)); }
      for (let k = 20; k >= 0; k--) { const s = k / 20, belly = Math.sin(s * Math.PI) * (0.09 + ph) * L; main.push(iso(bu + (mu - bu) * s ** 1.4 - belly * 0.5, vc + belly, bz + (mz - 4 - bz) * s)); }
      const lc = iso(mu, vc, 0)[0];
      fill(b, main, (x, y) => { const d = Math.abs(x - lc); return ((y + Math.round(d * 0.12)) % 11 === 0) ? CLOTH[2] : d < 6 ? CLOTH[2] : d < 14 ? CLOTH[3] : (x + y) & 1 ? CLOTH[3] : CLOTH[2]; });
      { const p = iso(mu, vc, bz), q = iso(bu, vc, bz); b.line(p[0], p[1], q[0], q[1], WOOD[1]); b.line(p[0], p[1] + 1, q[0], q[1] + 1, WOOD[0]); }   // retranca
      const head = iso(mu, vc, mz - 14), tack = iso(u1 - L * 0.03, vc, z + sheer(0.97) + 1), clew = iso(mu + L * 0.05, vc + hw * 0.9, zd + 4);
      const jib = [head]; for (let k = 0; k <= 14; k++) { const s = k / 14; jib.push([head[0] + (clew[0] - head[0]) * s + Math.sin(s * Math.PI) * 5, head[1] + (clew[1] - head[1]) * s]); } jib.push(tack);
      fill(b, jib, acc === RED ? (x, y) => (y % 9 === 0 ? CLOTH[1] : x > tack[0] - 8 ? CLOTH[2] : CLOTH[3]) : (x, y) => (y % 9 === 0 ? acc[1] : x > tack[0] - 8 ? acc[2] : acc[3]));   // buja colorida = barco da regata
      const top = iso(mu, vc, mz); b.line(top[0], top[1], top[0], iso(mu, vc, zd)[1], POLE[0]); b.line(top[0] + 1, top[1], top[0] + 1, iso(mu, vc, zd)[1], POLE[2]);   // mastro
      b.line(top[0], top[1] + 14, tack[0], tack[1], POLE[1]); { const st = iso(u0, vc, z + H + 1); b.line(top[0], top[1], st[0], st[1], POLE[1]); }   // estais
      fill(b, [[top[0] + 1, top[1]], [top[0] + 8 + Math.round(wave(2)), top[1] + 2], [top[0] + 1, top[1] + 4]], () => acc[3]);
    } else if (kind === "row") {                                                         // bote a remo: dois bancos e um remo apoiado
      for (const t of [0.3, 0.62]) { const p = iso(uu(t), vc - hw * 0.8, z + sheer(t) - 0.5), q = iso(uu(t), vc + hw * 0.8, z + sheer(t) - 0.5); b.line(p[0], p[1], q[0], q[1], WOOD[1]); }
      { const p = iso(uu(0.2), vc + hw * 1.6, z), q = iso(uu(0.75), vc - hw * 0.3, z + H + 1); b.line(p[0], p[1], q[0], q[1], WOOD[3]); b.rect(p[0] - 1, p[1] - 1, p[0] + 1, p[1], WOOD[2]); }
    } else {
      const cu0 = u0 + L * 0.22, cu1 = u0 + L * 0.6, zd = z + sheer(0.4), CH = 15, CX = FL(cu0, vc - hw * 0.62, cu1 - cu0, hw * 1.24);
      box(b, CX.x, CX.y, CX.w, CX.h, zd, zd + CH, CLOTH);
      fill(b, [iso(cu1, vc - hw * 0.62, zd + CH), iso(cu1, vc + hw * 0.62, zd + CH), iso(cu1 + L * 0.1, vc + hw * 0.66, zd + 2), iso(cu1 + L * 0.1, vc - hw * 0.66, zd + 2)], (x, y) => GLASS[(x + y) & 3 ? 1 : 2]);   // para-brisa inclinado
      fill(b, fq(CX, "L", 0.08, 0.92, zd + 6, zd + 11), (x, y) => GLASS[((x - 2 * y) & 15) < 2 ? 3 : 0]);   // faixa de janelas escuras
      for (let k = 0; k < 4; k++) { const p = iso(u0 + L * (0.3 + k * 0.12), vc + hw * 0.92, z + H * 0.55); b.rect(p[0], p[1], p[0] + 1, p[1] + 1, GLASS[0]); }   // vigias no casco
      const rail = (zz, a0, a1, hv) => { const p = iso(a0, vc + hv, zz), q = iso(a1, vc + hv, zz); b.line(p[0], p[1], q[0], q[1], METAL[3]); for (let t = 0; t <= 1.001; t += 0.2) { const r = lerp2(p, q, t); b.line(Math.round(r[0]), Math.round(r[1]) + 1, Math.round(r[0]), Math.round(r[1]) + 4, METAL[2]); } };
      rail(z + sheer(0.8) + 5, u0 + L * 0.66, u1 - L * 0.08, hw * 0.55);
      if (kind === "yacht") {
        const FX = FL(cu0 + L * 0.04, vc - hw * 0.5, (cu1 - cu0) * 0.75, hw); box(b, FX.x, FX.y, FX.w, FX.h, zd + CH, zd + CH + 11, CLOTH);
        fill(b, fq(FX, "L", 0.1, 0.9, zd + CH + 4, zd + CH + 8), () => GLASS[0]);
        rail(zd + CH + 15, FX.x, FX.x + FX.w, hw * 0.5);
        const a = iso(cu0 + L * 0.12, vc, zd + CH + 11); b.line(a[0], a[1], a[0], a[1] - 14, METAL[1]); b.line(a[0] - 5, a[1] - 12, a[0] + 5, a[1] - 12, METAL[1]); b.pset(a[0], a[1] - 15, frm(2) ? RED[3] : SUN[3]);   // mastro do radar
        { const p = iso(u0 + L * 0.06, vc, z + H + 1); fill(b, [[p[0], p[1] - 16], [p[0] + 9 + Math.round(wave(2)), p[1] - 13], [p[0], p[1] - 10]], () => TEAL[3]); b.line(p[0], p[1], p[0], p[1] - 16, METAL[1]); }   // bandeira de popa
      }
    }
  }
  // cúpula: metade de cima de uma esfera apoiada num aro elíptico
  function dome(b, cx, cy, r, R) {
    for (let y = Math.floor(cy - r); y <= cy + r * 0.5; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / r; if (dx * dx > 1) continue;
      const rim = Math.sqrt(1 - dx * dx) * 0.5; if (dy > rim || dx * dx + dy * dy > 1 && dy < 0) continue;
      const lum = 0.75 - 0.35 * dx - 0.25 * (dy + 0.3) - (dy > 0 ? 0.15 : 0); b.pset(x, y, R[P.band(P.clamp(lum), R.length, x, y)]);
    }
  }
  // lagoa de forma orgânica: superelipse no chão com borda de areia molhada e reflexos andando
  const lagoon = (b, x0, y0, x1, y1, R, sq = 4) => {
    const q = quadZ(x0, y0, x1, y1, 0), cu = (x0 + x1) / 2, cv = (y0 + y1) / 2, ru = (x1 - x0) / 2, rv = (y1 - y0) / 2;
    const xs = q.map(p => p[0]), ys = q.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)) - 2; y <= Math.max(...ys) + 2; y++) for (let x = Math.floor(Math.min(...xs)) - 2; x <= Math.max(...xs) + 2; x++) {
      const d = (x + 0.5) / (32 * SC), s = (y + 0.5) / (16 * SC), u = (s + d) / 2, v = (s - d) / 2;
      const e = Math.abs((u - cu) / ru) ** sq + Math.abs((v - cv) / rv) ** sq + (P.fbm(u * 6, v * 6, 2) - 0.5) * 0.35;
      if (e > 1.12) continue;
      if (e > 1) { b.pset(x, y, SANDW[e > 1.06 ? 3 : 2]); continue; }
      const wv = ((x - 2 * y + Math.round(TT * 32)) % 26 + 26) % 26 < 2;
      b.pset(x, y, e > 0.9 ? R[3] : wv || P.hash(x >> 2, y >> 1, 7) < 0.06 ? R[4] : e > 0.55 ? R[2] : R[1]);
    }
  };

  Object.assign(HAND, {
    stage: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      const zt = 8, H = [60, 66, 70][lv - 1], X = FL(0.12, 0.12, 2.76, 1.8);
      box(b, X.x, X.y, X.w, X.h, 0, zt, WOOD);
      // fundo do palco: cortina (1), painel escuro estrelado (2), telão de LED animado (3)
      const back = [iso(0.14, 0.14, zt), iso(2.86, 0.14, zt), iso(2.86, 0.14, zt + H), iso(0.14, 0.14, zt + H)], side = [iso(0.14, 0.14, zt), iso(0.14, 1.2, zt), iso(0.14, 1.2, zt + H), iso(0.14, 0.14, zt + H)];
      const curtain = (x, y) => RED[((x >> 2) & 1) ? 2 : 3 - (((x >> 1) & 1))];
      if (lv === 1) { fill(b, back, curtain); fill(b, side, (x, y) => RED[((x >> 2) & 1) ? 1 : 2]); }
      else if (lv === 2) { fill(b, back, (x, y) => (P.hash(x, y, 3) < 0.03 ? SUN[3] : DARK[(x + y) & 1 ? 1 : 0])); fill(b, side, curtain); }
      else { fill(b, back, (x, y) => { const k = Math.floor(((x * 0.08 + Math.sin(y * 0.12 + TT * 6.28) * 1.6 + TT * 4) % 4 + 4) % 4); return [NEON, TEAL, SUN, PURP][k][(x + y) & 1 ? 2 : 3]; }); fill(b, side, curtain); }
      { const a = back[3], c = back[2]; b.line(a[0], a[1], c[0], c[1], WOOD[0]); b.line(a[0], a[1] + 1, c[0], c[1] + 1, WOOD[1]); }
      // escadinha na frente
      for (let i = 0; i < 3; i++) box(b, 1.15, 1.92 + i * 0.13, 0.7, 0.13, 0, zt - 2.6 * (i + 1) + 0.2, WOOD);
      // treliça de luz (2+)
      const T = zt + H + 6, tl = [[0.14, 1.85], [2.86, 1.85]];
      if (lv >= 2) {
        for (const [u, v] of [[0.14, 0.14], [2.86, 0.14]]) { const p = iso(u, v, zt); b.line(p[0], p[1], p[0], p[1] - (T - zt), METAL[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - (T - zt), METAL[2]); }
        { const a = iso(0.14, 0.14, T), c = iso(2.86, 0.14, T); thick(b, t => lerp2(a, c, t), 2.2, METAL[1], 80); }
      }
      // músicos
      const sing = frm(2), crowd = [[MUS[0], 1.5, 1.05, 0, "cheer", sing], [MUS[1], 0.75, 0.75, 0, "idle", 0]];
      if (lv >= 2) crowd.push([MUS[2], 2.2, 0.7, 0, "idle", 0]);
      if (lv >= 3) crowd.push([MUS[3], 2.35, 1.35, 0, "cheer", 1 - sing]);
      crowd.sort((p, q) => p[1] + p[2] - q[1] - q[2]);
      for (const [L, u, v, d, pose, fr] of crowd) {
        const p = iso(u, v, zt);
        if (L === MUS[2]) { cyl(b, [p[0] + 10, p[1] + 3], 7, 11, RED); cyl(b, [p[0] - 9, p[1] + 3], 4, 9, CLOTH); ellF(b, p[0] + 14, p[1] - 7, 3.5, 1.2, frm(4) ? SUN[3] : SUN[2]); b.line(p[0] + 14, p[1] - 6, p[0] + 14, p[1] + 2, METAL[1]); }   // bateria
        stampP(b, [p[0], p[1] - (L === MUS[0] ? sing : 0)], L, d, pose, fr);
        if (L === MUS[1]) { fill(b, [[p[0] - 7, p[1] - 12], [p[0] + 6, p[1] - 18], [p[0] + 8, p[1] - 15], [p[0] - 4, p[1] - 9]], (x) => WOOD[x < p[0] ? 3 : 2]); ellF(b, p[0] - 5, p[1] - 11, 3.5, 3, WOOD[3]); ellF(b, p[0] - 5, p[1] - 11, 1, 1, DARK[0]); }   // violão
        if (L === MUS[3]) { box(b, u - 0.32, v - 0.08, 0.26, 0.1, zt, zt + 7, DARK); fill(b, quadZ(u - 0.32, v - 0.08, u - 0.06, v - 0.02, zt + 7), (x) => (x & 1 ? CLOTH[3] : DARK[0])); }   // teclado
      }
      { const p = iso(1.5, 1.35, zt); b.line(p[0], p[1], p[0], p[1] - 30, METAL[0]); b.line(p[0], p[1] - 30, p[0] - 4, p[1] - 33, METAL[0]); ellF(b, p[0] - 5, p[1] - 34, 1.6, 1.8, DARK[0]); ellF(b, p[0], p[1], 3, 1, METAL[0]); }   // pedestal do microfone
      // caixas de som com equalizador
      for (const [u, v] of [[0.18, 1.5], [2.52, 1.5]]) {
        const SX = FL(u, v, 0.3, 0.3); box(b, SX.x, SX.y, SX.w, SX.h, zt, zt + 30, DARK);
        for (const [z, r] of [[zt + 22, 4], [zt + 10, 6]]) { const q = fq(SX, "L", 0.5, 0.5, z, z)[0]; ellF(b, q[0], q[1], r, r, METAL[0]); ellF(b, q[0], q[1], r * 0.45 * (1 + 0.25 * frm(4)), r * 0.45 * (1 + 0.25 * frm(4)), METAL[2]); }
      }
      if (lv >= 2) {                                                                   // refletores pendurados com feixes coloridos varrendo o palco
        const cols = [NEON, TEAL, SUN, PINK];
        for (let i = 0; i < 4; i++) {
          const u = 0.5 + i * 0.66, l = iso(u, 0.14, T - 1), ang = Math.sin(TT * Math.PI * 2 + i * 1.7) * 0.35, f = iso(u + Math.sin(ang) * 0.6, 1.2, zt), R = cols[i];
          for (let k = 0; k < 140; k++) { const t = k / 140, x = l[0] + (f[0] - l[0]) * t, y = l[1] + (f[1] - l[1]) * t, w = 1 + t * 7; for (let dx = -w; dx <= w; dx++) if (P.bt(Math.round(x + dx), Math.round(y)) < 0.18 * (1 - t * 0.5)) b.pset(x + dx, y, R[3]); }
          box(b, u - 0.06, 0.1, 0.12, 0.1, T - 5, T - 1, METAL); ellF(b, f[0], f[1], 12, 4, (x, y) => (P.bt(x, y) < 0.4 ? R[3] : b.get(x, y)));
        }
      }
      if (lv === 1) bunting(b, iso(0.14, 0.14, zt + H + 2), iso(2.86, 0.14, zt + H + 2), 9, 2);
      for (let i = 0; i < 9; i++) { const u = 0.3 + i * 0.3; if (u > 1.1 && u < 1.9) continue; const p = iso(u, 1.92, zt); b.rect(p[0] - 1, p[1] - 2, p[0] + 1, p[1], DARK[1]); b.pset(p[0], p[1] - 2, (i + frm(2)) % 2 ? SUN[3] : LIT[3]); }   // luzes de ribalta na beira do palco
      for (const u of [0.05, 2.95]) torch(b, iso(u, 2.0), 40);
      { const fans = [[1.55, 2.4, MUS[3]], [2.7, 2.3, MUS[0]], [2.0, 2.78, MUS[2]], [2.6, 2.78, MUS[1]]].slice(0, lv + 1).sort((p, q) => p[0] + p[1] - q[0] - q[1]);   // plateia de costas pulando
        fans.forEach(([u, v, L], i) => { const j = (frm(2) + i) % 2; stampP(b, [iso(u, v)[0], iso(u, v)[1] - j], L, 2 + (i % 2), (i + frm(2)) % 2 ? "cheer" : "idle", j); }); }
      if (lv === 3) {                                                                  // concha acústica por cima e confete caindo
        for (let i = 0; i < 14; i++) { const p = iso(0.5 + 1.9 * P.hash(i, 7, 3), 1.55 + 0.3 * P.hash(i, 8, 3), zt + 1); const r = 2 + 2 * P.hash(i, 9, 3), dx = Math.round(wave(1, i * 0.1) * 2); ellF(b, p[0] + dx, p[1] - 2, r * 1.6, r * 0.6, (x, y) => (P.bt(x, y) < 0.35 ? CLOTH[(x + y) & 1 ? 3 : 2] : b.get(x, y))); }   // fumaça no chão do palco
        for (const u of [0.14, 2.86]) { const p = iso(u, 1.85, zt), q = iso(u, 0.14, T); b.line(p[0], p[1], p[0], p[1] - (T - zt), METAL[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - (T - zt), METAL[2]); const pt = [p[0], p[1] - (T - zt)]; thick(b, t => lerp2(pt, q, t), 2.2, METAL[1], 60); }   // treliça da frente
        { const a = iso(0.14, 1.85, T), c = iso(2.86, 1.85, T); thick(b, t => lerp2(a, c, t), 2.2, METAL[1], 80); for (let i = 0; i < 7; i++) { const p = lerp2(a, c, (i + 0.5) / 7); ellF(b, p[0], p[1] + 3, 2, 2, (i + Math.floor(TT * 8)) % 2 ? [NEON, TEAL, SUN, PINK][i % 4][3] : DARK[1]); } }
        for (let i = 0; i < 26; i++) { const f = (TT + P.hash(i, 1, 9)) % 1, p = iso(0.3 + 2.4 * P.hash(i, 2, 9), 0.3 + 1.3 * P.hash(i, 3, 9), zt + H * (1 - f)); b.rect(p[0], p[1], p[0] + 1, p[1], [NEON, SUN, TEAL, CLOTH][i % 4][3]); }
      }
    }])),

    icecream: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      box(b, 0.08, 0.08, 1.84, 1.84, 0, 2, TILEW);
      const X = FL(0.18, 0.25, 1.55, 0.95), zw = 44;
      box(b, X.x, X.y, X.w, X.h, 2, zw, PST);
      for (const f of ["L", "R"]) for (let k = 0; k < 8; k++) if (k % 2) fill(b, fq(X, f, k / 8, (k + 1) / 8, 2, zw), () => CLOTH[f === "L" ? 3 : 2]);   // listras doce
      const wq = fq(X, "L", 0.15, 0.85, 14, 27); fill(b, wq, () => DARK[1]);                                   // balcão aberto com potes de sorvete
      { const T = new P.Buf(b.w, b.h); T.ox = b.ox; T.oy = b.oy; const sp = iso(X.x + X.w * 0.3, X.y + X.h - 0.15, 2); stampP(T, [sp[0], sp[1] + 8], { skin: [28, 50, 62], hair: [15, 40, 20], style: 1, shirt: [0, 0, 96], pants: [330, 50, 60], hat: 0 }, 0, "idle", 0);   // atendente vista pela janela do balcão
        fill(b, wq, (x, y) => { const c = T.get(x, y); return c >>> 24 ? c : b.get(x, y); }); }
      for (let k = 0; k < 6; k++) { const q = fq(X, "L", 0.2 + k * 0.105, 0.28 + k * 0.105, 14.5, 17); fill(b, q, () => [PST, MINT, CHOC, SUN, PST, MINT][k][2]); }
      fill(b, fq(X, "L", 0.12, 0.88, 12.5, 14), () => CLOTH[3]);
      { const ye = X.y + X.h, ux = u => X.x + X.w * u, A = [iso(ux(0.08), ye, 33), iso(ux(0.92), ye, 33), iso(ux(0.92), ye + 0.15, 30.5), iso(ux(0.08), ye + 0.15, 30.5)];   // toldo com borda recortada
        fill(b, A, (x, y) => ((Math.floor((x + 2 * y) / 6) & 1) ? CLOTH[3] : PST[2]));
        for (let i = 0; i <= 12; i++) { const p = iso(ux(0.08 + 0.84 * i / 12), ye + 0.15, 30.5); ellF(b, p[0], p[1] + 1, 2.2, 1.6, i & 1 ? CLOTH[3] : PST[2]); } }
      box(b, X.x - 0.04, X.y - 0.04, X.w + 0.08, X.h + 0.08, zw, zw + 2.5, CREAM);
      fill(b, fq(X, "L", 0.05, 0.95, 32.5, 44), () => RED[1]); fill(b, fq(X, "L", 0.06, 0.94, 33.5, 43), () => PST[1]); faceText(b, X, "L", 0.5, 37, "SORVETE", CLOTH[3]); win(b, X, "R", 0.25, 0.75, 16, 30, true);
      // casquinha gigante no telhado
      const c = iso(X.x + X.w / 2, X.y + X.h / 2, zw + 2.5), hc = [22, 24, 26][lv - 1], top = [c[0], c[1] - hc];
      fill(b, [[c[0], c[1]], [c[0] - 8, top[1]], [c[0] + 8, top[1]]], (x, y) => ((x + y) % 4 === 0 || (x - y) % 4 === 0 ? WOOD[2] : SUN[x < c[0] ? 2 : 1]));
      const sc = lv === 1 ? [PST] : lv === 2 ? [MINT, PST] : [CHOC, MINT, PST];
      sc.forEach((R, i) => { sphere(b, top[0], top[1] - 4 - i * 8, 9 - i * 0.8, R); for (let k = -2; k <= 2; k++) if (k) { const dx = k * 3, dl = 2 + ((k + 3) % 3) + (i === 0 ? Math.round(wave(1, k * 0.2)) : 0); b.rect(top[0] + dx, top[1] + 2 - i * 8, top[0] + dx + 1, top[1] + 2 + dl - i * 8, R[2]); } });
      const tp = [top[0], top[1] - 4 - (sc.length - 1) * 8 - 9];
      if (lv >= 2) { sphere(b, tp[0] + 1, tp[1] - 1, 3, RED); b.line(tp[0] + 2, tp[1] - 3, tp[0] + 4, tp[1] - 7, LEAF[2]); for (let k = 0; k < 9; k++) b.pset(top[0] - 6 + P.hash(k, 4, 1) * 12, top[1] - 6 - P.hash(k, 5, 1) * (sc.length * 8), [SUN, TEAL, NEON][k % 3][3]); }
      for (let k = 0; k < 2; k++) { const s = (TT + k / 2) % 1; if (s < 0.4) { const p = [top[0] + (k ? 6 : -7), top[1] - 10 - s * 20]; b.pset(p[0], p[1], CLOTH[3]); } }   // brilho
      // mesinhas
      table(b, iso(0.35, 1.65), PST); if (lv >= 2) { const pp = iso(0.35, 1.65); parasol(b, pp[0], pp[1], 14, 26, PST); }
      if (lv >= 2) table(b, iso(1.7, 0.55), MINT);
      { const k = iso(0.78, 1.85); stampP(b, k, MUS[2], 0, "idle", 0); const h = [k[0] + 7, k[1] - 16]; fill(b, [[h[0] - 2, h[1] - 3], [h[0] + 2, h[1] - 3], [h[0], h[1] + 3]], () => SUN[2]); sphere(b, h[0], h[1] - 4, 2.4, lv === 1 ? PST : MINT); }   // cliente saindo com a casquinha
      if (lv >= 2) { const k = iso(1.6, 1.42); stampP(b, k, MUS[0], 3, "idle", 0); }      // cliente de costas pedindo no balcão
      if (lv === 3) {                                                                      // carrinho de picolé
        const q = iso(1.65, 1.7); box(b, 1.5, 1.6, 0.35, 0.2, 2, 10, MINT); ellF(b, q[0] - 6, q[1] + 1, 2.5, 2.5, DARK[0]); ellF(b, q[0] + 6, q[1] - 2, 2.5, 2.5, DARK[0]); const pp = iso(1.67, 1.7, 10); parasol(b, pp[0], pp[1], 12, 16, MINT);
      }
    }])),

    kayak: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      lagoon(b, 0.25, 0.85, 2.95, 2.95, LAG);
      const KC = [RED, SUN, TEAL, FRUIT[0], LOTUS];
      // caiaque na escala do turista (~3,5 m ≈ 56 px): casco alongado, cockpit e remador da cintura pra cima
      const kay = (u, v, ang, R, z, who) => {
        // casco afilado no mundo: eixo (d), largura máx. 0,09 tile, quilha no meio, borda lateral mais escura
        const d = [Math.cos(ang), Math.sin(ang)], n = [-d[1], d[0]], HL = 0.62, N = 28, top = R.length - 1;
        const at = (t, s, zz) => iso(u + d[0] * t * HL + n[0] * s, v + d[1] * t * HL + n[1] * s, zz);
        const wid = t => 0.15 * Math.pow(Math.max(0, 1 - t * t), 0.65);
        const rim = []; for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N; rim.push([t, wid(t)]); }
        const L = rim.map(([t, w]) => at(t, w, z + 3)), Rr = rim.map(([t, w]) => at(t, -w, z + 3)).reverse();
        fill(b, [...rim.map(([t, w]) => at(t, w, z)), ...rim.map(([t, w]) => at(t, -w, z)).reverse()], () => R[1]);   // costado
        fill(b, [...L, ...Rr], (x, y) => { const m = at(0, 0, z + 3), e = at(1, 0, z + 3); const side = (e[0] - m[0]) * (y - m[1]) - (e[1] - m[1]) * (x - m[0]); return R[side > 0 ? top - 1 : top]; });   // convés com quilha
        for (const s of [-1, 1]) { const a = at(s * 0.45, 0, z + 3.5), c = at(s * 0.92, 0, z + 3.5); b.line(a[0], a[1], c[0], c[1], CLOTH[3]); }   // friso branco
        { const a = at(-1, 0, z + 0.5), c = at(1, 0, z + 0.5); for (let k = 0; k <= 30; k++) { const t = k / 30; if ((k + frm(4)) % 4) b.pset(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + 4, WATER[4]); } }   // marola
        const ck = at(-0.05, 0, z + 3); ellF(b, ck[0], ck[1], 6, 3, R[0]); ellF(b, ck[0], ck[1], 4.5, 2, DARK[0]);   // cockpit com aro
        if (who) {
          stampP(b, [ck[0], ck[1] + 13], who, 0, "idle", 0, -13);
          const ph = TT * Math.PI * 2, sw = Math.sin(ph) * 0.45, cy = ck[1] - 9;
          const e1 = at(-0.05 + sw * 0.4, 0.42, z + 8 + Math.cos(ph) * 6), e2 = at(-0.05 - sw * 0.4, -0.42, z + 8 - Math.cos(ph) * 6);
          b.line(e1[0], e1[1], e2[0], e2[1], DARK[1]);
          const BL = R === SUN ? TEAL : SUN; for (const e of [e1, e2]) { ellF(b, e[0], e[1], 2.6, 4.5, BL[1]); ellF(b, e[0] - 0.5, e[1] - 0.5, 1.6, 3.2, BL[BL.length - 1]); }
          if (Math.cos(ph) < -0.6) ellF(b, e1[0], e1[1] + 3, 4, 1.4, WATER[4]); if (Math.cos(ph) > 0.6) ellF(b, e2[0], e2[1] + 3, 4, 1.4, WATER[4]);   // respingo da pá
        }
      };
      // cabana de aluguel na escala de gente (porta ≈ 1 pessoa)
      const HX = FL(0.08, 0.1, 0.62, 0.62); box(b, HX.x, HX.y, HX.w, HX.h, 0, 30, WOOD); door(b, HX, "L", 0.3, 0.72, 0, 24, WOOD); win(b, HX, "R", 0.25, 0.75, 12, 22, false);
      roof(b, HX.x, HX.y, HX.w, HX.h, 30, 14, 0.12, STRAW, "thatch");
      // estante com caiaques no fundo
      for (const u of [1.0, 2.6]) for (const v of [0.15, 0.5]) post(b, iso(u, v), 30, WOOD);
      for (let i = 0; i < (lv === 1 ? 2 : 3); i++) { const z = 8 + i * 9, p0 = iso(1.05, 0.33, z), p1 = iso(2.55, 0.33, z); P.solid(b, [P.cap(p0[0], p0[1], p1[0], p1[1], 4.2, 4.2)], KC[i + 1], { gloss: 0.6 }); }
      for (const v of [0.15, 0.5]) { const a = iso(1.0, v, 30), c = iso(2.6, v, 30); b.line(a[0], a[1], c[0], c[1], WOOD[1]); }
      { for (const [u, v] of [[1.42, 0.7], [1.42, 1.02]]) post(b, iso(u, v, 0), 6, WOOD); box(b, 0.72, 0.66, 0.76, 0.4, 2.2, 4.2, WOOD); const q = quadZ(0.72, 0.66, 1.48, 1.06, 4.2); fill(b, q, (x, y) => WOOD[((x + 2 * y) >> 2) & 1 ? 3 : 2]); for (let i = 1; i < 6; i++) { const a = lerp2(q[0], q[1], i / 6), c = lerp2(q[3], q[2], i / 6); b.line(a[0], a[1], c[0], c[1], WOOD[1]); } for (const [u, v] of [[1.46, 0.68], [1.46, 1.04]]) post(b, iso(u, v, 4.2), 4, WOOD); }   // pierzinho de embarque
      { const p = iso(0.7, 0.55, 0); for (const [dx, R] of [[0, SUN], [5, TEAL]]) { b.line(p[0] + dx, p[1], p[0] + dx + 4, p[1] - 24, DARK[1]); ellF(b, p[0] + dx + 4, p[1] - 25, 2, 4, R[2]); ellF(b, p[0] + dx, p[1] - 1, 2, 4, R[2]); } }   // remos encostados na cabana
      for (let i = 0; i < (lv === 1 ? 1 : 2); i++) { const p = iso(1.0, 0.5, 27), x = p[0] + 11 + i * 24, y = p[1] + 4 + i * 12, sw = Math.round(wave(1, i * 0.3) * 0.6); b.line(x, y - 10, x + sw, y - 6, DARK[0]); fill(b, [[x - 6 + sw, y - 6], [x - 2 + sw, y - 6], [x + sw, y - 3], [x + 2 + sw, y - 6], [x + 6 + sw, y - 6], [x + 6 + sw, y + 7], [x - 6 + sw, y + 7]], (xx, yy) => FRUIT[0][xx < x + sw - 3 ? 3 : xx > x + sw + 3 ? 1 : 2]); b.line(x + sw, y - 3, x + sw, y + 7, DARK[1]); for (const dy of [0, 4]) { b.line(x - 6 + sw, y + dy, x + 6 + sw, y + dy, CLOTH[3]); b.pset(x + sw + 1, y + dy, METAL[1]); } }   // coletes salva-vidas pendurados na estante
      { const f = (TT * 2) % 1; if (f < 0.45) { const t = f / 0.45, p = iso(1.6 + t * 0.3, 2.3, 0.8 + Math.sin(t * Math.PI) * 9); b.line(p[0] - 2, p[1], p[0] + 2, p[1] - 1, METAL[2]); b.pset(p[0] - 3, p[1] + 1, METAL[1]); if (t < 0.15 || t > 0.85) ellF(b, p[0], p[1] + 4, 3, 1, WATER[4]); } }   // peixe saltando
      // na água
      const bob = wave(1) * 0.6;
      kay(0.55, 1.9, 0.25, RED, 0.8 + bob, MUS[0]);
      if (lv >= 2) kay(2.05, 1.3, -0.12, SUN, 0.8 - bob, MUS[2]);
      if (lv === 3) {
        kay(1.45, 2.45, 0.1, TEAL, 0.8 + bob * 0.5, MUS[1]);
        for (let i = 0; i < 4; i++) { const p = iso(2.6, 2.1 + i * 0.22, 1 + bob); sphere(b, p[0], p[1] - 2, 3.4, i % 2 ? CLOTH : RED); }
        const f = iso(0.15, 2.85); b.line(f[0], f[1], f[0], f[1] - 44, POLE[2]); fill(b, [[f[0] + 1, f[1] - 44], [f[0] + 16 + Math.round(wave(2)), f[1] - 40], [f[0] + 1, f[1] - 36]], () => RED[3]);
      }
    }])),

    volley: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      const q = quadZ(0.08, 0.08, 2.92, 2.92, 1); box(b, 0.08, 0.08, 2.84, 2.84, 0, 1, SANDW);
      fill(b, q, (x, y) => SANDW[P.hash(x, y, 5) < 0.07 ? 2 : P.hash(x >> 1, y, 6) < 0.05 ? 4 : 3]);
      const ln = (u0, v0, u1, v1) => { const a = iso(u0, v0, 1), c = iso(u1, v1, 1); b.line(a[0], a[1], c[0], c[1], CLOTH[3]); };
      ln(0.45, 0.75, 2.55, 0.75); ln(2.55, 0.75, 2.55, 2.25); ln(2.55, 2.25, 0.45, 2.25); ln(0.45, 2.25, 0.45, 0.75); ln(1.5, 0.75, 1.5, 2.25);
      if (lv >= 2) {                                                                     // arquibancada no fundo com torcida em tamanho real
        box(b, 0.25, 0.05, 2.5, 0.25, 0, 12, METAL); box(b, 0.25, 0.3, 2.5, 0.25, 0, 6, METAL);
        const fans = [[0.55, 0.17, 12], [1.45, 0.17, 12], [2.4, 0.17, 12], [1.0, 0.42, 6], [2.0, 0.42, 6]];
        fans.forEach(([u, v, z], i) => { const p = iso(u, v, z), up = (frm(2) + i) % 2; stampP(b, [p[0], p[1] - up], MUS[(i + 1) % 4], 0, up ? "cheer" : "idle", i % 2); });
      }
      // jogadores dos dois lados da rede: o time do fundo é desenhado antes dela, o da frente depois
      const n0 = iso(1.5, 0.65), n1 = iso(1.5, 2.4), H0 = 40, H1 = 56;
      const net = () => {
        for (const p of [n0, n1]) { b.line(p[0], p[1], p[0], p[1] - H1 - 2, METAL[0]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - H1 - 2, METAL[2]); }
        for (let k = 0; k <= 14; k++) { const t = k / 14, x = n0[0] + (n1[0] - n0[0]) * t, y = n0[1] + (n1[1] - n0[1]) * t; b.line(x, y - H0, x, y - H1, CLOTH[1]); }
        for (let z = H0; z <= H1; z += 3) b.line(n0[0], n0[1] - z, n1[0], n1[1] - z, CLOTH[1]);
        b.line(n0[0], n0[1] - H1, n1[0], n1[1] - H1, CLOTH[3]); b.line(n0[0], n0[1] - H1 + 1, n1[0], n1[1] - H1 + 1, CLOTH[3]);
      };
      const t = TT < 0.5 ? TT * 2 : 2 - TT * 2, bu = 0.85 + 1.3 * t, bz = 30 + 50 * Math.sin(t * Math.PI), pl = [[MUS[0], 0.85, 1.45, 0], [MUS[2], 2.15, 1.55, 0]];
      if (lv >= 2) pl.push([MUS[3], 0.9, 2.0, 0], [MUS[1], 2.1, 1.0, 0]);
      pl.sort((p, q) => p[1] + p[2] - q[1] - q[2]);
      const team = (L, u) => ({ ...L, shirt: u > 1.5 ? [215, 75, 50] : [355, 75, 52], pants: u > 1.5 ? [215, 60, 30] : [355, 60, 32], hat: 0 });   // uniformes: time azul e time vermelho
      const drawP = side => pl.filter(p => (p[1] > 1.5) === side).forEach(([L, u, v]) => { const near = Math.abs(bu - u) < 0.35; stampP(b, iso(u, v, 1), team(L, u), u > 1.5 ? 1 : 0, near ? "cheer" : "idle", 1); });
      drawP(false); net(); drawP(true);
      for (const [u, v] of [[0.45, 0.75], [2.55, 0.75], [2.55, 2.25], [0.45, 2.25]]) { const p = iso(u, v, 1); b.line(p[0], p[1], p[0], p[1] - 9, METAL[2]); fill(b, [[p[0] + 1, p[1] - 9], [p[0] + 6, p[1] - 7], [p[0] + 1, p[1] - 5]], () => (u < 1.5 ? RED : TEAL)[3]); }   // bandeirinhas nos cantos da quadra
      { const c = iso(2.75, 2.65, 1); box(b, 2.62, 2.55, 0.26, 0.17, 1, 7, ramp(4, 200, 0.7, [0.35, 0.7], 10)); fill(b, quadZ(2.62, 2.55, 2.88, 2.72, 7), () => CLOTH[3]); fill(b, quadZ(2.2, 2.55, 2.55, 2.85, 1.1), (x, y) => ((x >> 2) & 1 ? SUN : TEAL)[3]); }   // cooler e toalha na areia
      if (lv >= 2) { const p = iso(1.5, 2.75, 1); for (const dx of [-4, 4]) b.line(p[0] + dx, p[1], p[0] + dx * 0.5, p[1] - 20, WOOD[1]); b.line(p[0] - 4, p[1] - 10, p[0] + 4, p[1] - 10, WOOD[1]); b.rect(p[0] - 5, p[1] - 22, p[0] + 5, p[1] - 20, WOOD[2]);   // juiz na cadeira alta
        stampP(b, [p[0], p[1] - 21], { skin: [26, 45, 55], hair: [20, 30, 12], style: 0, shirt: [50, 90, 55], pants: [0, 0, 20], hat: 1 }, 0, "idle", 0); }
      { const p = iso(bu, 1.5, bz), s = iso(bu, 1.5, 1); ellF(b, s[0], s[1], 3, 1.3, SANDW[1]); sphere(b, p[0], p[1], 3.2, SUN); b.pset(p[0] - 1, p[1] - 1, CLOTH[3]); b.line(p[0] - 2, p[1], p[0] + 2, p[1], TEAL[2]); }
      if (lv === 3) {                                                                    // placar e refletores
        const s0 = iso(0.1, 1.0), s1 = iso(0.1, 1.6); for (const p of [s0, s1]) b.line(p[0], p[1], p[0], p[1] - 60, METAL[0]);
        const SB = [[s0[0], s0[1] - 78], [s1[0], s1[1] - 78], [s1[0], s1[1] - 58], [s0[0], s0[1] - 58]]; fill(b, SB, () => DARK[0]);
        const sx = (s0[0] + s1[0]) / 2, sy = (s0[1] + s1[1]) / 2 - 68; for (const [dx, n] of [[-7, 1 + frm(1)], [4, 2]]) for (let k = 0; k < n; k++) b.rect(sx + dx + k * 3, sy - 2, sx + dx + k * 3 + 1, sy + 2, SUN[3]);
        for (const [u, v] of [[0.1, 2.9]]) { const p = iso(u, v); b.line(p[0], p[1], p[0], p[1] - 84, METAL[1]); box(b, u - 0.08, v - 0.08, 0.16, 0.08, 82, 87, METAL); ellF(b, p[0], p[1] - 85, 3, 1.5, LIT[3]); }
      }
    }])),

    marina: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      lagoon(b, 0.4, 0.55, 4.0, 4.0, WATER, 8);
      box(b, 0.05, 0.05, 3.9, 0.6, 0, 6, STONE); box(b, 0.05, 0.65, 0.45, 3.3, 0, 6, STONE);          // cais de pedra em L
      for (const [u, v] of [[1.3, 0.67], [3.0, 0.67], [0.52, 1.5], [0.52, 3.0]]) { const p = iso(u, v, 6); cyl(b, p, 2.5, 4, METAL); }   // cabeços
      if (lv >= 2) {                                                                     // capitania no cais, na escala de gente
        const HX = FL(3.05, 0.08, 0.8, 0.5); box(b, HX.x, HX.y, HX.w, HX.h, 6, 38, CLOTH); win(b, HX, "L", 0.12, 0.5, 20, 31, true); door(b, HX, "L", 0.62, 0.88, 6, 30, TEAL); win(b, HX, "R", 0.25, 0.75, 20, 31, true);
        roof(b, HX.x, HX.y, HX.w, HX.h, 38, 13, 0.08, TEAL, "tiles");
        const f = iso(0.3, 0.3, 6); b.line(f[0], f[1], f[0], f[1] - 64, POLE[2]); fill(b, [[f[0] + 1, f[1] - 64], [f[0] + 18 + Math.round(wave(2) * 1.5), f[1] - 60], [f[0] + 1, f[1] - 55]], (x, y) => (y < f[1] - 60 ? TEAL : SUN)[3]);
      }
      if (lv === 3) for (let i = 0; i < 3; i++) lamp(b, iso(0.9 + i * 0.7, 0.35, 6), 34);
      // barcos de proa no pier, na escala do turista; ordem: esquerda do pier, pier, direita
      boat(b, 0.55, 1.98, 1.45, 0.34, 11, CLOTH, "sail"); boat(b, 0.55, 1.9, 2.95, 0.32, 10, CLOTH, "sail");
      box(b, 2.02, 0.65, 0.36, 3.25, 4, 6.5, WOOD); for (const v of [1.4, 2.3, 3.2, 3.85]) for (const du of [0, 0.34]) post(b, iso(2.02 + du, v, 0), 5, WOOD);
      stampP(b, iso(2.2, 1.95, 6.5), MUS[3], 0, "idle", 0);
      if (lv >= 2) boat(b, 2.42, 3.85, 1.45, 0.34, 11, CLOTH, "motor");
      if (lv === 3) boat(b, 2.42, 3.95, 2.95, 0.42, 12, CLOTH, "yacht");
      if (lv === 3) { const bo = iso(3.8, 2.2, 1 + wave(1)); cyl(b, bo, 4, 8, RED); b.pset(bo[0], bo[1] - 10, frm(2) ? SUN[3] : RED[4]); }
      if (lv === 1) boat(b, 2.62, 3.45, 1.55, 0.22, 5, CLOTH, "row");                     // bote a remo no lugar vazio
      { const p = iso(2.2, 1.95, 6.5), a = [p[0] + 5, p[1] - 18], tip = [p[0] + 40, p[1] - 26 + Math.round(wave(1))], bob = [tip[0] + 6, p[1] + 12 + Math.round(wave(2))];   // vara de pesca do homem no pier
        b.line(a[0], a[1], tip[0], tip[1], WOOD[0]); b.line(a[0], a[1] + 1, a[0] + 14, a[1] - 3, WOOD[0]); for (let k = 0; k <= 20; k++) { const t = k / 20; b.pset(Math.round(tip[0] + (bob[0] - tip[0]) * t), Math.round(tip[1] + (bob[1] - tip[1]) * t + Math.sin(t * Math.PI) * 3), CLOTH[1]); }
        b.rect(bob[0] - 1, bob[1] - 1, bob[0], bob[1], RED[3]); ringE(b, bob[0], bob[1] + 1, 4 + frm(2), 1.5, 1, (a2, top) => (top ? null : WATER[4])); }
      { const p = iso(2.38, 3.3, 7); for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y * 1.05); if (d >= 2.4 && d <= 4.8) b.pset(p[0] + x + 2, p[1] - 6 + y, (Math.floor((Math.atan2(y, x) + Math.PI) / (Math.PI / 2)) & 1 ? RED : CLOTH)[x < 0 ? 3 : 2]); } }   // boia salva-vidas presa no poste
      for (const [u, v, R, ph] of [[3.65, 3.55, RED, 0], [1.05, 3.95, LEAF, 0.4]]) { const p = iso(u, v, 0.5 + wave(1, ph)); cyl(b, p, 2.5, 5, R); b.line(p[0], p[1] - 6, p[0], p[1] - 9, METAL[0]); ringE(b, p[0], p[1] + 1, 5, 2, 1, (a, top) => (top ? null : WATER[4])); }   // boias de sinalização
      const gull = (x, y, fly, fl) => { if (fly) { const w = fl ? -4 : 2; for (const d of [-1, 1]) { b.line(x + d * 2, y, x + d * 6, y - 3 + (fl ? -2 : 0), CLOTH[3]); b.line(x + d * 2, y + 1, x + d * 6, y - 2 + (fl ? -2 : 0), CLOTH[2]); b.line(x + d * 6, y - 3 + (fl ? -2 : 0), x + d * 11, y + w, CLOTH[3]); b.pset(x + d * 11, y + w, DARK[0]); b.pset(x + d * 10, y + w, METAL[0]); } ellF(b, x, y, 2.6, 1.6, CLOTH[3]); b.pset(x - 1, y + 1, CLOTH[2]); b.pset(x + 3, y - 1, CLOTH[3]); b.pset(x + 4, y - 1, SUN[3]); b.pset(x + 2, y - 2, DARK[0]); } else { ellF(b, x, y - 3, 3, 2, CLOTH[3]); b.line(x - 3, y - 3, x + 1, y - 3, METAL[2]); ellF(b, x + 2, y - 6, 1.6, 1.6, CLOTH[3]); b.pset(x + 4, y - 6, SUN[3]); b.pset(x + 2, y - 7, DARK[0]); b.line(x, y - 1, x, y, SUN[2]); } };
      { const p = iso(1.3, 0.67, 10); gull(p[0], p[1], false); const a = TT * Math.PI * 2, c = iso(2.9, 3.0, 25); gull(Math.round(c[0] + Math.cos(a) * 30), Math.round(c[1] + Math.sin(a) * 9), true, frm(4)); }   // gaivota no cabeço e outra voando em círculo
    }])),

    waterpark: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      box(b, 0.05, 0.05, 3.9, 3.9, 0, 3, TILEW);
      fill(b, quadZ(0.05, 0.05, 3.95, 3.95, 3), (x, y) => (((x - 2 * y) & 31) === 0 || ((x + 2 * y) & 31) === 0 ? TILEW[2] : TILEW[(x + y) & 1 ? 4 : 3]));   // piso de ladrilho liso
      // piscina de ondas com faixas de onda andando
      const P0 = [0.35, 1.7, 2.6, 2.0]; fill(b, quadZ(P0[0], P0[1], P0[0] + P0[2], P0[1] + P0[3], 3), () => ASPH[0]);
      const pq = quadZ(P0[0] + 0.1, P0[1] + 0.1, P0[0] + P0[2] - 0.1, P0[1] + P0[3] - 0.1, 2.6);
      fill(b, pq, (x, y) => WATER[((Math.floor((x + 2 * y) / 2) + Math.round(TT * 24)) % 14 + 14) % 14 < 2 ? 4 : ((x - 2 * y) & 31) < 2 ? 3 : 2]);
      if (lv === 3) {                                                                    // brinquedão: torre de brincar com balde basculante no topo (fundo à direita)
        const ZD = 40, cols = [RED, SUN, TEAL, RED];
        for (const [u, v] of [[2.75, 1.55], [3.55, 1.6]]) { const p = iso(u, v, 3); b.rect(p[0] - 1, p[1] - 14, p[0] + 1, p[1], SUN[2]); dome(b, p[0], p[1] - 14, 8, PST); for (let k = 0; k < 8; k++) { const f = (TT + k / 8) % 1, a = k / 8 * Math.PI * 2; b.pset(p[0] + Math.cos(a) * (8 + f * 5), p[1] - 12 + f * 12, WATER[4]); } }   // cogumelos que jorram
        [[2.65, 0.35], [3.65, 0.35], [3.65, 1.3], [2.65, 1.3]].forEach(([u, v], i) => cyl(b, iso(u, v, 3), 3, ZD - 3, cols[i]));
        const DX = FL(2.6, 0.3, 1.1, 1.05); box(b, DX.x, DX.y, DX.w, DX.h, ZD, ZD + 3, TEAL);
        // cavalete do balde: dois montantes e o eixo
        const A = 3.15, V = 0.8, ZA = ZD + 46;
        for (const u of [2.68, 3.62]) { const p = iso(u, V, ZD + 3); b.rect(p[0] - 2, p[1] - (ZA - ZD - 3), p[0] + 1, p[1], METAL[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - (ZA - ZD - 3), METAL[2]); }
        { const a = iso(2.68, V, ZA), c = iso(3.62, V, ZA); thick(b, t => lerp2(a, c, t), 2, METAL[0], 40); }
        { const p = iso(2.72, V, ZA + 4), q = iso(3.15, V, ZA + 4); b.line(p[0], p[1] - 6, p[0], p[1], TEAL[1]); b.line(p[0], p[1] - 6, q[0], q[1] - 6, TEAL[1]); }   // cano que enche o balde
        // ciclo: enche (0–0,68), vira despejando (0,68–0,86), volta
        const ph = TT, th = ph < 0.68 ? 0.06 * Math.sin(ph * 20) : ph < 0.8 ? (ph - 0.68) / 0.12 * 1.25 : ph < 0.86 ? 1.25 : 1.25 * (1 - (ph - 0.86) / 0.14);
        const lvl = ph < 0.68 ? ph / 0.68 : ph < 0.8 ? 1 - (ph - 0.68) / 0.12 : 0;
        if (ph < 0.68) { const q = iso(3.15, V, ZA + 4); for (let y = q[1] - 6; y < q[1] + 6; y++) if (P.bt(0, y + Math.round(TT * 64)) < 0.7) b.pset(q[0], y, WATER[4]); }
        // balde em 3D de verdade: tronco de cone amostrado em pontos, girado no eixo, com z-buffer (casca de fora, de dentro, fundo e água)
        const H0 = -16, H1 = 14, RB = 11, RT = 17, TL = 35.8, up = [0, Math.sin(th), Math.cos(th)], ep = [0, Math.cos(th), -Math.sin(th)];
        const W = (x, y, h) => [A + x / TL, V + (y * ep[1] + h * up[1]) / TL, ZA + y * ep[2] + h * up[2]];
        const zb = new Map(), put = (w, col) => { const s = iso(w[0], w[1], w[2]), X = Math.round(s[0]), Y = Math.round(s[1]), d = (w[0] + w[1]) * 25 + w[2] * 0.7, k = X + "," + Y, o = zb.get(k); if (!o || d > o[0]) zb.set(k, [d, col, X, Y]); };
        const rad = h => RB + (RT - RB) * (h - H0) / (H1 - H0);
        for (let h = H0; h <= H1; h += 0.5) for (let a = 0; a < 6.283; a += 0.04) {
          const r = rad(h), c = Math.cos(a), s = Math.sin(a), nz = s * ep[2], lum = 0.55 - 0.35 * c + 0.3 * nz - 0.15 * s * ep[1];
          const band = Math.abs(h - H0 - 2) < 1 || Math.abs(h - H1 + 3) < 1 ? 0 : 1;
          put(W(r * c, r * s, h), band ? SUN[P.clamp(Math.round(lum * 3), 0, 3)] : RED[2]);
          put(W((r - 1.5) * c, (r - 1.5) * s, h), SUN[P.clamp(Math.round((0.35 + 0.3 * c) * 3), 0, 2)]);   // parede de dentro
        }
        for (let a = 0; a < 6.283; a += 0.03) put(W((RT + 0.5) * Math.cos(a), (RT + 0.5) * Math.sin(a), H1 + 0.5), SUN[3]);   // borda
        for (let r = 0; r <= RB; r += 0.7) for (let a = 0; a < 6.283; a += 0.08) put(W(r * Math.cos(a), r * Math.sin(a), H0), SUN[0]);   // fundo
        if (lvl > 0.05) { const hw = H0 + 1 + lvl * (H1 - H0 - 3); for (let r = 0; r <= rad(hw) - 1.5; r += 0.7) for (let a = 0; a < 6.283; a += 0.06) put(W(r * Math.cos(a), r * Math.sin(a), hw), WATER[(Math.round(r * 2 + a * 3 + TT * 40) % 5 === 0) ? 4 : 2]); }
        for (const [, col, X, Y] of zb.values()) b.pset(X, Y, col);
        const slice = h => iso(...W(0, 0, h));
        for (const u of [2.68, 3.62]) { const p = iso(u, V, ZA); ellF(b, p[0], p[1], 3.5, 3.5, METAL[0]); ellF(b, p[0] - 1, p[1] - 1, 1.5, 1.5, METAL[3]); }   // mancais do eixo
        if (th > 0.85) {                                                               // cortina d'água caindo no deque e do deque até o chão
          const lip = slice(H1), top = lip[1] + 2, deck = iso(A, V + 0.5, ZD + 3)[1], gnd = iso(A, 1.5, 3)[1];
          for (let y = top; y < gnd; y++) { const w = 12 + (y - top) * 0.12; for (let dx = -w; dx <= w; dx++) if (P.bt(Math.round(dx), y - Math.round(TT * 80)) < 0.55) b.pset(lip[0] + dx, y, WATER[(Math.round(dx) + y) & 1 ? 4 : 3]); }
          for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI, r = 16 + 6 * P.hash(k, 1, 2); b.pset(lip[0] + Math.cos(a) * r, gnd - Math.sin(a) * r * 0.35, CLOTH[3]); }
        }
        rail(b, DX, "L", ZD + 3, ZD + 16, 6); rail(b, DX, "R", ZD + 3, ZD + 16, 6);
        tube(b, [[2.68, 1.3, ZD + 2], [2.62, 1.55, ZD - 10], [2.55, 1.8, ZD - 24], [2.5, 2.0, 8], [2.45, 2.1, 4]], 6, SUN);   // escorregador do deque
        stampP(b, iso(3.3, 1.0, ZD + 3), MUS[1], 0, th > 1 ? "cheer" : "idle", frm(2));
      }
      for (const u of [1.45, 2.25].slice(0, lv < 3 ? 2 : 1)) { const p = iso(u, 0.25, 3); box(b, u - 0.12, 0.13, 0.24, 0.24, 3, 8, TERRA); stampPalm(b, iso(u, 0.25, 8), 0.55); }   // coqueiros em vaso no fundo
      if (lv < 3) {                                                                      // piscina infantil com cogumelo que jorra
        flatPool(b, 2.75, 0.45, 1.0, 0.95, 3, AQUA); const p = iso(3.5, 0.7, 3); b.rect(p[0] - 1, p[1] - 12, p[0] + 1, p[1], SUN[2]); dome(b, p[0], p[1] - 12, 7, PST);
        for (let k = 0; k < 10; k++) { const f = (TT + k / 10) % 1, a = k / 10 * Math.PI * 2; b.pset(Math.round(p[0] + Math.cos(a) * (7 + f * 6)), Math.round(p[1] - 10 + f * 11 + Math.sin(a) * 2), WATER[4]); }
        const k1 = iso(2.95, 1.2, 3); stampP(b, [k1[0], k1[1] + 8], MUS[0], 1, "cheer", frm(2), -10); ringE(b, k1[0], k1[1] - 2, 7, 2.5, 1, (a, top) => (top ? null : AQUA[4]));
      }
      // torre dos tobogãs no fundo
      const TX = FL(0.2, 0.2, 0.7, 0.7), TZ = [50, 60, 70][lv - 1];
      for (const [u, v] of [[0.2, 0.2], [0.9, 0.2], [0.9, 0.9], [0.2, 0.9]]) post(b, iso(u, v, 3), TZ - 3, POLE);
      for (let z = 12; z < TZ; z += 9) { const q = fq(TX, "L", 0, 1, z, z); b.line(q[0][0], q[0][1], q[1][0], q[1][1], POLE[1]); }
      box(b, TX.x, TX.y, TX.w, TX.h, TZ, TZ + 2, TEAL); rail(b, TX, "L", TZ + 2, TZ + 18, 4); rail(b, TX, "R", TZ + 2, TZ + 18, 4);
      for (const [u, v] of [[0.2, 0.9], [0.9, 0.9]]) post(b, iso(u, v, TZ + 2), 46, POLE); stampP(b, iso(0.6, 0.6, TZ + 2), MUS[2], 0, "cheer", frm(2)); roof(b, TX.x, TX.y, TX.w, TX.h, TZ + 48, 10, 0.08, SUN, "stripes", CLOTH);
      { const a = iso(0.42, 0.93, 3), c = iso(0.62, 0.93, 3); for (const p of [a, c]) b.line(p[0], p[1], p[0], p[1] - TZ + 1, WOOD[1]); for (let z = 6; z < TZ; z += 4) b.line(a[0], a[1] - z, c[0], c[1] - z, WOOD[2]); }   // escada vertical
      // tobogãs em tubo descendo em curvas até a piscina, com pilares
      const slide = (pts, r, R) => { for (let i = 3; i < pts.length - 2; i += 5) { const [u, v, z] = pts[i]; if (z < 10) continue; const p = iso(u, v, 3); b.line(p[0], p[1], p[0], p[1] - (z - 3), POLE[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - (z - 3), POLE[2]); } tube(b, pts, r, R); };
      const s1 = []; for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * Math.PI * 1.25; s1.push([0.95 + 0.9 * Math.sin(a) + t * 0.9, 0.6 + 0.6 * (1 - Math.cos(a)) + t * 0.8, TZ - (TZ - 6) * t]); }
      slide(s1, 8, RED);
      if (lv >= 2) { const s2 = []; for (let i = 0; i <= 30; i++) { const t = i / 30; s2.push([0.6 + t * 0.4, 0.95 + t * 1.2 + Math.sin(t * 6) * 0.12, TZ - 2 - (TZ - 8) * t ** 0.8]); } slide(s2, 7, SUN); }
      { const s = s1[30], p = iso(s[0], s[1], 3); for (let k = 0; k < 6; k++) { const f = (TT + k / 6) % 1; b.pset(p[0] + (k - 3) * 2, p[1] - 3 - Math.sin(f * Math.PI) * 7, CLOTH[3]); } }
      // banhistas e boias na piscina
      for (let i = 0; i < 4; i++) { const p = iso(0.75 + i * 0.55, 2.35 + (i % 2) * 0.75, 2.6 + wave(1, i * 0.25)); stampP(b, [p[0], p[1] + 12], MUS[i], 0, i % 2 ? "cheer" : "idle", frm(2), -12); ringE(b, p[0], p[1], 13, 6, 3.5, (a, top) => [RED, SUN, TEAL, PST][i][top ? 3 : 2]); }   // banhistas com boia, da cintura pra cima
      lounger(b, iso(3.3, 1.9), TEAL); lounger(b, iso(3.4, 2.6), RED); { const pp = iso(3.5, 3.4); parasol(b, pp[0], pp[1], 16, 28, SUN); }
    }])),

    eventhall: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      box(b, 0.06, 0.06, 2.88, 2.88, 0, 3, MARB); box(b, 0.25, 0.2, 2.5, 2.3, 3, 6, MARB);                  // plataforma com degrau
      const X = FL(0.35, 0.3, 2.3, 2.0), zc = 46, z0 = 6;
      box(b, X.x, X.y, X.w, X.h, z0, zc, CREAM);
      // janelões em arco entre colunas (porta dupla no meio da fachada da frente)
      for (const f of ["L", "R"]) for (let k = 0; k < 5; k++) {
        const u0 = 0.06 + k * 0.19, u1 = u0 + 0.12; if (f === "L" && k === 2) continue;
        const q = fq(X, f, u0, u1, z0 + 6, zc - 14); fill(b, q, grad(LIT, 0.95, 0.45, q));
        const a = fq(X, f, (u0 + u1) / 2, (u0 + u1) / 2, zc - 14, zc - 14)[0]; ellF(b, a[0], a[1], 3.6, 3, (x, y) => (y <= a[1] ? LIT[3] : b.get(x, y)));
        const m = fq(X, f, (u0 + u1) / 2, (u0 + u1) / 2, z0 + 6, zc - 14); b.line(m[0][0], m[0][1], m[3][0], m[3][1], CREAM[1]);
      }
      for (const f of ["L", "R"]) for (let k = 0; k <= 5; k++) { const q = fq(X, f, k / 5, k / 5, z0, zc)[0]; cyl(b, [q[0], q[1]], 2.4, zc - z0, CLOTH); }   // colunas
      { const d = fq(X, "L", 0.4, 0.6, z0, z0 + 30); fill(b, d, () => GOLD[2]); fill(b, fq(X, "L", 0.42, 0.58, z0, z0 + 28), (x, y) => (Math.abs(x - fq(X, "L", 0.5, 0.5, 0, 0)[0][0]) < 1 ? GOLD[1] : WOOD[2])); const a = fq(X, "L", 0.5, 0.5, z0 + 30, z0 + 30)[0]; ellF(b, a[0], a[1] - 2, 6, 4, (x, y) => (y < a[1] ? GOLD[3] : b.get(x, y))); }   // portal dourado e porta dupla
      box(b, X.x - 0.05, X.y - 0.05, X.w + 0.1, X.h + 0.1, zc, zc + 4, GOLD);                          // cornija
      if (lv === 1) roof(b, X.x, X.y, X.w, X.h, zc + 4, 26, 0.16, CLOTH, "stripes", PINK);               // cobertura de tenda festiva
      else {
        roof(b, X.x, X.y, X.w, X.h, zc + 4, 22, 0.14, TEAL, "tiles");
        const cx = X.x + X.w / 2 - 0.2, cy = X.y + X.h / 2 - 0.2, CX = FL(cx, cy, 0.4, 0.4); box(b, CX.x, CX.y, CX.w, CX.h, zc + 18, zc + 32, CLOTH);   // cúpula com lanterna
        for (const f of ["L", "R"]) fill(b, fq(CX, f, 0.2, 0.8, zc + 21, zc + 29), (x, y) => LIT[(x + y) & 1 ? 3 : 2]);
        const t = iso(cx + 0.2, cy + 0.2, zc + 32); dome(b, t[0], t[1], 11, TEAL); b.line(t[0], t[1] - 10, t[0], t[1] - 17, GOLD[2]); sphere(b, t[0], t[1] - 18, 2, GOLD);
      }
      // tapete vermelho com pedestais e cordão
      fill(b, quadZ(1.32, X.y + X.h, 1.68, 2.95, 6.2), () => RED[2]);
      for (const u of [1.23, 1.77]) for (const v of [2.5, 2.88]) { const p = iso(u, v, 3); cyl(b, p, 1.4, 14, GOLD); sphere(b, p[0], p[1] - 15, 2, GOLD); }
      for (const u of [1.23, 1.77]) { const a = iso(u, 2.5, 13), c = iso(u, 2.88, 13); for (let k = 0; k <= 12; k++) { const t = k / 12; b.pset(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + Math.sin(t * Math.PI) * 3, RED[3]); } }
      { const g = iso(1.68, 2.6, 6.2), w = iso(1.34, 2.72, 6.2);                       // noivos na entrada: noiva de vestido e véu, noivo de terno
        stampP(b, w, { skin: [30, 50, 70], hair: [30, 55, 35], style: 1, shirt: [40, 20, 97], pants: [40, 20, 95], hat: 0 }, 0, "idle", 0);
        for (let y = -34; y < -12; y++) for (let x = 3; x <= 7 + (y + 34) * 0.15; x++) if (((x + y) & 1) === 0) b.pset(w[0] + x - 2, w[1] + y, CLOTH[3]);   // véu caindo pelas costas
        b.rect(w[0] - 4, w[1] - 17, w[0] - 1, w[1] - 14, PINK[3]); b.pset(w[0] - 3, w[1] - 18, LEAF[3]);   // buquê
        stampP(b, g, { skin: [24, 40, 40], hair: [20, 25, 10], style: 0, shirt: [230, 12, 15], pants: [230, 12, 12], hat: 0 }, 1, "idle", 0); b.rect(g[0] - 1, g[1] - 19, g[0], g[1] - 18, CLOTH[3]); }
      if (lv < 3) for (const u of [0.4, 2.6]) { const p = iso(u, 2.7, 3); box(b, u - 0.1, 2.6, 0.2, 0.2, 3, 7, MARB); sphere(b, p[0], p[1] - 10, 5.5, LEAF); for (let k = 0; k < 6; k++) b.pset(p[0] - 4 + P.hash(k, u * 9, 2) * 8, p[1] - 14 + P.hash(k, 3, u * 9) * 7, PINK[3]); }   // vasos de flores
      if (lv >= 2) { for (const [u, v] of [[0.15, 2.85], [2.85, 2.85]]) post(b, iso(u, v, 3), 34, WOOD); stringLights(b, iso(0.15, 2.85, 37), fq(X, "L", 0.02, 0.02, zc, zc)[0], 8, 4); stringLights(b, iso(2.85, 2.85, 37), fq(X, "R", 0.98, 0.98, zc, zc)[0], 8, 4); }
      if (lv === 3) {
        for (const [u, v] of [[0.45, 2.7], [2.6, 2.7]]) { const p = iso(u, v, 6); sphere(b, p[0], p[1] - 2, 2.5, GOLD); const off = [[-7, -40], [6, -42], [0, -50], [-9, -52], [8, -54]]; off.forEach(([dx, dy], i) => { const q = [p[0] + dx, p[1] + dy + Math.round(wave(1, i * 0.2))]; for (let t = 0.1; t < 0.95; t += 0.06) b.pset(Math.round(p[0] + dx * t * t), Math.round(p[1] - 3 + (dy + 8) * t), DARK[2]); }); off.forEach(([dx, dy], i) => { const q = [p[0] + dx, p[1] + dy + Math.round(wave(1, i * 0.2))]; ellF(b, q[0], q[1], 5, 6, (x, y) => [PINK, TEAL, GOLD, RED, LOTUS][i][Math.hypot(x - q[0] + 2, y - q[1] + 2) < 2 ? 2 : 1 + ((x > q[0]) ? 0 : 1)]); b.pset(q[0], q[1] + 6, [PINK, TEAL, GOLD, RED, LOTUS][i][0]); }); }   // cachos de balões amarrados
        for (let k = 0; k < 3; k++) { const f = (TT + k / 3) % 1, R = [NEON, SUN, TEAL][k], bu = 0.5 + k * 0.9, bv = 0.3 + (k % 2) * 0.4, c = iso(bu, bv, 130 + k * 12);   // fogos de artifício
          if (f < 0.3) { const p = iso(bu, bv, 70 + f / 0.3 * (60 + k * 12)); b.rect(p[0], p[1], p[0], p[1] + 3, SUN[3]); }
          else { const g = (f - 0.3) / 0.7; for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, r = 5 + g * 22; for (let j = 0; j < 3; j++) b.pset(c[0] + Math.cos(a) * (r - j * 3), c[1] + Math.sin(a) * (r - j * 3) + g * g * 8, j ? R[2] : g < 0.75 ? CLOTH[3] : R[3]); } } }
      }
    }])),

    casino: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      box(b, 0.06, 0.06, 2.88, 2.88, 0, 3, MARB);
      const X = FL(0.32, 0.22, 2.4, 2.0), zw = [56, 62, 68][lv - 1], ye = X.y + X.h;
      box(b, X.x, X.y, X.w, X.h, 3, zw, PURP);
      for (const f of ["L", "R"]) { for (let k = 0; k <= 6; k++) fill(b, fq(X, f, k / 6 - 0.012, k / 6 + 0.012, 3, zw), () => GOLD[f === "L" ? 3 : 2]); fill(b, fq(X, f, 0, 1, 26, 28), () => GOLD[3]); }   // pilastras e friso
      for (const f of ["L", "R"]) for (let k = 0; k < 6; k++) {                          // janelas altas em arco (embaixo e em cima)
        if (f === "L" && (k === 2 || k === 3)) continue;
        for (const [a0, a1] of [[8, 22], [32, zw - 10]]) { const u0 = k / 6 + 0.04, u1 = (k + 1) / 6 - 0.04, q = fq(X, f, u0, u1, a0, a1); fill(b, q, grad(LIT, 0.95, 0.5, q)); const a = fq(X, f, (u0 + u1) / 2, (u0 + u1) / 2, a1, a1)[0]; ellF(b, a[0], a[1], 3.5, 2.6, (x, y) => (y <= a[1] ? LIT[3] : b.get(x, y))); }
      }
      // entrada: portas de vidro com moldura dourada e marquise com lâmpadas piscando
      fill(b, fq(X, "L", 0.36, 0.64, 3, 22), () => GOLD[2]); fill(b, fq(X, "L", 0.38, 0.62, 3, 20), (x, y) => (((x - 2 * y) & 7) < 2 ? GLASS[3] : GLASS[1]));
      { const m = fq(X, "L", 0.5, 0.5, 3, 20); b.line(m[0][0], m[0][1], m[3][0], m[3][1], GOLD[2]); }
      box(b, X.x + X.w * 0.3, ye, X.w * 0.4, 0.42, 24, 28, GOLD);
      for (const u of [0.32, 0.68]) cyl(b, iso(X.x + X.w * u, ye + 0.38, 3), 1.8, 21, GOLD);
      { const a = iso(X.x + X.w * 0.3, ye + 0.42, 25), c = iso(X.x + X.w * 0.7, ye + 0.42, 25); for (let i = 0; i <= 16; i++) { const p = lerp2(a, c, i / 16); b.rect(p[0], p[1], p[0] + 1, p[1] + 1, (i + Math.floor(TT * 8)) % 3 ? SUN[3] : SUN[1]); } }
      fill(b, quadZ(X.x + X.w * 0.38, ye, X.x + X.w * 0.62, 2.94, 3.2), () => RED[2]);
      // letreiro de neon com moldura de lâmpadas
      const SX = fq(X, "L", 0.14, 0.86, 34, 48); fill(b, SX, () => DARK[0]);
      for (let i = 0; i <= 30; i++) { const t = i / 30, on = (i + Math.floor(TT * 8)) % 3 !== 0; for (const [p, q] of [[SX[3], SX[2]], [SX[0], SX[1]]]) b.pset(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, on ? SUN[3] : SUN[1]); }
      if (lv < 3) faceText(b, X, "L", 0.5, 39, "CASINO", frm(2) ? NEON[3] : NEON[2]);
      else {                                                                             // no nível 3 o nome vai pro letreiro vertical; aqui ficam cifrões e estrelas piscando
        const DOL = ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."];
        [0.2, 0.35, 0.5, 0.65, 0.8].forEach((t, i) => { const p = fq(X, "L", t, t, 41, 41)[0], px = Math.round(p[0]), py = Math.round(p[1]), lit = (i + Math.floor(TT * 4)) % 2;
          if (i % 2 === 0) DOL.forEach((row, y) => [...row].forEach((ch, x) => ch === "#" && b.pset(px - 2 + x, py - 3 + y, lit ? LEAF[4] : LEAF[3])));
          else fill(b, Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 2 : 4.6; return [px + Math.cos(a) * rr, py + Math.sin(a) * rr]; }), () => (lit ? SUN[3] : SUN[2])); });
      }
      // telhado plano escuro com platibanda dourada
      box(b, X.x - 0.04, X.y - 0.04, X.w + 0.08, X.h + 0.08, zw, zw + 4, GOLD);
      fill(b, quadZ(X.x + 0.06, X.y + 0.06, X.x + X.w - 0.06, X.y + X.h - 0.06, zw + 4), (x, y) => PURP[(x + y) & 1 ? 0 : 1]);
      // torre art déco escalonada sobre o telhado
      const tc = [X.x + X.w * 0.5, X.y + X.h * 0.38]; let tz = zw + 4;
      for (const [s, h] of [[0.8, 12], [0.56, 10], [0.34, 9]]) { box(b, tc[0] - s / 2, tc[1] - s / 2, s, s, tz, tz + h, PURP); for (const f of ["L", "R"]) fill(b, fq(FL(tc[0] - s / 2, tc[1] - s / 2, s, s), f, 0.2, 0.8, tz + 3, tz + h - 3), (x, y) => (x & 1 ? LIT[2] : LIT[3])); box(b, tc[0] - s / 2 - 0.02, tc[1] - s / 2 - 0.02, s + 0.04, s + 0.04, tz + h, tz + h + 1.5, GOLD); tz += h + 1.5; }
      { const p = iso(tc[0], tc[1], tz); b.line(p[0], p[1], p[0], p[1] - 22, GOLD[3]); b.pset(p[0], p[1] - 23, frm(2) ? RED[4] : SUN[3]); }
      // lâmpadas correndo na platibanda e palmeiras em vaso na frente (desenhadas por último, estão na frente do prédio)
      { const C = [iso(X.x - 0.04, ye + 0.04, zw + 4), iso(X.x + X.w + 0.04, ye + 0.04, zw + 4), iso(X.x + X.w + 0.04, X.y - 0.04, zw + 4)]; let n = 0;
        for (let s = 0; s < 2; s++) for (let i = 0; i <= 24; i++) { const p = lerp2(C[s], C[s + 1], i / 24); b.pset(p[0], p[1] + 2, (n++ + Math.floor(TT * 12)) % 4 ? SUN[3] : RED[3]); } }
      if (lv >= 2) for (const [u, v] of [[0.18, 2.75], [2.88, 0.55]]) { const p = iso(u, v, 3); cyl(b, p, 5, 7, GOLD); stampPalm(b, [p[0], p[1] - 7], 0.6); }
      { const BM = P.col([250, 246, 225]), BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];   // holofotes no telhado varrendo o céu
        [[X.x + 0.15, X.y + 0.15, -1], [X.x + X.w - 0.15, X.y + 0.15, 1]].forEach(([u, v, sd], k) => { const o = iso(u, v, zw + 4); cyl(b, o, 2.5, 3, METAL);
          const an = -Math.PI / 2 + sd * (0.45 + 0.3 * Math.sin(TT * Math.PI * 2 + k * Math.PI)), dx = Math.cos(an), dy = Math.sin(an), nx = -dy, ny = dx, L = 46;
          for (let d = 3; d < L; d++) { const hw = 1 + d * 0.1, al = 0.6 * (1 - d / L); for (let w = -hw; w <= hw; w += 0.5) { const x = Math.round(o[0] + dx * d + nx * w), y = Math.round(o[1] - 4 + dy * d + ny * w); if (BY[(y & 3) * 4 + (x & 3)] / 16 < al) { const cc = b.get(x, y); b.pset(x, y, cc >>> 24 ? P.col(P.mix(P.unpack(cc), [250, 246, 225], 0.5)) : BM); } } }
          b.rect(o[0] - 1, o[1] - 5, o[0] + 1, o[1] - 3, CLOTH[3]); }); }
      { const d = iso(X.x + X.w * 0.25, ye + 0.3, 3), g = iso(X.x + X.w * 0.8, ye + 0.45, 3);   // porteiro de terno ao lado da porta e hóspede de vestido chegando
        stampP(b, d, { skin: [26, 45, 48], hair: [20, 25, 10], style: 0, shirt: [250, 15, 14], pants: [250, 15, 10], hat: 0 }, 0, "idle", 0); b.rect(d[0] - 1, d[1] - 19, d[0], d[1] - 18, CLOTH[3]);
        stampP(b, g, { skin: [30, 55, 72], hair: [35, 60, 30], style: 1, shirt: [330, 75, 55], pants: [330, 75, 48], hat: 0 }, 1, "idle", 0); }
      if (lv === 3) {                                                                    // letreiro vertical de neon preso na quina da fachada (marca do nível 3)
        const base = iso(X.x + X.w + 0.1, ye + 0.1, 0), z0 = 14, z1 = zw + 22, W = 9, xL = Math.round(base[0]) - W, xR = Math.round(base[0]) + W, yT = Math.round(base[1] - z1), yB = Math.round(base[1] - z0);
        for (const z of [z0 + 8, z1 - 8]) { const w = iso(X.x + X.w, ye, z); b.line(w[0], w[1], base[0], base[1] - z, GOLD[1]); b.line(w[0], w[1] + 1, base[0], base[1] - z + 1, GOLD[0]); }   // mãos-francesas
        b.rect(xL - 1, yT - 1, xR + 1, yB + 1, GOLD[1]); b.rect(xL, yT, xR, yB, PURP[0]); b.rect(xL + 1, yT + 1, xR + 1, yB, DARK[0]);
        let n = 0; const bulb = (x, y) => b.pset(x, y, (n++ + Math.floor(TT * 16)) % 3 ? SUN[3] : SUN[1]);
        for (let y = yT + 1; y <= yB - 1; y += 2) { bulb(xL + 1, y); } for (let x = xL + 1; x <= xR - 1; x += 2) bulb(x, yB - 1); for (let y = yB - 1; y >= yT + 1; y -= 2) bulb(xR - 1, y); for (let x = xR - 1; x >= xL + 1; x -= 2) bulb(x, yT + 1);
        const word = "CASINO", lh = Math.floor((yB - yT - 6) / word.length), on = frm(2) ? NEON[3] : NEON[2];
        for (let i = 0; i < word.length; i++) { const g = P.FONT[word[i]], ox = Math.round(base[0]) - 3, oy = yT + 4 + i * lh + Math.floor((lh - 10) / 2);   // letras 3x5 da fonte, ampliadas 2x
          for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y * 3 + x] === "1") b.rect(ox + x * 2, oy + y * 2, ox + x * 2 + 2, oy + y * 2 + 2, on); }
        fill(b, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 4 : 9; return [base[0] + Math.cos(a) * rr, yT - 9 + Math.sin(a) * rr]; }), (x) => GOLD[x < base[0] ? 3 : 2]);   // estrela no topo
        if (frm(4)) b.pset(base[0] + 3, yT - 13, CLOTH[3]);
      }
    }])),

    observatory: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      box(b, 0.08, 0.08, 1.84, 1.84, 0, 4, STONE);
      fill(b, quadZ(0.12, 0.12, 1.88, 1.88, 4), (x, y) => (((x - 2 * y) & 15) === 0 || ((x + 2 * y) & 15) === 0 ? STONE[1] : STONE[(x + y) & 1 ? 3 : 2]));   // lajotas
      const c = iso(0.95, 0.95, 4), r = 38, H = [60, 92, 100][lv - 1], DR = lv === 3 ? GOLD : MARB;
      cyl(b, c, r, H, CREAM);
      for (const [z0, z1, R] of [[0, 5, STONE], [H - 4, H, STONE]]) for (let x = -r; x <= r; x++) { const e = Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) * r * 0.5, s2 = x / r; for (let z = z0; z < z1; z++) b.pset(c[0] + x, Math.round(c[1] + e - z), R[P.clamp(Math.round((0.62 - 0.45 * s2) * (R.length - 1)) - (z === z1 - 1 ? 0 : 1), 0, R.length - 1)]); }   // embasamento de pedra e cornija sob o domo
      for (let z = 12; z < H; z += 12) for (let x = -r + 1; x < r; x++) b.pset(c[0] + x, c[1] - z + Math.sqrt(1 - (x / r) ** 2) * r * 0.5, CREAM[1]);   // fiadas
      { const fy = c[1] + r * 0.5; fill(b, [[c[0] - 8, fy], [c[0] + 8, fy], [c[0] + 8, fy - 26], [c[0] - 8, fy - 26]], () => WOOD[2]); ellF(b, c[0], fy - 26, 8, 5, (x, y) => (y < fy - 26 ? WOOD[2] : b.get(x, y))); b.line(c[0], fy, c[0], fy - 29, WOOD[1]); b.rect(c[0] - 10, fy - 1, c[0] + 10, fy, STONE[1]); }   // porta em arco na frente da torre
      for (const dx of [-24, 24]) { const y = c[1] + Math.sqrt(1 - (dx / r) ** 2) * r * 0.5 - (lv >= 2 ? H - 12 : 30); b.rect(c[0] + dx - 2, y - 9, c[0] + dx + 2, y, LIT[3]); }   // janelinhas
      if (lv >= 2) {                                                                    // varanda circular no meio da torre: piso (sem invadir a parede), visitante e guarda-corpo da frente por cima das pernas
        const zb = 38, R2 = r + 9, cy = c[1] - zb;
        ellF(b, c[0], cy, R2, R2 * 0.5, (x, y) => { const dx = (x + 0.5 - c[0]) / r, dy = (y + 0.5 - cy) / (r * 0.5); if (dx * dx + dy * dy < 1 || (y < cy && Math.abs(dx) < 1)) return b.get(x, y); return WOOD[y < cy ? 3 : 2]; });   // metade de trás fica escondida atrás da torre
        for (let x = -R2; x <= R2; x++) { const y = cy + Math.sqrt(Math.max(0, 1 - (x / R2) ** 2)) * R2 * 0.5; b.pset(c[0] + x, y + 1, WOOD[0]); b.pset(c[0] + x, y + 2, WOOD[1]); }   // espessura do piso
        stampP(b, [c[0] + 20, cy + 14], MUS[0], 0, "cheer", frm(2));
        for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI, x = c[0] + Math.cos(a) * R2, y = cy + Math.sin(a) * R2 * 0.5; b.line(x, y, x, y - 11, METAL[1]); }
        for (let x = -R2; x <= R2; x++) b.pset(c[0] + x, cy - 11 + Math.sqrt(Math.max(0, 1 - (x / R2) ** 2)) * R2 * 0.5, METAL[2]);
      }
      // domo com fenda que gira devagar; telescópio aparece dentro da fenda, apontado pra cima
      const dc = [c[0], c[1] - H], sw = Math.sin(TT * Math.PI * 2) * 0.35;
      dome(b, dc[0], dc[1], r + 1, DR);
      const sx = t => dc[0] + Math.sin(sw) * (r + 1) * Math.cos(t * Math.PI / 2) * 0.9;   // centro da fenda descendo do topo até a frente
      for (let k = 0; k <= 40; k++) { const t = k / 40, y = dc[1] - (r + 1) * Math.cos(t * Math.PI / 2) * 0.98 + t * (r + 1) * 0.5, x = sx(1 - t), w = 5 + t * 2; b.rect(x - w, y, x + w, y + 1, DARK[0]); b.pset(x - w - 1, y, DR[0]); b.pset(x + w + 1, y, DR[0]); }
      { const base = [sx(0.3), dc[1] + 4], tip = [sx(0.9) + 2, dc[1] - r + 6]; P.solid(b, [P.cap(base[0], base[1], tip[0], tip[1], 4.6, 3.4)], METAL, { gloss: 0.7 }); ellF(b, tip[0], tip[1], 3, 2.2, GLASS[3]); }
      for (let x = -r - 1; x <= r + 1; x++) b.pset(dc[0] + x, dc[1] + Math.sqrt(Math.max(0, 1 - (x / (r + 1)) ** 2)) * (r + 1) * 0.5, DR[1]);   // aro do domo
      if (lv === 1) { const p = iso(1.88, 0.42, 4); for (const dx of [-4, 0, 4]) b.line(p[0], p[1] - 12, p[0] + dx, p[1], METAL[1]); P.solid(b, [P.cap(p[0] - 5, p[1] - 11, p[0] + 6, p[1] - 17, 2, 1.6)], METAL, { gloss: 0.6 }); stampP(b, iso(1.82, 0.72, 4), MUS[2], 0, "idle", 0); }   // lunetinha num tripé com turista
      if (lv === 3) { const d2 = iso(1.86, 0.14, 4); cyl(b, d2, 6, 6, STONE); b.rect(d2[0] - 2, d2[1] - 34, d2[0] + 2, d2[1] - 6, METAL[1]); b.line(d2[0] - 2, d2[1] - 34, d2[0] - 2, d2[1] - 6, METAL[2]);   // radiotelescópio: prato inclinado olhando o céu
        const dc2 = [d2[0] + 4, d2[1] - 46]; for (let y = -24; y <= 24; y++) for (let x = -30; x <= 30; x++) { const ca = Math.cos(-0.5), sa = Math.sin(-0.5), u = (x * ca - y * sa) / 22, v = (x * sa + y * ca) / 11; const q = u * u + v * v; if (q > 1) continue; b.pset(dc2[0] + x, dc2[1] + y, q > 0.82 ? METAL[0] : CLOTH[P.clamp(Math.round(3 - q * 2 - u * 0.6 + v * 0.4), 1, 3)]); }
        const fe = [dc2[0] - 11, dc2[1] - 21]; for (const [ex, ey] of [[-22, 11], [19, -15], [8, 11]]) b.line(dc2[0] + ex, dc2[1] + ey, fe[0], fe[1], METAL[1]); b.rect(fe[0] - 1, fe[1] - 2, fe[0] + 1, fe[1], METAL[2]); b.pset(fe[0], fe[1] - 3, frm(2) ? RED[4] : RED[2]); }
      if (lv === 3) for (let i = 0; i < 6; i++) { const f = (TT + i / 6) % 1; if (f < 0.5) { const p = [dc[0] - 60 + P.hash(i, 1, 4) * 120, dc[1] - 24 - P.hash(i, 2, 4) * 30]; b.pset(p[0], p[1], SUN[3]); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) b.pset(p[0] + dx, p[1] + dy, SUN[2]); } }
    }])),

    bungalow: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      lagoon(b, 0.05, 0.05, 2.95, 2.95, LAG, 6);
      const ZD = 9, tint = (x, y, c, a) => { const o = b.get(x, y); if (LAG.includes(o)) b.pset(x, y, P.col(P.mix(P.unpack(o), c, a))); };
      for (const [u, v, c, r] of [[0.55, 2.3, [255, 120, 140], 9], [1.35, 2.55, [255, 170, 80], 7], [2.6, 2.55, [200, 110, 230], 8], [0.6, 0.85, [255, 150, 110], 6]]) { const p = iso(u, v, 0); for (let y = -r; y <= r; y++) for (let x = -2 * r; x <= 2 * r; x++) { const q = (x / (2 * r)) ** 2 + (y / r) ** 2 + (P.hash(x + p[0], y, 5) - 0.5) * 0.5; if (q < 1) tint(p[0] + x, p[1] + y, q < 0.4 && (x + y) & 1 ? [255, 235, 200] : c, 0.45); } }   // corais vistos através da água rasa
      for (let k = 0; k < 5; k++) { const a = TT * Math.PI * 2 + k * 1.3, cc = iso(1.15 + 0.25 * Math.cos(a), 2.35 + 0.18 * Math.sin(a), 0), dx = -Math.sin(a) > 0 ? 1 : -1; for (const [ox, oy] of [[0, 0], [dx, 0], [-dx, 0], [-2 * dx, -1], [-2 * dx, 1]]) tint(cc[0] + ox + k * 3, cc[1] + oy + k, [20, 60, 90], 0.5); }   // cardume nadando em círculo
      // passarela principal (da margem esquerda até o fundo da lagoa) e acessos até cada deque
      const walk = (u0, v0, w, h) => { box(b, u0, v0, w, h, ZD - 1.5, ZD, WOOD); fill(b, quadZ(u0, v0, u0 + w, v0 + h, ZD), (x, y) => WOOD[((x + 2 * y) >> 1) % 3 ? 3 : 2]); };
      const spots = [[1.95, 0.25], [0.3, 0.25], [1.95, 1.95]].slice(0, lv);
      const legs = (u0, v0, w, h) => { for (let u = u0 + 0.03; u < u0 + w; u += 0.4) for (const v of [v0 + 0.02, v0 + h - 0.02]) post(b, iso(u, v, 0), ZD - 1, WOOD); };
      const bung = (u, v) => {
        const X = FL(u + 0.08, v + 0.08, 0.62, 0.62);
        legs(u - 0.05, v - 0.05, 0.9, 0.9); walk(u - 0.05, v - 0.05, 0.9, 0.9);                                   // deque sobre palafitas
        box(b, X.x, X.y, X.w, X.h, ZD, ZD + 34, SANDW);
        win(b, X, "L", 0.12, 0.45, ZD + 12, ZD + 26, true); door(b, X, "L", 0.58, 0.86, ZD, ZD + 28, WOOD); win(b, X, "R", 0.25, 0.75, ZD + 12, ZD + 26, true);
        roof(b, X.x, X.y, X.w, X.h, ZD + 34, 24, 0.12, STRAW, "thatch");
        const lp = iso(u + 0.85, v + 0.55, 0); for (let z = 1; z < ZD; z += 2) b.line(lp[0] - 2, lp[1] - z, lp[0] + 2, lp[1] - z, METAL[2]); b.line(lp[0] - 2, lp[1] + 1, lp[0] - 2, lp[1] - ZD - 4, METAL[1]); b.line(lp[0] + 2, lp[1] + 1, lp[0] + 2, lp[1] - ZD - 4, METAL[1]);   // escadinha pro mar
      };
      // ordem de profundidade: bangalôs do fundo, acessos e passarela, bangalô da frente
      for (const [u, v] of spots.filter(s => s[1] < 1).sort((p, q) => p[0] - q[0])) bung(u, v);
      for (const [u, v] of spots) if (v < 1) { legs(u + 0.25, v + 0.85, 0.3, 0.6); walk(u + 0.25, v + 0.85, 0.3, 0.6); }
      legs(0.0, 1.45, 2.95, 0.3); walk(0.0, 1.45, 2.95, 0.3);
      if (lv >= 3) { legs(2.2, 1.75, 0.3, 0.25); walk(2.2, 1.75, 0.3, 0.25); }
      stampP(b, iso(lv === 3 ? 0.75 : 1.3, 1.6, ZD), MUS[2], 0, "idle", 0);                                // hóspede na passarela (escala)
      if (lv >= 2) { const p = iso(2.15, 0.95, ZD); lounger(b, p, TEAL); }                // espreguiçadeira no deque do bangalô 1
      for (const u of [0.15, 1.05, 1.95].slice(0, lv === 3 ? 2 : 3)) torch(b, iso(u, 1.72, ZD), 12);   // tochas na beira da passarela
      { const sw = iso(1.0, 2.25, 0); stampP(b, [sw[0], sw[1] + 13], MUS[0], 0, "idle", 0, -16); b.rect(sw[0] - 4, sw[1] - 27, sw[0] + 3, sw[1] - 24, GLASS[2]); b.line(sw[0] + 3, sw[1] - 29, sw[0] + 3, sw[1] - 35, SUN[3]); ringE(b, sw[0], sw[1] - 3, 9, 3, 1, (a, top) => (top ? null : CLOTH[3])); }   // mergulhador de snorkel
      if (lv >= 3) bung(1.95, 1.95);
      for (let i = 0; i < 5; i++) { const f = (TT + i / 5) % 1, p = iso(0.4 + i * 0.5, 2.5 - (i % 2) * 0.3, 0.3); if (f < 0.5) { b.pset(p[0] + f * 10, p[1], CLOTH[3]); b.pset(p[0] + f * 10 + 1, p[1], CLOTH[3]); } }   // brilho na água
    }])),
  });
  function stampPalm(b, p, k) {                                                         // coqueiro em miniatura (reaproveita o do jogo, reduzido)
    for (const part of ["trunk", "crown"]) { const s = palm(1, part, wave(1) * 0.5).buf; for (let y = 0; y < s.h; y += 1) for (let x = 0; x < s.w; x += 1) { const c = s.px[y * s.w + x]; if ((c >>> 24) !== 255) continue; const X = Math.round(p[0] + (x + s.ox) * k), Y = Math.round(p[1] + (y + s.oy) * k); b.pset(X, Y, c); } }
  }
  /* ---------- lote 10: construções de fim de jogo (níveis 55 e 58) ---------- */
  const NAVY = ramp(5, 222, 0.55, [0.14, 0.45], 16), CLIFF = ramp(5, 30, 0.12, [0.25, 0.68], 14);
  // navio de cruzeiro alinhado ao eixo u (proa em +u): casco azul-marinho com tosado, superestrutura branca em decks escalonados
  function liner(b, u0, u1, vc, hw, decks, lv) {
    const L = u1 - u0, N = 30, z = 1 + wave(1, u0) * 0.4, H = 20;
    const half = t => hw * (t < 0.7 ? 0.92 + 0.08 * Math.sin(t / 0.7 * Math.PI / 2) : Math.max(0, Math.cos((t - 0.7) / 0.3 * Math.PI / 2)) ** 0.7);   // max: evita NaN em t = 1
    const sheer = t => H + 5 * t * t, uu = t => u0 + L * t;
    const edge = (s, zz) => { const p = []; for (let i = 0; i <= N; i++) { const t = i / N; p.push(iso(uu(t), vc + s * half(t), zz === "d" ? z + sheer(t) : zz)); } return p; };
    const top = edge(1, "d"), bot = edge(0.85, z - 1), far = edge(-1, "d");
    fill(b, [...top, ...bot.slice().reverse()], (x, y) => NAVY[(((x >> 3) + y) % 7 + 7) % 7 ? 2 : 1]);                       // costado
    { const a = edge(1, z + 3), c = edge(1, z + 0.5); fill(b, [...a, ...c.slice().reverse()], () => RED[1]); }        // linha d'água
    { const a = edge(1, "d"); for (let i = 0; i < N; i++) { b.line(a[i][0], a[i][1] + 2, a[i + 1][0], a[i + 1][1] + 2, CLOTH[3]); b.line(a[i][0], a[i][1] + 3, a[i + 1][0], a[i + 1][1] + 3, CLOTH[2]); } }   // faixa branca
    for (let k = 0; k < 14; k++) { const p = iso(u0 + L * (0.08 + k * 0.06), vc + hw * 0.97, z + H * 0.6); b.rect(p[0], p[1], p[0] + 1, p[1] + 1, LIT[3]); }   // vigias
    fill(b, [iso(u0, vc - hw * 0.92, z + H), iso(u0, vc + hw * 0.92, z + H), iso(u0, vc + hw * 0.8, z), iso(u0, vc - hw * 0.8, z)], () => NAVY[0]);   // popa
    fill(b, [...top, ...far.slice().reverse()], (x, y) => WOOD[((x + 2 * y) >> 2) & 1 ? 4 : 3]);                       // convés de teca
    for (let i = 0; i < N; i++) b.line(top[i][0], top[i][1], top[i + 1][0], top[i + 1][1], CLOTH[3]);
    { const a = iso(u0, vc + hw, 0.6), c = iso(u1, vc, 0.6); for (let k = 0; k <= 40; k++) { const t = k / 40; if ((k + frm(4)) % 3) b.pset(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + 3, WATER[4]); } }   // marola
    // superestrutura: decks cada vez mais curtos, varandas com janelas e faixa azul
    const zd = z + sheer(0.45), DH = 11; let X;
    for (let k = 0; k < decks; k++) {
      const a = 0.1 + k * 0.05, e = 0.78 - k * 0.07; X = FL(u0 + L * a, vc - hw * (0.8 - k * 0.06), L * (e - a), hw * (1.6 - k * 0.12));
      box(b, X.x, X.y, X.w, X.h, zd + k * DH, zd + (k + 1) * DH, CLOTH);
      fill(b, fq(X, "L", 0.02, 0.98, zd + k * DH + 3, zd + k * DH + 8), (x, y) => ((x >> 1) % 3 === 0 ? CLOTH[2] : (k === decks - 1 ? NAVY[1] : GLASS[(x >> 2) & 1 ? 1 : 0])));   // janelas/varandas
      { const q = fq(X, "L", 0, 1, zd + (k + 1) * DH - 1, zd + (k + 1) * DH - 1); b.line(q[0][0], q[0][1], q[1][0], q[1][1], METAL[2]); }   // guarda-corpo
      fill(b, fq(X, "R", 0.05, 0.95, zd + k * DH + 3, zd + k * DH + 8), () => NAVY[0]);                               // vidro da ponte (frente)
    }
    const zt = zd + decks * DH;
    // botes salva-vidas laranja pendurados no 1º deck
    for (let k = 0; k < 5; k++) { const p = iso(u0 + L * (0.18 + k * 0.11), vc + hw * 0.86, zd + DH + 1); P.solid(b, [P.cap(p[0] - 4, p[1] - 2, p[0] + 4, p[1] + 2, 2.2, 2.2)], SUN, { gloss: 0.5 }); }
    // chaminé vermelha com topo preto e fumaça
    const fc = iso(u0 + L * 0.3, vc, zt); cyl(b, fc, 7, 18, RED); for (let x = -7; x <= 7; x++) for (let y = -22; y <= -16; y++) if (b.get(fc[0] + x, fc[1] + y) && (x * x) / 49 + ((y + 19) * (y + 19)) / 30 < 2) b.pset(fc[0] + x, fc[1] + y, DARK[0]);
    for (let i = 0; i < 4; i++) { const f = (TT * 0.5 + i / 4) % 1; ellF(b, fc[0] - 2 - f * 24, fc[1] - 26 - f * 22, 3 + f * 5, 2 + f * 3, (x, y) => ((x + y) & 1 && f > 0.6 ? b.get(x, y) : CLOTH[f > 0.5 ? 2 : 3])); }
    if (lv >= 2) {                                                                       // piscina e espreguiçadeiras no deque superior
      const pu = u0 + L * 0.48, pv = vc - hw * 0.35; flatPool(b, pu, pv, L * 0.14, hw * 0.7, zt, WATER);
      for (let k = 0; k < 3; k++) { const p = iso(pu + L * (0.17 + k * 0.045), vc + hw * 0.15, zt); b.rect(p[0] - 3, p[1] - 2, p[0] + 2, p[1], [PINK, SUN, TEAL][k][3]); }
    }
    faceText(b, FL(u0, vc - hw * 0.97, L, hw * 1.94), "L", 0.74, z + H * 0.6, lv === 3 ? "AURORA" : "TROPICAL", CLOTH[3]);   // nome no casco
    { const p = iso(u0 + L * 0.9, vc + hw * 0.5, z + H * 0.72); b.line(p[0], p[1] - 4, p[0], p[1] + 4, CLOTH[3]); b.line(p[0] - 2, p[1] - 3, p[0] + 2, p[1] - 3, CLOTH[3]); b.line(p[0] - 3, p[1] + 2, p[0], p[1] + 4, CLOTH[3]); b.line(p[0] + 3, p[1] + 2, p[0], p[1] + 4, CLOTH[3]); b.pset(p[0], p[1] - 5, CLOTH[2]); }   // âncora na proa
    { const p = iso(u1 - L * 0.02, vc, 0.5); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI, ff = (k + frm(4)) % 2; b.pset(Math.round(p[0] - 6 + Math.cos(a) * 10), Math.round(p[1] + 2 + Math.sin(a) * 4 + ff), CLOTH[3]); } }   // espuma na proa
    { const p = iso(u0 + L * 0.01, vc, z + H + 1); b.line(p[0], p[1], p[0], p[1] - 16, METAL[1]); fill(b, [[p[0] - 1, p[1] - 16], [p[0] - 12 - Math.round(wave(2)), p[1] - 13], [p[0] - 1, p[1] - 9]], (x, y) => (y < p[1] - 13 ? LEAF[3] : SUN[3])); }   // bandeira na popa
    for (let k = 0; k < 2; k++) { const a = TT * Math.PI * 2 + k * Math.PI, c = iso(u0 + L * 0.55, vc, zt + 50 + k * 8), x = Math.round(c[0] + Math.cos(a) * (40 - k * 10)), y = Math.round(c[1] + Math.sin(a) * 8), w = (frm(4) + k) % 2 ? -3 : 1; b.line(x - 6, y + w, x - 1, y, CLOTH[3]); b.line(x + 1, y, x + 6, y + w, CLOTH[3]); b.pset(x - 6, y + w, METAL[0]); b.pset(x + 6, y + w, METAL[0]); b.pset(x, y, CLOTH[2]); }   // gaivotas acompanhando o navio
    if (lv >= 3) { const f2 = iso(u0 + L * 0.42, vc, zt); cyl(b, f2, 6, 14, RED); ellF(b, f2[0], f2[1] - 14, 6, 3, DARK[0]); }   // segunda chaminé no navio maior
    { const p = iso(u1 - L * 0.12, vc, zt); b.line(p[0], p[1], p[0], p[1] - 20, METAL[1]); b.line(p[0] - 4, p[1] - 16, p[0] + 4, p[1] - 16, METAL[1]); b.pset(p[0], p[1] - 21, frm(2) ? RED[3] : SUN[3]); }   // mastro de radar
    { const a = iso(u0 + L * 0.02, vc, z + H + 2), c = iso(u1 - L * 0.02, vc, z + sheer(1) + 2), m = iso(u1 - L * 0.12, vc, zt + 20); stringLights(b, a, m, 10, 0); stringLights(b, m, c, 6, 0); }   // bandeirolas/luzes
  }
  // bondinho: cabine pendurada no cabo, com passageiro aparecendo na janela
  function cabin(b, p, R, who) {
    b.line(p[0], p[1], p[0], p[1] + 7, METAL[0]); b.rect(p[0] - 4, p[1] + 6, p[0] + 5, p[1] + 8, METAL[1]);
    const x0 = p[0] - 10, y0 = p[1] + 8, x1 = p[0] + 10, y1 = p[1] + 31;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const cx = Math.min(x - x0, x1 - x), cy = Math.min(y - y0, y1 - y); if (cx + cy < 3) continue; b.pset(x, y, R[x < p[0] - 4 ? 3 : x > p[0] + 6 ? 1 : 2]); }
    b.rect(x0 + 3, y0 + 4, x1 - 2, y0 + 15, GLASS[1]); b.line(x0 + 3, y0 + 4, x1 - 3, y0 + 4, GLASS[3]);
    if (who) { const T = new P.Buf(b.w, b.h); T.ox = b.ox; T.oy = b.oy; stampP(T, [p[0] + 3, y0 + 37], who, 0, "idle", 0, -22); for (let y = y0 + 4; y <= y0 + 15; y++) for (let x = x0 + 3; x <= x1 - 2; x++) { const c = T.get(x, y); if (c >>> 24) b.pset(x, y, c); } }   // passageiro visto só pela janela
    for (let k = 0; k < 6; k++) b.pset(x0 + 4 + k, y0 + 13 - k * 1.5, GLASS[3]);                                    // reflexo no vidro
    for (const mx of [x0 + 9, x0 + 15]) b.line(mx, y0 + 4, mx, y0 + 15, R[0]);                                    // montantes da janela
    b.rect(x0 + 3, y0 + 15, x1 - 2, y0 + 16, R[0]); b.rect(x0 + 1, y1 - 3, x1 - 1, y1 - 2, R[0]);
    b.rect(x0 + 1, y0 + 19, x1 - 1, y0 + 20, CLOTH[3]); b.line(x0 + 1, y0 + 21, x1 - 1, y0 + 21, CLOTH[1]);           // faixa branca
    b.line(p[0] + 4, y0 + 17, p[0] + 4, y1 - 4, R[0]); b.pset(p[0] + 6, y0 + 24, METAL[3]);                         // fresta e maçaneta da porta
    for (let x = x0 + 2; x <= x1 - 2; x++) { const t = Math.abs(x - p[0]) / 10; b.pset(x, y0 + 1 + Math.round(t * t * 2), METAL[x < p[0] ? 2 : 1]); b.pset(x, y0 + 2 + Math.round(t * t * 2), METAL[0]); }   // tampa arredondada do teto
  }
  Object.assign(HAND, {
    cruise: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      lagoon(b, 0.05, 0.05, 3.95, 2.55, WATER, 10);
      // cais de pedra ao longo da frente da água, com cabeços
      box(b, 0.05, 2.45, 3.9, 0.4, 0, 6, STONE); fill(b, quadZ(0.05, 2.45, 3.95, 2.85, 6), (x, y) => STONE[((x >> 3) + (y >> 2)) & 1 ? 3 : 2]);
      for (let k = 0; k < 6; k++) { const p = iso(0.3 + k * 0.65, 2.5, 6); cyl(b, p, 2, 4, METAL); }
      liner(b, 0.25, 3.75, 1.45, 0.62, [2, 3, 4][lv - 1], lv);
      // passarela de embarque do navio até o terminal
      { const a = iso(2.2, 2.05, 27), c = iso(2.2, 2.7, 9); const q = [[a[0] - 5, a[1]], [a[0] + 5, a[1]], [c[0] + 5, c[1]], [c[0] - 5, c[1]]]; fill(b, q, () => METAL[2]); b.line(a[0] - 5, a[1] - 5, c[0] - 5, c[1] - 5, METAL[1]); b.line(a[0] + 5, a[1] - 5, c[0] + 5, c[1] - 5, METAL[1]); }
      // terminal de passageiros: vidro com estrutura branca, telhado ondulado
      const X = FL(2.0, 2.95, 1.8, 0.9), zw = 30;
      box(b, 0.05, 2.85, 3.9, 1.1, 0, 3, MARB);
      box(b, X.x, X.y, X.w, X.h, 3, zw, CLOTH);
      for (const f of ["L", "R"]) { const q = fq(X, f, 0.05, 0.95, 6, zw - 4); fill(b, q, (x, y) => (((x - (f === "L" ? 2 : -2) * y) & 15) < 2 ? GLASS[3] : ((x >> 3) & 1 ? GLASS[1] : GLASS[2]))); for (let k = 0; k <= 6; k++) { const m = fq(X, f, 0.05 + k * 0.15, 0.05 + k * 0.15, 6, zw - 4); b.line(m[0][0], m[0][1], m[3][0], m[3][1], CLOTH[3]); } }
      for (let i = 0; i <= 10; i++) { const t = i / 10, z0 = zw + Math.sin(t * Math.PI) * 6; box(b, X.x + X.w * t - 0.02, X.y - 0.06, 0.2, X.h + 0.12, zw, z0 + 2, TEAL); }   // telhado em onda
      fill(b, fq(X, "L", 0.12, 0.88, zw - 10, zw - 2), () => CLOTH[3]); faceText(b, X, "L", 0.5, zw - 3, "CRUZEIROS", NAVY[0]);
      // praça com fila de turistas e malas
      for (let k = 0; k < (lv >= 2 ? 4 : 2); k++) { const p = iso(0.35 + k * 0.42, 3.45, 3); stampP(b, p, MUS[k % 4], 0, "idle", frm(2)); b.rect(p[0] + 6, p[1] - 7, p[0] + 11, p[1], [RED, TEAL, SUN, PINK][k][2]); b.line(p[0] + 8, p[1] - 10, p[0] + 8, p[1] - 7, METAL[1]); }
      for (const u of [0.25, 1.85]) { const p = iso(u, 3.8, 3); b.line(p[0], p[1], p[0], p[1] - 44, METAL[1]); fill(b, [[p[0] + 1, p[1] - 44], [p[0] + 14 + Math.round(wave(2)), p[1] - 41], [p[0] + 1, p[1] - 36]], () => (u < 1 ? RED[3] : NAVY[3])); }   // bandeiras
      if (lv >= 3) for (let i = 0; i < 3; i++) { const f = (TT + i / 3) % 1; if (f < 0.5) { const c = iso(1 + i * 1.2, 1.2, 120 + i * 10); for (let a = 0; a < 8; a++) { const r = 4 + f * 26; b.pset(c[0] + Math.cos(a * 0.785) * r, c[1] + Math.sin(a * 0.785) * r, [PINK, SUN, TEAL][i][3]); } } }   // fogos de despedida
    }])),

    cablecar: Object.fromEntries([1, 2, 3].map(lv => [lv, b => {
      box(b, 0.05, 0.05, 2.9, 2.9, 0, 3, STONE);
      // morro rochoso no fundo à direita, com a estação de cima no topo
      const hc = iso(2.05, 0.75, 3), HZ = 72;
      for (let k = 0; k < 9; k++) { const t = k / 8, rx = 48 - t * 22, ry = rx * 0.5, cy = hc[1] - t * HZ; ellF(b, hc[0] + Math.sin(k * 1.7) * 3, cy, rx, ry, (x, y) => { const s = P.fbm(x * 0.12, y * 0.12, 3); return CLIFF[Math.max(0, Math.min(4, Math.round(1 + s * 2.5 - (x - hc[0]) / 45 + (k === 8 ? 1 : 0))))]; }); }
      { const ty = hc[1] - HZ; ellF(b, hc[0] + Math.sin(8 * 1.7) * 3, ty, 27, 13, (x, y) => LEAF[P.clamp(Math.round(2.6 - (x - hc[0]) / 30 + (P.hash(x, y, 4) - 0.5)), 1, 3)]); }   // topo gramado
      { const wx = hc[0] - 14, y0 = hc[1] - HZ + 10, y1 = hc[1] + 20;                         // cascata descendo a pedra até um poço na base
        ellF(b, wx, y1 + 2, 12, 4.5, (x, y) => WATER[(x + y + Math.round(TT * 8)) % 5 ? 2 : 4]);
        for (let y = y0; y < y1; y++) { const w = 3 + (y - y0) * 0.04; for (let dx = -w; dx <= w; dx++) { const x = Math.round(wx + dx + Math.sin(y * 0.15) * 1.5); if (!(b.get(x, y) >>> 24)) continue; b.pset(x, y, ((y - Math.round(TT * 40) + Math.round(dx * 3)) & 7) < 2 ? CLOTH[3] : WATER[Math.abs(dx) > w - 1 ? 2 : 3]); } }
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI + TT * 6, r = 6 + (k % 3) * 2; b.pset(Math.round(wx + Math.cos(a) * r), Math.round(y1 - 1 - Math.abs(Math.sin(a)) * 3), CLOTH[3]); } }
      for (let i = 0; i < 12; i++) { const a = P.hash(i, 3, 9) * Math.PI, r = 22 + P.hash(i, 4, 9) * 20, p = [hc[0] + Math.cos(a) * r * 1.05, hc[1] - 4 - Math.sin(a) * r * 0.5 - P.hash(i, 6, 9) * 26]; if (Math.abs(p[0] - hc[0] + 14) < 7) continue; sphere(b, p[0], p[1], 4 + P.hash(i, 5, 9) * 3, LEAF); }   // arbustos na encosta
      for (const dx of [-20, 18]) stampPalm(b, [hc[0] + dx, hc[1] - HZ + 4], 0.45);   // coqueiros no topo
      const T = FL(1.8, 0.48, 0.48, 0.42), tz = 3 + HZ - 6;
      box(b, T.x, T.y, T.w, T.h, tz, tz + 20, CREAM); fill(b, fq(T, "L", 0.1, 0.6, tz, tz + 16), () => DARK[0]); win(b, T, "R", 0.2, 0.75, tz + 6, tz + 15, true);
      roof(b, T.x, T.y, T.w, T.h, tz + 20, 10, 0.06, RED, "tiles");
      if (lv >= 3) { const p = iso(2.42, 0.98, tz); b.line(p[0], p[1], p[0], p[1] - 16, METAL[1]); fill(b, [[p[0] - 12, p[1] - 15], [p[0] + 12, p[1] - 15], [p[0], p[1] - 22]], (x) => (x < p[0] ? PINK[3] : PINK[2])); const f = iso(T.x + T.w, T.y, tz + 30); b.line(f[0], f[1], f[0], f[1] + 12, METAL[1]); fill(b, [[f[0] + 1, f[1]], [f[0] + 11 + Math.round(wave(2)), f[1] + 3], [f[0] + 1, f[1] + 6]], () => TEAL[3]); }   // mirante com guarda-sol e bandeira
      // estação de baixo na frente à esquerda, com a roda do cabo no telhado
      const Sx = FL(0.25, 1.75, 0.95, 0.9), sz = 3;
      box(b, Sx.x, Sx.y, Sx.w, Sx.h, sz, sz + 26, CREAM); door(b, Sx, "L", 0.35, 0.65, sz, sz + 18, WOOD); win(b, Sx, "R", 0.2, 0.8, sz + 8, sz + 18, true);
      box(b, Sx.x - 0.05, Sx.y - 0.05, Sx.w + 0.1, Sx.h + 0.1, sz + 26, sz + 29, RED);
      const wc = iso(Sx.x + Sx.w - 0.22, Sx.y + 0.22, sz + 36); b.line(wc[0] - 1, wc[1], wc[0] - 1, iso(Sx.x + Sx.w - 0.22, Sx.y + 0.22, sz + 29)[1], METAL[0]); b.line(wc[0] + 1, wc[1], wc[0] + 1, iso(Sx.x + Sx.w - 0.22, Sx.y + 0.22, sz + 29)[1], METAL[0]);
      ringE(b, wc[0], wc[1], 10, 5, 2, () => METAL[1]); { const a = TT * 6; b.line(wc[0], wc[1], wc[0] + Math.cos(a) * 9, wc[1] + Math.sin(a) * 4, METAL[3]); }
      // cabos de subida e descida com catenária; torre intermediária a partir do nível 2
      const top = iso(T.x + 0.12, T.y + T.h, tz + 14), A = [[wc[0] - 9, wc[1] + 1], [top[0] - 3, top[1] + 2]], B2 = [[wc[0] + 9, wc[1] - 1], [top[0] + 7, top[1] - 1]];
      const cab = (C, t) => [C[0][0] + (C[1][0] - C[0][0]) * t, C[0][1] + (C[1][1] - C[0][1]) * t + 14 * 4 * t * (1 - t)];
      if (lv >= 2) { const m = cab(A, 0.45), m2 = cab(B2, 0.45), gy = Math.round(iso(1.5, 1.3, 3)[1]); for (const dx of [-5, 5]) b.line(m[0] + 2 + dx * 1.4, gy, m[0] + 2 + dx * 0.3, m[1] + 2, METAL[1]); for (let y = m[1] + 8; y < gy; y += 7) b.line(m[0] - 4, y, m[0] + 8, y + 3, METAL[0]); b.line(m[0] - 3, m[1] + 1, m2[0] + 3, m2[1] + 1, METAL[2]); }
      for (const C of [A, B2]) for (let i = 0; i <= 80; i++) { const p = cab(C, i / 80); b.pset(p[0], p[1], DARK[0]); }
      const n = [2, 3, 4][lv - 1];
      for (let k = 0; k < n; k++) { const f = (TT * 0.25 + k / n) % 1, up = k % 2 === 0, t = 0.12 + 0.76 * (up ? f : 1 - f), p = cab(up ? A : B2, t); cabin(b, p, [RED, SUN, TEAL, PINK][k], k < 3 ? MUS[k] : null); }
      if (lv >= 2) for (const [u, v] of [[0.2, 2.8], [1.45, 2.75]]) lamp(b, iso(u, v, 3), 26);
      { const q = [[1.55, 2.65, MUS[3]], [1.85, 2.5, MUS[1]]].slice(0, lv >= 2 ? 2 : 1); q.forEach(([u, v, L], i) => stampP(b, iso(u, v, 3), L, 1, i ? "cheer" : "idle", frm(2))); }   // turistas esperando a vez na praça
    }]))
  });
  Object.assign(FPB, { stage: 3, icecream: 2, kayak: 3, volley: 3, marina: 4, waterpark: 4, eventhall: 3, casino: 3, observatory: 2, bungalow: 3, cruise: 4, cablecar: 3 });
  Object.assign(HGT, { stage: [100, 106, 110], icecream: [84, 88, 96], kayak: [64, 64, 64], volley: [90, 90, 120], marina: [120, 120, 120], waterpark: [130, 140, 150], eventhall: [100, 120, 170], casino: [136, 142, 180], observatory: [140, 174, 184], bungalow: [80, 80, 80], cruise: [150, 160, 170], cablecar: [160, 160, 160] });
  function bfly(b, c, ph, R) {                                    // borboleta: órbita curta, asas batendo
    const a = (TT + ph) * Math.PI * 2, x = Math.round(c[0] + Math.cos(a) * 7), y = Math.round(c[1] + Math.sin(a * 2) * 3), op = wave(8, ph) > 0;
    b.pset(x, y, DARK[0]); if (op) { b.pset(x - 1, y - 1, R[2]); b.pset(x + 1, y - 1, R[2]); b.pset(x - 1, y, R[1]); b.pset(x + 1, y, R[1]); } else { b.pset(x, y - 1, R[2]); b.pset(x, y - 2, R[1]); }
  }
  function flame(b, p, w, h, ph = 0) {                            // chama em camadas, tremendo em laço
    h *= 1 + 0.14 * wave(3, ph) + 0.06 * wave(5, ph + 0.3);
    for (let k = 0; k <= h; k++) {
      const t = k / h, sw = wave(2, ph + t * 0.6) * t * 1.6, hw = w * Math.pow(1 - t, 0.8) * Math.min(1, t * 3 + 0.45);
      for (let x = Math.floor(-hw); x <= hw; x++) { const q = Math.abs(x + 0.5) / Math.max(hw, 0.5); b.pset(p[0] + x + sw, p[1] - k, LVR[q < 0.4 && t < 0.55 ? 6 : q < 0.75 && t < 0.8 ? 5 : 4]); }
    }
    for (let i = 0; i < 2; i++) { const f = (TT * 2 + i / 2 + ph) % 1; b.pset(p[0] + wave(1, i * 0.4 + ph) * 3, p[1] - h - f * 8, LVR[f < 0.5 ? 5 : 3]); }   // fagulhas subindo
  }
  const sol = (b, prims, R, o) => P.solid(b, prims, R, o);
  const TWD = ramp(5, 22, 0.42, [0.1, 0.62], 14);   // madeira do totem
  const TOTEM_POLE = ["..KK.....", ".KBBK....", ".KBBBKKKK", ".KBBBBBBB", "KBWWWWWBB", "KBKKKKKWW", "KKCCCCKKW", "KCCKKCCKY", "KCCKKCCKY", "KKCCCCKYY", "KBKKKKWYY", "KRRRRRRYY", "KrRRRRRYy", "KBWWWWWWy", "KBWWWWWWy", "KBBKYKYKY", "KKKKKKKKK", "KBBBBBBBB", "KBKKKKBBB", "KKCCCCKBB", "KCCKKCCKB", "KKCCCCKBW", "KBKKKKBWW", "KBBBBBBLW", "KRRRRRRRR", "KRCKCKCKC", "KRCKCKCKC", "KRRRRRRRR", "KBBBBBBRR", "KKKKKKKKK", "KWWWWWWWW", "KRRRRWWWW", "KWKKKKWWW", "KKCCCCKWW", "KCCKKCCKW", "KKCCCCKWB", "KWKKKKWBB", "KWWWWWBBB", "KWKKKKKKK", "KKCCCCCCC", "KWKCKCKCK", "KWWKKKKKK", "KKKKKKKKK", "KBBBBBBBB", "KBKKKKBBB", "KKCCCCKBB", "KCCKKCCKB", "KKCCCCKRR", "KYYYYBRRR", "KYYYYBBBB", "KRRRRRRRR", "KrrrrrrrR", "KBBBBBBBB", "KBWWWWWWW", "KBBBBBBBB", "KKKKKKKKK"];
  const TOTEM_WING = ["KK......................", "KBKK...............KKKKK", ".KBBKKKK.....KKKKKKBBBBK", ".KBCCBBBKKKKKBBBBBBCCCBK", "..KBCKCBBBCCCCBBCCCKKCBK", "..KBCKCBBCKKKKCBCKKKKCBK", "...KBCCBBCKKKKCBBCCCCBBK", "...KRKRKRKCCCCBBBBBBBBBK", "....KRKRKRKRKRKRKBBBBBBK", ".....KKRKRKRKRKRKRKRKRKK", "........KKKKKKKKKKKKKKKK"];
  const DOLPHIN_TPL = ["...............oo...........................", "...............odo..........................", "................odo.........................", "................oddoooooooo.................", "...............odddddddddddoooo.............", ".............ooddddddddddddddddoo...........", "...........ooddddddmmmmmmmmmddddddoo........", ".........ooddddddmmmmmmmmmmmmmmmmdddoo......", "........odddddmmmmmmmmmmmmmmmmmmmmmmddo.....", ".......odddmmmmmmmmmmmmmmmmmmmmmmmmmmmdo....", "......oddmmmmmmmmmmlllllllllllmmmmmmesmmo...", ".....oddmmmmmllllllllllllllllllllmmmmmmmmoooo..", "....oddmmmmlllllbbbbbbbbbbbbbbbblllllmmmmmmmmoo", "...oddmmmllllbbbbbbbbbbbbbbbbbbbbbbbbblllooooo..", "...odmmmlllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbo.", "..odmmmlllbbbbbbbbbbbbbbbbbbbbbbbbbooooooooo...", "..odmmllbbbbbbbbbbbbbbbbbbooooooooo............", ".odmmllbbbbbbbbbbbboddmoo......................", ".odmmlbbbbbbbbbboo.odmo........................", ".odmmlbbbbbbboo....odo.........................", "odmmlbbbbboo.......oo..........................", "odmmlbbboo.....................................", "odmmlbboo......................................", "oddmlbo........................................", ".odmlo.........................................", ".oddmo.........................................", "oodddmoo.......................................", "odddmmddoo.....................................", "odmo..oddmo....................................", "oo.....ooo....................................."];
  const DECO = {
    bench: b => {
      for (const u of [0.18, 0.76]) { box(b, u, 0.3, 0.06, 0.06, 0, 21, METAL); box(b, u, 0.62, 0.06, 0.06, 0, 7, METAL); }
      for (let i = 0; i < 3; i++) box(b, 0.15, 0.3, 0.7, 0.05, 11 + i * 3.4, 13.2 + i * 3.4, WOOD);   // encosto atrás
      for (let i = 0; i < 4; i++) box(b, 0.15, 0.37 + i * 0.075, 0.7, 0.06, 7, 8.6, WOOD);
      bfly(b, iso(0.5, 0.5, 26), 0, FLW[0]);
    },
    lantern: b => {
      box(b, 0.28, 0.28, 0.44, 0.44, 0, 4, STONE); box(b, 0.46, 0.46, 0.08, 0.08, 4, 32, METAL);
      const fl = 0.5 + 0.5 * wave(3) * wave(2, 0.2);
      box(b, 0.36, 0.36, 0.28, 0.28, 32, 42, LIT, { L: [0.8 + fl * 0.2, 0.8 + fl * 0.2], R: [0.55 + fl * 0.3, 0.55 + fl * 0.3], T: 1 });
      for (const [u, v] of [[0.36, 0.64], [0.64, 0.64], [0.64, 0.36]]) { const p = iso(u, v, 32); b.line(p[0], p[1], p[0], p[1] - 10, METAL[0]); }
      const t = iso(0.5, 0.5, 52), e = [iso(0.32, 0.32, 42), iso(0.68, 0.32, 42), iso(0.68, 0.68, 42), iso(0.32, 0.68, 42)];
      fill(b, [e[3], e[2], t], () => RED[3]); fill(b, [e[2], e[1], t], () => RED[1]); b.line(e[2][0], e[2][1], t[0], t[1], RED[4]);
      const m = iso(0.5, 0.5, 47), a = TT * Math.PI * 4; b.pset(m[0] + Math.round(Math.cos(a) * 6), m[1] + Math.round(Math.sin(a) * 2), CLOTH[3]);   // mariposa
    },
    statue: b => {
      box(b, 0.12, 0.12, 0.76, 0.76, 0, 6, MARB); box(b, 0.26, 0.26, 0.48, 0.48, 6, 26, MARB); box(b, 0.2, 0.2, 0.6, 0.6, 26, 29, MARB);
      { const q = fq(FL(0.26, 0.26, 0.48, 0.48), "L", 0.18, 0.82, 11, 20); fill(b, q, () => GOLD[1]); const q2 = fq(FL(0.26, 0.26, 0.48, 0.48), "L", 0.24, 0.76, 12.5, 18.5); fill(b, q2, () => GOLD[2]); for (const z of [14.5, 16.5]) { const l = fq(FL(0.26, 0.26, 0.48, 0.48), "L", 0.32, 0.68, z, z); b.line(l[0][0], l[0][1], l[1][0], l[1][1], GOLD[0]); } }   // placa dourada gravada
      const c = iso(0.5, 0.5, 29), sx = c[0], sy = c[1] - 22, R = 10, rot = TT * Math.PI * 2 / 12;
      b.rect(sx - 1, c[1] - 10, sx + 1, c[1], GOLD[1]);                                                        // haste
      for (let i = 0; i < 12; i++) { const a = rot + i * Math.PI / 6, L = i % 2 ? 5 : 8, w = i % 2 ? 0.16 : 0.2; fill(b, [[sx + Math.cos(a - w) * (R - 1), sy + Math.sin(a - w) * (R - 1)], [sx + Math.cos(a + w) * (R - 1), sy + Math.sin(a + w) * (R - 1)], [sx + Math.cos(a) * (R + L), sy + Math.sin(a) * (R + L)]], (x, y) => GOLD[x < sx ? 4 : 3 - (i % 2)]); }   // raios girando devagar
      sol(b, [P.ell(sx, sy, R, R)], GOLD, { gloss: 0.7 });                                                    // disco do sol
      ringE(b, sx, sy, R - 1.5, R - 1.5, 1, () => GOLD[2]);
      for (const d of [-1, 1]) { b.line(sx + d * 4 - 1, sy - 2, sx + d * 4 + 1, sy - 2, GOLD[0]); b.pset(sx + d * 4 - 2, sy - 1, GOLD[0]); b.pset(sx + d * 4 + 2, sy - 1, GOLD[0]); b.pset(sx + d * 6, sy + 2, SUN[2]); }   // olhos fechados e bochechas
      for (let x = -3; x <= 3; x++) b.pset(sx + x, sy + 3 + Math.round(1.6 - (x * x) / 6), GOLD[0]);            // sorriso
      { const g = (TT * 1.5) % 1; if (g < 0.5) { const y = sy - 14 + g * 32; for (let x = -R; x <= R; x++) { const yy = Math.round(y - x * 0.8); if (b.get(sx + x, yy) >>> 24 && GOLD.includes(b.get(sx + x, yy))) b.pset(sx + x, yy, GOLD[4]); } } }   // brilho varrendo o ouro
    },
    flowerbed: b => {
      const c = iso(0.5, 0.5); ellF(b, c[0], c[1], 26, 13, (x, y) => TERRA[y > c[1] + 4 ? 1 : 2]); ellF(b, c[0], c[1] - 3, 26, 13, (x, y) => TERRA[x < c[0] - 8 && y < c[1] - 6 ? 4 : 3]); ellF(b, c[0], c[1] - 3, 22, 10.5, (x, y) => SOIL[((x * 3 + y * 7) & 7) ? 1 : 0]);
      const r = P.rng(3), pts = []; for (let i = 0; i < 20; i++) { const a = r() * 6.28, d = 0.25 + Math.sqrt(r()) * 0.65; pts.push([Math.round(c[0] + Math.cos(a) * 19 * d), Math.round(c[1] + 1 + Math.sin(a) * 8.5 * d), i]); }
      pts.sort((p, q) => p[1] - q[1]);
      for (const [x, y, i] of pts) { const sw = Math.round(wave(1, i / 12) * 1.2); flower(b, [x, y], 5 + (i % 3), FLW[i % 5], i % 4 === 0); if (sw) b.pset(x + sw, y - 6 - (i % 3), FLW[i % 5][2]); }
      bfly(b, [c[0] + 4, c[1] - 16], 0.3, FLW[1]);
    },
    totem: b => {
      // totem desenhado pixel a pixel (estilo da costa noroeste): águia de asas abertas, 3 rostos entalhados, sombreado de cilindro
      box(b, 0.14, 0.14, 0.72, 0.72, 0, 6, STONE); const p = iso(0.5, 0.5, 6), x0 = Math.round(p[0]) - 9, y0 = Math.round(p[1]) - TOTEM_POLE.length + 1;
      const C = { K: [TWD, 0], B: [TWD, 1], W: [TWD, 3], L: [TWD, 4], C: [CLOTH, 3], R: [RED, 3], r: [RED, 1], Y: [SUN, 3], y: [SUN, 1] };
      const col = (ch, sh) => { const q = C[ch]; if (!q) return null; if (ch === "K") return q[0][0]; return q[0][Math.max(0, Math.min(q[0].length - 1, q[1] + sh))]; };
      TOTEM_POLE.forEach((l, y) => { const row = l + [...l].reverse().join(""); [...row].forEach((ch, x) => { const c = col(ch, x < 3 ? 1 : x >= 16 ? -2 : x >= 13 ? -1 : 0); if (c) b.pset(x0 + x, y0 + y, c); }); });
      const fl = Math.round(wave(2) * 1.5);                                                // pontas das asas batendo
      TOTEM_WING.forEach((l, y) => [...l].forEach((ch, x) => { const dy = x < 10 ? fl : x < 16 ? Math.round(fl / 2) : 0; let c = col(ch, 0); if (c) b.pset(x0 - 24 + x, y0 + 4 + y + dy, c); c = col(ch, -1); if (c) b.pset(x0 + 18 + 23 - x, y0 + 4 + y + dy, c); }));
    },
    tiki: b => {
      const g = iso(0.5, 0.5); ellF(b, g[0], g[1], 8, 4, (x, y) => STONE[y < g[1] ? 2 : 1]);
      for (let k = 0; k < 38; k++) { const c = (k % 7) < 2 ? ROPE : WOOD; b.pset(g[0] - 1, g[1] - k, c[c.length - 2]); b.pset(g[0], g[1] - k, c[2]); b.pset(g[0] + 1, g[1] - k, c[1]); }
      fill(b, [[g[0] - 7, g[1] - 38], [g[0] + 7, g[1] - 38], [g[0] + 4, g[1] - 32], [g[0] - 4, g[1] - 32]], (x) => STRAW[x < g[0] ? 3 : 1]);
      flame(b, [g[0], g[1] - 39], 4, 14);
    },
    dolphin: b => {
      // tanque redondo de mármore; golfinho desenhado pixel a pixel saltando da água, com gotas e ondinhas
      box(b, 0.1, 0.1, 0.8, 0.8, 0, 6, MARB); const c = iso(0.5, 0.5, 6);
      ellF(b, c[0], c[1], 23, 11.5, (x, y) => MARB[y < c[1] ? 1 : 2]); ellF(b, c[0], c[1], 20.5, 10, (x, y) => WATER[((x + y + Math.round(TT * 16)) & 7) < 1 ? 4 : y < c[1] - 3 ? 2 : 3]);
      const C = { o: DOL[0], d: DOL[1], m: DOL[2], l: DOL[3], b: DOL[5], e: DARK[0], s: CLOTH[3] }, bob = Math.round(wave(1) * 1.5), tx = Math.round(c[0]) - 19, ty = Math.round(c[1]) - DOLPHIN_TPL.length + 1 + bob;
      for (let k = 0; k < 2; k++) { const f = (TT + k / 2) % 1; ringE(b, tx + 4, c[1] + 1, 5 + f * 9, 2 + f * 3.5, 1, (a, top) => (top ? WATER[4] : null)); }   // ondinhas onde a cauda sai da água
      DOLPHIN_TPL.forEach((l, y) => [...l].forEach((ch, x) => { if (C[ch] && ty + y <= c[1] + 1) b.pset(tx + x, ty + y, C[ch]); }));
      for (let i = 0; i < 7; i++) { const f = (TT + i / 7) % 1; b.pset(tx + 7 + (i % 3) * 3 + f * 3, ty + 24 + f * 8, WATER[f < 0.5 ? 4 : 3]); }   // gotas escorrendo da cauda
    },
    shellsculpt: b => {
      // vieira aberta: valva de cima em leque com costelas e borda ondulada, valva de baixo como prato com pérola
      box(b, 0.12, 0.12, 0.76, 0.76, 0, 4, MARB); box(b, 0.22, 0.22, 0.56, 0.56, 4, 8, MARB);
      const o = iso(0.5, 0.5, 8), hx = o[0], hy = o[1] - 1, N = 11, a0 = Math.PI * 1.04, a1 = Math.PI * 1.96, R0 = 30;
      const rim = a => R0 - 1.6 * Math.abs(Math.sin((a - a0) / (a1 - a0) * N * Math.PI));
      for (let y = Math.floor(hy - R0 - 2); y <= hy; y++) for (let x = Math.floor(hx - R0 - 2); x <= hx + R0 + 2; x++) {
        const dx = x + 0.5 - hx, dy = (y + 0.5 - hy) / 1.05, r = Math.hypot(dx, dy); let a = Math.atan2(dy, dx); if (a < 0) a += Math.PI * 2;
        if (a < a0 || a > a1 || r > rim(a) || r < 2) continue;
        const ph = (a - a0) / (a1 - a0) * N, f = ph - Math.floor(ph), rib = Math.cos(f * Math.PI * 2), rr = r / R0;
        const lum = 0.5 + 0.3 * rib * Math.min(1, rr * 1.6) - 0.18 * Math.sin((f - 0.25) * Math.PI * 2) - (dx / R0) * 0.15 + (Math.abs(rr - 0.62) < 0.03 || Math.abs(rr - 0.85) < 0.025 ? -0.18 : 0);
        b.pset(x, y, (rr < 0.38 ? SHL : PINK)[P.band(P.clamp(lum + (rr < 0.38 ? 0.15 : 0)), rr < 0.38 ? 5 : 4, x, y)]);
      }
      for (const s of [-1, 1]) fill(b, [[hx + s * 2, hy], [hx + s * 9, hy - 1], [hx + s * 9, hy - 4], [hx + s * 3, hy - 5]], () => SHL[s < 0 ? 3 : 1]);   // "orelhas" da charneira
      ellF(b, hx, hy + 2, 15, 5, (x, y) => PINK[y > hy + 4 ? 1 : 2]); ellF(b, hx, hy + 1.5, 12.5, 3.6, (x, y) => SHL[y < hy ? 4 : 3]);   // valva de baixo (prato nacarado)
      sol(b, [P.ell(hx, hy - 1, 4.2, 4.2)], CREAM, { gloss: 0.9 });
      if (wave(1) > 0.6) { for (const [dx, dy] of [[0, -6], [0, -7], [-1, -6], [1, -6], [0, -5]]) b.pset(hx - 1 + dx, hy + dy, CLOTH[3]); }   // brilho da pérola
    },
    flamingo: b => {
      for (const [u, v, s, ph] of [[0.72, 0.35, 0.8, 0.5], [0.3, 0.6, 1, 0]]) {
        const g = iso(u, v), k = s, bob = Math.round(wave(1, ph) * 1), dip = Math.max(0, wave(1, ph + 0.25)) * 4 * k;
        ellF(b, g[0], g[1], 5 * k, 2.4 * k, (x, y) => SANDW[y < g[1] ? 2 : 1]);
        b.line(g[0] - 1, g[1], g[0] - 1, g[1] - 20 * k, FLM[1]); b.line(g[0] + 2, g[1] - 10 * k, g[0] - 1, g[1] - 14 * k, FLM[1]);   // perna dobrada
        const by = g[1] - 25 * k + bob, nk = [g[0] - 8 * k, by - 24 * k + dip];
        sol(b, [P.ell(g[0], by, 8.5 * k, 5.5 * k, -0.2), P.cap(g[0] + 6 * k, by - 1, g[0] + 11 * k, by - 3, 3 * k, 1.2), P.cap(g[0] - 5 * k, by - 2, g[0] - 10 * k, by - 12 * k + dip / 2, 1.6 * k, 1.4 * k), P.cap(g[0] - 10 * k, by - 12 * k + dip / 2, nk[0], nk[1], 1.4 * k, 1.4 * k), P.ell(nk[0], nk[1], 2.6 * k, 2.4 * k)], FLM, { gloss: 0.2 });
        b.line(nk[0] - 2, nk[1], nk[0] - 5 * k, nk[1] + 3, DARK[0]); b.pset(nk[0] - 2, nk[1] - 1, CLOTH[3]); b.pset(nk[0] - 2, nk[1], DARK[1]);
      }
    },
    surfboards: b => {
      box(b, 0.15, 0.2, 0.7, 0.6, 0, 4, WOOD); box(b, 0.15, 0.48, 0.06, 0.06, 4, 28, WOOD); box(b, 0.79, 0.48, 0.06, 0.06, 4, 28, WOOD);
      const c = iso(0.5, 0.5);
      [[-9, 0, 38, -0.12], [0, 1, 44, 0], [9, 2, 36, 0.12]].forEach(([dx, i, h, rot]) => {
        const x = c[0] + dx, y = c[1] - 4, tx = x + Math.sin(rot) * h, ty = y - Math.cos(rot) * h;
        sol(b, [P.cap(x, y - 4, tx, ty + 4, 5, 3.5)], BOARD[i], { gloss: 0.7 }); b.line(x, y - 6, tx, ty + 6, CLOTH[3]);
        const g = (TT + i / 3) % 1; if (g < 0.35) { const gy = Math.round(y - 4 - (h - 8) * g / 0.35), gx = Math.round(x + (tx - x) * (y - 4 - gy) / h); b.pset(gx - 2, gy, CLOTH[3]); b.pset(gx - 3, gy + 1, CLOTH[3]); }   // reflexo subindo a prancha
      });
      { const a = iso(0.15, 0.62, 18), c = iso(0.85, 0.38, 18); b.line(a[0], a[1], c[0], c[1], WOOD[1]); b.line(a[0], a[1] - 1, c[0], c[1] - 1, WOOD[3]); for (const p of [a, c]) { b.line(p[0], p[1], p[0], p[1] + 16, WOOD[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] + 16, WOOD[2]); } }   // travessa do cavalete segurando as pranchas
      { const t = iso(0.82, 0.8); b.rect(t[0] - 3, t[1] - 4, t[0] + 3, t[1] - 1, SUN[3]); b.line(t[0] - 3, t[1] - 1, t[0] + 3, t[1] - 1, SUN[1]); b.pset(t[0], t[1] - 3, RED[3]); }   // barra de parafina
    },
    hammock: b => {
      // dois coqueiros de verdade (os mesmos do jogo, o da esquerda espelhado) e uma rede com barras, cordas e tecido com volume
      const A = iso(0.1, 0.9), Z = iso(0.9, 0.1), sway = wave(1) * 0.6;
      const stamp = (spr, p, mir) => { const s = spr.buf; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.px[y * s.w + x]; if ((c >>> 24) === 255) b.pset(p[0] + (mir ? -(x + s.ox) : x + s.ox), p[1] + y + s.oy, c); } };
      stamp(palm(1, "trunk"), A, true); stamp(palm(1, "trunk"), Z, false);
      const ta = [A[0] - 1, A[1] - 20], tz = [Z[0] + 1, Z[1] - 20], ba = [ta[0] + 8, ta[1] + 2], bz = [tz[0] - 8, tz[1] + 2], sw = wave(1) * 1.5;
      for (const [t, bb] of [[ta, ba], [tz, bz]]) for (const d of [-3, 0, 3]) b.line(t[0], t[1], bb[0], bb[1] + d, ROPE[1]);   // cordas em leque
      const L = bz[0] - ba[0], cyAt = (i) => { const t = i / L; return ba[1] + (bz[1] - ba[1]) * t + Math.sin(t * Math.PI) * 13; };
      const fab = (front) => { for (let i = 0; i <= L; i++) {
        const t = i / L, x = ba[0] + i + Math.round(Math.sin(t * Math.PI) * sw), cy = cyAt(i), w = 1.5 + 3.2 * Math.sin(t * Math.PI) ** 0.7;
        for (let y = Math.floor(cy - w); y <= cy + w; y++) { const s = (y - cy) / w; if (front && s < 0.35) continue; const st = Math.floor((s + 1) * 2.5); const Rr = [RED, CLOTH, TEAL, CLOTH, RED][Math.max(0, Math.min(4, st))]; b.pset(x, y, Rr[s < -0.3 ? 3 : s > 0.55 ? 1 : 2]); }
        if (i % 2 === 0 && t > 0.06 && t < 0.94) b.pset(x, Math.round(cy + w + 1), CLOTH[2]);                                       // franja
      } };
      fab(false);
      { const k = 0.82, fx = ba[0] + Math.round(L * 0.8), p = [fx, cyAt(L * 0.8) - 1]; stampLie(b, p, MUS[0], [0, -0.8], [-k, 0], (X) => cyAt(Math.max(0, Math.min(L, X - ba[0]))) - p[1] - 6, frm(2), -17); const hx = p[0] - Math.round(18 * k) - 6; stampP(b, [hx, cyAt(hx - ba[0]) + 16], MUS[0], 0, "idle", 0, -18); }   // turista cochilando na rede
      fab(true);
      for (const bb of [ba, bz]) b.line(bb[0], bb[1] - 4, bb[0], bb[1] + 4, WOOD[1]);                                              // barras espaçadoras
      stamp(palm(1, "crown", sway), A, true); stamp(palm(1, "crown", sway), Z, false);
    },
    archway: b => {
      const p1 = iso(0.08, 0.95), p2 = iso(0.92, 0.95);
      for (const p of [p1, p2]) { box(b, p === p1 ? 0.04 : 0.88, 0.91, 0.08, 0.08, 0, 36, CREAM); for (let i = 0; i < 10; i++) { const q = [p[0] + Math.round(Math.sin(i * 1.7) * 3), p[1] - 4 - i * 3.3]; ellF(b, q[0], q[1], 2.6, 2, LEAF[i % 2 ? 2 : 3]); if (i % 2 === 0) { ellF(b, q[0] + 1, q[1] - 1, 1.5, 1.2, FLW[i % 5][2]); b.pset(q[0] + 1, q[1] - 1, SUN[3]); } } }
      const t1 = iso(0.08, 0.95, 36), t2 = iso(0.92, 0.95, 36), m = [(t1[0] + t2[0]) / 2, (t1[1] + t2[1]) / 2 - 26];
      const arc = (u) => [(1 - u) ** 2 * t1[0] + 2 * u * (1 - u) * m[0] + u * u * t2[0], (1 - u) ** 2 * t1[1] + 2 * u * (1 - u) * m[1] + u * u * t2[1]];
      thick(b, arc, 6, LEAF[1]); thick(b, (u) => { const p = arc(u); return [p[0] - 0.8, p[1] - 1.2]; }, 3.5, LEAF[3]);
      for (let i = 0; i <= 26; i++) { const p = arc(i / 26); ellF(b, p[0] + (i % 3) - 1, p[1] + ((i * 7) % 5) - 2, 2.2, 1.5, LEAF[(i & 1) + 2]); }
      for (let i = 0; i <= 16; i++) { const p0 = arc(i / 16), p = [p0[0] + (i % 2 ? 2 : -2), p0[1] + (i % 3) - 1], R = FLW[i % 5], tw = wave(1, i / 10) > 0.7; ellF(b, p[0], p[1], 2.8, 2.4, (x, y) => R[y < p[1] ? 2 : 1]); b.pset(p[0], p[1], tw ? CLOTH[3] : SUN[3]); }
    },
    bonfire: b => {
      const c = iso(0.5, 0.5);
      const log = (p, d) => { thick(b, (t) => [p[0] - 10 * d + 20 * d * t, p[1] - 5 + 10 * t], 5, WOOD[1], 30); b.line(p[0] - 10 * d, p[1] - 7, p[0] + 10 * d, p[1] + 3, WOOD[3]); ellF(b, p[0] + 10 * d, p[1] + 5, 2.6, 2.6, WOOD[3]); b.pset(p[0] + 10 * d, p[1] + 5, WOOD[1]); };   // tronco-banco
      log([c[0] - 12, c[1] - 11], -1);
      stampP(b, [c[0] - 15, c[1] - 7], MUS[3], 0, "sit", frm(2));   // turista sentado no tronco, aquecendo-se
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + Math.PI; if (Math.sin(a) > 0) continue; sphere(b, c[0] + Math.cos(a) * 12, c[1] + Math.sin(a) * 6, 3.4, STONE); }
      ellF(b, c[0], c[1], 9, 4, (x, y) => (((x + y) & 3) ? DARK : LVR)[0 + (((x * 5 + y * 3 + Math.round(TT * 8)) % 9) === 0 ? 2 : 0)]);   // brasas piscando
      for (const a of [0.4, 1.7, 2.9]) { const p0 = [c[0] + Math.cos(a) * 9, c[1] + Math.sin(a) * 4 - 1], p1 = [c[0] - Math.cos(a) * 9, c[1] - Math.sin(a) * 4 - 6]; thick(b, (t) => lerp2(p0, p1, t), 3, WOOD[1], 30); b.line(p0[0], p0[1] - 1, p1[0], p1[1] - 1, WOOD[3]); }
      flame(b, [c[0] - 3, c[1] - 3], 3.5, 13, 0.2); flame(b, [c[0] + 3, c[1] - 3], 3.5, 11, 0.6); flame(b, [c[0], c[1] - 2], 5, 19, 0);
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + Math.PI; if (Math.sin(a) <= 0) continue; sphere(b, c[0] + Math.cos(a) * 12, c[1] + Math.sin(a) * 6, 3.4, STONE); }
      log([c[0] + 15, c[1] + 13], -1);
      { const s0 = [c[0] - 16, c[1] + 6], s1 = [c[0] - 3, c[1] - 6]; b.line(s0[0], s0[1], s1[0], s1[1], WOOD[3]); ellF(b, s1[0], s1[1], 1.6, 1.2, CLOTH[3]); b.pset(s1[0] + 1, s1[1] + 1, SUN[1]); }   // espeto com marshmallow
    },
  };
  // pisos: chapados no chão, sem sombra nem contorno (emendam com o vizinho)
  const tileQ = (u0, v0, u1, v1) => [iso(u0, v0), iso(u1, v0), iso(u1, v1), iso(u0, v1)];
  const PATH = {
    pathstone: b => {
      fill(b, tileQ(0, 0, 1, 1), () => SANDW[1]);
      const r = P.rng(5), cells = [[0.05, 0.05, 0.47, 0.44], [0.55, 0.05, 0.4, 0.48], [0.05, 0.53, 0.44, 0.42], [0.53, 0.57, 0.42, 0.38]];
      cells.forEach(([u, v, w, h], i) => { const q = tileQ(u, v, u + w, v + h); surf(b, q, STONE, P.rockHeight({ sx: 10, sy: 6, seed: i + 3, crack: 0.05, sub: 0.15 }), 0.62, "ps" + i); const e = q.slice(2); b.line(e[0][0], e[0][1], e[1][0], e[1][1], STONE[0]); b.line(q[1][0], q[1][1], q[2][0], q[2][1], STONE[0]); });
    },
    pathwood: b => {
      fill(b, tileQ(0, 0, 1, 1), () => WOOD[0]);
      for (let i = 0; i < 4; i++) { const u = 0.03 + i * 0.245, q = tileQ(u, 0.02, u + 0.21, 0.98); surf(b, q, WOOD, heightFor("wood", -0.5, i + 1), i % 2 ? 0.55 : 0.62, "pw" + i); for (const v of [0.1, 0.9]) { const n = iso(u + 0.105, v); b.pset(n[0], n[1], DARK[0]); } }
    },
    pathshell: b => {
      fill(b, tileQ(0, 0, 1, 1), (x, y) => SANDW[((x * 7 + y * 13) % 11) ? 4 : 3]);
      const r = P.rng(9);
      for (let i = 0; i < 30; i++) { const p = iso(0.06 + r() * 0.88, 0.06 + r() * 0.88), R = i % 3 ? CREAM : SHL, w = 1.6 + r() * 1.2; ellF(b, p[0], p[1], w, w * 0.6, (x, y) => R[y < p[1] ? 4 : 2]); b.pset(p[0] + 1, p[1] + 1, R[0]); if (i % 4 === 0) b.pset(p[0], p[1] - 1, CLOTH[3]); }
      { const p = iso(0.62, 0.38); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; b.line(p[0], p[1], p[0] + Math.round(Math.cos(a) * 4), p[1] + Math.round(Math.sin(a) * 2.4), TERRA[3]); } b.pset(p[0], p[1], TERRA[4] || TERRA[3]); }   // estrela-do-mar
    },
    pathtile: b => {
      fill(b, tileQ(0, 0, 1, 1), () => TILEW[3]);
      const RS = [TEAL, SUN, TERRA, AQUA];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const u = 0.05 + i * 0.48, v = 0.05 + j * 0.48, R = RS[(i + j * 2) % 4], q = tileQ(u, v, u + 0.42, v + 0.42), m = iso(u + 0.21, v + 0.21);
        fill(b, q, (x, y) => R[Math.abs(x - m[0]) / 2 + Math.abs(y - m[1]) < 4 ? 4 : 2]); b.line(q[3][0], q[3][1], q[2][0], q[2][1], R[0]); b.line(q[2][0], q[2][1], q[1][0], q[1][1], R[0]); b.pset(m[0], m[1], CLOTH[3]); }
    },
  };
  /* ---------- lote 11: prédios de temporada (Natal, Festa Junina, Carnaval) ---------- */
  const PINE = ramp(6, 138, 0.48, [0.1, 0.5], 22), SNOWW = ramp(4, 212, 0.3, [0.74, 0.98], 6), TRIO = ramp(5, 285, 0.62, [0.22, 0.6], 20);
  const SANTA = { skin: [24, 55, 72], hair: [40, 8, 96], style: 3, shirt: [356, 80, 46], pants: [356, 80, 40], hat: 0 };
  const CAIPIRA = [
    { skin: [28, 55, 70], hair: [20, 40, 15], style: 2, shirt: [0, 70, 55], pants: [215, 45, 35], hat: 3 },
    { skin: [24, 45, 45], hair: [10, 30, 10], style: 1, shirt: [45, 85, 58], pants: [215, 45, 35], hat: 3 }
  ];
  const linY = (a, c, x) => a[1] + (c[1] - a[1]) * (x - a[0]) / ((c[0] - a[0]) || 1);
  function present(b, u, v, s, h, R, RIB) {
    const X = FL(u, v, s, s); box(b, u, v, s, s, 1, 1 + h, R);
    fill(b, fq(X, "L", 0.4, 0.6, 1, 1 + h), () => RIB[3]); fill(b, fq(X, "R", 0.4, 0.6, 1, 1 + h), () => RIB[2]);
    fill(b, quadZ(u + s * 0.4, v, u + s * 0.6, v + s, 1 + h), () => RIB[3]); fill(b, quadZ(u, v + s * 0.4, u + s, v + s * 0.6, 1 + h), () => RIB[3]);
    const t = iso(u + s / 2, v + s / 2, 1 + h); ellF(b, t[0] - 2, t[1] - 1, 2, 1.5, RIB[3]); ellF(b, t[0] + 2, t[1] - 1, 2, 1.5, RIB[2]);
  }
  function star5(b, cx, cy, r, R) {
    const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    fill(b, pts, (x, y) => R[x - cx + (y - cy) < -1 ? 3 : x - cx + (y - cy) < 2 ? 2 : 1]);
  }
  function cane(b, p, h) {                                            // bengala doce listrada, gancho para a direita
    const col = (k, x) => ((k + x) % 6 < 3 ? RED[2 + (x === 0 ? 1 : 0)] : CLOTH[x === 0 ? 3 : 2]);
    for (let k = 0; k < h; k++) for (let x = 0; x < 3; x++) b.pset(p[0] - 1 + x, p[1] - k, col(k, x));
    for (let i = 0; i <= 14; i++) { const a = Math.PI - i / 14 * Math.PI, x = p[0] + 4 + Math.cos(a) * 5, y = p[1] - h - Math.sin(a) * 5; for (let d = -1; d <= 1; d++) b.pset(Math.round(x + d * Math.cos(a)), Math.round(y - d * Math.sin(a)), col(i, d + 1)); }
  }
  function santaHat(b, p, fr) {                                       // gorro e barba por cima do boneco de frente (cabeça em p + (0,-26))
    const hx = p[0], hy = p[1] - 26 - (fr % 2);
    fill(b, [[hx - 8, hy - 5], [hx + 8, hy - 5], [hx + 6, hy - 12], [hx + 11, hy - 17], [hx - 1, hy - 14]], (x, y) => RED[x < hx ? 3 : 2]);
    b.rect(hx - 9, hy - 6, hx + 10, hy - 3, CLOTH[3]); b.rect(hx - 9, hy - 4, hx + 10, hy - 3, CLOTH[2]); ellF(b, hx + 12, hy - 17, 2.6, 2.6, CLOTH[3]);
    ellF(b, hx, hy + 6, 7.5, 5, (x, y) => CLOTH[y > hy + 7 ? 2 : 3]); b.rect(hx - 4, hy + 3, hx + 5, hy + 4, CLOTH[3]); b.rect(hx - 1, hy + 5, hx + 1, hy + 5, RED[1]);   // barba, bigode, boca
  }
  function xmasTree(b) {
    const c = iso(1, 1), cx = c[0], gy = c[1];
    ellF(b, cx, gy + 2, 38, 19, STONE[1]); ellF(b, cx, gy, 38, 19, (x, y) => STONE[y < gy - 9 ? 3 : 2]);          // canteiro redondo
    ellF(b, cx, gy - 1, 31, 15.5, (x, y) => (Math.hypot((x - cx) / 31, (y - gy + 1) / 15.5) > 0.84 ? CLOTH[3] : RED[((x >> 2) + (y >> 1)) & 1 ? 2 : 1]));   // saia da árvore
    b.rect(cx - 3, gy - 16, cx + 4, gy - 2, WOOD[1]); b.rect(cx - 3, gy - 16, cx - 1, gy - 2, WOOD[2]);
    const T = 5, H = 120, base = gy - 12, top = base - H, tiers = [];
    for (let k = 0; k < T; k++) { const yb = base - k * 21, yt = yb - 44 + k * 1.5, hw = 36 - k * 6.4; tiers.push({ yb, yt, hw }); }
    tiers[T - 1].yt = top;
    tiers.forEach(({ yb, yt, hw }, k) => {
      for (let y = Math.floor(yt); y <= yb + 4; y++) for (let x = Math.floor(cx - hw - 2); x <= cx + hw + 2; x++) {
        const f = (y - yt) / (yb - yt), w = hw * Math.pow(Math.max(0, f), 0.95), dx = x + 0.5 - cx, edge = yb + 4 * Math.abs(Math.sin(x * 0.3 + k)) + (P.hash(x, k, 7) < 0.3 ? 1 : 0);
        if (Math.abs(dx) > w || y > edge) continue;
        const q = dx / Math.max(w, 1), needle = ((x + (dx < 0 ? y : -y)) % 4 + 4) % 4 === 0 ? 0.14 : 0, lum = 0.66 - 0.36 * q + needle + (P.hash(x, y, k) - 0.5) * 0.16 - (y > edge - 3 ? 0.22 : 0) - (k < T - 1 && y >= tiers[k + 1].yb + 1 && y < tiers[k + 1].yb + 11 ? 0.6 - (y - tiers[k + 1].yb - 1) * 0.06 : 0) + (y > edge - 7 && y <= edge - 3 ? 0.14 : 0);
        b.pset(x, y, PINE[Math.max(0, Math.min(5, Math.round(lum * 5)))]);
      }
    });
    const isP = (x, y) => PINE.includes(b.get(x, y)), wAt = y => { let w = 0; for (const t of tiers) if (y >= t.yt && y <= t.yb) w = Math.max(w, t.hw * (y - t.yt) / (t.yb - t.yt)); return w; };
    for (const ph of [0, Math.PI]) for (let i = 0; i <= 600; i++) {   // duas guirlandas douradas em espiral (só a parte da frente)
      const s = i / 600, y = top + 12 + s * (H - 16), a = s * Math.PI * 5 + ph; if (Math.cos(a) < 0.05) continue;
      const x = Math.round(cx + Math.sin(a) * wAt(y) * 0.9); if (isP(x, Math.round(y))) { b.pset(x, Math.round(y), SUN[Math.sin(a) < 0 ? 3 : 2]); b.pset(x, Math.round(y) + 1, SUN[1]); }
    }
    const OR = [RED, SUN, TEAL, PINK, CLOTH];
    for (let i = 0; i < 30; i++) {                                    // bolas de enfeite com brilho
      const s = 0.12 + P.hash(i, 1, 5) * 0.85, y = Math.round(top + s * H), a = (P.hash(i, 2, 5) - 0.5) * 2.4, x = Math.round(cx + Math.sin(a) * wAt(y) * 0.8);
      if (!isP(x, y) || !isP(x, y + 3)) continue; const R = OR[i % 5]; b.pset(x, y - 2, GOLD[2]); ellF(b, x, y + 1, 3, 3, R[0]); ellF(b, x, y + 1, 2.4, 2.4, (px, py) => R[Math.hypot(px - x + 1, py - y) < 1.6 ? 3 : px > x ? 1 : 2]); b.pset(x - 1, y, CLOTH[3]);
    }
    for (let i = 0; i < 34; i++) {                                    // luzinhas piscando
      const s = 0.05 + P.hash(i, 3, 6) * 0.9, y = Math.round(top + s * H), a = (P.hash(i, 4, 6) - 0.5) * 2.8, x = Math.round(cx + Math.sin(a) * wAt(y) * 0.92);
      if (!isP(x, y)) continue; const on = (i + Math.floor(TT * 4)) % 3 !== 0; b.pset(x, y, on ? [LIT, PINK, TEAL][i % 3][3] : PINE[1]);
    }
    star5(b, cx, top - 3, 9, SUN); ellF(b, cx, top - 3, 2, 2, CLOTH[3]);
    { const a = TT * Math.PI * 2; for (let k = 0; k < 4; k++) { const r = 12 + ((TT * 2 + k / 4) % 1) * 4, aa = a + k * Math.PI / 2; b.pset(Math.round(cx + Math.cos(aa) * r), Math.round(top - 3 + Math.sin(aa) * r * 0.8), LIT[3]); } }
    present(b, 0.42, 1.3, 0.3, 11, RED, SUN); present(b, 1.18, 1.52, 0.36, 9, TEAL, CLOTH); present(b, 1.52, 1.08, 0.26, 13, SUN, RED); present(b, 0.82, 1.62, 0.22, 7, PINK, LEAF);
  }
  function santaHut(b) {
    fill(b, tileQ(0.04, 0.04, 2.96, 2.96), (x, y) => SNOWW[P.hash(x >> 1, y >> 1, 7) < 0.1 ? 1 : (x * 7 + y * 3) % 23 === 0 ? 3 : 2]);   // chão nevado
    for (let k = 0; k < 6; k++) { const p = iso(1.2 + (k % 2) * 0.12, 1.85 + k * 0.18); ellF(b, p[0], p[1], 5, 2.5, (x, y) => STONE[y < p[1] ? 3 : 2]); }   // pedras do caminho até a porta
    const X = FL(0.35, 0.3, 1.65, 1.35), zE = 44, o = 0.16, ym = X.y + X.h / 2, zr = zE + 26, x0 = X.x, x1 = X.x + X.w, y0 = X.y, y1 = X.y + X.h;
    box(b, X.x, X.y, X.w, X.h, 0, zE, WOOD);
    for (let z = 4; z < zE; z += 5) for (const s of ["L", "R"]) fill(b, fq(X, s, 0, 1, z, z + 1), () => WOOD[0]);   // juntas das toras
    for (let z = 2.5; z < zE; z += 5) { const p = iso(x1, y1, z); ellF(b, p[0], p[1], 2.6, 2.4, (x, y) => (Math.hypot(x - p[0], y - p[1]) < 1.3 ? WOOD[2] : WOOD[4])); }   // pontas das toras no canto
    door(b, X, "L", 0.42, 0.62, 0, 32, RED);
    { const q = fq(X, "L", 0.42, 0.62, 26, 26), m = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2 - 7]; ringE(b, m[0], m[1], 4.5, 4.5, 2, () => LEAF[2]); b.pset(m[0], m[1] + 4, RED[3]); b.pset(m[0] - 1, m[1] + 5, RED[2]); b.pset(m[0] + 1, m[1] + 5, RED[2]); }   // guirlanda
    for (const [s, u0, u1] of [["L", 0.12, 0.3], ["L", 0.72, 0.9], ["R", 0.32, 0.68]]) { win(b, X, s, u0, u1, 16, 30, true); fill(b, fq(X, s, u0 - 0.02, u1 + 0.02, 14.5, 16), () => SNOWW[3]); }
    // telhado de duas águas (cumeeira ao longo de u) coberto de neve, chaminé com fumaça
    fill(b, [iso(x0 - o, ym, zr), iso(x1 + o, ym, zr), iso(x1 + o, y0 - o, zE - 3), iso(x0 - o, y0 - o, zE - 3)], () => SNOWW[1]);
    { const Cx = x0 + 0.3; box(b, Cx, y0 + 0.12, 0.3, 0.3, zE + 4, zr + 14, BRICK); box(b, Cx - 0.03, y0 + 0.09, 0.36, 0.36, zr + 14, zr + 17, SNOWW);
      const cp = iso(Cx + 0.15, y0 + 0.27, zr + 17); for (let i = 0; i < 4; i++) { const f = (TT + i / 4) % 1; ellF(b, cp[0] - 2 + f * 10, cp[1] - 4 - f * 24, 2.5 + f * 4, 2 + f * 3, (x, y) => ((x + y) & 1 && f > 0.6 ? b.get(x, y) : SNOWW[f < 0.5 ? 3 : 2])); } }
    fill(b, [iso(x1, y0, zE), iso(x1, y1, zE), iso(x1, ym, zr)], (x, y) => WOOD[(x >> 2) & 1 ? 2 : 3]);      // empena da direita
    { const p = iso(x1, ym, zE + 11); ellF(b, p[0], p[1], 4, 4, WOOD[0]); ellF(b, p[0], p[1], 3, 3, LIT[2]); }
    const R0 = iso(x0 - o, ym, zr), R1 = iso(x1 + o, ym, zr), E0 = iso(x0 - o, y1 + o, zE - 3), E1 = iso(x1 + o, y1 + o, zE - 3);
    fill(b, [R0, R1, E1, E0], (x, y) => {
      const yr = linY(R0, R1, x), ye = linY(E0, E1, x), t = (y - yr) / (ye - yr), sl = 0.82 + 0.035 * Math.sin(x * 0.4) + 0.015 * Math.sin(x * 1.3);
      if (t > sl) return ((Math.floor((y - yr) / 3) + (x >> 2)) & 1) ? RED[1] : RED[2];   // telhas aparecendo na beirada
      return SNOWW[t < 0.12 ? 3 : t > sl - 0.06 ? 1 : ((x * 5 + y * 3) % 29 === 0 ? 3 : 2)];
    });
    for (let i = 0; i <= 60; i++) { const t = i / 60, x = Math.round(E0[0] + (E1[0] - E0[0]) * t), y = Math.round(E0[1] + (E1[1] - E0[1]) * t) + 1, L = 1 + Math.floor(P.hash(i, 9, 2) * 4); if (i % 3) continue; for (let k = 0; k < L; k++) b.pset(x, y + k, k === L - 1 ? SNOWW[2] : SNOWW[3]); }   // pingentes de gelo
    for (const [a, c] of [[E1, R1], [R1, iso(x1 + o, y0 - o, zE - 3)]]) { b.line(a[0], a[1], c[0], c[1], SNOWW[3]); b.line(a[0], a[1] - 1, c[0], c[1] - 1, SNOWW[3]); }   // neve na beirada da empena
    stringLights(b, iso(x0, y1 + o, zE - 5), iso(x1, y1 + o, zE - 5), 12, 3);
    // trenó carregado de presentes à direita
    const u0 = 2.1, vn = 2.5, vf = 2.12, side = (v, R) => fill(b, [iso(u0, v, 4), iso(u0 + 0.55, v, 4), iso(u0 + 0.7, v, 9), iso(u0 + 0.74, v, 22), iso(u0 + 0.62, v, 17), iso(u0 + 0.15, v, 14), iso(u0, v, 19)], () => R);
    for (const v of [vf, vn]) { const a = iso(u0 - 0.06, v, 1), c = iso(u0 + 0.78, v, 1), d = iso(u0 + 0.86, v, 8); b.line(a[0], a[1], c[0], c[1], GOLD[2]); b.line(c[0], c[1], d[0], d[1], GOLD[2]); for (const u of [u0 + 0.1, u0 + 0.5]) { const p = iso(u, v, 1), q = iso(u, v, 4); b.line(p[0], p[1], q[0], q[1], GOLD[1]); } }
    side(vf, RED[1]); fill(b, quadZ(u0 + 0.12, vf, u0 + 0.6, vn, 13), () => RED[0]);
    sphere(b, ...iso(u0 + 0.34, (vf + vn) / 2, 24), 8, WOOD); for (const [du, z, R] of [[0.2, 30, TEAL], [0.42, 31, SUN], [0.3, 33, PINK]]) { const p = iso(u0 + du, (vf + vn) / 2, z); b.rect(p[0] - 2, p[1] - 2, p[0] + 2, p[1] + 2, R[2]); b.line(p[0], p[1] - 2, p[0], p[1] + 2, CLOTH[3]); }
    side(vn, RED[2]); { const a = iso(u0, vn, 18.5), c = iso(u0 + 0.15, vn, 13.5), d = iso(u0 + 0.62, vn, 16.5), e = iso(u0 + 0.74, vn, 21.5); b.line(a[0], a[1], c[0], c[1], GOLD[3]); b.line(c[0], c[1], d[0], d[1], GOLD[3]); b.line(d[0], d[1], e[0], e[1], GOLD[3]); }
    { const p = iso(0.62, 2.05), fr = frm(2); stampP(b, p, SANTA, 0, "cheer", fr); santaHat(b, p, fr); b.rect(p[0] - 5, p[1] - 11, p[0] + 4, p[1] - 10, DARK[0]); b.rect(p[0] - 1, p[1] - 11, p[0] + 1, p[1] - 10, GOLD[3]); }   // Papai Noel acenando ao lado do caminho, sem tapar a porta
    cane(b, iso(0.78, 2.6), 24); cane(b, iso(1.68, 2.7), 24);

  }
  function arraia(b) {
    fill(b, tileQ(0.04, 0.04, 2.96, 2.96), (x, y) => (P.hash(x, y, 4) < 0.05 ? STRAW[4] : DIRT[P.hash(x >> 2, y >> 1, 3) < 0.3 ? 2 : 3]));   // terreiro de chão batido com palha
    const top = (u, v) => iso(u, v, 62), poles = [[0.12, 0.12], [2.88, 0.12], [2.88, 2.88], [0.12, 2.88]];
    for (const [u, v] of poles.slice(0, 2)) { const p = iso(u, v); b.line(p[0], p[1], p[0], p[1] - 62, WOOD[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - 62, WOOD[2]); }
    bunting(b, top(...poles[0]), top(...poles[1]), 13, 6);                       // varal do fundo fica atrás dos telhados
    const stall = (u, v, label, goods) => {
      const X = FL(u, v, 1.05, 0.72), zr = 40;
      box(b, X.x, X.y, X.w, 0.08, 0, zr, WOOD);                                                         // fundo de tábuas
      for (const [pu, pv] of [[X.x + 0.04, X.y + X.h - 0.06], [X.x + X.w - 0.06, X.y + X.h - 0.06], [X.x + X.w - 0.06, X.y + 0.06]]) box(b, pu, pv, 0.05, 0.05, 0, zr, WOOD);
      box(b, X.x + 0.04, X.y + X.h - 0.22, X.w - 0.08, 0.18, 0, 17, WOOD); fill(b, quadZ(X.x + 0.04, X.y + X.h - 0.22, X.x + X.w - 0.04, X.y + X.h - 0.04, 17), () => WOOD[4]);   // balcão
      for (let k = 0; k < 6; k++) fill(b, fq(FL(X.x + 0.04, X.y + X.h - 0.22, X.w - 0.08, 0.18), "L", k / 6, k / 6 + 0.08, 2, 15), () => [RED, SUN, TEAL][k % 3][2]);   // chita na frente do balcão
      goods(X); roof(b, X.x, X.y, X.w, X.h, zr, 14, 0.14, STRAW, "thatch");
      fill(b, fq(X, "L", 0.14, 0.86, zr - 9, zr - 1), () => CREAM[3]); fill(b, fq(X, "L", 0.14, 0.86, zr - 9, zr - 8), () => WOOD[1]); faceText(b, X, "L", 0.5, zr - 7.5, label, RED[1]);
    };
    stall(0.18, 0.3, "MILHO", X => { for (let k = 0; k < 4; k++) { const p = iso(X.x + 0.2 + k * 0.2, X.y + X.h - 0.13, 17); ellF(b, p[0], p[1] - 2, 1.8, 3.5, SUN[k & 1 ? 3 : 2]); b.line(p[0] + 2, p[1], p[0] + 3, p[1] - 4, LEAF[2]); } });
    stall(1.72, 0.3, "DOCES", X => { for (let k = 0; k < 5; k++) { const p = iso(X.x + 0.15 + k * 0.17, X.y + X.h - 0.13, 17); b.rect(p[0] - 2, p[1] - 3, p[0] + 2, p[1], (k & 1 ? CHOC : SUN)[k & 1 ? 2 : 1]); b.pset(p[0] - 1, p[1] - 3, CLOTH[3]); } for (let k = 0; k < 3; k++) { const p = iso(X.x + 0.25 + k * 0.25, X.y + 0.2, 26); ellF(b, p[0], p[1], 3, 3, [RED, PINK, SUN][k][2]); b.line(p[0], p[1] - 3, p[0], p[1] - 8, WOOD[0]); } });
    // fogueira no meio do terreiro, fardos de feno em volta
    { const p = iso(1.12, 1.68); ellF(b, p[0], p[1], 13, 6.5, STONE[1]); ellF(b, p[0], p[1] - 1, 10, 5, DARK[0]); for (const [dx, dy] of [[-8, -2], [8, -2], [-5, 3], [5, 3]]) b.line(p[0] + dx, p[1] + dy, p[0], p[1] - 14, WOOD[dx < 0 ? 2 : 1]); flame(b, [p[0], p[1] - 4], 7, 22); }
    { const q = iso(0.5, 1.22, 0); flame(b, [q[0], q[1] + 1], 5, 7); for (const d of [-5, 5]) b.line(q[0] + d, q[1] + 2, q[0] + d * 0.6, q[1] - 3, DARK[0]); ellF(b, q[0], q[1] - 6, 7.5, 5, (x, y) => DARK[x < q[0] - 2 ? 2 : y > q[1] - 5 ? 0 : 1]); ellF(b, q[0], q[1] - 9, 6.5, 2.5, METAL[0]); ellF(b, q[0], q[1] - 9, 5, 1.8, SUN[1]); for (const [dx, a] of [[-3, -0.4], [0, 0.1], [3, 0.5]]) { ellF(b, q[0] + dx + Math.sin(a) * 2, q[1] - 12, 1.6, 3, SUN[3]); b.pset(q[0] + dx + Math.round(Math.sin(a) * 4), q[1] - 15, LEAF[2]); } for (let i = 0; i < 3; i++) { const f = (TT + i / 3) % 1; b.pset(q[0] - 3 + i * 3 + Math.round(Math.sin(f * 6) * 1), q[1] - 15 - f * 12, SNOWW[f < 0.5 ? 3 : 2]); } }   // caldeirão de milho cozinhando no fogo, fora da barraca
    for (const [u, v, w, h] of [[0.2, 1.4, 0.45, 0.25], [1.75, 1.3, 0.25, 0.45], [0.95, 2.25, 0.45, 0.25]]) { box(b, u, v, w, h, 0, 9, STRAW); fill(b, quadZ(u, v, u + w, v + h, 9), (x, y) => STRAW[(x + y) % 3 ? 4 : 3]); }
    // casal dançando quadrilha
    stampP(b, iso(0.6, 2.4), CAIPIRA[0], 0, "cheer", frm(2)); stampP(b, iso(2.65, 1.95), CAIPIRA[1], 1, "cheer", 1 - frm(2));
    for (const [u, v] of poles.slice(2)) { const p = iso(u, v); b.line(p[0], p[1], p[0], p[1] - 62, WOOD[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - 62, WOOD[2]); }
    // bandeirinhas: contorno e um X por cima do terreiro
    for (let k = 1; k < 4; k++) bunting(b, top(...poles[k]), top(...poles[(k + 1) % 4]), 13, 6);
    for (const [a, c] of [[3, 0]]) bunting(b, iso(...poles[a], 48), iso(...poles[c], 48), 11, 5);   // segunda fileira nas laterais
  }
  function mastro(b) {                                               // mastro de São João: fitas do topo até estacas no chão (fundo antes, frente depois do mastro)
    const g = iso(0.5, 0.5); ellF(b, g[0], g[1], 22, 11, (x, y) => STRAW[P.hash(x, y, 2) < 0.4 ? 2 : 3]); ringE(b, g[0], g[1], 22, 11, 1, () => STRAW[1]);
    box(b, 0.36, 0.36, 0.28, 0.28, 0, 6, STONE); const p = iso(0.5, 0.5, 6), H = 86, cols = [RED, SUN, TEAL, LEAF, PINK, PURP], ty = p[1] - H;
    const pegs = []; for (let i = 0; i < 6; i++) { const a = (i + 0.5) * Math.PI / 3; pegs.push({ a, x: g[0] + Math.cos(a) * 19, y: g[1] + Math.sin(a) * 9.5, R: cols[i] }); }
    const rib = (q) => { const x0 = p[0], y0 = ty + 4, sag = 3 + wave(1, q.a) * 1.5; let px = x0, py = y0; for (let k = 1; k <= 24; k++) { const t = k / 24, x = Math.round(x0 + (q.x - x0) * t), y = Math.round(y0 + (q.y - 3 - y0) * t + Math.sin(t * Math.PI) * sag); b.line(px, py, x, y, q.R[t < 0.5 ? 3 : 2]); px = x; py = y; }
      b.line(Math.round(q.x), Math.round(q.y) - 3, Math.round(q.x), Math.round(q.y), WOOD[1]); b.pset(Math.round(q.x), Math.round(q.y) - 4, WOOD[3]); };
    pegs.filter(q => Math.sin(q.a) < 0).forEach(rib);
    for (let k = 0; k < H; k++) for (let x = -2; x <= 2; x++) { const s = (k + x * 2 + 40) % 12; b.pset(p[0] + x, p[1] - k, s < 4 ? cols[Math.floor(k / 12) % 6][x < 0 ? 3 : x > 1 ? 1 : 2] : WOOD[x < 0 ? 3 : x > 1 ? 1 : 2]); }   // mastro grosso com fita em espiral
    ellF(b, p[0], ty + 4, 4, 2, (x, y) => GOLD[y < ty + 4 ? 3 : 2]);                                              // argola onde as fitas se prendem
    sphere(b, p[0], ty - 2, 3, GOLD);
    // bandeira do santo presa no alto do mastro
    const fx = p[0] + 3, fy = ty + 8, fl = (x) => Math.round(wave(1, x * 0.05) * 1.2 * (x - fx) / 16);
    for (let x = fx; x < fx + 17; x++) for (let y = fy; y < fy + 21; y++) { const e = x === fx || x === fx + 16 || y === fy || y === fy + 20; b.pset(x, y + fl(x), e ? GOLD[3] : TEAL[x < fx + 8 ? 2 : 1]); }
    { const cx = fx + 8; ringE(b, cx, fy + 6 + fl(cx), 3.5, 1.5, 1, () => GOLD[3]); ellF(b, cx, fy + 8 + fl(cx), 2.2, 2.2, rampHSL([28, 55, 70])[2]); fill(b, [[cx - 4, fy + 18 + fl(cx)], [cx + 4, fy + 18 + fl(cx)], [cx, fy + 10 + fl(cx)]], () => CLOTH[3]); b.pset(cx + 2, fy + 13 + fl(cx), WOOD[1]); }
    for (let i = 0; i < 3; i++) sphere(b, p[0] - 5 + i * 5, ty + 34 + (i % 2) * 2, 2.4, i === 1 ? LEAF : SUN);   // laranjas amarradas
    pegs.filter(q => Math.sin(q.a) >= 0).forEach(rib);
  }
  function trio(b) {
    fill(b, tileQ(0.04, 0.04, 2.96, 2.96), (x, y) => (P.hash(x, y, 8) < 0.035 ? [RED, SUN, TEAL, PINK][(x + y) & 3][3] : STONE[(x * 3 + y * 5) % 11 ? 1 : 0]));   // rua com confete no chão
    const X = FL(0.3, 0.72, 1.95, 1.05), Cb = FL(2.25, 0.78, 0.5, 0.93), zb = 10, zt = 58;
    const wheel = (u, z) => { const p = iso(u, X.y + X.h + 0.02, z); ellF(b, p[0], p[1], 8, 8, DARK[0]); ellF(b, p[0], p[1], 3.5, 3.5, METAL[2]); b.pset(p[0], p[1], METAL[0]); };
    box(b, X.x, X.y, X.w, X.h, zb, zt, TRIO); box(b, Cb.x, Cb.y, Cb.w, Cb.h, zb, 42, SUN);
    fill(b, fq(Cb, "R", 0.08, 0.92, 26, 40), () => GLASS[1]); fill(b, fq(Cb, "R", 0.08, 0.5, 33, 40), () => GLASS[3]); fill(b, fq(Cb, "L", 0.12, 0.8, 26, 38), () => GLASS[2]);   // para-brisa e janela
    fill(b, fq(Cb, "R", 0.1, 0.9, 12, 16), () => METAL[1]); for (const uu of [0.15, 0.85]) { const q = fq(Cb, "R", uu - 0.06, uu + 0.06, 17, 20); fill(b, q, () => LIT[3]); }   // grade e faróis
    fill(b, fq(X, "L", 0, 1, zb, 14), () => METAL[0]); fill(b, fq(X, "L", 0, 1, zt - 4, zt), () => NEON[2]); fill(b, fq(X, "R", 0, 1, zt - 4, zt), () => NEON[1]);
    for (let k = 0; k < 22; k++) { const q = fq(X, "L", (k + 0.5) / 22, (k + 0.5) / 22, zt - 2, zt - 2)[0]; b.pset(Math.round(q[0]), Math.round(q[1]), (k + Math.floor(TT * 6)) % 3 ? SUN[3] : CLOTH[3]); }   // lâmpadas piscando
    for (let k = 0; k < 3; k++) { const q = fq(X, "L", 0, 1, zb + 1 + k, zb + 1 + k); b.line(q[0][0], q[0][1], q[1][0], q[1][1], [PINK, SUN, TEAL][k][2]); }   // faixas coloridas na saia do caminhão
    fill(b, fq(X, "L", 0.03, 0.97, 16, zt - 6), () => DARK[0]);                                         // paredão de caixas de som
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const q = fq(X, "L", 0.05 + i * 0.13, 0.15 + i * 0.13, 18 + j * 11.5, 27 + j * 11.5), m = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], r = 3.6 + ((i + j + Math.floor(TT * 8)) % 2) * 0.6; ellF(b, m[0], m[1], r, r, METAL[1]); ellF(b, m[0], m[1], r - 1.4, r - 1.4, DARK[1]); b.pset(m[0], m[1], METAL[2]); }
    wheel(0.65, 8); wheel(1.95, 8); wheel(2.55, 8);
    // palco em cima: piso, guarda-corpo, treliça de luz com canhões coloridos
    box(b, X.x, X.y, X.w, X.h, zt, zt + 3, METAL);
    const tz = zt + 52, tp = (u, v, z) => iso(u, v, z);
    for (const [u, v] of [[X.x + 0.06, X.y + 0.06], [X.x + X.w - 0.06, X.y + 0.06]]) { const a = tp(u, v, zt + 3), c = tp(u, v, tz); b.line(a[0], a[1], c[0], c[1], METAL[1]); b.line(a[0] + 1, a[1], c[0] + 1, c[1], METAL[2]); }
    { const a = tp(X.x + 0.06, X.y + 0.06, tz), c = tp(X.x + X.w - 0.06, X.y + 0.06, tz); for (const d of [0, 3]) b.line(a[0], a[1] - d, c[0], c[1] - d, METAL[1]); for (let k = 0; k <= 12; k++) { const t = k / 12, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t; b.line(x, y, x + (k & 1 ? 3 : -3), y - 3, METAL[0]); } }
    const BC = [PINK, SUN, TEAL, NEON];
    for (let k = 0; k < 4; k++) {                                     // canhões de luz e fachos pontilhados varrendo o palco
      const u = X.x + 0.3 + k * 0.45, s = tp(u, X.y + 0.06, tz - 3), sw = Math.sin(TT * Math.PI * 2 + k) * 0.35, g = tp(u + sw, X.y + X.h * 0.7, zt + 3), R = BC[k];
      b.rect(s[0] - 2, s[1], s[0] + 3, s[1] + 4, DARK[0]);
      for (let i = 4; i < 60; i++) { const t = i / 60, x = s[0] + (g[0] - s[0]) * t, y = s[1] + 4 + (g[1] - s[1] - 4) * t, w = 1 + t * 6; for (let d = -w; d <= w; d++) { const xx = Math.round(x + d); if (((xx + Math.round(y)) & 1) === 0 && Math.abs(d) < w - 0.5) b.pset(xx, Math.round(y), R[3]); } }
    }
    { const a = tp(X.x, X.y + X.h, zt + 12), c = tp(X.x + X.w, X.y + X.h, zt + 12); b.line(a[0], a[1], c[0], c[1], METAL[2]); for (let k = 0; k <= 8; k++) { const t = k / 8, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t; b.line(x, y, x, y + 9, METAL[1]); } }
    stampP(b, tp(1.0, 1.25, zt + 3), MUS[1], 0, "cheer", frm(2)); stampP(b, tp(1.7, 1.2, zt + 3), MUS[0], 0, "idle", frm(2));   // cantora e músico
    { const p = tp(1.7, 1.2, zt + 3); fill(b, [[p[0] - 6, p[1] - 16], [p[0] + 4, p[1] - 12], [p[0] + 3, p[1] - 9], [p[0] - 6, p[1] - 12]], () => RED[2]); b.line(p[0] + 3, p[1] - 12, p[0] + 10, p[1] - 17, WOOD[0]); }   // guitarra
    // bloco atrás do trio: foliões de abadá dentro da corda, puxada pelos cordeiros nos cantos
    const ABA = [[28, 55, 70], [24, 45, 45], [30, 60, 78], [22, 40, 35], [26, 50, 58]].map((skin, i) => ({ skin, hair: [[20, 40, 15], [10, 30, 10], [45, 70, 55], [20, 20, 10], [30, 50, 25]][i], style: i % 3, shirt: [326, 78, 58], pants: [[220, 40, 30], [200, 50, 35], [30, 25, 25]][i % 3], hat: i === 3 ? 1 : 0 }));
    const RP = [[0.25, 2.2], [2.75, 2.2], [2.75, 2.92], [0.25, 2.92]].map(([u, v]) => iso(u, v)), rope = (a, c) => { for (let k = 0; k <= 30; k++) { const t = k / 30, x = Math.round(a[0] + (c[0] - a[0]) * t), y = Math.round(a[1] + (c[1] - a[1]) * t - 12 + Math.sin(t * Math.PI) * 3); b.pset(x, y, STRAW[k & 1 ? 2 : 3]); b.pset(x, y + 1, STRAW[1]); } };
    rope(RP[0], RP[1]); rope(RP[3], RP[0]);                                                       // lados de trás da corda
    const fol = [[0.5, 2.38], [1.3, 2.32], [2.1, 2.38], [0.9, 2.74], [1.7, 2.7], [2.45, 2.76]];
    fol.sort((p, q) => p[0] + p[1] - q[0] - q[1]).forEach(([u, v], i) => { const hop = (frm(2) + i) % 2, p = iso(u, v); stampP(b, [p[0], p[1] - (hop && i % 3 === 0 ? 2 : 0)], ABA[i % 5], i % 2, i % 4 === 3 ? "idle" : "cheer", hop); });
    rope(RP[1], RP[2]); rope(RP[2], RP[3]);                                                       // lados da frente da corda
    for (const [i, p] of [[0, RP[2]], [1, RP[3]]]) stampP(b, p, { skin: [26, 50, 55], hair: [20, 30, 12], style: 0, shirt: [50, 90, 55], pants: [220, 30, 25], hat: 1 }, i, "idle", 0);   // cordeiros segurando a corda
    for (let i = 0; i < 24; i++) { const f = (TT + P.hash(i, 1, 3)) % 1, p = iso(0.2 + P.hash(i, 2, 3) * 2.6, 0.3 + P.hash(i, 3, 3) * 2.4, 100 - f * 90); b.rect(p[0], p[1], p[0] + 1, p[1], [RED, SUN, TEAL, PINK, NEON][i % 5][3]); }   // confete caindo
  }
  function carnMask(b) {
    { const g = iso(0.5, 0.5); ellF(b, g[0], g[1] + 1, 20, 10, PURP[2]); ellF(b, g[0], g[1], 20, 10, (x, y) => (P.hash(x, y, 4) < 0.14 ? [SUN, TEAL, PINK, LEAF][(x * 7 + y) & 3][3] : CREAM[P.hash(x >> 1, y, 5) < 0.5 ? 2 : 3]));   // tapete com confete
      for (let i = 0; i < 3; i++) { const R = [TEAL, SUN, PINK][i], a0 = i * 2.1; let px = 0, py = 0; for (let k = 0; k <= 30; k++) { const t = k / 30, x = Math.round(g[0] - 14 + i * 9 + t * 10 + Math.sin(t * 9 + a0) * 2.5), y = Math.round(g[1] + 2 + (i - 1) * 3 + Math.cos(t * 9 + a0) * 1.2); if (k) b.line(px, py, x, y, R[k % 6 < 3 ? 3 : 2]); px = x; py = y; } } }   // serpentinas caídas
    box(b, 0.34, 0.34, 0.32, 0.32, 0, 7, GOLD); const p = iso(0.5, 0.5, 7);
    for (let k = 0; k < 45; k++) for (let x = -1; x <= 1; x++) b.pset(p[0] + x, p[1] - k, (k + x * 2 + 30) % 8 < 3 ? PINK[x < 0 ? 3 : 2] : GOLD[x < 0 ? 3 : x > 0 ? 1 : 2]);   // haste dourada com fita em espiral
    { const q = [p[0], p[1] - 43]; fill(b, [[q[0], q[1]], [q[0] - 7, q[1] - 4], [q[0] - 7, q[1] + 3]], () => PINK[2]); fill(b, [[q[0], q[1]], [q[0] + 7, q[1] - 4], [q[0] + 7, q[1] + 3]], () => PINK[1]); ellF(b, q[0], q[1], 1.6, 1.6, PINK[3]);
      for (const d of [-1, 1]) for (let k = 0; k < 9; k++) b.pset(q[0] + d * (1 + Math.round(k * 0.4 + wave(1, k * 0.1) * k * 0.15)), q[1] + 2 + k, PINK[d < 0 ? 2 : 1]); }   // laço com pontas soltas
    const K = 1.3, cx = p[0], cy = p[1] - 58, sw = wave(1) * 0.8;
    const inMask = (x, y) => { const dx = (x + 0.5 - cx) / K, dy = (y + 0.5 - cy) / K, ax = Math.abs(dx); if (ax > 23) return false; const tp = -6 - Math.pow(ax / 23, 3) * 9, bt = 7 - Math.pow(ax / 22, 2) * 5 - (ax < 4 ? 4 - ax : 0); return dy >= tp && dy <= bt; };
    const eye = (x, y) => { for (const s of [-1, 1]) { const dx = ((x + 0.5 - cx) / K - s * 8.5) / 5, dy = ((y + 0.5 - cy) / K + 0.5) / 2.8; if (dx * dx + dy * dy <= 1) return true; } return false; };
    for (let y = cy - 24; y <= cy + 12; y++) for (let x = cx - 32; x <= cx + 32; x++) {
      if (!inMask(x, y) || eye(x, y)) continue;
      const edge = !inMask(x - 1, y) || !inMask(x + 1, y) || !inMask(x, y - 1) || !inMask(x, y + 1), ring = eye(x - 1, y) || eye(x + 1, y) || eye(x, y - 1) || eye(x, y + 1);
      const dia = ((Math.floor((x - cx + 2 * (y - cy)) / 8) + Math.floor((x - cx - 2 * (y - cy)) / 8)) & 1), lit = x < cx ? 1 : 0;
      b.pset(x, y, edge || ring ? GOLD[edge ? 2 : 3] : (dia ? PURP : PINK)[1 + lit + (y < cy - 3 ? 1 : 0)]);
    }
    for (let i = 0; i < 3; i++) { const t0 = TT * Math.PI * 2 + i; const px = cx + 19 + i * 3, py = cy - 15; for (let k = 0; k < 30; k++) { const t = k / 30, x = px + t * (7 + i * 5) + Math.sin(t * 3 + t0) * 2 * t + sw * t * 2, y = py - t * (30 - i * 5); const R = [TEAL, PINK, SUN][i]; b.pset(Math.round(x), Math.round(y), R[3]); if (k > 4) { b.pset(Math.round(x) - 1, Math.round(y) + 1, R[2]); b.pset(Math.round(x) + 1, Math.round(y), R[1]); } } }   // plumas
    ellF(b, cx + 20, cy - 14, 3.5, 3.5, (x, y) => SUN[x < cx + 20 ? 3 : 2]); b.pset(cx + 19, cy - 15, CLOTH[3]);   // broche
    for (let k = 0; k < 3; k++) { const f = (TT * 1.5 + k / 3) % 1; if (f < 0.5) { const q = [cx - 24 + k * 20, cy - 18 + k * 6]; b.pset(q[0], q[1], CLOTH[3]); b.pset(q[0] - 1, q[1], SUN[3]); b.pset(q[0] + 1, q[1], SUN[3]); b.pset(q[0], q[1] - 1, SUN[3]); b.pset(q[0], q[1] + 1, SUN[3]); } }   // brilhos
  }
  Object.assign(HAND, { xmastree: { 1: xmasTree }, santahut: { 1: santaHut }, arraia: { 1: arraia }, mastro: { 1: mastro }, trio: { 1: trio }, carnmask: { 1: carnMask } });
  Object.assign(FPB, { xmastree: 2, santahut: 3, arraia: 3, mastro: 1, trio: 3, carnmask: 1 });
  Object.assign(HGT, { xmastree: [150], santahut: [112], arraia: [80], mastro: [104], trio: [128], carnmask: [96] });
  // ---- Páscoa ----
  const FUR = ramp(5, 32, 0.3, [0.7, 0.98], 8), EGGR = [PINK, SUN, TEAL, LEAF, PURP];
  function paintEgg(b, cx, cy, rx, ry, k) {                          // ovo pintado: mais largo embaixo, faixa em zigue-zague e bolinhas
    k = ((k % 5) + 5) % 5; const R = EGGR[k], R2 = EGGR[(k + 2) % 5];
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const dy = (y + 0.5 - cy) / ry, w = 1 + 0.16 * dy, dx = (x + 0.5 - cx) / (rx * w); if (dx * dx + dy * dy > 1) continue;
      const zz = 0.12 * (1 - 2 * Math.abs(((x - cx) / 3) % 2 - 1)), lum = 0.62 - 0.3 * dx - 0.22 * dy;
      let C = R[Math.max(0, Math.min(R.length - 1, Math.round(lum * (R.length - 1))))];
      if (Math.abs(dy - 0.05 - zz) < 0.11) C = CLOTH[dx < 0.3 ? 3 : 2];
      else if (dy < -0.35 && ((x * 3 + y * 5) & 7) === 0) C = R2[3];
      else if (dy > 0.4 && ((x + y) & 3) === 0 && dx > -0.6) C = R2[2];
      b.pset(x, y, C);
    }
    b.pset(Math.round(cx - rx * 0.4), Math.round(cy - ry * 0.45), CLOTH[3]);
  }
  function basket(b, cx, y0, w, h) {                                 // cestinha de vime com alça
    fill(b, [[cx - w, y0], [cx + w, y0], [cx + w - 2, y0 + h], [cx - w + 2, y0 + h]], (x, y) => STRAW[((x + (y >> 1)) & 1) ? 2 : (x < cx ? 4 : 3)]);
    b.line(cx - w, y0, cx + w, y0, STRAW[1]);
    for (let i = 0; i <= 16; i++) { const a = Math.PI - i / 16 * Math.PI; b.pset(Math.round(cx + Math.cos(a) * (w - 1)), Math.round(y0 - Math.sin(a) * (h + 2)), STRAW[1]); }
  }
  function coelho(b) {                                                // coelho sentado num morrinho: desenhado num buffer à parte para ganhar contorno, com orelha dobrada, bochechas, pés grandes e rabo de algodão
    const g = iso(0.5, 0.5); ellF(b, g[0], g[1] + 2, 25, 12.5, GR[1]); ellF(b, g[0], g[1], 25, 12.5, (x, y) => GR[y < g[1] - 6 ? 5 : P.hash(x >> 1, y, 3) < 0.25 ? 3 : 4]);   // morrinho de grama
    for (const [dx, dy] of [[-19, 2], [-12, 7], [18, 4], [3, 9]]) { for (const [ox, c] of [[-2, 5], [0, 6], [2, 5]]) b.pset(g[0] + dx + ox, g[1] + dy - (ox ? 0 : 1), CLOTH[3]); b.pset(g[0] + dx, g[1] + dy, SUN[3]); }   // margaridas
    const ew = wave(1) * 0.1, x = g[0], y = g[1] - 2, B = new P.Buf(b.w, b.h); B.ox = b.ox; B.oy = b.oy;
    sol(B, [P.ell(x + 15, y - 12, 4.5, 4)], FUR, { gloss: 0.3 });                                                   // rabinho aparecendo atrás
    sol(B, [P.ell(x - 9, y - 12, 9, 9), P.ell(x + 9, y - 12, 9, 9)], FUR, { gloss: 0.3 });                        // coxas
    sol(B, [P.ell(x, y - 20, 11, 13)], FUR, { gloss: 0.45 });                                                     // peito
    sol(B, [P.ell(x - 7, y - 3, 4.5, 3.2), P.ell(x + 7, y - 3, 4.5, 3.2)], FUR, { gloss: 0.35 });                  // pés virados para a frente
    sol(B, [P.ell(x - 5, y - 63, 3.8, 12, -0.12 + ew)], FUR, { gloss: 0.4 });                                     // orelha em pé
    sol(B, [P.ell(x + 7, y - 56, 3.6, 7, 0.5 - ew), P.ell(x + 12, y - 62, 3.4, 5, 1.5 - ew)], FUR, { gloss: 0.35 });   // orelha dobrada
    sol(B, [P.ell(x, y - 43, 12.5, 11), P.ell(x - 7, y - 37, 6, 5), P.ell(x + 7, y - 37, 6, 5)], FUR, { gloss: 0.6 });   // cabeça e bochechas
    sol(B, [P.ell(x - 4.6, y - 62, 1.8, 8.5, -0.12 + ew)], PINK, { gloss: 0.2 });   // dentro da orelha
    ellF(B, x + 7, y - 55, 1.5, 4, PINK[2]);
    ellF(B, x, y - 18, 7, 8, (px, py) => FUR[py < y - 20 ? 4 : 3]);                                               // barriga clara
    for (const s of [-1, 1]) for (const d of [-1.5, 0, 1.5]) B.pset(Math.round(x + s * 7 + d), y - 1, FUR[1]);   // dedinhos
    // contorno: pixel transparente encostado no coelho vira linha marrom-acinzentada
    const OL = P.col([120, 98, 92]);
    for (let i = 0; i < B.px.length; i++) { const px = i % B.w, py = (i / B.w) | 0; if (B.px[i] >>> 24) { b.px[i] = B.px[i]; continue; }
      if ((px > 0 && B.px[i - 1] >>> 24) || (px < B.w - 1 && B.px[i + 1] >>> 24) || (py > 0 && B.px[i - B.w] >>> 24) || (py < B.h - 1 && B.px[i + B.w] >>> 24)) b.px[i] = OL; }
    // rosto: olhos grandes com brilho, focinho, boca em "w", bigodes e bochecha corada
    const blink = (Math.floor(TT * 10) + 4) % 9 === 0;
    for (const s of [-1, 1]) { const ex = x + s * 5;
      if (blink) b.line(ex - 1, y - 43, ex + 1, y - 43, DARK[0]); else { b.rect(ex - 1, y - 46, ex + 2, y - 42, DARK[0]); b.pset(ex - 1, y - 46, CLOTH[3]); b.pset(ex, y - 46, CLOTH[3]); b.pset(ex + 1, y - 43, PURP[2]); }
      ellF(b, x + s * 8, y - 39, 2, 1, PINK[3]);
      for (const d of [0, 2]) b.line(x + s * 4, y - 39 + d, x + s * 13, y - 40 + d * 1.5, FUR[1]); }
    fill(b, [[x - 2, y - 41], [x + 2, y - 41], [x, y - 39]], () => PINK[1]); b.pset(x - 1, y - 41, PINK[3]);
    b.pset(x, y - 38, OL); b.pset(x - 1, y - 37, OL); b.pset(x + 1, y - 37, OL); b.pset(x - 2, y - 36, OL); b.pset(x + 2, y - 36, OL);
    // cesta com capim e ovos, segurada pelas duas patinhas na borda
    basket(b, x, y - 22, 9, 10); for (let k = -7; k <= 7; k += 2) b.line(x + k, y - 22, x + k + (k & 2 ? 1 : -1), y - 25, LEAF[(k + 7) & 2 ? 2 : 3]);
    for (const [dx, dy, k] of [[-4, -25, 1], [1, -26, 3], [5, -24, 0]]) paintEgg(b, x + dx, y + dy, 2.6, 3.4, k);
    for (const s of [-1, 1]) { ellF(b, x + s * 9, y - 21, 3.4, 2.8, OL); ellF(b, x + s * 9, y - 21, 2.6, 2.1, (px, py) => FUR[py < y - 21 ? 4 : 3]); }   // patinhas
    // laço no pescoço com pontas
    { const bx = x, by = y - 31; fill(b, [[bx, by], [bx - 6, by - 3], [bx - 6, by + 3]], () => TEAL[3]); fill(b, [[bx, by], [bx + 6, by - 3], [bx + 6, by + 3]], () => TEAL[2]); b.line(bx - 1, by + 1, bx - 3, by + 6, TEAL[2]); b.line(bx + 1, by + 1, bx + 3, by + 6, TEAL[1]); ellF(b, bx, by, 1.5, 1.5, TEAL[1]); }
    // ovos escondidos na grama, com folhinhas por cima
    for (const [dx, dy, k] of [[-17, 6, 0], [16, 5, 2], [9, 10, 4]]) { paintEgg(b, g[0] + dx, g[1] + dy - 3, 3, 4, k); for (const d of [-3, -1, 2, 3]) b.line(g[0] + dx + d, g[1] + dy + 1, g[0] + dx + d + (d < 0 ? -1 : 1), g[1] + dy - 2 - (d & 1), GR[5]); }
  }
  function chocolateria(b) {
    fill(b, tileQ(0.04, 0.04, 2.96, 2.96), (x, y) => GR[P.hash(x >> 1, y >> 1, 5) < 0.15 ? 3 : 4]);
    for (let k = 0; k < 7; k++) { const p = iso(1.25 + (k & 1) * 0.1, 1.7 + k * 0.17); ellF(b, p[0], p[1], 5, 2.5, (x, y) => TILEW[y < p[1] ? 3 : 2]); }   // caminho até a porta
    const X = FL(0.3, 0.32, 1.95, 1.3), zw = 54;
    box(b, X.x, X.y, X.w, X.h, 0, zw, PST);
    for (const s of ["L", "R"]) for (let k = 1; k < 16; k += 2) fill(b, fq(X, s, k / 16, (k + 1) / 16, 10, zw), (x, y) => PST[s === "L" ? 3 : 2]);   // papel de parede listrado
    for (const s of ["L", "R"]) { fill(b, fq(X, s, 0, 1, 0, 9), () => CHOC[s === "L" ? 2 : 1]); fill(b, fq(X, s, 0, 1, 9, 10), () => CREAM[3]); }   // rodapé de chocolate
    for (const s of ["L", "R"]) {                                                  // cobertura de chocolate escorrendo do alto das paredes
      const q = fq(X, s, 0, 1, zw, zw), L = Math.round(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]));
      for (let i = 0; i <= L; i++) { const t = i / L, px = Math.round(q[0][0] + (q[1][0] - q[0][0]) * t), py = Math.round(q[0][1] + (q[1][1] - q[0][1]) * t), d = 3 + Math.round(2 * Math.max(0, Math.sin(i * 0.55)) + (P.hash(i, s.length, 4) < 0.18 ? 3 : 0)); for (let k = 0; k < d; k++) b.pset(px, py + k, CHOC[k === d - 1 ? 1 : s === "L" ? 3 : 2]); }
    }
    box(b, X.x - 0.04, X.y - 0.04, X.w + 0.08, X.h + 0.08, zw, zw + 4, CHOC);
    { const x0 = X.x + 0.02, y0 = X.y + 0.02, cw = (X.w - 0.04) / 5, ch = (X.h - 0.04) / 3;               // telhado de barra de chocolate: gomos em relevo
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const a = x0 + i * cw + 0.04, c = y0 + j * ch + 0.04, w = cw - 0.08, h = ch - 0.08;
        fill(b, quadZ(a, c, a + w, c + h, zw + 6), () => CHOC[3]); fill(b, quadZ(a + 0.03, c + 0.03, a + w - 0.03, c + h - 0.03, zw + 6), () => CHOC[2]);
        fill(b, fq(FL(a, c, w, h), "L", 0, 1, zw + 4, zw + 6), () => CHOC[1]); fill(b, fq(FL(a, c, w, h), "R", 0, 1, zw + 4, zw + 6), () => CHOC[0]); } }
    for (const s of ["L", "R"]) { const q = fq(FL(X.x - 0.04, X.y - 0.04, X.w + 0.08, X.h + 0.08), s, 0, 1, zw + 4, zw + 4), n = 26; for (let i = 0; i <= n; i++) { const x = Math.round(q[0][0] + (q[1][0] - q[0][0]) * i / n), y = Math.round(q[0][1] + (q[1][1] - q[0][1]) * i / n); ellF(b, x, y, 1.6, 1.3, CREAM[3]); b.pset(x - 1, y - 1, CLOTH[3]); } }   // chantilly confeitado na borda
    door(b, X, "L", 0.44, 0.6, 0, 33, CHOC);
    for (const [u0, u1] of [[0.08, 0.38], [0.67, 0.93]]) { fill(b, fq(X, "L", u0, u1, 12, 30), () => GLASS[1]); fill(b, fq(X, "L", u0, u1, 12, 13.5), () => CREAM[3]);   // vitrines com ovos expostos
      for (let k = 0; k < 3; k++) { const q = fq(X, "L", u0 + (u1 - u0) * (0.2 + k * 0.3), u0 + (u1 - u0) * (0.2 + k * 0.3), 18, 18); paintEgg(b, q[0][0], q[0][1] - 1, 2.6, 3.4, k * 2 + (u0 > 0.5 ? 1 : 0)); } }
    win(b, X, "R", 0.25, 0.75, 14, 34, true);
    { const ye = X.y + X.h, ux = u => X.x + X.w * u, A = [iso(ux(0.04), ye, 40), iso(ux(0.96), ye, 40), iso(ux(0.96), ye + 0.22, 35), iso(ux(0.04), ye + 0.22, 35)];   // toldo listrado
      fill(b, A, (x, y) => ((Math.floor((x + 2 * y) / 6) & 1) ? CLOTH[3] : MINT[2]));
      for (let i = 0; i <= 14; i++) { const p = iso(ux(0.04 + 0.92 * i / 14), ye + 0.22, 35); ellF(b, p[0], p[1] + 1, 2.2, 1.6, i & 1 ? CLOTH[3] : MINT[2]); } }
    fill(b, fq(X, "L", 0.1, 0.9, 41.5, 48.5), () => CHOC[1]); faceText(b, X, "L", 0.5, 42.5, "CHOCOLATE", CREAM[3]);
    // ovo gigante decorado no telhado, num suporte dourado
    const c = iso(X.x + X.w / 2, X.y + X.h / 2, zw + 6); fill(b, [[c[0] - 9, c[1]], [c[0] + 9, c[1]], [c[0] + 5, c[1] - 6], [c[0] - 5, c[1] - 6]], (x) => GOLD[x < c[0] ? 3 : 2]);
    paintEgg(b, c[0], c[1] - 24, 14, 19, 0); { const by = c[1] - 13; for (let x = -13; x <= 13; x++) { const yy = by + Math.round((x * x) / 60); b.pset(c[0] + x, yy, MINT[2]); b.pset(c[0] + x, yy + 1, MINT[1]); } fill(b, [[c[0] + 8, by + 2], [c[0] + 2, by - 3], [c[0] + 2, by + 6]], () => MINT[3]); fill(b, [[c[0] + 8, by + 2], [c[0] + 14, by - 3], [c[0] + 14, by + 6]], () => MINT[2]); ellF(b, c[0] + 8, by + 2, 1.5, 1.5, MINT[1]); }   // fita com laço no ovo { const s = (TT * 1.5) % 1; if (s < 0.4) for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [0, 0]]) b.pset(c[0] - 6 + dx + s * 8, c[1] - 36 + dy, CLOTH[3]); }
    // jardim da caça aos ovos na frente: arbustos com ovos escondidos e uma criança com cesta
    for (const [u, v] of [[0.45, 2.35], [2.55, 1.95], [2.35, 2.7], [0.7, 2.8]]) { const p = iso(u, v); sphere(b, p[0], p[1] - 5, 7, LEAF); sphere(b, p[0] + 5, p[1] - 3, 5, LEAF); }
    [[0.8, 2.35, 1], [2.25, 1.85, 2], [2.0, 2.55, 4], [1.0, 2.6, 0], [2.6, 2.3, 3]].forEach(([u, v, k]) => { const p = iso(u, v); paintEgg(b, p[0], p[1] - 4, 3, 4, k); });
    { const p = iso(0.95, 2.35); stampP(b, p, MUS[2], 1, "idle", frm(2)); basket(b, p[0] + 9, p[1] - 22, 5, 5); paintEgg(b, p[0] + 9, p[1] - 23, 2, 2.6, 1); }
  }
  Object.assign(HAND, { coelho: { 1: coelho }, chocolateria: { 1: chocolateria } });
  Object.assign(FPB, { coelho: 1, chocolateria: 3 });
  Object.assign(HGT, { coelho: [84], chocolateria: [118] });
  // ---- Halloween ----
  const PUMP = ramp(6, 24, 0.88, [0.22, 0.66], 16), SPOOK = ramp(5, 262, 0.18, [0.14, 0.46], 14), SLATE = ramp(4, 250, 0.15, [0.16, 0.34], 10), DEADG = ramp(4, 60, 0.3, [0.18, 0.4], 12), GLOW = ramp(4, 44, 1, [0.5, 0.82], 10);
  function pumpkin(b, cx, cy, r, lit, ph = 0) {                     // abóbora de verdade: gomos com volume, vincos, talo torcido; lit = rosto entalhado aceso com espessura da casca
    const ry = r * 0.78, N = 7, lobes = [];
    for (let k = 0; k < N; k++) { const th = -Math.PI / 2 + (k + 0.5) * Math.PI / N; lobes.push({ th, x: cx + Math.sin(th) * r * 0.78, w: r * (0.3 * Math.cos(th) + 0.16), h: ry * (0.62 + 0.38 * Math.cos(th)), oy: ry * 0.18 * (1 - Math.cos(th)) }); }
    lobes.sort((a, c) => Math.cos(a.th) - Math.cos(c.th));                                   // de trás (bordas) para a frente (meio)
    for (const L of lobes) for (let y = Math.floor(cy + L.oy - L.h - 1); y <= cy + L.oy + L.h + 1; y++) for (let x = Math.floor(L.x - L.w - 1); x <= L.x + L.w + 1; x++) {
      const nx = (x + 0.5 - L.x) / L.w, ny = (y + 0.5 - cy - L.oy) / L.h; if (nx * nx + ny * ny > 1) continue;
      const rim = Math.sqrt(nx * nx + ny * ny), lum = 0.62 - 0.26 * Math.sin(L.th) - 0.22 * ny - 0.16 * nx - (rim > (r >= 8 ? 0.86 : 0.8) ? 0.3 : 0) - (Math.abs(nx) > 0.78 ? 0.12 : 0);
      b.pset(x, y, PUMP[Math.max(0, Math.min(5, Math.round(lum * 5)))]);
      if (r >= 8 && nx > -0.62 && nx < -0.3 && ny > -0.72 && ny < -0.3 && Math.sin(L.th) < 0.5) b.pset(x, y, PUMP[5]);   // brilho em cada gomo
    }
    { const tx = Math.round(cx), ty = Math.round(cy - ry * 0.9); ellF(b, tx, ty + 1, Math.max(2, r * 0.28), Math.max(1, r * 0.1), PUMP[1]); }   // afundado em volta do talo
    const sh = Math.max(3, Math.round(r * 0.38)), sw = Math.max(1, Math.round(r * 0.09));
    for (let k = 0; k <= sh; k++) { const t = k / sh, x = Math.round(cx + t * t * r * 0.22), y = Math.round(cy - ry * 0.88 - k); for (let d = -sw - (k < 2 ? 1 : 0); d <= sw; d++) b.pset(x + d, y, (d + k) % 3 === 0 ? CHOC[1] : d < 0 ? DEADG[3] : DEADG[2]); }   // talo torcido
    if (!lit) return;
    const s = r / 10, fl = 0.7 + 0.3 * wave(3, ph) * (0.6 + 0.4 * wave(5, ph + 0.4));
    const shapes = [
      [[-6.8, -3.2], [-2.2, -3.2], [-4.2, -7.6]], [[2.2, -3.2], [6.8, -3.2], [4.2, -7.6]],   // olhos
      [[-1.4, -0.6], [1.4, -0.6], [0, -2.8]],                                               // nariz
      [[-7.4, 1.4], [-5, 2.6], [-3.4, 1.8], [-1.6, 3.2], [1.6, 3.2], [3.4, 1.8], [5, 2.6], [7.4, 1.4], [5.6, 5.6], [2.2, 7.4], [-2.2, 7.4], [-5.6, 5.6]]   // boca
    ].map(pts => pts.map(([x, y]) => [cx + x * s, cy + y * s]));
    const hole = new Set(); for (const pts of shapes) fill(b, pts, (x, y) => { hole.add(x + "," + y); return b.get(x, y); });
    const teeth = [[-2.2 * s, 3.2 * s, 1.4 * s, 1.6 * s], [1.8 * s, 6.2 * s, 1.4 * s, 1.4 * s]];   // dentes de casca na boca
    const tooth = (x, y) => teeth.some(([tx, ty, w, h]) => x >= cx + tx - w / 2 && x <= cx + tx + w / 2 && y >= cy + ty - h && y <= cy + ty + (ty < 5 * s ? 0 : h));
    for (const key of hole) { const [x, y] = key.split(",").map(Number);
      if (r >= 8 && tooth(x, y)) { b.pset(x, y, PUMP[y < cy + 4 * s ? 3 : 2]); continue; }
      if (!hole.has(x + "," + (y - 1))) { b.pset(x, y, PUMP[1]); continue; }                       // parede de cima do corte, na sombra
      if (r >= 8 && !hole.has((x - 1) + "," + y)) { b.pset(x, y, SUN[2]); continue; }              // espessura da casca do lado esquerdo, iluminada por dentro
      const d = Math.hypot(x - cx, (y - cy) * 1.3) / (r * 0.9); b.pset(x, y, GLOW[Math.max(0, Math.min(3, Math.round((fl * 1.3 - d * 0.6) * 3)))]);
    }
  }
  function bat(b, x, y, f) {                                       // morceguinho batendo asas
    const up = f % 2; b.rect(x - 1, y - 1, x + 1, y + 1, DARK[0]); b.pset(x - 1, y - 2, DARK[0]); b.pset(x + 1, y - 2, DARK[0]);
    for (const s of [-1, 1]) { b.line(x + s * 2, y, x + s * 5, y - (up ? 3 : -1), DARK[0]); b.line(x + s * 5, y - (up ? 3 : -1), x + s * 7, y + (up ? -1 : 2), DARK[0]); }
    b.pset(x - 1, y, RED[3]); b.pset(x + 1, y, RED[3]);
  }
  function abobora(b) {
    const g = iso(0.5, 0.5); ellF(b, g[0], g[1] + 1, 24, 12, STRAW[1]); ellF(b, g[0], g[1], 24, 12, (x, y) => STRAW[P.hash(x, y, 6) < 0.35 ? 2 : (x + y) % 3 ? 3 : 4]);   // palha
    const leaf = (x, y, rx, ry, flip) => { ellF(b, x, y, rx, ry, (px, py) => LEAF[py < y ? 3 : 2]); b.line(x - rx + 1, y, x + rx - 1, y + (flip ? -1 : 1), LEAF[1]); };
    leaf(g[0] - 22, g[1] - 4, 5, 2.5, 0); leaf(g[0] + 21, g[1] - 9, 4, 2, 1);   // folhas largas da rama na palha
    { let px = g[0] - 12, py = g[1] - 2; for (let k = 1; k <= 8; k++) { const x = g[0] - 12 - k * 1.4, y = g[1] - 2 + Math.sin(k) * 1.5; b.line(px, py, Math.round(x), Math.round(y), LEAF[1]); px = Math.round(x); py = Math.round(y); } }   // rama ligando à folha
    pumpkin(b, g[0] - 16, g[1] + 1, 6, false); pumpkin(b, g[0] + 15, g[1] + 3, 5, false);
    pumpkin(b, g[0], g[1] - 17, 20, true);
    { let px = g[0] + 4, py = g[1] - 35; for (let k = 0; k <= 26; k++) { const t = k / 26, a = t * 9, rr = 1 + (1 - t) * 3, x = Math.round(g[0] + 8 + t * 6 + Math.cos(a) * rr), y = Math.round(g[1] - 37 + t * 4 + Math.sin(a) * rr * 0.7); b.line(px, py, x, y, LEAF[k % 4 ? 1 : 2]); px = x; py = y; } }   // gavinha enrolada saindo do talo
  }
  function hauntedHouse(b) {
    fill(b, tileQ(0.04, 0.04, 2.96, 2.96), (x, y) => (P.hash(x >> 1, y >> 1, 9) < 0.25 ? DEADG[1] : DEADG[P.hash(x, y, 2) < 0.1 ? 3 : 2]));   // grama seca
    for (let k = 0; k < 6; k++) { const p = iso(1.22 + (k & 1) * 0.08, 1.75 + k * 0.19); ellF(b, p[0], p[1], 4.5, 2.2, (x, y) => STONE[y < p[1] ? 2 : 1]); }
    const X = FL(0.45, 0.35, 1.55, 1.3), zw = 56, T = FL(X.x + X.w - 0.55, X.y - 0.05, 0.5, 0.5);
    box(b, X.x, X.y, X.w, X.h, 0, zw, SPOOK);
    for (const s of ["L", "R"]) for (let k = 1; k < 14; k++) fill(b, fq(X, s, k / 14, k / 14 + 0.012, 0, zw), () => SPOOK[0]);   // tábuas verticais
    for (const s of ["L", "R"]) { fill(b, fq(X, s, 0, 1, 0, 6), (x, y) => STONE[(Math.floor((x + (Math.floor(y / 3) & 1) * 3) / 6) + Math.floor(y / 3)) % 3 === 0 ? 0 : s === "L" ? 2 : 1]); }   // fundação de pedra
    door(b, X, "L", 0.42, 0.6, 0, 34, WOOD); { const q = fq(X, "L", 0.42, 0.6, 34, 34); ellF(b, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, 5, 3, SPOOK[0]); }
    const flick = (i) => (Math.floor(TT * 8 + i * 3) % 5 === 0 ? GLOW[1] : i % 2 ? MINT[3] : GLOW[3]);
    [["L", 0.1, 0.3, 16, 30], ["L", 0.72, 0.9, 16, 30], ["L", 0.1, 0.3, 38, 50], ["L", 0.72, 0.9, 38, 50], ["R", 0.15, 0.4, 16, 30], ["R", 0.15, 0.4, 38, 50]].forEach(([s, u0, u1, z0, z1], i) => {
      fill(b, fq(X, s, u0, u1, z0, z1), () => flick(i)); const m = fq(X, s, (u0 + u1) / 2, (u0 + u1) / 2, z0, z1); b.line(m[0][0], m[0][1], m[3][0], m[3][1], SPOOK[0]);
      const h = fq(X, s, u0, u1, (z0 + z1) / 2, (z0 + z1) / 2); b.line(h[0][0], h[0][1], h[1][0], h[1][1], SPOOK[0]);
      if (i === 2) for (const [za, zb2] of [[z0 + 3, z1 - 5], [z1 - 3, z0 + 5]]) { const A = fq(X, s, u0 - 0.03, u0 - 0.03, za, za)[0], C = fq(X, s, u1 + 0.03, u1 + 0.03, zb2, zb2)[0]; for (const d of [0, 1, 2]) b.line(A[0], A[1] + d, C[0], C[1] + d, d === 2 ? WOOD[0] : WOOD[d ? 1 : 2]); }   // janela tapada com tábuas em X
      if (i === 1) { const q = fq(X, s, u1, u1 + 0.07, z0, z1); fill(b, [q[0], q[1], [q[2][0], q[2][1] + 3], [q[3][0], q[3][1] + 3]], () => SPOOK[1]); }   // veneziana torta
    });
    // torre nos fundos à direita atravessando o telhado (o telhado cobre a casa toda e esconde a base dela)
    const tz = zw + 46; box(b, T.x, T.y, T.w, T.h, zw, tz, SPOOK);
    roof(b, X.x, X.y, X.w, X.h, zw, 30, 0.12, SLATE, "tiles");
    { const p = iso(T.x + T.w / 2, T.y + T.h, tz - 9); ellF(b, p[0], p[1], 4, 4, SPOOK[0]); ellF(b, p[0], p[1], 3, 3, flick(7)); }
    { const e = [iso(T.x - 0.08, T.y - 0.08, tz), iso(T.x + T.w + 0.08, T.y - 0.08, tz), iso(T.x + T.w + 0.08, T.y + T.h + 0.08, tz), iso(T.x - 0.08, T.y + T.h + 0.08, tz)], tp = iso(T.x + T.w / 2 + 0.1, T.y + T.h / 2, tz + 38);
      fill(b, [e[3], e[2], tp], () => SLATE[2]); fill(b, [e[2], e[1], tp], () => SLATE[1]); b.line(tp[0], tp[1], tp[0] + 2, tp[1] - 6, METAL[1]); b.pset(tp[0] + 3, tp[1] - 7, METAL[2]); }
    // alpendre torto sobre a porta: degrau, dois pilares e telhadinho inclinado
    { const u0 = X.x + X.w * 0.36, u1 = X.x + X.w * 0.66, v0 = X.y + X.h, v1 = v0 + 0.26;
      box(b, u0, v0, u1 - u0, v1 - v0, 0, 3, STONE);
      for (const u of [u0 + 0.03, u1 - 0.03]) { const A = iso(u, v1 - 0.03, 3), C = iso(u, v1 - 0.03, 38); b.line(A[0], A[1], C[0], C[1], WOOD[1]); b.line(A[0] + 1, A[1], C[0] + 1, C[1], WOOD[0]); }
      const r = [iso(u0 - 0.05, v0, 45), iso(u1 + 0.05, v0, 44), iso(u1 + 0.05, v1 + 0.06, 37), iso(u0 - 0.05, v1 + 0.06, 39)];
      fill(b, r, (x, y) => { const row = Math.floor((y - linY(r[0], r[1], x)) / 3); return SLATE[(y - linY(r[0], r[1], x)) % 3 < 1 ? 1 : 2 + (((x + row * 2) >> 2) & 1)]; }); for (const d of [1, 2, 3]) b.line(r[3][0], r[3][1] + d, r[2][0], r[2][1] + d, d === 3 ? WOOD[0] : WOOD[1]);
      { const L = iso((u0 + u1) / 2, v1 - 0.02, 36); b.line(L[0], L[1], L[0], L[1] + 4, METAL[0]); ellF(b, L[0], L[1] + 6, 1.6, 2, (Math.floor(TT * 8) % 7 ? GLOW[3] : GLOW[1])); }   // lampião pendurado
    }
    // teia no canto da frente
    { const c = iso(X.x + X.w, X.y + X.h, zw - 2); for (let a = 0; a < 4; a++) b.line(c[0], c[1], c[0] - 10 + a * 2, c[1] + 4 + a * 2, CLOTH[1]); for (const r of [4, 8]) b.line(c[0] - r, c[1] + r * 0.5, c[0] - r * 0.3, c[1] + r, CLOTH[1]); }
    // árvore seca retorcida no quintal da frente, à esquerda: tronco com raízes, galhos que se dividem e um corvo num galho
    { const p = iso(0.32, 2.2), tips = [];
      for (const d of [-1, 1]) thick(b, t => [p[0] + d * t * 9, p[1] + t * 2 - Math.sin(t * Math.PI) * 2], 2, WOOD[0], 14);   // raízes
      const br = (x, y, a, l, w, dp) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; for (let i = 0; i <= l * 1.5; i++) { const t = i / (l * 1.5), cx = x + (x1 - x) * t + Math.sin(t * 5 + dp) * 1.2, cy = y + (y1 - y) * t, ww = Math.max(1, w * (1 - t * 0.4)); for (let d = -ww / 2; d < ww / 2; d++) b.pset(Math.round(cx + d), Math.round(cy), d < 0 ? WOOD[1] : WOOD[0]); }
        if (dp > 0) { br(x1, y1, a - 0.45 - dp * 0.05, l * 0.68, w * 0.62, dp - 1); br(x1, y1, a + 0.5, l * 0.62, w * 0.6, dp - 1); } else tips.push([Math.round(x1), Math.round(y1)]); };
      br(p[0], p[1], -Math.PI / 2 - 0.08, 30, 6, 3);
      for (const [x, y] of tips) if (P.hash(x, y, 4) < 0.5) b.pset(x + 1, y - 1, WOOD[0]);                                  // gravetos nas pontas
      { const t = tips.reduce((m, q) => (q[1] < m[1] ? q : m)); const cx = t[0] - 3, cy = t[1] + 6; ellF(b, cx, cy, 3, 2, DARK[0]); b.pset(cx - 3, cy - 2, DARK[0]); b.pset(cx - 2, cy - 2, DARK[0]); b.pset(cx - 4, cy - 1, SUN[2]); b.pset(cx - 2, cy - 3, GLOW[3]); b.line(cx + 2, cy, cx + 5, cy + 1, DARK[0]); }   // corvo
    }
    // cerca de ferro com pontas e lápides no quintal
    for (const [u, v] of [[0.85, 2.5], [2.3, 2.2], [2.6, 1.5]]) { const p = iso(u, v); fill(b, [[p[0] - 5, p[1]], [p[0] + 5, p[1]], [p[0] + 5, p[1] - 10], [p[0], p[1] - 14], [p[0] - 5, p[1] - 10]], (x) => STONE[x < p[0] ? 2 : 1]); b.line(p[0] - 2, p[1] - 9, p[0] + 2, p[1] - 9, STONE[0]); b.line(p[0], p[1] - 11, p[0], p[1] - 6, STONE[0]); }
    for (const [a, c] of [[[0.08, 2.92], [1.05, 2.92]], [[1.45, 2.92], [2.92, 2.92]], [[2.92, 2.92], [2.92, 0.5]]]) { const A = iso(...a), C = iso(...c), n = Math.round(Math.hypot(C[0] - A[0], C[1] - A[1]) / 4);
      for (let i = 0; i <= n; i++) { const x = Math.round(A[0] + (C[0] - A[0]) * i / n), y = Math.round(A[1] + (C[1] - A[1]) * i / n); b.line(x, y, x, y - 13, DARK[0]); b.pset(x, y - 14, DARK[1]); } b.line(A[0], A[1] - 11, C[0], C[1] - 11, DARK[0]); b.line(A[0], A[1] - 4, C[0], C[1] - 4, DARK[0]); }
    // abóboras acesas na escada
    { const p = iso(1.12, 1.8); pumpkin(b, p[0] - 10, p[1] - 4, 5, true, 0.2); pumpkin(b, p[0] + 12, p[1] - 6, 5, true, 0.6); }
    for (const q of [tileQ(0.04, X.y + X.h + 0.3, 2.96, 2.96), tileQ(X.x + X.w + 0.08, 0.04, 2.96, X.y + X.h + 0.3)]) fill(b, q, (x, y) => { const c = b.get(x, y), n = P.fbm(x * 0.05 + TT * 2, y * 0.12, 3, 9); return n < 0.5 || !(c >>> 24) ? c : P.col(P.mix(P.unpack(c), P.unpack(CLOTH[2]), Math.min(0.45, (n - 0.5) * 1.6))); });   // névoa rasteira
    // fantasma flutuando em volta da casa e morcegos perto da torre
    { const a = TT * Math.PI * 2, p = iso(1.25 + Math.cos(a) * 0.95, 1.95 + Math.sin(a) * 0.5, 34 + Math.sin(a * 2) * 5), x = Math.round(p[0]), y = Math.round(p[1]);
      for (let yy = -11; yy <= 9; yy++) for (let xx = -7; xx <= 7; xx++) { const top = yy < 0 ? xx * xx / 49 + yy * yy / 121 <= 1 : Math.abs(xx) <= 7 && yy <= 6 + ((xx + 8 + Math.floor(TT * 8)) % 4 < 2 ? 2 : 0); if (top) { const c = b.get(x + xx, y + yy), g = CLOTH[xx < -2 ? 3 : 2]; b.pset(x + xx, y + yy, c >>> 24 ? P.col(P.mix(P.unpack(c), P.unpack(g), yy > 3 ? 0.45 : 0.75)) : P.col(P.unpack(g).slice(0, 3).concat([yy > 3 ? 120 : 200]))); } }
      b.rect(x - 4, y - 5, x - 3, y - 3, DARK[0]); b.rect(x + 2, y - 5, x + 3, y - 3, DARK[0]); ellF(b, x, y + 1, 1.5, 2, DARK[0]); }
    for (let i = 0; i < 3; i++) { const a = TT * Math.PI * 2 + i * 2.1, p = iso(T.x + 0.3 + Math.cos(a) * 0.5, T.y + 0.3 + Math.sin(a) * 0.4, zw + 78 + i * 8); bat(b, Math.round(p[0]), Math.round(p[1]), Math.floor(TT * 16) + i); }
  }
  Object.assign(HAND, { abobora: { 1: abobora }, assombrada: { 1: hauntedHouse } });
  Object.assign(FPB, { abobora: 1, assombrada: 3 });
  Object.assign(HGT, { abobora: [60], assombrada: [158] });
  for (const [k, f] of Object.entries(DECO)) { HAND[k] = { 1: f }; FPB[k] = 1; }
  for (const [k, f] of Object.entries(PATH)) { HAND[k] = { 1: f }; FPB[k] = 1; }
  Object.assign(HGT, { bench: [26], lantern: [56], statue: [72], flowerbed: [20], totem: [78], tiki: [60], dolphin: [62], shellsculpt: [48], flamingo: [62], surfboards: [54], hammock: [56], archway: [70], bonfire: [58], pathstone: [2], pathwood: [2], pathshell: [2], pathtile: [2] });
  // ---------- lote 6: terreno. Tiles 68x38 no mesmo enquadramento do jogo (topo do losango em 34,2) ----------
  const GRS = ramp(7, 98, 0.52, [0.2, 0.62], 24), SND = ramp(6, 42, 0.55, [0.5, 0.88], 14), CLF = ramp(7, 26, 0.34, [0.14, 0.58], 22), SNW = ramp(6, 36, 0.45, [0.34, 0.74], 16);
  const tileCache = {};
  const inDia = (x, y) => Math.abs(x + 0.5) / 32 + Math.abs(y + 0.5 - 16) / 16 <= 1;
  function tileBuf(draw, H = 38) {
    const b = new P.Buf(68, H); b.ox = -34; b.oy = -2; draw(b);
    const cv = typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (cv) { cv.width = 68; cv.height = H; P.blit(b, cv.getContext("2d")); }
    return cv || b;
  }
  // franja de grama invadindo a areia vizinha (borda irregular + tufos soltos); e = lado do losango: ne, nw, sw, se
  function fringe(e, v) {
    const key = "fr" + e + v; if (tileCache[key]) return tileCache[key];
    const E = { ne: [[0, 0], [32, 16], [0.447, -0.894]], nw: [[0, 0], [-32, 16], [-0.447, -0.894]], sw: [[-32, 16], [0, 32], [-0.447, 0.894]], se: [[0, 32], [32, 16], [0.447, 0.894]] }[e];
    return tileCache[key] = tileBuf(b => {
      const [a, c, n] = E, r = P.rng(v * 57 + e.length * 13 + e.charCodeAt(1)), ph = r() * 9;
      for (let i = 0; i <= 64; i++) { const t = i / 64, x0 = a[0] + (c[0] - a[0]) * t, y0 = a[1] + (c[1] - a[1]) * t, taper = Math.min(1, Math.sin(t * Math.PI) * 2.2);
        const d = taper * (1.2 + 1.6 * (0.5 + 0.5 * Math.sin(t * 9 + ph)) + 1.2 * (0.5 + 0.5 * Math.sin(t * 23 + ph * 2)));
        for (let k = 0; k <= d; k += 0.5) { const x = Math.round(x0 + n[0] * k * 1.6), y = Math.round(y0 + n[1] * k); b.pset(x, y, GRS[k > d - 1 ? 2 : P.hash(x, y, 5) < 0.06 ? 2 : 3]); } }
      for (let i = 0; i < 5; i++) {                                // tufos soltos já na areia
        const t = 0.12 + r() * 0.76, o = 4 + r() * 3, x = Math.round(a[0] + (c[0] - a[0]) * t + n[0] * o * 1.6), y = Math.round(a[1] + (c[1] - a[1]) * t + n[1] * o), dk = r() < 0.5;
        if (y < -1) continue;
        for (const [dx, hh] of [[-1, 2], [0, 3], [1, 2]]) for (let k = 0; k < hh; k++) b.pset(x + dx + (k === hh - 1 && dx ? dx : 0), y - k, GRS[k === hh - 1 ? (dk ? 3 : 5) : dk ? 1 : 2]);
      }
    });
  }
  function tile(kind, v) {
    const key = kind + v; if (tileCache[key]) return tileCache[key];
    return tileCache[key] = tileBuf(b => {
      const r = P.rng(v * 131 + (kind === "grass" ? 7 : 91)), put = (x, y, c) => { if (inDia(x, y)) b.pset(x, y, c); };
      if (kind === "grass") {
        const patch = []; for (let i = 0; i < 2; i++) patch.push([-14 + r() * 28, 8 + r() * 16, 4 + r() * 4]);
        for (let y = 0; y < 32; y++) for (let x = -32; x < 32; x++) {
          if (!inDia(x, y)) continue;
          const h = P.hash(x, y, 5), lit = patch.some(([px, py, pr]) => ((x - px) / pr) ** 2 + ((y - py) / (pr * 0.5)) ** 2 < 1 - P.bt(x, y) * 0.5);
          b.pset(x, y, GRS[h < 0.05 ? 2 : h > 0.96 ? 5 : lit ? 4 : 3]);
        }
        for (let i = 0; i < 7; i++) {                              // tufos: três lâminas, base escura e ponta clara
          const p = iso(0.12 + r() * 0.76, 0.12 + r() * 0.76), x = Math.round(p[0]), y = Math.round(p[1]), dk = r() < 0.5;
          for (const [dx, hh] of [[-1, 2], [0, 3], [1, 2]]) for (let k = 0; k < hh; k++) put(x + dx + (k === hh - 1 && dx ? dx : 0), y - k, GRS[k === hh - 1 ? (dk ? 3 : 5) : dk ? 1 : 2]);
        }
        if (v === 0 || v === 4) { const p = iso(0.3 + r() * 0.4, 0.3 + r() * 0.4), x = Math.round(p[0]), y = Math.round(p[1]), F = v === 0 ? FLW[1] : CREAM;
          put(x, y + 1, GRS[1]); for (const [dx, dy] of [[-1, -1], [1, -1], [0, -2], [0, 0]]) put(x + dx, y + dy - 1, F[F.length - 1]); put(x, y - 2, SUN[2]); }
        if (v === 3) { const p = iso(0.2 + r() * 0.6, 0.2 + r() * 0.6), x = Math.round(p[0]), y = Math.round(p[1]); ellF(b, x, y, 2.6, 1.4, (xx, yy) => STONE[yy < y ? 4 : 2]); put(x - 1, y - 1, CLOTH[3]); put(x + 1, y + 1, GRS[1]); }
      } else {
        for (let y = 0; y < 32; y++) for (let x = -32; x < 32; x++) { if (!inDia(x, y)) continue; const h = P.hash(x, y, 9); b.pset(x, y, SND[h < 0.05 ? 2 : h > 0.95 ? 5 : h > 0.9 ? 4 : 3]); }
        for (let i = 0; i < 3; i++) {                              // ondulações do vento na areia
          const p = iso(0.2 + r() * 0.6, 0.2 + r() * 0.6);
          for (let dx = -5; dx <= 5; dx++) { const yy = Math.round(p[1] + (dx * dx) / 14 - 1); put(Math.round(p[0]) + dx, yy, SND[2]); put(Math.round(p[0]) + dx, yy - 1, SND[5]); }
        }
        if (v % 4 === 2) { const p = iso(0.4 + r() * 0.3, 0.4 + r() * 0.3), x = Math.round(p[0]), y = Math.round(p[1]); ellF(b, x, y, 2.6, 1.6, (xx, yy) => SHL[yy < y ? 4 : 2]); put(x - 1, y, SHL[1]); put(x + 1, y, SHL[1]); put(x, y + 1, SHL[0]); }
        if (v % 4 === 1) { const p = iso(0.3 + r() * 0.4, 0.3 + r() * 0.4); put(Math.round(p[0]), Math.round(p[1]), SND[0]); put(Math.round(p[0]) + 1, Math.round(p[1]), SND[1]); }
      }
    });
  }
  function wall(kind, side, v) {
    const key = "w" + kind + side + v; if (tileCache[key]) return tileCache[key];
    const DPW = 15;
    return tileCache[key] = tileBuf(b => {
      const L = side === "L", rock = kind === "rock", R = rock ? CLF : SNW, sh = L ? 0 : -1, s = v * 17 + (L ? 3 : 8);
      for (let x = L ? -32 : 0; x < (L ? 0 : 32); x++) {
        const top = L ? 16 + (x + 32) / 2 : 32 - x / 2;                 // aresta de cima da face
        for (let d = 0; d < DPW; d++) {
          const y = Math.floor(top + d), wav = Math.sin(x * 0.35 + s) * 1.1 + Math.sin(x * 0.13 + s * 2) * 0.8, ly = d + wav, band = Math.floor(ly / 4.2), f = ly / 4.2 - band;
          let k = 3 + sh - Math.floor(d / 6) + (P.hash(band, Math.floor(x / 5), s) < 0.3 ? -1 : 0);
          if (f < 0.2) k += 1; else if (f > 0.85) k -= 2;                   // estratos: topo da camada pega luz, base escura
          if (P.hash(Math.floor(x / 1), 0, s + band) < 0.07 && f > 0.2) k -= 2;   // rachaduras verticais
          if (d > DPW - 4) k -= 1;                                          // base molhada
          b.pset(x, y, R[Math.max(0, Math.min(R.length - 1, k))]);
        }
        if (rock) { const hang = 1 + (P.hash(x, 3, s) < 0.35 ? 1 : 0) + (P.hash(x, 4, s) < 0.12 ? 2 : 0);   // grama caindo pela borda
          for (let k = 0; k < hang; k++) b.pset(x, Math.floor(top) + k, GRS[k === 0 ? (L ? 3 : 2) : k === hang - 1 ? 1 : 2]); }
        else b.pset(x, Math.floor(top), SND[L ? 4 : 3]);
      }
    }, 54);
  }
  // ---------- lote 7: turistas chibi detalhados (~40 px): cabeça esférica, olhos com brilho, camisa havaiana, passada ----------
  const pRamp = new Map();
  const rampHSL = (a, n = 5, dl = 0) => { const k = a.join() + n + dl; if (!pRamp.has(k)) pRamp.set(k, ramp(n, a[0], Math.max(0.05, a[1] / 100), [Math.max(0.05, a[2] / 100 - 0.3 + dl), Math.min(0.96, a[2] / 100 + 0.16 + dl)], 20)); return pRamp.get(k); };
  const personCache = {};
  const shadeL = (dx, dy, q) => 0.64 - 0.36 * (dx * 0.8 + dy) / 1.3 - 0.2 * q;
  function person(L, dir, pose, fr) {
    const key = JSON.stringify(L) + dir + pose + fr; if (personCache[key]) return personCache[key];
    const b = new P.Buf(40, 54); b.ox = -20; b.oy = -48;
    const SK = rampHSL(L.skin), HR = rampHSL(L.hair), SH = rampHSL(L.shirt), PN = rampHSL(L.pants, 4), SHOE = L.vip ? CLOTH : rampHSL([L.shirt[0] + 40, 50, 40], 3);
    const side = dir === 0 || dir === 3 ? 1 : -1, front = dir < 2, walk = pose === "walk", cheer = pose === "cheer", sit = pose === "sit";
    const st = walk ? [1, 0, -1, 0][fr % 4] : 0, bob = walk ? (fr % 2 ? 1 : 0) : cheer ? fr % 2 : sit ? -4 : 0;
    const R = (x0, y0, x1, y1, f) => { for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) { const c = f(x, y); if (c != null) b.pset(x, y, c); } };
    const ellS = (cx, cy, rx, ry, Rm, mask) => R(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, q = dx * dx + dy * dy; if (q > 1) return null;
      const M = mask ? mask(x, y, dx, dy) : Rm; return M ? M[Math.max(0, Math.min(M.length - 1, Math.round(shadeL(dx, dy, q) * (M.length - 1))))] : null; });   // sem dither: rosto limpo
    const hy = -26 - bob, hx = side > 0 ? 0 : -1, ty = -17 - bob;
    const longHair = () => ellS(hx, hy + 5, 8.5, 9, HR);
    if (L.style === 1 && front) longHair();
    // pernas: shorts, canelas, chinelos; a perna da frente avança, a de trás levanta o pé
    if (sit) for (const s of [-1, 1]) { const lx = s < 0 ? -5 : 3;                                     // sentado: coxas abertas para a frente, canelas curtas, pés afastados
      R(lx, 0, lx + 1, 2, (x) => (front ? SK[x === lx ? 3 : 2] : PN[2])); R(lx + (s < 0 ? -2 : 0), 3, lx + (s < 0 ? 1 : 3), 4, (x, y) => SHOE[y === 4 ? 0 : 1]); }
    else for (const s of [-1, 1]) {
      const fw = st * s, lx = s < 0 ? -3 : 1, dx = fw > 0 ? side : 0, lift = fw < 0 ? 1 : 0;
      R(lx + dx, -5 - bob, lx + 1 + dx, -2 - lift, (x) => SK[x === lx + dx ? 3 : 2]);
      R(lx - 1 + dx, -1 - lift, lx + 2 + dx, -lift, (x, y) => SHOE[y === -lift ? 0 : x < lx + 1 + dx ? 2 : 1]);
    }
    if (sit) { R(-6, -4, 5, -1, (x, y) => (x === -1 || x === 0 ? (y > -3 ? null : PN[2]) : PN[x < -3 ? 3 : x > 2 ? 1 : 2])); if (front) for (const kx of [-6, 4]) R(kx, -1, kx + 1, -1, () => SK[3]); }   // coxas para a frente e joelhos
    else R(-4, -8 - bob, 3, -5 - bob, (x, y) => (front && x === -1 && y > -7 - bob ? PN[0] : PN[x < -2 ? 3 : x > 1 ? 1 : 2]));        // shorts
    // tronco arredondado com volume
    ellS(-0.5, ty + 4.5, 5.6, 6, null, (x, y) => (y > -8 - bob ? null : SH));
    if (L.style === 0 && !L.vip) for (const [fx, fy] of [[-3, 2], [1, 1], [-1, 5], [2, 5], [-4, 6]]) { const x = fx, y = ty + fy; if (SH.includes(b.get(x, y))) { b.pset(x, y, SH[4]); b.pset(x + 1, y, CLOTH[3]); b.pset(x, y + 1, SH[4]); } }   // flores havaianas
    else if (L.style === 2) for (const fy of [3, 6]) R(-5, ty + fy, 4, ty + fy, (x, y) => (SH.includes(b.get(x, y)) ? SH[4] : null));                 // listras
    if (L.hat === 4) for (const x of [-3, 2]) R(x, ty + 1, x, -8 - bob, () => SUN[3]);                                                           // colete
    if (front) { b.pset(-1, ty + 1, SK[3]); b.pset(0, ty + 1, SK[3]); b.pset(-1, ty + 2, SK[2]); }                                               // decote
    if (L.vip || L.style === 1) for (let i = 0; i < 6; i++) b.pset(-3 + i, ty + 1 + (i === 0 || i === 5 ? 0 : 1), [PINK, SUN, FLW[2]][i % 3][2]);   // colar de flores
    // braços: manga, braço, mão redonda
    for (const s of [-1, 1]) {
      const ax = s < 0 ? -6 : 5, sw = walk ? -st * s * side : 0;
      if (!cheer) { R(ax, ty + 1, ax + 1, ty + 3, (x) => SH[x === ax ? 3 : 1]); R(ax + (sw > 0 ? 1 : sw < 0 ? -1 : 0) * 0, ty + 4, ax + 1, ty + 6, (x) => SK[x === ax ? 3 : 2]); R(ax + sw, ty + 7, ax + 1 + sw, ty + 8, (x, y) => SK[y === ty + 7 ? 3 : 2]); }
    }
    if (L.style === 1 && !front) longHair();
    // cabeça
    const fringe = (x) => -0.2 + 0.16 * Math.abs(Math.sin((x - hx) * 0.9));
    ellS(hx, hy, 8, 7.6, null, (x, y, dx, dy) => {
      if (!front) return HR;
      if (dy < fringe(x) || (Math.abs(dx) > 0.8 && dy < 0.45)) return HR;
      return SK;
    });
    for (let i = 0; i < 4; i++) { const x = hx - 5 + i, y = hy - 5 + (i === 0 ? 1 : 0); if (HR.includes(b.get(x, y))) b.pset(x, y, HR[4]); }        // brilho no cabelo
    if (!front) for (let y = hy - 3; y <= hy + 14; y++) for (let x = hx - 9; x <= hx + 9; x++) { const c = b.get(x, y), k = HR.indexOf(c); if (k > 0 && (x - hx + 9) % 3 === 0) b.pset(x, y, HR[k - 1]); }   // mechas vistas de costas
    if (front) {
      const ex = hx + side;
      if (L.vip) { R(ex - 5, hy + 1, ex - 1, hy + 2, () => DARK[0]); R(ex + 1, hy + 1, ex + 5, hy + 2, () => DARK[0]); b.pset(ex, hy + 1, DARK[0]); b.pset(ex - 4, hy + 1, CLOTH[3]); b.pset(ex + 2, hy + 1, CLOTH[3]); }
      else for (const ox of [-4, 2]) { R(ex + ox, hy, ex + ox + 1, hy + 2, (x, y) => (y === hy + 2 ? DARK[1] : DARK[0])); b.pset(ex + ox, hy, CLOTH[3]); b.pset(ex + ox, hy - 2, HR[1]); b.pset(ex + ox + 1, hy - 2, HR[1]); }   // olho com brilho + sobrancelha
      b.pset(ex - 5, hy + 3, PINK[2]); b.pset(ex + 4, hy + 3, PINK[2]);
      if (cheer) R(ex - 1, hy + 4, ex, hy + 5, (x, y) => (y === hy + 5 ? RED[2] : DARK[0]));
      else { b.pset(ex - 2, hy + 4, RED[0]); b.pset(ex - 1, hy + 5, RED[1]); b.pset(ex, hy + 5, RED[1]); b.pset(ex + 1, hy + 4, RED[0]); }
    }
    if (L.style === 2) ellS(hx - side, hy - 8, 3.4, 2.8, HR);                                                                       // coque
    if (L.hat === 1 || L.hat === 4) {                                                                                               // boné / capacete
      const C = L.hat === 4 ? SUN : rampHSL([L.shirt[0] + 150, 70, 52]);
      ellS(hx, hy - 1, 8.4, 7.6, null, (x, y, dx, dy) => (dy < -0.12 ? C : null));
      if (L.hat === 4) { R(hx - 9, hy - 2, hx + 8, hy - 2, () => C[1]); R(hx, hy - 8, hx, hy - 3, () => C[4]); }
      else if (front) R(hx + (side > 0 ? 0 : -9), hy - 2, hx + (side > 0 ? 8 : -1), hy - 1, (x, y) => C[y === hy - 2 ? 2 : 0]);
    } else if (L.hat >= 2) {                                                                                                        // chapéu de sol / palha
      const C = L.hat === 3 || L.vip ? STRAW : rampHSL([L.shirt[0] + 180, 70, 66]);
      ellS(hx, hy - 4, 12, 3, C); ellS(hx, hy - 8, 5.5, 4.5, null, (x, y, dx, dy) => (y <= hy - 5 ? C : null));
      R(hx - 5, hy - 9, hx + 5, hy - 8, (x, y) => (b.get(x, y) >>> 24 && C.includes(b.get(x, y)) ? RED[y === hy - 9 ? 3 : 2] : null));   // fita na base da copa, acima da aba
    }
    if (cheer) for (const s of [-1, 1]) {                         // braços erguidos em V, por fora da cabeça (desenhados por último)
      const up = fr % 2, ax = s < 0 ? -6 : 5, sh = [ax + (s > 0 ? 1 : 0), ty + 2], hd = [hx + s * 11, hy - 7 - up];
      for (let i = 0; i <= 12; i++) { const t = i / 12, x = Math.round(sh[0] + (hd[0] - sh[0]) * t), y = Math.round(sh[1] + (hd[1] - sh[1]) * t), C2 = t < 0.25 ? SH : SK; b.rect(x, y, x + 1, y + 1, C2[3]); b.pset(x + s, y + 1, C2[2]); }
      R(hd[0] - 1, hd[1] - 2, hd[0] + 1, hd[1], (x, y) => SK[y === hd[1] - 2 ? 4 : 3]);
    }
    const o = inkline(b);
    for (let y = -2; y <= 1; y++) for (let x = -8; x <= 8; x++) if ((x / 8) ** 2 + ((y + 0.3) / 2.4) ** 2 < 1) { const i = (y - o.oy) * o.w + x - o.ox; if (!(o.px[i] >>> 24)) o.px[i] = (70 << 24) | (5 << 16) | (15 << 8) | 25; }
    const cv = typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (cv) { cv.width = o.w; cv.height = o.h; P.blit(o, cv.getContext("2d")); }
    return personCache[key] = { cv, buf: o, x: o.ox, y: o.oy, w: o.w, h: o.h, px: true };
  }
  // ---------- lote 8: ícones da interface, 20x20 desenhados à mão (contorno sai da própria paleta) ----------
  const ORG = ramp(5, 26, 0.9, [0.34, 0.72], 22), BLU = ramp(5, 208, 0.7, [0.26, 0.72], 22), GRN = ramp(5, 130, 0.55, [0.22, 0.6], 22), PUR = ramp(4, 280, 0.5, [0.3, 0.65], 18);
  const SKY = ramp(4, 196, 0.6, [0.6, 0.9], 12), SLV = ramp(5, 215, 0.08, [0.4, 0.92], 12), WHT = ramp(3, 40, 0.15, [0.8, 0.98], 8), INK = DARK;
  const icoCache = {};
  function ico(b) {
    const lumAt = (x, y, x0, y0, w, h) => 0.85 - 0.6 * (((x - x0) / Math.max(1, w)) * 0.55 + ((y - y0) / Math.max(1, h)) * 0.45);
    const pick = (R, v) => R[Math.max(0, Math.min(R.length - 1, Math.round(v * (R.length - 1))))];
    return {
      ball: (cx, cy, rx, R, ry = rx, rot = 0, gloss = 0.4) => P.solid(b, [P.ell(cx, cy, rx, ry, rot)], R, { gloss }),
      cap: (ax, ay, bx, by, ra, rb, R) => P.solid(b, [P.cap(ax, ay, bx, by, ra, rb)], R, { gloss: 0.2 }),
      poly: (pts, R, flat) => { let x0 = 99, y0 = 99, x1 = -99, y1 = -99; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } fill(b, pts, (x, y) => flat != null ? R[flat] : pick(R, lumAt(x, y, x0, y0, x1 - x0, y1 - y0))); },
      rect: (x0, y0, x1, y1, R, flat) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) b.pset(x, y, flat != null ? R[flat] : pick(R, lumAt(x, y, x0, y0, x1 - x0, y1 - y0))); },
      ring: (cx, cy, ro, ri, fn) => { for (let y = Math.floor(cy - ro); y <= cy + ro; y++) for (let x = Math.floor(cx - ro); x <= cx + ro; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= ro && d >= ri) { const c = fn(Math.atan2(y + 0.5 - cy, x + 0.5 - cx), x, y); if (c != null) b.pset(x, y, c); } } },
      disc: (cx, cy, r, R) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx * dx + dy * dy <= r * r) b.pset(x, y, typeof R === "number" ? R : pick(R, lumAt(x, y, cx - r, cy - r, 2 * r, 2 * r))); } },
      ln: (x0, y0, x1, y1, c, w = 1) => { if (w <= 1) b.line(x0, y0, x1, y1, c); else thick(b, t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], w, c, 40); },
      px: (x, y, c) => b.pset(x, y, c), get: (x, y) => b.get(x, y),
      star: (cx, cy, ro, ri, R) => { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } fill(b, pts, (x, y) => pick(R, lumAt(x, y, cx - ro, cy - ro, 2 * ro, 2 * ro) + (x + 0.5 < cx ? 0.12 : -0.05))); },
    };
  }
  const ICO = {
    coco: d => { d.ball(10, 11, 7.5, NU); for (const [x, y] of [[7, 8], [12, 8], [10, 12]]) { d.px(x, y, INK[0]); d.px(x + 1, y, INK[0]); } },
    manga: d => { d.ball(10, 12, 6.5, ORG, 7.5, -0.5); d.ln(12, 5, 13, 3, WOOD[1]); d.poly([[13, 4], [18, 2], [16, 6]], LEAF); },
    hibisco: d => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; d.ball(10 + Math.cos(a) * 4.5, 10 + Math.sin(a) * 4.5, 4, RED2, 3, a, 0.2); } d.disc(10, 10, 2, SUN); d.ln(10, 10, 14, 5, SUN[3]); d.px(14, 4, SUN[3]); },
    drink: d => { d.poly([[4, 5], [16, 5], [13, 18], [7, 18]], SKY); d.poly([[5, 9], [15, 9], [13, 17], [7, 17]], ORG); d.ln(11, 1, 9, 12, RED[3]); d.ln(12, 1, 10, 12, RED[2]); d.disc(15, 5, 3, SUN); d.px(15, 5, CLOTH[3]); },
    snack: d => { for (let i = 0; i < 5; i++) d.poly([[10, 7], [6 + i * 2, 0], [9 + i * 0.5, 6]], GRN); d.ball(10, 12.5, 5.5, GOLD, 6.5, 0, 0.3); for (let y = 6; y < 20; y++) for (let x = 3; x < 18; x++) if (GOLD.includes(d.get(x, y)) && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0)) d.px(x, y, GOLD[1]); },
    shade: d => { d.ln(10, 9, 10, 19, WOOD[1]); d.ln(11, 9, 11, 19, WOOD[3]); for (let i = 0; i < 6; i++) { const a0 = Math.PI + i * Math.PI / 6, a1 = a0 + Math.PI / 6; d.poly([[10, 1.5], [10 + Math.cos(a0) * 9.5, 10 + Math.sin(a0) * 1.5 + 1.5], [10 + Math.cos(a1) * 9.5, 10 + Math.sin(a1) * 1.5 + 1.5]], i % 2 ? CLOTH : RED); } },
    swim: d => d.ring(10, 10, 8.5, 4.2, (a, x, y) => { const k = Math.floor((a + Math.PI) / (Math.PI / 4)) % 2, R = k ? CLOTH : RED, l = (x - 10) + (y - 10); return R[l < -3 ? R.length - 1 : l > 4 ? 0 : 1]; }),
    rest: d => { d.disc(9, 10, 8, SUN); for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) if (Math.hypot(x + 0.5 - 13, y + 0.5 - 7) < 7) d.px(x, y, 0); d.px(15, 14, CLOTH[3]); d.px(17, 3, CLOTH[3]); },
    flowers: d => { for (let i = 0; i < 6; i++) { const a = i * 1.0472; d.ball(10 + Math.cos(a) * 5, 10 + Math.sin(a) * 5, 3.6, PINK, 2.8, a, 0.2); } d.disc(10, 10, 2.6, SUN); },
    tourist: d => { d.cap(10, 16, 10, 20, 7, 7, BLU); d.ball(10, 9, 5.5, rampHSL([28, 55, 72])); d.ring(10, 8.5, 6, 0, (a, x, y) => (y < 7 ? rampHSL([20, 50, 22])[x < 9 ? 3 : 1] : null)); d.px(8, 9, INK[0]); d.px(12, 9, INK[0]); d.px(9, 12, RED[1]); d.px(11, 12, RED[1]); d.px(10, 12, RED[1]); },
    smile: d => { d.ball(10, 10, 8.5, SUN); d.rect(7, 6, 7, 8, INK, 0); d.rect(12, 6, 12, 8, INK, 0); for (const [x, y] of [[5, 11], [6, 12], [7, 13], [8, 14], [9, 14], [10, 14], [11, 14], [12, 13], [13, 12], [14, 11]]) d.px(x, y, INK[0]); },
    angry: d => { d.ball(10, 10, 8.5, RED); d.rect(7, 8, 7, 9, INK, 0); d.rect(12, 8, 12, 9, INK, 0); d.ln(5, 5, 8, 7, INK[0]); d.ln(15, 5, 12, 7, INK[0]); d.ln(7, 14, 13, 14, INK[0]); d.px(6, 15, INK[0]); d.px(14, 15, INK[0]); },
    shop: d => { d.rect(3, 9, 16, 18, WOOD); d.rect(8, 12, 11, 18, WOOD, 0); d.rect(13, 11, 15, 14, SKY); for (let i = 0; i < 6; i++) d.poly([[1 + i * 3, 3], [4 + i * 3, 3], [4 + i * 3, 8], [1 + i * 3, 8]], i % 2 ? CLOTH : RED); for (let i = 0; i < 6; i++) d.ln(1 + i * 3, 9, 3 + i * 3, 9, (i % 2 ? CLOTH : RED)[1]); },
    bag: d => { d.ring(10, 5, 4, 2.5, () => GRN[1]); d.cap(10, 9, 10, 15, 6.5, 7, GRN); d.rect(6, 12, 13, 16, GRN, 1); d.ln(6, 12, 13, 12, GRN[3]); d.px(10, 14, SUN[3]); },
    scroll: d => { d.rect(4, 3, 15, 16, CREAM); for (let i = 0; i < 4; i++) d.ln(6, 6 + i * 2.5, 13, 6 + i * 2.5, CREAM[1]); d.cap(3, 3, 16, 3, 1.6, 1.6, CREAM); d.cap(3, 17, 16, 17, 1.6, 1.6, CREAM); },
    map: d => { d.poly([[1, 4], [7, 2], [13, 4], [19, 2], [19, 16], [13, 18], [7, 16], [1, 18]], CREAM); d.ln(7, 2, 7, 16, CREAM[1]); d.ln(13, 4, 13, 18, CREAM[1]); for (const [x, y] of [[3, 14], [5, 12], [7, 11], [9, 10], [11, 8]]) d.px(x, y, RED[2]); d.ln(13, 6, 16, 9, RED[3]); d.ln(16, 6, 13, 9, RED[3]); },
    gift: d => { d.rect(3, 9, 16, 18, RED); d.rect(2, 6, 17, 9, RED2); d.rect(9, 6, 11, 18, GOLD); d.ball(7, 4, 3, GOLD, 2, 0.3); d.ball(13, 4, 3, GOLD, 2, -0.3); },
    chest: d => { d.rect(2, 10, 17, 17, WOOD); d.cap(2, 9, 17, 9, 4, 4, WOOD); d.rect(2, 9, 17, 10, GOLD, 2); d.rect(4, 5, 5, 17, GOLD, 3); d.rect(14, 5, 15, 17, GOLD, 2); d.rect(8, 9, 11, 13, GOLD); d.px(9, 11, INK[0]); },
    star: d => d.star(10, 10.5, 9.5, 4.2, GOLD),
    shell: d => { d.ball(10, 10, 8.5, SLV, 8.5, 0, 0.7); d.ring(10, 10, 6.5, 5.5, (a, x, y) => SLV[x + y < 20 ? 1 : 4]); },
    gold: d => { d.ball(10, 10, 8.5, GOLD, 8.5, 0, 0.7); d.ring(10, 10, 6.5, 5.5, (a, x, y) => GOLD[x + y < 20 ? 1 : 4]); d.rect(9, 6, 10, 13, GOLD, 4); },
    eat: d => { d.ball(10, 16, 9, WHT, 2.5, 0, 0.2); d.ring(10, 14, 7.5, 0, (a, x, y) => (y < 14 ? SLV[x + y < 18 ? 4 : x + y < 23 ? 3 : 2] : null)); d.rect(9, 4, 11, 6, SLV, 3); d.px(7, 10, CLOTH[3]); d.px(6, 11, CLOTH[3]); },
    relax: d => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.45; d.ball(10 + Math.cos(a) * 6, 16 + Math.sin(a) * 9, 2.8, GRN, 6.5, a + Math.PI / 2, 0.2); } d.ln(10, 16, 10, 19, WOOD[1]); },
    show: d => { d.ln(12, 11, 16, 18, SLV[1], 2); d.ball(9, 7, 5.5, SLV, 6, 0, 0.5); for (let y = 3; y < 12; y++) for (let x = 4; x < 14; x++) if ((x + y) % 3 === 0 && SLV.includes(d.get(x, y))) d.px(x, y, SLV[1]); d.rect(11, 11, 13, 13, RED, 2); d.px(2, 3, SUN[3]); d.px(17, 5, SUN[3]); d.px(16, 1, PINK[3]); },
    sweet: d => { d.poly([[5, 9], [15, 9], [10, 19]], GOLD); for (let y = 10; y < 19; y++) for (let x = 5; x < 16; x++) if (GOLD.includes(d.get(x, y)) && ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0)) d.px(x, y, GOLD[1]); d.ball(10, 7, 5.5, PINK, 5, -0.4, 0.3); d.ball(12, 3.5, 1.8, RED2); },
    sport: d => { d.ball(10, 10, 8.5, WHT); d.ring(10, 10, 8.5, 0, (a, x, y) => (Math.abs(Math.sin(a * 1.5)) < 0.18 ? SUN[2] : null)); d.ln(3, 7, 17, 13, BLU[2]); d.ln(10, 2, 8, 18, SUN[2]); },
    fun: d => { d.ln(3, 3, 9, 3, RED[2], 3); for (let i = 0; i < 12; i++) { const t = i / 11; d.ln(9 + t * 8 * Math.sin(t * 3), 3 + t * 13, 9 + (t + 0.09) * 8 * Math.sin((t + 0.09) * 3), 3 + (t + 0.09) * 13, RED[2], 3); } d.ball(5, 17, 3.2, SKY); d.ball(15, 17, 2.4, SKY); d.px(16, 13, CLOTH[3]); },
    party: d => { for (const [x, y, R] of [[7, 7, PINK], [13, 6, SUN], [10, 10, SKY]]) { d.ball(x, y, 4.2, R, 4.5, 0, 0.3); d.ln(x, y + 4, 10, 19, INK[1]); } d.px(3, 15, RED[3]); d.px(17, 14, GRN[3]); d.px(16, 17, SUN[3]); },
    luck: d => { d.ring(10, 10, 9, 0, (a) => (Math.floor((a + Math.PI) / (Math.PI / 6)) % 2 ? RED2[2] : INK[0])); d.ring(10, 10, 9, 7.5, () => GOLD[3]); d.disc(10, 10, 2.5, GOLD); d.px(14, 5, CLOTH[3]); },
    view: d => { d.ln(3, 15, 15, 5, SLV[2], 4); d.ln(3, 14, 15, 4, SLV[3]); d.disc(16, 4.5, 2.4, SKY); d.ln(9, 11, 6, 19, WOOD[1]); d.ln(9, 11, 12, 19, WOOD[1]); d.px(4, 3, SUN[3]); d.px(8, 1, SUN[3]); },
    trophy: d => { d.ring(4, 7, 3.5, 2, () => GOLD[1]); d.ring(16, 7, 3.5, 2, () => GOLD[1]); d.poly([[4, 2], [16, 2], [14, 11], [6, 11]], GOLD); d.rect(9, 11, 11, 14, GOLD, 1); d.rect(5, 15, 15, 18, WOOD); d.rect(8, 4, 9, 8, GOLD, 4); },
    book: d => { d.rect(3, 2, 17, 18, BLU); d.rect(5, 4, 15, 16, CREAM); d.ln(10, 4, 10, 16, CREAM[0]); for (let i = 0; i < 3; i++) { d.ln(6, 7 + i * 3, 9, 7 + i * 3, CREAM[1]); d.ln(11, 7 + i * 3, 14, 7 + i * 3, CREAM[1]); } },
    flask: d => { d.poly([[7, 1], [13, 1], [13, 7], [18, 18], [2, 18], [7, 7]], SKY); d.poly([[4.5, 12], [15.5, 12], [18, 18], [2, 18]], GRN); d.px(8, 15, CLOTH[3]); d.px(12, 14, GRN[4]); d.rect(6, 0, 14, 1, SLV, 2); },
    crown: d => { d.poly([[2, 16], [2, 5], [6, 10], [10, 3], [14, 10], [18, 5], [18, 16]], GOLD); d.rect(2, 15, 18, 18, GOLD, 1); for (const [x, c] of [[5, RED2], [10, BLU], [15, GRN]]) d.disc(x + 0.5, 16.5, 1.4, c); for (const x of [2, 10, 18]) d.px(x, x === 10 ? 2 : 4, CLOTH[3]); },
    heart: d => { d.ball(6, 7, 4.8, RED2); d.ball(14, 7, 4.8, RED2); d.poly([[1.6, 8.5], [18.4, 8.5], [10, 18]], RED2); d.px(5, 5, CLOTH[3]); d.px(4, 6, CLOTH[2]); },
    lock: d => { d.ring(10, 8, 5.5, 3.5, (a, x, y) => (y < 9 ? SLV[x < 10 ? 3 : 2] : null)); d.rect(4, 8, 15, 18, GOLD); d.rect(9, 11, 10, 15, INK, 0); },
    up: d => { d.ball(10, 10, 9, GRN); d.poly([[10, 3], [16, 10], [12.5, 10], [12.5, 16], [7.5, 16], [7.5, 10], [4, 10]], WHT); },
    hammer: d => { d.ln(4, 17, 12, 8, WOOD[1], 3); d.ln(4, 16, 11, 8, WOOD[3]); d.rect(9, 2, 18, 7, SLV); d.rect(9, 2, 18, 3, SLV, 4); },
    camera: d => { d.rect(7, 2, 13, 5, SLV); d.rect(1, 5, 18, 17, SLV); d.rect(1, 5, 18, 8, RED); d.disc(10, 12, 5, rampHSL([215, 28, 26], 4)); d.disc(10, 12, 3.5, BLU); d.px(8, 10, CLOTH[3]); d.px(16, 7, SUN[3]); },
    soundon: d => { d.poly([[1, 7], [6, 7], [11, 2], [11, 18], [6, 13], [1, 13]], GOLD); d.ring(11, 10, 5, 3.6, (a) => (Math.abs(a) < 0.9 ? TEAL[3] : null)); d.ring(11, 10, 8.5, 7.1, (a) => (Math.abs(a) < 0.9 ? TEAL[2] : null)); },
    soundoff: d => { d.poly([[1, 7], [6, 7], [11, 2], [11, 18], [6, 13], [1, 13]], SLV); d.ln(13, 7, 18, 13, RED[2], 2.2); d.ln(18, 7, 13, 13, RED[2], 2.2); },
    zoomin: d => { d.ln(13, 13, 18, 18, WOOD[1], 3.5); d.ring(8, 8, 7, 5, (a, x, y) => WOOD[x + y < 16 ? 4 : 2]); d.disc(8, 8, 5, SKY); d.px(6, 5, CLOTH[3]); d.rect(5, 7, 11, 8, RED, 2); d.rect(7, 5, 8, 11, RED, 2); },
    zoomout: d => { d.ln(13, 13, 18, 18, WOOD[1], 3.5); d.ring(8, 8, 7, 5, (a, x, y) => WOOD[x + y < 16 ? 4 : 2]); d.disc(8, 8, 5, SKY); d.px(6, 5, CLOTH[3]); d.rect(5, 7, 11, 8, RED, 2); },
    rotate: d => { d.ring(10, 10.5, 7.5, 4.5, (a, x, y) => (a > -0.5 && a < 1.6 ? null : TEAL[x + y < 20 ? 3 : 1])); d.poly([[13, 11], [19, 11], [16, 16]], TEAL); },
    compass: d => { d.disc(10, 10, 9.5, GOLD); d.disc(10, 10, 7.5, WHT); d.poly([[10, 3], [12.5, 10], [7.5, 10]], RED); d.poly([[10, 17], [12.5, 10], [7.5, 10]], SLV); d.px(10, 10, GOLD[3]); },
    gear: d => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d.ball(10 + Math.cos(a) * 7.5, 10 + Math.sin(a) * 7.5, 2.2, SLV, 2.2, 0, 0.2); } d.ball(10, 10, 7, SLV, 7, 0, 0.3); d.disc(10, 10, 2.8, 0); },
    lvl: d => { d.disc(10, 10, 9.8, GOLD); d.ball(10, 10, 7.5, BLU, 7.5, 0, 0.8); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d.px(10 + Math.round(Math.cos(a) * 9), 10 + Math.round(Math.sin(a) * 9), GOLD[4]); } },
    sparkle: d => { d.star(10, 10.5, 9.5, 3.6, TEAL); d.star(10, 10.5, 4.5, 1.8, WHT); },
    swap: d => { d.rect(2, 5, 13, 7, TEAL); d.poly([[13, 2], [18, 6], [13, 10]], TEAL); d.rect(6, 12, 17, 14, ORG); d.poly([[6, 9], [1, 13], [6, 17]], ORG); },
    coin: d => d.ball(10, 10, 8.5, GOLD, 8.5, 0, 0.6),
    bulb: d => { d.ball(10, 8, 6.8, SUN, 6.8, 0, 0.6); d.poly([[6, 12], [14, 12], [13, 15], [7, 15]], SUN); d.rect(7, 15, 12, 16, SLV); d.rect(8, 17, 11, 18, SLV, 1); d.px(7, 5, CLOTH[3]); d.px(8, 4, CLOTH[3]); },
    sun: d => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d.ln(10 + Math.cos(a) * 7, 10 + Math.sin(a) * 7, 10 + Math.cos(a) * 9.5, 10 + Math.sin(a) * 9.5, ORG[3], 2); } d.ball(10, 10, 5.8, SUN, 5.8, 0, 0.5); },
    moon: d => { d.ball(9, 10, 8, GOLD, 8, 0, 0.4); for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) if (Math.hypot(x + 0.5 - 14, y + 0.5 - 7) < 7) d.px(x, y, 0); d.px(17, 14, CLOTH[3]); d.px(16, 3, CLOTH[3]); },
    dusk: d => { d.ring(10, 14, 7.5, 0, (a, x, y) => (y < 14 ? ORG[y < 9 ? 4 : y < 12 ? 3 : 2] : null)); d.rect(1, 14, 18, 15, BLU, 3); d.rect(4, 17, 15, 17, BLU, 2); d.rect(7, 19, 12, 19, BLU, 1); },
    boat: d => { d.poly([[1, 11], [19, 11], [15, 17], [5, 17]], BLU); d.rect(6, 5, 13, 10, WHT); d.rect(7, 6, 8, 8, SKY); d.rect(10, 6, 11, 8, SKY); d.ln(15, 1, 15, 10, WOOD[1]); d.poly([[15, 1], [19, 3], [15, 5]], RED); d.ln(2, 18, 18, 18, SKY[2]); },
    bridge: d => { d.rect(0, 10, 19, 13, WOOD); for (let x = 1; x < 20; x += 3) d.ln(x, 10, x, 13, WOOD[0]); d.ln(0, 5, 19, 5, WOOD[2]); for (const x of [1, 9, 17]) d.rect(x, 5, x + 1, 10, WOOD, 1); d.ln(0, 16, 19, 16, BLU[3]); d.ln(2, 18, 17, 18, BLU[2]); },
    cable: d => { d.ln(0, 3, 19, 7, DARK[0]); d.ln(1, 2, 1, 19, SLV[1]); d.ln(18, 6, 18, 19, SLV[1]); d.ln(10, 5, 10, 8, SLV[1]); d.rect(5, 8, 15, 16, RED); d.rect(7, 10, 13, 12, SKY); },
    helic: d => { d.ln(1, 3, 19, 3, SLV[1]); d.ln(10, 3, 10, 6, SLV[1]); d.ball(9, 11, 6.5, RED, 5, 0, 0.5); d.ln(14, 10, 19, 8, RED[2], 2); d.disc(6.5, 10, 2.5, SKY); d.ln(4, 17, 15, 17, SLV[1]); d.ln(6, 15, 6, 17, SLV[1]); d.ln(12, 15, 12, 17, SLV[1]); },
    leaf: d => { d.ball(10, 10, 9, GRN, 4.5, -0.8, 0.3); d.ln(4, 16, 16, 4, GRN[1]); d.ln(2, 18, 5, 15, WOOD[2]); },
    mapicon: d => d.disc(10, 10, 2, WHT),
  };
  function icon(name) {
    if (icoCache[name]) return icoCache[name]; if (!ICO[name]) return null;
    const b = new P.Buf(20, 20); ICO[name](ico(b));
    for (let i = 0; i < b.px.length; i++) if (b.px[i] === 0) b.px[i] = 0;
    const o = inkline(b), cv = typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (cv) { cv.width = o.w; cv.height = o.h; P.blit(o, cv.getContext("2d")); }
    return icoCache[name] = cv || o;
  }
  // ---------- efeitos em pixel art: partículas, água, gaivotas, rio/ponte, baú, andaime, balsa, helicóptero de ligação ----------
  const fxCache = {}, HUL2 = ramp(4, 210, 0.1, [0.62, 0.95], 10);
  const toCanvas = (o) => { const cv = typeof document !== "undefined" ? document.createElement("canvas") : null; if (cv) { cv.width = o.w; cv.height = o.h; P.blit(o, cv.getContext("2d")); } return cv || o; };
  const memo = (key, f) => fxCache[key] || (fxCache[key] = f());
  const sprOut = (b, ink = true) => { const o = ink ? inkline(b) : b; return { cv: toCanvas(o), buf: o, x: o.ox, y: o.oy, w: o.w, h: o.h }; };
  const FX = {
    spark: (r, gold) => memo("sp" + r + gold, () => {                 // brilho de 4 pontas
      r = Math.max(1, Math.round(r)); const b = new P.Buf(2 * r + 1, 2 * r + 1); b.ox = -r; b.oy = -r; const C = gold ? SUN : SKY;
      for (let k = -r; k <= r; k++) { const a = Math.abs(k), c = a === 0 ? CLOTH[3] : a < r * 0.5 ? (gold ? SUN[3] : CLOTH[3]) : C[gold ? 2 : 1]; b.pset(k, 0, c); b.pset(0, k, c); }
      if (r >= 3) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.pset(dx, dy, gold ? SUN[2] : SKY[2]);
      return sprOut(b, false);
    }),
    star: (r, hue) => memo("st" + r + hue, () => {                     // estrela de 5 pontas colorida
      r = Math.max(2, Math.round(r)); const R = ramp(4, hue, 0.95, [0.45, 0.82], 14), b = new P.Buf(2 * r + 3, 2 * r + 3); b.ox = -r - 1; b.oy = -r - 1;
      const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      fill(b, pts, (x, y) => R[x + y < -1 ? 3 : x + y < 2 ? 2 : 1]); return sprOut(b);
    }),
    dust: (r) => memo("du" + r, () => {                                // nuvem de poeira com borda pontilhada
      r = Math.max(2, Math.round(r)); const b = new P.Buf(2 * r + 2, 2 * r + 2); b.ox = -r - 1; b.oy = -r - 1;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = Math.hypot(x + 0.5, y + 0.5) / r; if (q > 1 || (q > 0.7 && P.bt(x, y) < (q - 0.7) / 0.3)) continue; b.pset(x, y, SANDW[x + y < -r * 0.4 ? 5 : x + y < r * 0.5 ? 4 : 3]); }
      return sprOut(b, false);
    }),
    gull: (f) => memo("gu" + f, () => {                                // gaivota: 4 quadros de asa
      const b = new P.Buf(21, 11), wy = [-4, -1, 2, -1][f % 4]; b.ox = -10; b.oy = -6;
      for (const s of [-1, 1]) { for (let k = 1; k <= 9; k++) { const t = k / 9, y = Math.round(wy * Math.sin(t * Math.PI * 0.9) * (k < 5 ? t * 2 : 1) * (t < 0.5 ? 2 * t : 1)); b.pset(s * k, y, k > 7 ? DARK[1] : WHT[2]); if (k < 6) b.pset(s * k, y + 1, SLV[2]); } }
      b.rect(-1, -1, 2, 2, WHT[2]); b.pset(2, 0, SUN[2]); return sprOut(b);
    }),
    crest: (n) => memo("cr" + n, () => {                               // crista de onda
      const w = 10 + n * 4, b = new P.Buf(w + 2, 4); b.ox = 0; b.oy = -2;
      for (let x = 0; x <= w; x++) { const y = Math.round(-Math.sin((x / w) * Math.PI) * 1.6); b.pset(x, y, x > 1 && x < w - 1 ? CLOTH[3] : SKY[2]); if (x > 2 && x < w - 2) b.pset(x, y + 1, SKY[1]); }
      return sprOut(b, false);
    }),
    caustic: () => memo("ca", () => {                                  // rede de cáusticas que emenda (voronoi com período)
      const S = 128, Pn = 8, cell = S / Pn, b = new P.Buf(S, S), pts = [];
      for (let j = 0; j < Pn; j++) for (let i = 0; i < Pn; i++) pts.push([(i + 0.15 + 0.7 * P.hash(i, j, 3)) * cell, (j + 0.15 + 0.7 * P.hash(i, j, 4)) * cell]);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        let f1 = 1e9, f2 = 1e9; const ci = Math.floor(x / cell), cj = Math.floor(y / cell);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = (ci + di + Pn) % Pn, jj = (cj + dj + Pn) % Pn, p = pts[jj * Pn + ii], px = p[0] + (ci + di - ii) * cell, py = p[1] + (cj + dj - jj) * cell, d = Math.hypot(x + 0.5 - px, y + 0.5 - py); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
        if (f2 - f1 < 1.3) b.pset(x, y, CLOTH[3]);
      }
      return toCanvas(b);
    }),
    river: (f) => memo("rv" + f, () => {                               // tile de rio (68x38) com riscos de corrente
      const b = new P.Buf(68, 38); b.ox = -34; b.oy = -2;
      for (let y = 0; y < 32; y++) for (let x = -32; x < 32; x++) if (inDia(x, y)) { const h = P.hash(x, y, 31); b.pset(x, y, WATER[h < 0.04 ? 3 : h > 0.97 ? 1 : 2]); }   // cor única: emenda sem serrote
      for (let k = 0; k < 4; k++) { const ph = (f / 8 + P.hash(k, 1, 9)) % 1, u = 0.15 + 0.7 * P.hash(k, 2, 9), p = iso(u, ph), al = Math.sin(Math.PI * ph); if (al < 0.3) continue; for (let i = 0; i < 6; i++) { const x = Math.round(p[0] - i), y = Math.round(p[1] + i / 2); if (inDia(x, y)) b.pset(x, y, al > 0.7 ? CLOTH[3] : WATER[4]); } }
      return toCanvas(b);
    }),
    bridge: (part) => memo("br" + part, () => {                        // peças da ponte: deck, lados e corrimãos
      const b = new P.Buf(68, 52); b.ox = -34; b.oy = -16;
      if (part === "deck") { for (let i = 0; i < 6; i++) fill(b, [iso(i / 6, 0), iso((i + 1) / 6, 0), iso((i + 1) / 6, 1), iso(i / 6, 1)], (x, y) => WOOD[i % 2 ? 4 : 3]); for (let i = 1; i < 6; i++) { const a = iso(i / 6, 0), c = iso(i / 6, 1); b.line(a[0], a[1], c[0], c[1], WOOD[2]); } }
      if (part === "L") fill(b, [iso(0, 1), iso(1, 1), iso(1, 1, -5), iso(0, 1, -5)], () => WOOD[1]);
      if (part === "R") fill(b, [iso(1, 1), iso(1, 0), iso(1, 0, -5), iso(1, 1, -5)], () => WOOD[0]);
      if (part === "top" || part === "bot") { const v = part === "top" ? 0 : 1, a = iso(0, v), c = iso(1, v); for (const p of [a, c]) { b.line(p[0], p[1], p[0], p[1] - 12, WOOD[1]); b.line(p[0] + 1, p[1], p[0] + 1, p[1] - 12, WOOD[2]); b.rect(p[0] - 1, p[1] - 14, p[0] + 2, p[1] - 12, WOOD[4]); } b.line(a[0], a[1] - 12, c[0], c[1] - 12, WOOD[3]); b.line(a[0], a[1] - 11, c[0], c[1] - 11, WOOD[1]); b.line(a[0], a[1] - 6, c[0], c[1] - 6, WOOD[2]); }
      return toCanvas(part === "deck" || part === "L" || part === "R" ? b : inkline(b));
    }),
    chest: () => memo("chest", () => {                                 // baú do mapa
      const b = new P.Buf(30, 28); b.ox = -15; b.oy = -15; const d = ico(b);
      d.rect(-13, -2, 12, 10, WOOD); d.cap(-12.5, -3, 12.5, -3, 8, 8, WOOD); for (let y = -15; y < -1; y++) for (let x = -15; x < 15; x++) if (y > -3 && WOOD.includes(b.get(x, y)) && y < -1) b.pset(x, y, WOOD[1]);
      d.rect(-13, -3, 12, -1, GOLD, 2); d.rect(-10, -12, -8, 10, GOLD, 3); d.rect(7, -12, 9, 10, GOLD, 2); d.rect(-3, -4, 2, 3, GOLD); b.pset(-1, 0, DARK[0]); b.pset(-1, 1, DARK[0]); b.pset(-11, -9, CLOTH[3]); b.pset(-10, -10, CLOTH[3]);
      return sprOut(b);
    }),
    pennant: (f) => memo("pn" + f, () => {                             // galhardete dourado
      const b = new P.Buf(16, 20); b.ox = -2; b.oy = -18; b.line(0, 0, 0, -16, WOOD[0]);
      for (let k = 0; k < 11; k++) { const w = Math.round(Math.sin((f / 8 - k / 10) * Math.PI * 2) * 1.2), hgt = Math.round(8 - k * 0.5); for (let j = 0; j < hgt; j++) b.pset(1 + k, -16 + j + w + Math.round(k * 0.25), GOLD[j < 2 ? 4 : k < 5 ? 3 : 2]); }
      return sprOut(b);
    }),
    scaffold: (t, w, h, H, fr = 0) => memo("sc" + t + w + h + H + "f" + fr, () => {   // obra: tubos, plataformas, tela, guincho, materiais
      SC = GROW[t] || 1; TT = fr / 8;
      const b = new P.Buf(Math.ceil((w + h) * 32 * SC + 70), Math.ceil(((w + h) * 16 + H) * SC + 70)); b.ox = Math.round(-h * 32 * SC - 35); b.oy = Math.round(-H * SC - 44);
      const lv = [H * 0.34, H * 0.67, H], o = 0.12, X0 = -o, Y0 = -o, X1 = w + o, Y1 = h + o;
      const pipe = (u, v, z1 = H + 4) => { const p = iso(u, v), q = iso(u, v, z1); b.line(p[0], p[1], q[0], q[1], SLV[3]); b.line(p[0] + 1, p[1], q[0] + 1, q[1], SLV[1]); b.rect(p[0] - 1, p[1] - 1, p[0] + 2, p[1] + 1, SLV[0]); };
      const bar = (u0, v0, u1, v1, z, c = SLV[2]) => { const a = iso(u0, v0, z), e = iso(u1, v1, z); b.line(a[0], a[1], e[0], e[1], c); };
      // fundo: postes e travessas de trás, tela de proteção nas faces de trás
      pipe(X0, Y0); pipe(X1, Y0); pipe(X0, Y1 * 0.5); pipe(X1 * 0.5, Y0);
      for (const z of lv) { bar(X0, Y0, X1, Y0, z); bar(X0, Y0, X0, Y1, z); }
      for (const [a, c] of [[[X0, Y0], [X1, Y0]], [[X0, Y0], [X0, Y1]]]) fill(b, [iso(a[0], a[1], lv[0]), iso(c[0], c[1], lv[0]), iso(c[0], c[1], H), iso(a[0], a[1], H)], (x, y) => ((x + y) % 3 === 0 ? GRN[1] : (x - y) % 3 === 0 ? GRN[2] : null));
      // plataformas de tábua nas duas faces da frente (com espessura e rodapé)
      const deck = (z) => {
        for (const [u0, v0, u1, v1] of [[X0, Y1 - 0.22, X1, Y1], [X1 - 0.22, Y0, X1, Y1 - 0.22]]) {
          box(b, u0, v0, u1 - u0, v1 - v0, z - 1.6, z, crateR);
          const n = Math.round((u1 - u0 + v1 - v0) * 6); for (let i = 1; i < n; i++) { const f = i / n, a = u1 - u0 > v1 - v0 ? iso(u0 + (u1 - u0) * f, v0, z) : iso(u0, v0 + (v1 - v0) * f, z), c = u1 - u0 > v1 - v0 ? iso(u0 + (u1 - u0) * f, v1, z) : iso(u1, v0 + (v1 - v0) * f, z); b.line(a[0], a[1], c[0], c[1], crateR[1]); }
        }
      };
      // materiais no chão: paleta de tijolos, monte de areia, sacos de cimento
      box(b, 0.25, Y1 - 0.75, 0.42, 0.42, 0, 2, WOOD); box(b, 0.28, Y1 - 0.72, 0.36, 0.36, 2, 9, BRICK);
      for (let i = 0; i < 3; i++) { const p = iso(0.3 + i * 0.12, Y1 - 0.75 + 0.36, 3 + i * 2); b.line(p[0] - 6, p[1], p[0] + 6, p[1] - 3, BRICK[0]); }
      { const p = iso(X1 - 0.6, Y1 - 0.5); ellF(b, p[0], p[1] - 3, 12, 6, (x, y) => SANDW[y < p[1] - 6 ? 5 : x < p[0] ? 4 : 2]); }
      for (let i = 0; i < 3; i++) { const p = iso(X1 - 0.35, 0.4 + i * 0.22, 1); ellF(b, p[0], p[1] - 2, 5, 3, (x, y) => CREAM[y < p[1] - 3 ? 4 : 2]); }
      for (const z of lv.slice(0, 2)) deck(z);
      // frente: postes, travessas, travas em X e escada
      for (const [u, v] of [[X0, Y1], [X1 * 0.5, Y1], [X1, Y1], [X1, Y1 * 0.5], [X1, Y0]]) pipe(u, v);
      for (const z of lv) { bar(X0, Y1, X1, Y1, z, SLV[3]); bar(X1, Y1, X1, Y0, z, SLV[3]); bar(X0, Y1, X1, Y1, z - 7, SLV[2]); bar(X1, Y1, X1, Y0, z - 7, SLV[2]); }
      for (let i = 0; i < 3; i++) { const z0 = i ? lv[i - 1] : 0, z1 = lv[i]; for (const [a, c] of [[[X0, Y1], [X1 * 0.5, Y1]], [[X1, Y1 * 0.5], [X1, Y0]]]) { const p = iso(a[0], a[1], z0), q = iso(c[0], c[1], z1), p2 = iso(c[0], c[1], z0), q2 = iso(a[0], a[1], z1); b.line(p[0], p[1], q[0], q[1], SLV[1]); b.line(p2[0], p2[1], q2[0], q2[1], SLV[1]); } }
      { const a = iso(X1 * 0.75, Y1 + 0.02); for (const dx of [0, 6]) b.line(a[0] + dx, a[1], a[0] + dx, a[1] - lv[1] * SC, WOOD[2]); for (let z = 4; z < lv[1]; z += 5) b.line(a[0], a[1] - z * SC, a[0] + 6, a[1] - z * SC, WOOD[3]); }   // escada
      // guincho no topo: braço, roldana e balde subindo/descendo
      const top = iso(X1, Y1, H + 4), arm = [top[0] + 22, top[1] - 6]; b.line(top[0], top[1], arm[0], arm[1], SUN[2]); b.line(top[0], top[1] + 1, arm[0], arm[1] + 1, SUN[1]); b.line(top[0] + 6, top[1] - 2, top[0], top[1] + 8, SUN[1]);
      ellF(b, arm[0], arm[1] + 1, 1.6, 1.6, SLV[3]);
      const drop = 10 + (0.5 - 0.5 * Math.cos(TT * Math.PI * 2)) * (H * SC * 0.55); b.line(arm[0], arm[1] + 2, arm[0], arm[1] + drop, DARK[1]);
      fill(b, [[arm[0] - 3, arm[1] + drop], [arm[0] + 3, arm[1] + drop], [arm[0] + 2, arm[1] + drop + 5], [arm[0] - 2, arm[1] + drop + 5]], (x) => METAL[x < arm[0] ? 3 : 1]); b.line(arm[0] - 3, arm[1] + drop, arm[0] + 3, arm[1] + drop, SLV[3]);
      // giroflex piscando
      { const p = iso(X0, Y1, H + 4); b.rect(p[0] - 1, p[1] - 4, p[0] + 2, p[1], (TT < 0.5 ? ORG : METAL)[TT < 0.5 ? 4 : 2]); if (TT < 0.5) for (const [dx, dy] of [[-3, -2], [4, -2], [0, -6]]) b.pset(p[0] + dx, p[1] + dy, SUN[3]); }
      // cavalete listrado na frente
      { const a = iso(0.15, Y1 + 0.45), c = iso(0.9, Y1 + 0.45); for (const p of [a, c]) { b.line(p[0] - 2, p[1], p[0], p[1] - 10, SLV[1]); b.line(p[0] + 2, p[1], p[0], p[1] - 10, SLV[1]); } for (let k = 0; k <= 1; k += 1 / 40) { const x = a[0] + (c[0] - a[0]) * k, y = a[1] + (c[1] - a[1]) * k - 10; for (let j = 0; j < 4; j++) b.pset(x, y + j, Math.floor(k * 40 + j) % 6 < 3 ? SUN[3] : DARK[0]); } }
      const k = SC; SC = 1; TT = 0; const out = inkline(b); return { cv: toCanvas(out), x: out.ox / k, y: out.oy / k, w: out.w / k, h: out.h / k };
    }),
    ferry: (f) => memo("fe" + f, () => {                               // balsa de passageiros (perfil, proa à direita), 8 quadros
      const b = new P.Buf(176, 104); b.ox = -86; b.oy = -86; TT = f / 8;
      const NAV = ramp(5, 216, 0.6, [0.16, 0.5], 20), HUL = ramp(5, 210, 0.12, [0.62, 0.97], 10), BOOT = RED, DK = ramp(4, 215, 0.4, [0.12, 0.35], 15);
      const deckY = (x) => -16 - (x + 72) * 0.045;                      // linha do convés subindo para a proa
      fill(b, [[-73, -16], [60, deckY(60)], [76, -26], [70, -12], [60, 4], [52, 8], [-64, 8], [-70, 4]], (x, y) => {
        const d = deckY(Math.min(x, 60)); if (y < d + 1.5) return HUL[4];
        if (y < -3) return HUL[y < d + 6 ? 3 : 2]; if (y < 1) return BOOT[y < -1 ? 3 : 2]; return NAV[y < 4 ? 2 : 1];
      });
      for (let x = -60; x < 54; x += 8) { const y = Math.round(-9 - (x + 72) * 0.02); b.rect(x, y, x + 2, y + 2, DK[1]); b.pset(x, y, SKY[3]); }   // escotilhas
      b.line(-72, -16, 60, deckY(60), DK[2]);
      // cabines (2 andares), janelas, corrimão
      const cab = (x0, x1, y0, y1, R) => { b.rect(x0, y0, x1, y1, R[3]); b.line(x0, y0, x1, y0, R[4]); b.line(x1, y0, x1, y1, R[1]); b.line(x0, y1, x1, y1, R[1]); };
      cab(-48, 36, -33, -17, HUL); b.rect(-50, -35, 38, -34, RED[2]); b.line(-50, -35, 38, -35, RED[3]);
      for (let x = -44; x < 32; x += 9) { b.rect(x, -29, x + 5, -22, SKY[1]); b.line(x, -29, x + 5, -29, SKY[3]); b.pset(x + 1, -28, CLOTH[3]); }
      cab(-22, 18, -48, -35, HUL); fill(b, [[18, -48], [26, -48], [30, -35], [18, -35]], (x, y) => HUL[3]); b.rect(-24, -50, 28, -49, RED[2]);
      for (let x = -18; x < 14; x += 8) b.rect(x, -45, x + 4, -40, SKY[1]); fill(b, [[19, -46], [25, -46], [28, -38], [19, -38]], () => DK[1]); b.line(19, -46, 25, -46, SKY[3]);   // ponte de comando
      for (let x = -48; x <= 60; x += 4) b.line(x, deckY(x) - 1, x, deckY(x) - 4, SLV[2]); for (let x = -48; x < 60; x++) b.pset(x, Math.round(deckY(x) - 5), SLV[3]);   // corrimão do convés
      for (let x = -22; x <= 18; x += 4) b.line(x, -51, x, -53, SLV[2]); b.line(-22, -54, 18, -54, SLV[3]);
      // bote salva-vidas, chaminé, mastro
      P.solid(b, [P.cap(-42, -38, -28, -38, 3.2, 3.2)], ORG, { gloss: 0.4 }); b.line(-44, -42, -44, -35, SLV[1]); b.line(-26, -42, -26, -35, SLV[1]);
      fill(b, [[-12, -66], [-1, -66], [1, -50], [-12, -50]], (x, y) => (y < -62 ? DARK[0] : y < -58 ? RED[3] : SUN[x < -7 ? 3 : 2]));
      b.line(32, -36, 32, -68, SLV[1]); b.line(28, -60, 36, -60, SLV[1]); const fw = Math.round(Math.sin(TT * Math.PI * 2) * 1.5); fill(b, [[33, -68], [42, -66 + fw], [33, -62]], () => RED[3]);
      // passageiros no convés
      [[42, RED2], [47, SUN], [52, TEAL], [-58, PINK], [-63, BLU]].forEach(([x, R], i) => { const y = Math.round(deckY(x)) - 1, hop = (i + Math.floor(TT * 8)) % 5 === 0 ? 1 : 0; b.rect(x, y - 4 - hop, x + 1, y - 1, R[2]); b.rect(x, y - 6 - hop, x + 1, y - 5 - hop, rampHSL([28, 55, 70])[2]); });
      // onda da proa e esteira animadas
      for (let i = 0; i < 10; i++) { const ph = (TT * 2 + i / 10) % 1, x = Math.round(62 - ph * 22), y = Math.round(5 - Math.sin(ph * Math.PI) * 3); b.pset(x, y, CLOTH[3]); b.pset(x + 1, y + 1, SKY[3]); }
      for (let i = 0; i < 7; i++) { const ph = (TT + i / 7) % 1, x = Math.round(-70 - ph * 26), y = Math.round(4 + Math.sin(i * 1.7) * 2); if (ph > 0.85) continue; for (let k = -Math.round(6 * (1 - ph)); k <= 6 * (1 - ph); k++) b.pset(x + k, y, ph < 0.4 ? CLOTH[3] : SKY[3]); }
      const o = inkline(b);
      for (let i = 0; i < 4; i++) { const ph = (TT + i / 4) % 1, cx = Math.round(-7 - ph * 20), cy = Math.round(-68 - ph * 12), r = 2.5 + ph * 5; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && P.bt(x, y) < 1 - ph * 0.7) { const X = cx + x - o.ox, Y = cy + Math.round(y) - o.oy; if (X >= 0 && Y >= 0 && X < o.w && Y < o.h) o.px[Y * o.w + X] = ((Math.round(210 * (1 - ph * 0.6)) << 24) | (P.col(WHT[x + y < 0 ? 2 : 1]) & 0xffffff)) >>> 0; } }
      TT = 0; return { cv: toCanvas(o), buf: o, x: o.ox, y: o.oy, w: o.w, h: o.h };
    }),
    linkHeli: (f) => memo("lh" + f, () => {                            // helicóptero de ligação (perfil, nariz à direita), 4 quadros
      const b = new P.Buf(120, 64); b.ox = -64; b.oy = -40;
      const RD = ramp(6, 4, 0.75, [0.2, 0.66], 24);
      P.solid(b, [P.cap(-14, -4, -44, -9, 5, 2), P.cap(-44, -9, -50, -20, 2.4, 1.6)], RD, { gloss: 0.3 });                    // cauda e deriva
      fill(b, [[-48, -10], [-40, -10], [-42, -7], [-50, -7]], () => RD[2]);                                                   // estabilizador
      P.solid(b, [P.ell(0, 0, 19, 11), P.ell(12, 2, 11, 8.5), P.ell(-4, -10, 11, 4.5)], RD, { gloss: 0.6 });                   // fuselagem e motor
      for (let x = -18; x <= 18; x++) for (let y = -2; y <= 1; y++) if (RD.includes(b.get(x, y + Math.round(x * 0.05)))) b.pset(x, y + Math.round(x * 0.05), y === -2 ? CLOTH[3] : HUL2[2]);   // faixa branca
      P.solid(b, [P.ell(13, -3, 9, 7, 0.3)], GLASS, { gloss: 1 }); for (const x of [-10, -3]) { b.rect(x, -6, x + 4, -3, GLASS[1]); b.pset(x, -6, GLASS[3]); }
      b.line(-1, -8, -1, 7, RD[1]);                                                                                           // porta
      for (const x of [-9, 7]) b.line(x, 10, x - 2, 14, METAL[1]); for (let x = -16; x <= 16; x++) b.pset(x, 14, METAL[0]); b.pset(17, 13, METAL[0]); b.pset(18, 12, METAL[0]);   // esqui com ponta curvada
      b.line(-3, -14, -3, -18, METAL[0]); b.rect(-5, -19, -1, -18, METAL[1]);
      for (let x = -46; x <= 40; x++) if (P.bt(x, 0) < 0.35) b.pset(x, -19, ((140 << 24) | (P.col(SLV[3]) & 0xffffff)) >>> 0);   // disco do rotor
      const L = [42, 26, 8, 26][f % 4], d = f % 2 ? 1 : -1; b.line(-3 - L, -19 - d, -3 + L, -19 + d, METAL[0]); b.line(-3 - L, -20 - d, -3 + L, -20 + d, METAL[1]);
      const ta = f * Math.PI / 4; for (let k = -6; k <= 6; k++) b.pset(-50 + Math.round(Math.cos(ta) * k), -14 + Math.round(Math.sin(ta) * k), METAL[0]);   // rotor de cauda
      return sprOut(b);
    }),
    // teleférico entre ilhas: caixão de pedra no raso, píer até a praia (d: 0 -x, 1 +x, 2 -y, 3 +y), torre treliçada com elevador e roda do cabo no topo
    cableTower: (f, d) => memo("ct" + f + d, () => {
      const b = new P.Buf(300, 300), H = FX.CABLE_H, ux = [-1, 1, 0, 0][d], uy = [0, 0, -1, 1][d]; b.ox = -150; b.oy = -205; TT = f / 8;
      const pier = () => {
        const L = 3.4, w = 0.34, X = ux ? (ux > 0 ? 0.9 : -0.9 - L) : -w, Y = uy ? (uy > 0 ? 0.9 : -0.9 - L) : -w, PW = ux ? L : 2 * w, PH = uy ? L : 2 * w;
        for (let k = 0.4; k < L; k += 0.8) for (const s of [-1, 1]) { const u = ux ? X + k : s * w * 0.8, v = uy ? Y + k : s * w * 0.8, a = iso(u, v, 5), c = iso(u, v, -7); b.line(a[0], a[1], c[0], c[1], WOOD[0]); b.line(a[0] + 1, a[1], c[0] + 1, c[1], WOOD[1]); }   // estacas
        box(b, X, Y, PW, PH, 5, 8, WOOD); fill(b, quadZ(X, Y, X + PW, Y + PH, 8), (x, y) => WOOD[((ux ? x - 2 * y : x + 2 * y) >> 2) & 1 ? 3 : 2]);   // tábuas
        for (const s of [-1, 1]) { const P0 = ux ? [X + 0.05, s * w * 0.9] : [s * w * 0.9, Y + 0.05], P1 = ux ? [X + PW - 0.05, s * w * 0.9] : [s * w * 0.9, Y + PH - 0.05], n = Math.round(L / 0.4);   // corrimão dos dois lados
          for (let i = 0; i <= n; i++) { const t = i / n, q = iso(P0[0] + (P1[0] - P0[0]) * t, P0[1] + (P1[1] - P0[1]) * t, 8), r = iso(P0[0] + (P1[0] - P0[0]) * t, P0[1] + (P1[1] - P0[1]) * t, 18); b.line(q[0], q[1], r[0], r[1], WOOD[1]); }
          const A = iso(P0[0], P0[1], 18), C = iso(P1[0], P1[1], 18); b.line(A[0], A[1], C[0], C[1], WOOD[3]); b.line(A[0], A[1] + 1, C[0], C[1] + 1, WOOD[1]); }
      };
      if (ux + uy < 0) pier();                                                         // píer atrás: desenha antes da torre
      box(b, -1.05, -1.05, 2.1, 2.1, -5, 8, STONE); fill(b, quadZ(-1.05, -1.05, 1.05, 1.05, 8), (x, y) => STONE[((x >> 3) + (y >> 2)) & 1 ? 3 : 2]);
      for (const [p0, p1] of [[iso(1.05, -1.05, -4), iso(1.05, 1.05, -4)], [iso(1.05, 1.05, -4), iso(-1.05, 1.05, -4)]]) for (let t = 0; t <= 1; t += 1 / 60) { if (((t * 60 + Math.floor(TT * 16)) | 0) % 5 < 2) continue; b.pset(Math.round(p0[0] + (p1[0] - p0[0]) * t), Math.round(p0[1] + (p1[1] - p0[1]) * t) + 1, CLOTH[3]); }   // espuma na base
      const r0 = 0.72, r1 = 0.26, leg = (sx, sy, z) => { const r = r0 + (r1 - r0) * (z - 8) / (H - 8); return iso(sx * r, sy * r, z); };
      const ln2 = (a, c, C) => { b.line(a[0], a[1], c[0], c[1], C); b.line(a[0] + 1, a[1], c[0] + 1, c[1], C); };
      const brace = (A, B, C) => { for (let z = 8; z < H - 1; z += 18) { const z1 = Math.min(H, z + 18); b.line(...leg(A[0], A[1], z), ...leg(B[0], B[1], z1), C); b.line(...leg(B[0], B[1], z), ...leg(A[0], A[1], z1), C); b.line(...leg(A[0], A[1], z1), ...leg(B[0], B[1], z1), C); } };
      ln2(leg(-1, -1, 8), leg(-1, -1, H), METAL[0]); brace([-1, -1], [1, -1], METAL[0]); brace([-1, -1], [-1, 1], METAL[0]);   // pés e travessas de trás
      box(b, -0.15, -0.15, 0.3, 0.3, 8, H, GLASS); fill(b, fq({ x: -0.15, y: -0.15, w: 0.3, h: 0.3 }, "L", 0.15, 0.85, 8, 24), (x, y) => (x & 1 ? METAL[1] : METAL[2]));   // poço do elevador com porta de aço embaixo
      { const e = 9 + (H - 24) * (0.5 - 0.5 * Math.cos(TT * Math.PI * 2)); box(b, -0.14, -0.14, 0.28, 0.28, e, e + 13, CREAM); const p = iso(0, 0.14, e + 6); b.rect(p[0] - 3, p[1] - 3, p[0] + 1, p[1] + 1, GLASS[1]); }   // cabine do elevador subindo e descendo
      for (const s of [[1, -1], [-1, 1]]) ln2(leg(s[0], s[1], 8), leg(s[0], s[1], H), METAL[1]);
      brace([1, -1], [1, 1], METAL[1]); brace([-1, 1], [1, 1], METAL[2]); ln2(leg(1, 1, 8), leg(1, 1, H), METAL[2]);   // faces da frente
      
      box(b, -0.62, -0.62, 1.24, 1.24, H, H + 5, METAL);                                // plataforma do topo
      for (const [u, v] of [[-0.62, 0.62], [0, 0.62], [0.62, 0.62], [0.62, 0], [0.62, -0.62]]) { const p = iso(u, v, H + 5); b.line(p[0], p[1], p[0], p[1] - 7, METAL[1]); }
      { const a = iso(-0.62, 0.62, H + 12), m = iso(0.62, 0.62, H + 12), c = iso(0.62, -0.62, H + 12); b.line(a[0], a[1], m[0], m[1], METAL[2]); b.line(m[0], m[1], c[0], c[1], METAL[2]); }   // guarda-corpo
      const wc = iso(0, 0, H + 16); b.line(wc[0], wc[1], wc[0], iso(0, 0, H + 5)[1], METAL[0]); ringE(b, wc[0], wc[1], 20, 10, 2, () => METAL[1]); ringE(b, wc[0], wc[1] + 1, 20, 10, 1, () => METAL[0]);   // roda do cabo
      for (let k = 0; k < 3; k++) { const a = TT * Math.PI * 2 + k * 2.094; b.line(wc[0], wc[1], Math.round(wc[0] + Math.cos(a) * 18), Math.round(wc[1] + Math.sin(a) * 9), METAL[3]); }
      b.line(wc[0], wc[1], wc[0], wc[1] - 16, METAL[0]); b.rect(wc[0] - 1, wc[1] - 19, wc[0] + 2, wc[1] - 16, (frm(2) ? RED : DARK)[frm(2) ? 3 : 0]);   // luz de aviso piscando
      if (ux + uy > 0) pier();
      TT = 0; return sprOut(b);
    }),
    CABLE_H: 138,
    egg: (k, r = 4) => memo("eg" + k + r, () => { const b = new P.Buf(4 * r + 4, 5 * r + 4); b.ox = -2 * r - 2; b.oy = -Math.round(2.5 * r) - 2; paintEgg(b, 0, 0, r * 0.78, r, k); return sprOut(b); }),
    pumpkin: (r, f = 0) => memo("pk" + r + "f" + f, () => { const b = new P.Buf(2 * r + 6, 2 * r + 8); b.ox = -r - 3; b.oy = -2 * r - 4; TT = f / 8; pumpkin(b, 0, -r, r, true); TT = 0; return sprOut(b); }),
    // veleiro da regata navegando em +u (mesmo desenho dos barcos da marina, maior), com esteira de espuma; âncora = meio do casco na água
    yacht: (k, f = 0) => memo("ya" + k + "f" + f, () => {
      const b = new P.Buf(120, 190); b.ox = -60; b.oy = -160; TT = f / 8;
      boat(b, -0.85, 0.85, 0, 0.38, 11, CLOTH, "sail", [PINK, TEAL, SUN, RED2][k % 4]);
      const o = inkline(b);
      for (let i = 0; i < 26; i++) { const t = i / 26, sp = 0.05 + t * 0.32;                  // esteira em V atrás da popa (sem contorno: é espuma)
        for (const s of [-1, 1]) { const p = iso(-0.85 - t * 1.3, s * sp, 0); if ((i + f) % 4 < 2 || i % 3) o.pset(p[0], p[1] + 2, i < 9 ? WATER[4] : (i + f) & 1 ? WATER[4] : WATER[3]); } }
      TT = 0; return sprOut(o, false);
    }),
    gondola: (k) => memo("go" + k, () => { const b = new P.Buf(40, 46); b.ox = -20; b.oy = -3; cabin(b, [0, 0], [RED, SUN, TEAL, PINK][k % 4], MUS[k % MUS.length]); return sprOut(b); }),
  };
  function building(t, lv, roofHue, frame = 0) {
    const al = Math.min(lv, 3), gold = lv - al;
    if (!HAND[t] || !HAND[t][al]) return null;
    frame = ((frame % FR) + FR) % FR; TT = frame / FR;
    const key = t + lv + (roofHue || "") + "f" + frame; if (handCache[key]) return handCache[key];
    SC = GROW[t] || 1;
    const f = FPB[t], hg = HGT[t][al - 1], b = new P.Buf(Math.ceil(f * 64 * SC + 80), Math.ceil((f * 32 + hg) * SC + 50)); b.ox = Math.round(-f * 32 * SC - 40); b.oy = Math.round(-hg * SC - 18);
    HAND[t][al](b, roofHue ? ramp(6, roofHue[0], Math.max(0.5, roofHue[1] / 100), [0.2, 0.68], 30) : null);
    const flat = t.startsWith("path"), o = flat ? b : inkline(b); if (gold) goldify(o, gold); if (b.post) b.post(o);
    const sh = new P.Buf(o.w, o.h); sh.ox = o.ox; sh.oy = o.oy;                          // sombra translúcida embaixo
    const cast = Math.min(30, hg * 0.2) * SC, i = 0.12, fp = [iso(-i, -i), iso(f + i, -i), iso(f + i, f + i), iso(-i, f + i)];
    const pts = fp.concat(fp.map(p => [p[0] + cast + 3, p[1] + cast * 0.4 + 2]));
    const hull = pts.slice().sort((a, c) => a[0] - c[0] || a[1] - c[1]), cr = (O, A, B) => (A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0]), lo = [], hi = [];
    for (const q of hull) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of hull.slice().reverse()) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    if (!flat) fill(sh, lo.slice(0, -1).concat(hi.slice(0, -1)), () => (56 << 24) | (5 << 16) | (15 << 8) | 25);
    for (let k = 0; k < o.px.length; k++) if (o.px[k] >>> 24) sh.px[k] = o.px[k];
    const cv = typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (cv) { cv.width = sh.w; cv.height = sh.h; P.blit(sh, cv.getContext("2d")); }
    const k = SC; SC = 1;
    return handCache[key] = { cv, buf: sh, x: sh.ox / k, y: sh.oy / k, w: sh.w / k, h: sh.h / k };   // o jogo amplia por k: 1 pixel do canvas = 1 pixel da tela
  }

  return { P, palm, building, tile, fringe, wall, person, icon, FX, FR, ramps: { BR, GR, NU } };
})();
if (typeof module !== "undefined") module.exports = PixelArt;
else globalThis.PixelArt = PixelArt;
