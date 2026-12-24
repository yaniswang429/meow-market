// 喵喵夜市一筆逛 — canvas art. Exposes window.Art.
(function (root) {
'use strict';
const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
let ctx = null;
const use = c => { ctx = c; };
const TAU = Math.PI * 2;

/* ---------- primitives ---------- */
function rr(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function fillRR(x, y, w, h, r, c) { rr(x, y, w, h, r); ctx.fillStyle = c; ctx.fill(); }
function strokeRR(x, y, w, h, r, c, lw) { rr(x, y, w, h, r); ctx.strokeStyle = c; ctx.lineWidth = lw || 1; ctx.stroke(); }
function circ(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fillStyle = c; ctx.fill(); }
function ring(x, y, r, c, lw) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.strokeStyle = c; ctx.lineWidth = lw || 1; ctx.stroke(); }
function ell(x, y, rx, ry, c, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot || 0, 0, TAU); ctx.fillStyle = c; ctx.fill(); }
function line(x1, y1, x2, y2, c, w, cap) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = c; ctx.lineWidth = w || 1; ctx.lineCap = cap || 'round'; ctx.stroke(); }
function poly(pts, c) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
function text(s, x, y, size, c, align, weight) {
  ctx.font = (weight || 'bold') + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, x, y);
}
function textO(s, x, y, size, c, o, lw, align) {
  ctx.font = '900 ' + size + 'px ' + FONT; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.strokeStyle = o; ctx.lineWidth = lw || 4; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y);
}
function shade(hex, f) {
  let r, g, b;
  if (hex[0] === '#') { const n = parseInt(hex.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else { const m = hex.match(/\d+/g); r = +m[0]; g = +m[1]; b = +m[2]; }
  if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
function hash(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function lg(x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
function rg(x, y, r0, r1, stops) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
function path(fn, fill, stroke, lw) { ctx.beginPath(); fn(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.lineJoin = 'round'; ctx.stroke(); } }
function glow(x, y, r, c, a) { ctx.fillStyle = rg(x, y, 0, r, [alpha(c, a), alpha(c, a * 0.35), alpha(c, 0)]); ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function star5(x, y, r, c) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }
function heart(x, y, s, c) { ctx.beginPath(); ctx.moveTo(x, y + s * 0.9); ctx.bezierCurveTo(x - s * 1.3, y + s * 0.1, x - s * 0.7, y - s * 0.9, x, y - s * 0.25); ctx.bezierCurveTo(x + s * 0.7, y - s * 0.9, x + s * 1.3, y + s * 0.1, x, y + s * 0.9); ctx.fillStyle = c; ctx.fill(); }
function paw(x, y, s, c, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  ell(0, s * 0.18, s * 0.42, s * 0.34, c);
  [[-0.42, -0.22], [-0.15, -0.46], [0.15, -0.46], [0.42, -0.22]].forEach(([a, b]) => ell(a * s, b * s, s * 0.15, s * 0.19, c));
  ctx.restore();
}
// lumpy blob around (x,y): used for fried food, popcorn, clouds
function blob(x, y, r, c, seed, n, lump) {
  n = n || 9; lump = lump || 0.22;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, k = 1 - lump + hash(seed, i % n) * lump * 2;
    const a2 = (i + 0.5) / n * TAU, k2 = 1 + hash(seed + 7, i % n) * lump;
    const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k;
    if (i === 0) ctx.moveTo(px, py); else ctx.quadraticCurveTo(x + Math.cos(a2 - TAU / n) * r * k2, y + Math.sin(a2 - TAU / n) * r * k2, px, py);
  }
  ctx.closePath(); ctx.fillStyle = c; ctx.fill();
}
function speckle(x, y, w, h, n, c, rmin, rmax, seed) { for (let i = 0; i < n; i++) circ(x + hash(seed, i) * w, y + hash(seed + 3, i) * h, rmin + hash(seed + 5, i) * (rmax - rmin), c); }
function shine(x, y, rx, ry, a) { ell(x, y, rx, ry, 'rgba(255,255,255,' + (a || 0.55) + ')', -0.5); }

/* ---------- night backdrop ---------- */
function sky(w, h, top, bot, t, mx, my) {
  mx = mx === undefined ? w * 0.82 : mx; my = my === undefined ? h * 0.09 : my;
  ctx.fillStyle = lg(0, 0, 0, h, [top, bot, '#4a2a4f']); ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const x = hash(i, 1) * w, y = hash(i, 2) * h * 0.55, tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
    circ(x, y, 0.6 + hash(i, 3) * 1.3, 'rgba(255,248,220,' + (0.25 + tw * 0.5) + ')');
  }
  // moon
  glow(mx, my, 90, '#fff2c4', 0.25);
  circ(mx, my, 28, '#fff6d8'); circ(mx + 10, my - 6, 24, top);
}
function skyline(w, base, h, c, seed, lit) {
  let x = -10;
  while (x < w + 10) {
    const bw = 40 + hash(seed, x | 0) * 60, bh = h * (0.45 + hash(seed + 1, x | 0) * 0.55);
    fillRR(x, base - bh, bw, bh + 4, 3, c);
    if (lit) for (let wy = base - bh + 10; wy < base - 12; wy += 16) for (let wx = x + 7; wx < x + bw - 10; wx += 13)
      if (hash(wx | 0, wy | 0) < 0.35) fillRR(wx, wy, 6, 8, 1, 'rgba(255,214,130,' + (0.35 + hash(wy | 0, wx | 0) * 0.5) + ')');
    x += bw + 4;
  }
}
// string of bulbs hanging between two points
function bulbString(x1, y1, x2, y2, sag, n, t, cols) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag * 2, x2, y2);
  ctx.strokeStyle = '#2a2236'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 1; i < n; i++) {
    const u = i / n, x = (1 - u) * (1 - u) * x1 + 2 * u * (1 - u) * (x1 + x2) / 2 + u * u * x2;
    const y = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * ((y1 + y2) / 2 + sag * 2) + u * u * y2;
    const c = cols[i % cols.length], on = 0.75 + 0.25 * Math.sin(t * 3 + i * 1.7);
    glow(x, y + 6, 16, c, 0.35 * on);
    fillRR(x - 2, y, 4, 4, 1, '#3a3346');
    ell(x, y + 8, 4.2, 5.5, shade(c, 0.25 * on)); shine(x - 1.3, y + 6, 1.3, 2, 0.8);
  }
}
function lantern(x, y, r, c, lit, t) {
  t = t || 0;
  const sw = Math.sin(t * 1.6 + x * 0.05) * 0.06;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  line(0, -r * 1.5, 0, -r * 0.9, '#3b2b2b', Math.max(1, r * 0.08));
  if (lit) glow(0, 0, r * 3.2, '#ffb347', 0.45);
  const body = lit ? rg(-r * 0.3, -r * 0.2, r * 0.1, r * 1.1, [shade(c, 0.55), c, shade(c, -0.35)]) : rg(0, 0, r * 0.1, r * 1.1, [shade(c, -0.35), shade(c, -0.55)]);
  ell(0, 0, r * 0.95, r * 0.8, body);
  ctx.strokeStyle = lit ? shade(c, -0.3) : shade(c, -0.65); ctx.lineWidth = Math.max(0.8, r * 0.07);
  for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95 * Math.abs(Math.cos(k * 1.2)) + 0.01, r * 0.8, 0, 0, TAU); ctx.stroke(); }
  fillRR(-r * 0.45, -r * 0.95, r * 0.9, r * 0.22, r * 0.06, '#d4a537'); fillRR(-r * 0.45, r * 0.73, r * 0.9, r * 0.22, r * 0.06, '#d4a537');
  line(0, r * 0.95, 0, r * 1.45, lit ? '#f1c40f' : '#8a6d1e', Math.max(1, r * 0.12));
  if (lit) shine(-r * 0.35, -r * 0.25, r * 0.18, r * 0.32, 0.5);
  ctx.restore();
}

/* ---------- the black cat 黑糖 ---------- */
// x,y = feet centre; s = height; o: {face:-1..1 (look left/right), mood:'', t, scarf}
function cat(x, y, s, o) {
  o = o || {}; const t = o.t || 0, mood = o.mood || '', face = o.face || 0;
  const k = s / 100;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const fur = '#2b2733', furL = '#4a4458', rim = 'rgba(170,150,230,.55)';
  const bob = mood === 'walk' ? Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 2.2) * 1.2;
  ell(0, 0, 34, 7, 'rgba(0,0,0,.35)');
  // tail
  const tw = Math.sin(t * 2.6) * 0.25;
  ctx.save(); ctx.translate(22, -18); ctx.rotate(tw);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(26, -6, 30, -38, 14, -50);
  ctx.strokeStyle = rim; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.stroke();
  ctx.strokeStyle = fur; ctx.lineWidth = 11; ctx.stroke();
  ctx.restore();
  ctx.translate(0, -bob);
  // body
  ell(0, -24, 31, 25, rim); ell(0, -24, 29, 23.5, lg(0, -48, 0, 0, [furL, fur]));
  ell(0, -16, 15, 13, '#3b3546'); // belly patch
  // paws
  ell(-14, -3, 10, 6.5, fur); ell(14, -3, 10, 6.5, fur);
  ell(-14, -2, 7, 3.5, '#3f3a4b'); ell(14, -2, 7, 3.5, '#3f3a4b');
  // head
  ctx.translate(face * 4, 0);
  const hy = -64;
  // ears
  for (const sd of [-1, 1]) {
    poly([sd * 30, hy - 12, sd * 22, hy - 44, sd * 6, hy - 26], rim);
    poly([sd * 28, hy - 13, sd * 21, hy - 41, sd * 8, hy - 26], fur);
    poly([sd * 24, hy - 17, sd * 20, hy - 34, sd * 12, hy - 25], '#e88aa8');
  }
  ell(0, hy, 35, 29.5, rim); ell(0, hy, 33.5, 28, rg(-10, hy - 14, 4, 40, [furL, fur]));
  // face
  const ex = 13, ey = hy - 2;
  if (mood === 'happy' || mood === 'sleep' || mood === 'eat') {
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      if (mood === 'sleep') { ctx.moveTo(sd * ex - 7, ey + 1); ctx.quadraticCurveTo(sd * ex, ey + 6, sd * ex + 7, ey + 1); }
      else { ctx.moveTo(sd * ex - 7, ey + 3); ctx.quadraticCurveTo(sd * ex, ey - 7, sd * ex + 7, ey + 3); }
      ctx.strokeStyle = '#f7d774'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
    }
  } else {
    const lx = face * 2.5 + (mood === 'look' ? Math.sin(t) * 1.5 : 0);
    for (const sd of [-1, 1]) {
      ell(sd * ex, ey, 9.5, 10.5, '#1a1720');
      ell(sd * ex, ey, 8.5, 9.6, rg(sd * ex, ey + 2, 1, 10, ['#e9f58a', '#b8d84a', '#7da23a']));
      ell(sd * ex + lx, ey + 1, 3.6, 7.2, '#15121a');
      circ(sd * ex + lx - 3, ey - 4, 2.8, '#fff'); circ(sd * ex + lx + 2.5, ey + 3.5, 1.2, 'rgba(255,255,255,.8)');
    }
  }
  // cheeks, nose, mouth
  ell(-21, hy + 9, 6, 3.5, 'rgba(255,120,150,.35)'); ell(21, hy + 9, 6, 3.5, 'rgba(255,120,150,.35)');
  poly([-3.5, hy + 6, 3.5, hy + 6, 0, hy + 10], '#f08fb0');
  ctx.beginPath(); ctx.moveTo(-6, hy + 12); ctx.quadraticCurveTo(-3, hy + 16, 0, hy + 11); ctx.quadraticCurveTo(3, hy + 16, 6, hy + 12);
  ctx.strokeStyle = '#d8cfe6'; ctx.lineWidth = 1.8; ctx.stroke();
  if (mood === 'eat') ell(0, hy + 15, 4, 3, '#f06292');
  ctx.strokeStyle = 'rgba(230,225,240,.75)'; ctx.lineWidth = 1.2;
  for (const sd of [-1, 1]) for (const a of [-0.12, 0.1]) { ctx.beginPath(); ctx.moveTo(sd * 20, hy + 9); ctx.lineTo(sd * 40, hy + 9 + a * 60 - 3); ctx.stroke(); }
  // red bandana
  const sc = o.scarf || '#e74c3c';
  path(() => { ctx.moveTo(-26, hy + 23); ctx.quadraticCurveTo(0, hy + 34, 26, hy + 23); ctx.lineTo(22, hy + 30); ctx.quadraticCurveTo(0, hy + 42, -22, hy + 30); ctx.closePath(); }, sc);
  poly([-6, hy + 33, 6, hy + 33, 0, hy + 48], shade(sc, -0.12));
  speckle(-20, hy + 26, 40, 8, 6, 'rgba(255,255,255,.7)', 0.8, 1.4, 4);
  circ(0, hy + 33, 3.2, '#f1c40f');
  if (mood === 'sleep') { text('z', 34, hy - 30 - Math.sin(t * 2) * 3, 14, '#cfc6ff'); text('z', 44, hy - 44 - Math.sin(t * 2 + 1) * 3, 10, '#cfc6ff'); }
  ctx.restore();
}

/* ---------- board tiles ---------- */
const AWN = ['#e74c3c', '#f39c12', '#27ae60', '#2980b9', '#8e44ad', '#e84393', '#16a085', '#d35400'];
const WOOD = ['#a0663a', '#8b5a34', '#b07444', '#7d4f2e'];
const GLYPH = ['吃', '香', '甜', '烤', '炸', '茶', '湯', '冰', '麵', '餅', '粥', '串'];
function tileBase(x, y, s, c) { fillRR(x + 1.5, y + 1.5, s - 3, s - 3, s * 0.12, c); }
// a little food stall seen from the front; lit = the cat has been here
function stall(x, y, s, seed, lit, t, pop) {
  const h1 = hash(seed, 1), h2 = hash(seed, 2), h3 = hash(seed, 3);
  const ac = AWN[Math.floor(h1 * AWN.length)], wd = WOOD[Math.floor(h2 * WOOD.length)];
  tileBase(x, y, s, lit ? '#3d2f4f' : '#232038');
  if (lit) { ctx.save(); rr(x + 1.5, y + 1.5, s - 3, s - 3, s * 0.12); ctx.clip(); glow(x + s / 2, y + s * 0.45, s * 0.75, '#ffb347', 0.38); ctx.restore(); }
  ctx.save();
  if (pop > 0) { const k = 1 + Math.sin(pop * Math.PI) * 0.12; ctx.translate(x + s / 2, y + s * 0.9); ctx.scale(k, k); ctx.translate(-x - s / 2, -y - s * 0.9); }
  const L = x + s * 0.13, R = x + s * 0.87, W = R - L;
  // back wall / light inside
  fillRR(L + 1, y + s * 0.28, W - 2, s * 0.24, 2, lit ? lg(0, y + s * 0.28, 0, y + s * 0.52, ['#ffe7a3', '#f7b955']) : '#2e2a45');
  // goods on the shelf
  for (let i = 0; i < 3; i++) {
    const gx = L + W * (0.22 + i * 0.28), gy = y + s * 0.47, gc = ['#e67e22', '#f1c40f', '#c0392b', '#ecf0f1', '#8e5a2b'][Math.floor(hash(seed, 10 + i) * 5)];
    ell(gx, gy, s * 0.07, s * 0.05, lit ? gc : shade(gc, -0.6));
    if (lit) shine(gx - s * 0.02, gy - s * 0.015, s * 0.02, s * 0.012, 0.7);
  }
  // poles
  line(L + 2, y + s * 0.3, L + 2, y + s * 0.6, lit ? '#d9d2c5' : '#55506a', Math.max(1.2, s * 0.03));
  line(R - 2, y + s * 0.3, R - 2, y + s * 0.6, lit ? '#d9d2c5' : '#55506a', Math.max(1.2, s * 0.03));
  // counter
  const cy = y + s * 0.53, ch = s * 0.36;
  fillRR(L - s * 0.02, cy, W + s * 0.04, ch, s * 0.05, lit ? lg(0, cy, 0, cy + ch, [shade(wd, 0.2), wd, shade(wd, -0.3)]) : lg(0, cy, 0, cy + ch, [shade(wd, -0.45), shade(wd, -0.65)]));
  ctx.strokeStyle = lit ? shade(wd, -0.35) : shade(wd, -0.75); ctx.lineWidth = Math.max(0.8, s * 0.012);
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(L + W * k / 4, cy + s * 0.07); ctx.lineTo(L + W * k / 4, cy + ch - s * 0.02); ctx.stroke(); }
  fillRR(L - s * 0.05, cy - s * 0.02, W + s * 0.1, s * 0.07, s * 0.025, lit ? shade(wd, 0.45) : shade(wd, -0.4));
  // sign on the counter
  const sw = s * 0.34, sx = x + s / 2 - sw / 2, sy = cy + s * 0.11;
  fillRR(sx, sy, sw, s * 0.2, s * 0.04, lit ? '#fff4d6' : '#5b556e');
  strokeRR(sx, sy, sw, s * 0.2, s * 0.04, lit ? ac : shade(ac, -0.5), Math.max(1, s * 0.02));
  text(GLYPH[Math.floor(h3 * GLYPH.length)], x + s / 2, sy + s * 0.105, s * 0.15, lit ? shade(ac, -0.25) : '#8a849e', 'center', '900');
  // awning
  const ay = y + s * 0.1, ah = s * 0.2, AL = x + s * 0.07, AR = x + s * 0.93, n = 5, sw2 = (AR - AL) / n;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? (lit ? '#fff6e6' : '#55516a') : (lit ? ac : shade(ac, -0.55));
    poly([AL + i * sw2 + s * 0.02, ay, AL + (i + 1) * sw2 - s * 0.02 + (i === n - 1 ? s * 0.02 : 0), ay, AL + (i + 1) * sw2, ay + ah, AL + i * sw2, ay + ah], c);
    ctx.beginPath(); ctx.arc(AL + (i + 0.5) * sw2, ay + ah, sw2 / 2, 0, Math.PI); ctx.fillStyle = c; ctx.fill();
  }
  fillRR(AL + s * 0.015, ay - s * 0.03, AR - AL - s * 0.03, s * 0.05, s * 0.02, lit ? shade(ac, -0.2) : shade(ac, -0.65));
  if (lit) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(AL, ay, AR - AL, ah * 0.25); }
  // hanging lantern
  lantern(x + s * 0.83, y + s * 0.42, s * 0.085, '#e8433a', lit, t);
  // steam when lit
  if (lit) for (let i = 0; i < 2; i++) {
    const ph = (t * 0.6 + hash(seed, 20 + i)) % 1, sx2 = L + W * (0.3 + i * 0.35) + Math.sin(ph * 6 + i) * s * 0.03;
    ctx.globalAlpha = (1 - ph) * 0.5; circ(sx2, y + s * 0.44 - ph * s * 0.28, s * (0.03 + ph * 0.04), '#fff'); ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function pillar(x, y, s, seed) {
  tileBase(x, y, s, '#1a1729');
  ctx.save(); rr(x + 1.5, y + 1.5, s - 3, s - 3, s * 0.12); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
  for (let i = -s; i < s; i += s * 0.18) line(x + i, y + s, x + i + s, y, 'rgba(255,255,255,.04)', s * 0.05);
  ctx.restore();
  const k = Math.floor(hash(seed, 9) * 3), cx = x + s / 2, by = y + s * 0.86;
  ell(cx, by, s * 0.36, s * 0.06, 'rgba(0,0,0,.4)');
  if (k === 0) { // parked scooter, side view
    const wy = by - s * 0.1, wr = s * 0.11, fx = cx + s * 0.24, rx = cx - s * 0.24;
    for (const wx of [rx, fx]) { circ(wx, wy, wr, '#1e1e24'); circ(wx, wy, wr * 0.55, '#8a93a0'); circ(wx, wy, wr * 0.22, '#d5dbe2'); }
    // body: rear cowl, floorboard, front apron
    path(() => { ctx.moveTo(rx - s * 0.16, wy - s * 0.06); ctx.quadraticCurveTo(rx - s * 0.18, by - s * 0.42, rx + s * 0.02, by - s * 0.44); ctx.lineTo(cx + s * 0.06, by - s * 0.4);
      ctx.lineTo(cx + s * 0.06, wy - s * 0.07); ctx.lineTo(fx - s * 0.06, wy - s * 0.07); ctx.lineTo(fx + s * 0.02, by - s * 0.52); ctx.lineTo(fx + s * 0.12, by - s * 0.5);
      ctx.quadraticCurveTo(fx + s * 0.16, wy - s * 0.12, fx + s * 0.04, wy - s * 0.12); ctx.lineTo(rx + s * 0.12, wy - s * 0.04); ctx.closePath(); },
      lg(0, by - s * 0.5, 0, wy, ['#7fc8f8', '#3a8fd8', '#1f5f9e']), '#123c66', Math.max(1, s * 0.018));
    fillRR(rx - s * 0.13, by - s * 0.5, s * 0.3, s * 0.07, s * 0.03, '#2b2b33'); // seat
    line(fx + s * 0.04, by - s * 0.52, fx - s * 0.02, by - s * 0.68, '#555b66', s * 0.035);
    line(fx - s * 0.1, by - s * 0.68, fx + s * 0.06, by - s * 0.68, '#3d424b', s * 0.04);
    circ(fx + s * 0.08, by - s * 0.6, s * 0.035, '#fff7c0'); glow(fx + s * 0.12, by - s * 0.6, s * 0.16, '#fff59d', 0.35);
    fillRR(rx - s * 0.19, by - s * 0.36, s * 0.05, s * 0.05, s * 0.01, '#e74c3c');
    shine(rx + s * 0.02, by - s * 0.37, s * 0.07, s * 0.02, 0.35);
  } else if (k === 1) { // yellow + green bins
    for (const [ox, c, lab] of [[-0.17, '#f4d03f', '一般'], [0.17, '#58d68d', '回收']]) {
      const bx = cx + ox * s;
      fillRR(bx - s * 0.14, by - s * 0.46, s * 0.28, s * 0.46, s * 0.04, lg(bx - s * 0.14, 0, bx + s * 0.14, 0, [shade(c, -0.15), c, shade(c, -0.3)]));
      fillRR(bx - s * 0.16, by - s * 0.52, s * 0.32, s * 0.08, s * 0.03, shade(c, -0.25));
      fillRR(bx - s * 0.05, by - s * 0.56, s * 0.1, s * 0.05, s * 0.02, shade(c, -0.4));
      text(lab, bx, by - s * 0.24, s * 0.085, shade(c, -0.6));
      shine(bx - s * 0.08, by - s * 0.36, s * 0.02, s * 0.07, 0.4);
    }
  } else { // lamp post with a no-parking sign
    fillRR(cx - s * 0.03, by - s * 0.78, s * 0.06, s * 0.78, s * 0.02, lg(cx - s * 0.03, 0, cx + s * 0.03, 0, ['#5d6d7e', '#aab7b8', '#4d5656']));
    fillRR(cx - s * 0.1, by - s * 0.04, s * 0.2, s * 0.06, s * 0.02, '#4d5656');
    glow(cx, by - s * 0.8, s * 0.35, '#fff3b0', 0.4);
    ell(cx, by - s * 0.8, s * 0.11, s * 0.07, '#fff8d0');
    circ(cx, by - s * 0.42, s * 0.14, '#e74c3c'); circ(cx, by - s * 0.42, s * 0.105, '#2e86c1');
    line(cx - s * 0.07, by - s * 0.49, cx + s * 0.07, by - s * 0.35, '#e74c3c', s * 0.035);
  }
}
function gate(x, y, s, lit, t) { // 入口 arch
  tileBase(x, y, s, '#3a2440');
  ctx.save(); rr(x + 1.5, y + 1.5, s - 3, s - 3, s * 0.12); ctx.clip(); glow(x + s / 2, y + s * 0.5, s * 0.7, '#ff6b5b', 0.3);
  fillRR(x + s * 0.32, y + s * 0.4, s * 0.36, s * 0.6, 0, lg(0, y + s * 0.4, 0, y + s, ['#c0392b', '#e74c3c'])); // red carpet
  ctx.restore();
  for (const sd of [-1, 1]) {
    const px = x + s / 2 + sd * s * 0.3;
    fillRR(px - s * 0.05, y + s * 0.26, s * 0.1, s * 0.64, s * 0.02, lg(px - s * 0.05, 0, px + s * 0.05, 0, ['#a93226', '#e74c3c', '#922b21']));
    fillRR(px - s * 0.075, y + s * 0.84, s * 0.15, s * 0.07, s * 0.02, '#7b241c');
    lantern(px, y + s * 0.52, s * 0.07, '#f39c12', true, t);
  }
  fillRR(x + s * 0.08, y + s * 0.13, s * 0.84, s * 0.1, s * 0.03, '#922b21');
  fillRR(x + s * 0.13, y + s * 0.21, s * 0.74, s * 0.06, s * 0.02, '#c0392b');
  fillRR(x + s * 0.26, y + s * 0.06, s * 0.48, s * 0.2, s * 0.04, '#fdf2d0'); strokeRR(x + s * 0.26, y + s * 0.06, s * 0.48, s * 0.2, s * 0.04, '#d4ac0d', Math.max(1, s * 0.025));
  text('入口', x + s / 2, y + s * 0.165, s * 0.13, '#b03a2e', 'center', '900');
}
function catHouse(x, y, s, lit, t) { // 貓窩 at the end
  tileBase(x, y, s, lit ? '#41355a' : '#2b2546');
  if (lit) { ctx.save(); rr(x + 1.5, y + 1.5, s - 3, s - 3, s * 0.12); ctx.clip(); glow(x + s / 2, y + s * 0.55, s * 0.7, '#ffd36b', 0.45); ctx.restore(); }
  const cx = x + s / 2, by = y + s * 0.88;
  ell(cx, by, s * 0.36, s * 0.05, 'rgba(0,0,0,.35)');
  fillRR(cx - s * 0.3, by - s * 0.46, s * 0.6, s * 0.46, s * 0.05, lg(0, by - s * 0.46, 0, by, ['#f0b27a', '#dc7633']));
  ctx.strokeStyle = 'rgba(120,60,20,.35)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(cx - s * 0.3, by - s * 0.46 + k * s * 0.115); ctx.lineTo(cx + s * 0.3, by - s * 0.46 + k * s * 0.115); ctx.stroke(); }
  // roof with ears
  poly([cx - s * 0.4, by - s * 0.42, cx, by - s * 0.78, cx + s * 0.4, by - s * 0.42], '#c0392b');
  poly([cx - s * 0.4, by - s * 0.42, cx, by - s * 0.78, cx, by - s * 0.7, cx - s * 0.32, by - s * 0.42], '#e74c3c');
  poly([cx - s * 0.26, by - s * 0.62, cx - s * 0.2, by - s * 0.84, cx - s * 0.1, by - s * 0.7], '#c0392b');
  poly([cx + s * 0.26, by - s * 0.62, cx + s * 0.2, by - s * 0.84, cx + s * 0.1, by - s * 0.7], '#c0392b');
  // round door
  path(() => { ctx.moveTo(cx - s * 0.14, by); ctx.lineTo(cx - s * 0.14, by - s * 0.2); ctx.arc(cx, by - s * 0.2, s * 0.14, Math.PI, 0); ctx.lineTo(cx + s * 0.14, by); ctx.closePath(); }, lit ? '#ffe9a8' : '#2a1d1a');
  ell(cx, by - s * 0.03, s * 0.15, s * 0.04, '#e88aa8');
  paw(cx + s * 0.21, by - s * 0.3, s * 0.07, 'rgba(255,255,255,.85)');
  fillRR(cx - s * 0.17, by - s * 0.6, s * 0.34, s * 0.12, s * 0.03, '#fff4d6');
  text('貓窩', cx, by - s * 0.54, s * 0.085, '#a04000', 'center', '900');
}
// 號碼牌 ticket
function numTag(cx, cy, s, n, done, active, t) {
  const r = s * 0.2, b = active ? 1 + Math.sin(t * 6) * 0.06 : 1;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(b, b);
  if (active) glow(0, 0, r * 2.2, '#ffeb3b', 0.5);
  circ(0, r * 0.12, r * 1.08, 'rgba(0,0,0,.35)');
  circ(0, 0, r * 1.08, done ? '#f7dc6f' : '#fff');
  circ(0, 0, r * 0.92, done ? lg(0, -r, 0, r, ['#f9e79f', '#f1c40f']) : lg(0, -r, 0, r, ['#ff6f61', '#d63031']));
  ring(0, 0, r * 0.75, done ? 'rgba(160,110,0,.4)' : 'rgba(255,255,255,.55)', Math.max(1, r * 0.08));
  if (done) { ctx.beginPath(); ctx.moveTo(-r * 0.4, 0); ctx.lineTo(-r * 0.1, r * 0.32); ctx.lineTo(r * 0.45, -r * 0.35); ctx.strokeStyle = '#8a6d00'; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  else textO(String(n), 0, r * 0.06, r * 1.15, '#fff', '#8e1b10', r * 0.22);
  shine(-r * 0.4, -r * 0.45, r * 0.22, r * 0.12, 0.45);
  ctx.restore();
}
// one-way sign: blue disc with a white arrow
function arrowSign(cx, cy, s, dir, done, bad) {
  const r = s * 0.19, a = [0, Math.PI, Math.PI / 2, -Math.PI / 2][dir];
  circ(cx, cy + r * 0.14, r * 1.12, 'rgba(0,0,0,.35)');
  circ(cx, cy, r * 1.12, '#fff');
  circ(cx, cy, r, done ? '#7f8fa6' : bad ? '#e74c3c' : lg(cx, cy - r, cx, cy + r, ['#4aa3f0', '#1565c0']));
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
  poly([-r * 0.62, -r * 0.2, r * 0.1, -r * 0.2, r * 0.1, -r * 0.5, r * 0.68, 0, r * 0.1, r * 0.5, r * 0.1, r * 0.2, -r * 0.62, r * 0.2], '#fff');
  ctx.restore();
  shine(cx - r * 0.4, cy - r * 0.48, r * 0.24, r * 0.12, 0.35);
}
// queue badge + waiting cats in front of a stall
function queueMark(x, y, s, cnt, t) { // cnt = visits so far (0,1,2)
  const cols = ['#f5b041', '#ecf0f1', '#a1887f'];
  if (cnt < 2) for (let i = 0; i < 3 - cnt; i++) {
    const qx = x + s * (0.2 + i * 0.16), qy = y + s * 0.92, b = Math.sin(t * 4 + i) * s * 0.008;
    ell(qx, qy - s * 0.05 + b, s * 0.06, s * 0.055, cols[i]);
    circ(qx, qy - s * 0.13 + b, s * 0.05, cols[i]);
    poly([qx - s * 0.05, qy - s * 0.15 + b, qx - s * 0.035, qy - s * 0.21 + b, qx - s * 0.01, qy - s * 0.17 + b], cols[i]);
    poly([qx + s * 0.05, qy - s * 0.15 + b, qx + s * 0.035, qy - s * 0.21 + b, qx + s * 0.01, qy - s * 0.17 + b], cols[i]);
  }
  const bx = x + s * 0.8, by = y + s * 0.2, r = s * 0.15;
  circ(bx, by + r * 0.12, r, 'rgba(0,0,0,.35)');
  circ(bx, by, r, cnt >= 2 ? '#2ecc71' : lg(bx, by - r, bx, by + r, ['#ff8fb1', '#e84393']));
  ring(bx, by, r, '#fff', Math.max(1.2, r * 0.14));
  textO(cnt >= 2 ? '✓' : '×' + (2 - cnt), bx, by + r * 0.05, r * 0.95, '#fff', cnt >= 2 ? '#1e8449' : '#9b1b5a', r * 0.2);
}
// pedestrian bridge: drawn over the tile; vertical street under, horizontal deck over
function bridgeUnder(x, y, s, lit) {
  tileBase(x, y, s, lit ? '#3b3350' : '#24213a');
  fillRR(x + s * 0.3, y + 2, s * 0.4, s - 4, s * 0.04, '#3a3f4f');
  for (const fy of [0.06, 0.78]) fillRR(x + s * 0.48, y + s * fy, s * 0.04, s * 0.14, 1, '#f4d03f');
}
function bridgeDeck(x, y, s, lit) {
  const dy = y + s * 0.34, dh = s * 0.32;
  fillRR(x - 1, dy + dh - s * 0.02, s + 2, s * 0.1, s * 0.03, 'rgba(0,0,0,.35)');
  fillRR(x + s * 0.12, dy + dh, s * 0.08, s * 0.24, s * 0.02, '#7f8c8d'); fillRR(x + s * 0.8, dy + dh, s * 0.08, s * 0.24, s * 0.02, '#7f8c8d');
  fillRR(x - 1, dy, s + 2, dh, s * 0.05, lg(0, dy, 0, dy + dh, lit ? ['#d5c4a1', '#b59a72'] : ['#8d8273', '#6d6356']));
  ctx.strokeStyle = lit ? 'rgba(90,60,30,.35)' : 'rgba(0,0,0,.3)'; ctx.lineWidth = Math.max(0.8, s * 0.012);
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + s * i / 6, dy + 2); ctx.lineTo(x + s * i / 6, dy + dh - 2); ctx.stroke(); }
  for (const ry of [dy - s * 0.02, dy + dh - s * 0.03]) {
    fillRR(x - 1, ry, s + 2, s * 0.05, s * 0.02, lit ? '#e74c3c' : '#7b3b36');
  }
  for (let i = 0; i <= 4; i++) { fillRR(x + s * (0.02 + i * 0.235), dy - s * 0.08, s * 0.04, s * 0.08, 1, lit ? '#c0392b' : '#6b302b'); }
  fillRR(x + s * 0.3, dy + dh * 0.22, s * 0.4, dh * 0.56, s * 0.04, lit ? '#7a3b2e' : '#4b3a3a');
  text('天橋', x + s / 2, dy + dh * 0.52, s * 0.12, lit ? '#ffe9a8' : '#b8aecb', 'center', '900');
}

/* ---------- snacks (drawn in a 100×100 box centred on 0,0) ---------- */
function stick(x1, y1, x2, y2) { line(x1, y1, x2, y2, '#c8a165', 4.5); line(x1, y1, x2, y2, '#e4c58f', 2); }
function plateOval(cy, rx, ry, c) {
  ell(0, cy + 4, rx, ry, 'rgba(0,0,0,.25)');
  ell(0, cy, rx, ry, c || '#fdfefe'); ell(0, cy, rx * 0.86, ry * 0.8, lg(0, cy - ry, 0, cy + ry, ['#eef3f7', '#ffffff']));
  ctx.beginPath(); ctx.ellipse(0, cy, rx * 0.93, ry * 0.88, 0, 0, TAU); ctx.strokeStyle = '#5d9cec'; ctx.lineWidth = 1.6; ctx.stroke();
}
function boatTray(cy, w, h) {
  poly([-w / 2, cy - h / 2, w / 2, cy - h / 2, w / 2 - 8, cy + h / 2, -w / 2 + 8, cy + h / 2], '#c49a6c');
  poly([-w / 2 + 3, cy - h / 2, w / 2 - 3, cy - h / 2, w / 2 - 10, cy + h / 2 - 4, -w / 2 + 10, cy + h / 2 - 4], '#e2c08d');
  ctx.strokeStyle = 'rgba(120,80,40,.3)'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * w / 6, cy - h / 2); ctx.lineTo(i * w / 7, cy + h / 2 - 4); ctx.stroke(); }
}
function bowlBack(ry, tint) { // ry = half-height of the opening
  ry = ry || 16; tint = tint || '#3d7cc9';
  ell(0, 36, 40, 8, 'rgba(0,0,0,.25)');
  path(() => { ctx.moveTo(-45, -2); ctx.quadraticCurveTo(-43, 36, -16, 38); ctx.lineTo(16, 38); ctx.quadraticCurveTo(43, 36, 45, -2); ctx.closePath(); }, lg(-45, 0, 45, 0, ['#d6e4f0', '#ffffff', '#c3d5e6']));
  ctx.strokeStyle = tint; ctx.lineWidth = 2.2;
  ctx.beginPath(); for (let i = 0; i <= 12; i++) { const x = -38 + i * 76 / 12, y = 16 + (i % 2 ? 4 : 0); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  for (let i = 0; i < 5; i++) circ(-28 + i * 14, 27, 1.6, tint);
  fillRR(-14, 35, 28, 6, 2, '#c3d5e6');
  ell(0, -2, 45, ry, '#f2f6fa'); ctx.beginPath(); ctx.ellipse(0, -2, 45, ry, 0, 0, TAU); ctx.strokeStyle = '#b9c9da'; ctx.lineWidth = 1.2; ctx.stroke();
}
function bowlFill(c, ry) { ell(0, -1, 40.5, (ry || 16) - 3, c); }
const SN = {
  cup(p) {
    const hot = p.hot;
    ell(0, 44, 26, 5, 'rgba(0,0,0,.25)');
    const cup = () => { ctx.moveTo(-30, -26); ctx.lineTo(30, -26); ctx.lineTo(22, 42); ctx.quadraticCurveTo(0, 46, -22, 42); ctx.closePath(); };
    if (hot) {
      path(cup, lg(-30, 0, 30, 0, ['#e9dcc7', '#fffaf0', '#d8c7ab']));
      path(() => { ctx.moveTo(-28, -2); ctx.lineTo(28, -2); ctx.lineTo(25, 22); ctx.lineTo(-25, 22); ctx.closePath(); }, '#a0522d');
      paw(0, 10, 11, '#f5deb3');
      ell(0, -26, 31, 6, '#cfa57a'); ell(0, -26, 27, 4.5, p.liq);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-12 + i * 12, -34); ctx.bezierCurveTo(-18 + i * 12, -42, -6 + i * 12, -46, -12 + i * 12, -56); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke(); }
      return;
    }
    // straw first (behind the lid film it pokes through)
    ctx.save(); ctx.translate(8, -26); ctx.rotate(0.28);
    fillRR(-4, -40, 8, 46, 3, '#fff'); for (let i = 0; i < 5; i++) fillRR(-4, -38 + i * 9, 8, 4, 1, p.lid);
    ctx.restore();
    path(cup, 'rgba(235,245,255,.55)');
    ctx.save(); path(cup); ctx.clip();
    ctx.fillStyle = lg(0, -20, 0, 44, [shade(p.liq, 0.25), p.liq, shade(p.liq, -0.25)]); ctx.fillRect(-32, -18, 64, 64);
    if (p.pearl) for (let i = 0; i < 14; i++) { const px = -18 + (i % 5) * 9 + (i > 9 ? 4 : 0), py = 36 - Math.floor(i / 5) * 8; circ(px, py, 4.6, '#2b1a14'); circ(px - 1.5, py - 1.5, 1.3, 'rgba(255,255,255,.6)'); }
    if (p.ice) for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(-14 + i * 10, -10 + (i % 2) * 10); ctx.rotate(i * 0.6); fillRR(-6, -6, 12, 12, 2.5, 'rgba(255,255,255,.45)'); ctx.restore(); }
    if (p.aiyu) for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(-16 + (i % 3) * 14, 6 + Math.floor(i / 3) * 10); ctx.rotate(i); fillRR(-5, -4, 10, 8, 2, 'rgba(255,252,220,.5)'); ctx.restore(); }
    ctx.restore();
    if (p.lemon) { circ(-20, -26, 11, '#f7dc6f'); circ(-20, -26, 9, '#fcf3a8'); for (let i = 0; i < 6; i++) line(-20, -26, -20 + Math.cos(i) * 8, -26 + Math.sin(i) * 8, '#f4d03f', 1.2); }
    // lid film with paw logo
    ell(0, -26, 31, 6.5, shade(p.lid, -0.15)); ell(0, -26.5, 28, 5, p.lid); paw(-8, -26.5, 4.5, 'rgba(255,255,255,.8)');
    // label and gloss
    fillRR(-17, 4, 34, 15, 4, 'rgba(255,255,255,.85)'); text('喵', 0, 11.5, 11, shade(p.lid, -0.3), 'center', '900');
    ctx.globalAlpha = 0.5; fillRR(-24, -18, 5, 54, 3, '#fff'); ctx.globalAlpha = 1;
  },
  skewer(p) {
    const k = p.k;
    if (k === 'sausage') {
      stick(-34, 36, 30, -30);
      ctx.save(); ctx.rotate(-0.8);
      fillRR(-36, -10, 66, 20, 10, lg(0, -10, 0, 10, ['#e8705c', '#b03a2e', '#7b241c'])); fillRR(-32, -7, 58, 5, 3, 'rgba(255,200,180,.45)');
      for (let i = 0; i < 5; i++) line(-24 + i * 11, -8, -28 + i * 11, 8, 'rgba(90,20,10,.55)', 2.4);
      ctx.restore();
      ell(26, 26, 9, 11, '#f8f4e6'); ell(24, 24, 3, 5, '#fff'); line(26, 15, 27, 11, '#c9b98d', 2);
    } else if (k === 'tanghulu') {
      stick(0, 46, 0, -48);
      for (let i = 0; i < 5; i++) { const y = 26 - i * 15; circ(0, y, 11.5, lg(-10, y - 10, 10, y + 10, ['#ff6b6b', '#c0392b', '#7b1a12'])); shine(-4, y - 5, 3.5, 2, 0.8); circ(5, y + 7, 1.6, 'rgba(255,255,255,.6)'); }
      path(() => { ctx.moveTo(-9, 34); ctx.quadraticCurveTo(-11, 42, -7, 44); ctx.quadraticCurveTo(-4, 40, -6, 34); }, 'rgba(255,220,200,.7)');
    } else if (k === 'squid' || k === 'squidlet') {
      const n = k === 'squid' ? 1 : 3;
      stick(0, 48, 0, -46);
      for (let i = 0; i < n; i++) {
        const sy = n === 1 ? -6 : -24 + i * 22, sc = n === 1 ? 1 : 0.55;
        ctx.save(); ctx.translate(0, sy); ctx.scale(sc, sc);
        poly([-16, -30, 0, -44, 16, -30], '#c0612b');
        fillRR(-18, -32, 36, 46, 14, lg(-18, 0, 18, 0, ['#e67e22', '#f0a04b', '#d35400']));
        for (let j = 0; j < 4; j++) line(-12, -20 + j * 9, 12, -24 + j * 9, 'rgba(110,40,0,.5)', 2.4);
        for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.moveTo(-14 + j * 5.6, 12); ctx.quadraticCurveTo(-16 + j * 6 + Math.sin(j) * 6, 26, -12 + j * 5, 34); ctx.strokeStyle = '#d35400'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke(); }
        shine(-8, -18, 4, 8, 0.4);
        ctx.restore();
      }
    } else if (k === 'meat') {
      stick(-36, 36, 34, -34);
      const cols = [['#8e4b2a', '#5e2d16'], ['#58a14b', '#2f6b28'], ['#8e4b2a', '#5e2d16'], ['#f4ecd2', '#d9c9a0'], ['#8e4b2a', '#5e2d16']];
      cols.forEach(([a, b], i) => { const t = -24 + i * 12; ctx.save(); ctx.translate(t, -t); ctx.rotate(-0.8 + i * 0.2); fillRR(-9, -9, 18, 18, 4, lg(-9, -9, 9, 9, [a, b])); if (a === '#8e4b2a') { line(-6, -2, 6, -2, 'rgba(30,10,0,.5)', 2); speckle(-7, -7, 14, 14, 4, '#c0392b', 0.8, 1.3, i); } ctx.restore(); });
    } else if (k === 'drumstick') {
      stick(4, 48, 4, -10);
      ell(2, -14, 24, 28, lg(-20, -40, 20, 10, ['#f5c26b', '#d68910', '#9c640c'])); speckle(-16, -38, 34, 46, 30, 'rgba(255,240,180,.55)', 0.7, 1.6, 8);
      fillRR(-6, 12, 18, 10, 4, '#f0e1c0'); shine(-8, -26, 6, 9, 0.35);
    } else if (k === 'mochi') {
      stick(0, 48, 0, -48);
      for (let i = 0; i < 3; i++) { const y = 22 - i * 24; ell(0, y, 17, 12, lg(0, y - 12, 0, y + 12, ['#fffdf7', '#f2e6cf'])); ell(-5, y - 4, 5, 3, 'rgba(160,100,40,.55)'); ell(7, y + 3, 4, 2.5, 'rgba(160,100,40,.5)'); shine(-7, y - 6, 4, 2, 0.8); }
      path(() => { ctx.moveTo(-6, 30); ctx.quadraticCurveTo(-10, 42, -4, 46); ctx.quadraticCurveTo(0, 40, 0, 30); }, '#fffaf0');
    }
  },
  corn() {
    stick(0, 48, 0, 30);
    ctx.save(); ctx.rotate(0.3);
    ell(0, -6, 18, 40, lg(-18, 0, 18, 0, ['#b9770e', '#e5a52a', '#9a5b05']));
    for (let r = 0; r < 10; r++) for (let c = 0; c < 4; c++) { const y = -38 + r * 7.2, x = -10 + c * 6.6, w = Math.cos((y + 6) / 42) * 1; ell(x * w, y, 3.1 * w, 3.2, shade('#e59e1f', (c === 1 || c === 2) ? 0.12 : -0.15)); ell(x * w - 0.8, y - 1, 1, 1, 'rgba(255,255,255,.4)'); }
    ctx.strokeStyle = 'rgba(80,30,0,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(14, -24); ctx.moveTo(-15, 8); ctx.lineTo(15, 4); ctx.stroke();
    ctx.restore();
    speckle(-14, -40, 28, 70, 10, '#2ecc71', 0.8, 1.4, 3);
  },
  cutlet() {
    // giant fried chicken in a paper bag
    blob(0, -14, 38, lg(-30, -50, 30, 20, ['#f7c46c', '#d68910', '#a0620a']), 21, 12, 0.13);
    speckle(-30, -46, 60, 56, 70, 'rgba(255,235,170,.65)', 0.6, 1.8, 2);
    speckle(-30, -46, 60, 56, 30, 'rgba(120,60,0,.4)', 0.6, 1.4, 5);
    speckle(-24, -40, 48, 40, 14, '#c0392b', 0.6, 1.1, 9); // chili powder
    shine(-14, -32, 9, 5, 0.3);
    path(() => { ctx.moveTo(-36, 0); ctx.lineTo(36, 0); ctx.lineTo(30, 44); ctx.lineTo(-30, 44); ctx.closePath(); }, lg(0, 0, 0, 44, ['#fbeee0', '#eadbc8']));
    for (let i = 0; i < 4; i++) fillRR(-36 + i * 18 + 4, 0, 8, 44, 0, 'rgba(231,76,60,.75)');
    path(() => { ctx.moveTo(-36, 0); for (let i = 0; i <= 8; i++) ctx.lineTo(-36 + i * 9, i % 2 ? 5 : 0); ctx.lineTo(36, 0); }, '#fff');
    fillRR(-14, 16, 28, 16, 6, '#fff'); text('雞排', 0, 24.5, 11, '#c0392b', 'center', '900');
  },
  bag(p) {
    const k = p.k;
    const bucket = k === 'popcorn2';
    // contents (drawn first, peeking over the rim)
    if (k === 'popcorn') {
      for (let i = 0; i < 9; i++) blob(-24 + (i % 5) * 12 + (i > 4 ? 6 : 0), -10 - (i > 4 ? 10 : 0) + hash(i, 4) * 4, 9, lg(0, -26, 0, 0, ['#f8c471', '#d68910']), i + 30, 7, 0.28);
      speckle(-28, -30, 56, 26, 30, 'rgba(255,240,190,.6)', 0.6, 1.5, 11);
      for (let i = 0; i < 4; i++) ell(-20 + i * 14, -22 + (i % 2) * 6, 5, 3, '#1e8449', i);
      stick(14, 0, 30, -40);
    } else if (k === 'balls') {
      for (let i = 0; i < 10; i++) { const bx = -24 + (i % 5) * 12 + (i > 4 ? 6 : 0), by = -6 - (i > 4 ? 11 : 0); circ(bx, by, 7.5, lg(bx - 5, by - 6, bx + 5, by + 6, [shade(p.c, 0.35), p.c, shade(p.c, -0.25)])); shine(bx - 2.5, by - 3, 2.4, 1.4, 0.75); if (p.sesame) speckle(bx - 5, by - 5, 10, 10, 4, '#fffaf0', 0.4, 0.8, i); }
      stick(-10, 0, -24, -38);
    } else if (k === 'wing') {
      for (const [x, r] of [[-12, -0.4], [12, 0.4]]) { ctx.save(); ctx.translate(x, -14); ctx.rotate(r); ell(0, 0, 11, 20, lg(0, -20, 0, 20, ['#f0b04b', '#c56b0c'])); ell(0, -16, 7, 7, '#d98a1c'); shine(-4, -6, 3, 6, 0.4); speckle(-8, -16, 16, 32, 10, 'rgba(120,40,0,.4)', 0.6, 1.2, x); ctx.restore(); }
    } else if (k === 'chestnut') {
      for (let i = 0; i < 9; i++) { const bx = -24 + (i % 5) * 12 + (i > 4 ? 6 : 0), by = -6 - (i > 4 ? 11 : 0); ctx.save(); ctx.translate(bx, by); ctx.rotate(i); path(() => { ctx.moveTo(0, -8); ctx.quadraticCurveTo(9, -3, 7, 6); ctx.quadraticCurveTo(0, 9, -7, 6); ctx.quadraticCurveTo(-9, -3, 0, -8); }, lg(0, -8, 0, 8, ['#8e4b2a', '#4a2511'])); ell(0, 5, 6, 2.2, '#c9a27e'); shine(-2.5, -3, 2, 1.2, 0.7); ctx.restore(); }
    } else if (k === 'popcorn2') {
      for (let i = 0; i < 14; i++) { const bx = -26 + (i % 6) * 10.5 + (i > 5 ? 5 : 0), by = -22 - (i > 5 ? 9 : 0) - (i > 11 ? 8 : 0); blob(bx, by, 7, i % 3 ? '#fff8e7' : '#e8b04b', i + 50, 6, 0.35); }
    }
    // the bag itself
    if (bucket) {
      path(() => { ctx.moveTo(-34, -20); ctx.lineTo(34, -20); ctx.lineTo(25, 44); ctx.lineTo(-25, 44); ctx.closePath(); }, '#fff');
      ctx.save(); path(() => { ctx.moveTo(-34, -20); ctx.lineTo(34, -20); ctx.lineTo(25, 44); ctx.lineTo(-25, 44); ctx.closePath(); }); ctx.clip();
      for (let i = 0; i < 5; i++) poly([-34 + i * 16, -20, -26 + i * 16, -20, -20 + i * 13, 44, -27 + i * 13, 44], '#e74c3c'); ctx.restore();
      fillRR(-15, 4, 30, 18, 8, '#fff'); text('爆米花', 0, 13, 8.5, '#c0392b', 'center', '900');
    } else {
      path(() => { ctx.moveTo(-34, -6); ctx.lineTo(34, -6); ctx.lineTo(30, 44); ctx.lineTo(-30, 44); ctx.closePath(); }, lg(-34, 0, 34, 0, ['#c8a274', '#e2c597', '#b58b5a']));
      path(() => { ctx.moveTo(-34, -6); for (let i = 0; i <= 10; i++) ctx.lineTo(-34 + i * 6.8, i % 2 ? -1 : -6); ctx.lineTo(34, -2); ctx.lineTo(-34, -2); }, '#a97d4f');
      ctx.strokeStyle = 'rgba(120,80,40,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(-12, 44); ctx.moveTo(14, -2); ctx.lineTo(13, 44); ctx.stroke();
      circ(0, 20, 12, '#fff'); paw(0, 21, 8, '#e67e22');
    }
  },
  plate(p) {
    const k = p.k;
    if (k === 'oyster') {
      plateOval(8, 46, 28);
      blob(0, 4, 32, lg(0, -20, 0, 26, ['#f9e79f', '#e9c46a']), 3, 11, 0.12);
      ell(0, 4, 26, 15, 'rgba(255,255,255,.2)');
      for (let i = 0; i < 6; i++) ell(-18 + i * 7, 2 + (i % 2) * 8, 6, 4, '#2e8b57', i);
      for (let i = 0; i < 5; i++) { ell(-16 + i * 8, -4 + (i % 2) * 10, 4.5, 3.4, '#b8b2a7'); shine(-17 + i * 8, -5 + (i % 2) * 10, 1.5, 1, 0.7); }
      ctx.beginPath(); for (let i = 0; i <= 20; i++) { const x = -26 + i * 2.6, y = -6 + Math.sin(i * 1.1) * 7; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = '#e8553a'; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = '#ff7f50'; ctx.lineWidth = 2; ctx.stroke();
    } else if (k === 'tofu') {
      bowlBack(15, '#c0392b'); bowlFill(lg(0, -14, 0, 10, ['#e74c3c', '#a93226']), 15);
      for (let i = 0; i < 4; i++) { const x = -22 + i * 14, y = -12 + (i % 2) * 6; fillRR(x - 8, y - 8, 16, 14, 3, lg(x, y - 8, x, y + 6, ['#f0c05a', '#c27c0e'])); speckle(x - 7, y - 7, 14, 4, 3, '#7a4a10', 0.6, 1, i); }
      ell(16, -18, 8, 5, '#a2d9a0'); speckle(0, -24, 34, 10, 10, '#c0392b', 0.8, 1.6, 4); ell(-20, -20, 7, 3, '#27ae60');
    } else if (k === 'hotdog') {
      boatTray(18, 92, 26);
      ctx.save(); ctx.rotate(-0.08);
      fillRR(-42, -10, 84, 30, 14, lg(0, -10, 0, 20, ['#fdfaf2', '#e8dcc4'])); speckle(-38, -8, 76, 26, 50, 'rgba(200,180,150,.7)', 0.8, 1.5, 6);
      fillRR(-40, -6, 80, 14, 7, lg(0, -6, 0, 8, ['#e8705c', '#a93226'])); for (let i = 0; i < 6; i++) line(-30 + i * 12, -5, -33 + i * 12, 6, 'rgba(90,20,10,.5)', 2);
      for (let i = 0; i < 5; i++) ell(-28 + i * 14, -6, 5, 2.5, '#7dcea0', 0.2);
      ctx.restore();
      ctx.beginPath(); for (let i = 0; i <= 16; i++) { const x = -34 + i * 4.2, y = -8 + Math.sin(i * 1.4) * 3; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = '#f39c12'; ctx.lineWidth = 2.4; ctx.stroke();
    } else if (k === 'takoyaki') {
      boatTray(10, 92, 50);
      for (let i = 0; i < 6; i++) { const x = -26 + (i % 3) * 26, y = -2 + Math.floor(i / 3) * 18; circ(x, y, 12, lg(x - 10, y - 10, x + 10, y + 10, ['#e5a95a', '#a8651f'])); ell(x, y - 3, 9, 6, '#6e3b16'); shine(x - 4, y - 6, 3, 1.6, 0.6); }
      ctx.beginPath(); for (let i = 0; i <= 14; i++) { const x = -36 + i * 5.2, y = -6 + (i % 2 ? 6 : -4) + (i > 7 ? 16 : 0) * 0; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = '#fffbe6'; ctx.lineWidth = 2.2; ctx.stroke();
      speckle(-36, -14, 72, 34, 26, '#4caf50', 0.5, 1, 7);
      for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(-30 + i * 9, -12 + (i % 3) * 10); ctx.rotate(i * 0.9); fillRR(-4, -2, 8, 4, 1, 'rgba(240,190,150,.85)'); ctx.restore(); }
    } else if (k === 'potato') {
      plateOval(18, 44, 22, '#fff');
      ell(0, 4, 34, 24, lg(-30, -20, 30, 24, ['#d7a86e', '#9c6b38'])); speckle(-30, -16, 60, 40, 20, 'rgba(90,50,20,.4)', 0.8, 1.6, 5);
      ell(0, 0, 25, 15, '#fff3c4'); blob(0, -4, 20, '#f9d34c', 13, 9, 0.25);
      speckle(-16, -14, 32, 18, 10, '#f39c12', 1.6, 2.4, 2); speckle(-16, -14, 32, 18, 7, '#c0392b', 1.2, 2, 9); speckle(-14, -14, 28, 16, 8, '#27ae60', 0.8, 1.4, 4);
      path(() => { ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-4, 14, 2, 18); }, null, '#f9d34c', 3);
    } else if (k === 'shrimp') {
      plateOval(12, 46, 26);
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-20 + i * 20, 4 + (i % 2) * 4); ctx.rotate(-0.4); fillRR(-9, -20, 18, 40, 8, lg(-9, 0, 9, 0, ['#f5c26b', '#d68910', '#b9770e'])); for (let j = 0; j < 4; j++) line(-7, -14 + j * 9, 7, -12 + j * 9, 'rgba(140,80,0,.35)', 1.6); ell(0, -20, 6, 4, '#f6ddcc'); ctx.restore(); }
      blob(30, -6, 7, '#7dcea0', 3, 7, 0.2);
    } else if (k === 'coffin') {
      plateOval(20, 46, 22);
      fillRR(-30, -8, 60, 36, 6, lg(0, -8, 0, 28, ['#f4c573', '#c98a2c'])); speckle(-28, -6, 56, 32, 16, 'rgba(255,240,190,.6)', 0.6, 1.4, 2);
      fillRR(-24, -8, 48, 14, 4, '#fdf2d6'); speckle(-20, -6, 40, 8, 10, '#e67e22', 1.2, 2, 3); speckle(-20, -6, 40, 8, 8, '#27ae60', 1, 1.6, 6);
      ctx.save(); ctx.translate(0, -12); ctx.rotate(-0.25); fillRR(-30, -16, 60, 12, 5, lg(0, -16, 0, -4, ['#f8d08a', '#d39a3a'])); ctx.restore();
    } else if (k === 'steak') {
      fillRR(-48, -4, 96, 46, 10, '#8d6e63'); fillRR(-46, -2, 92, 42, 8, '#a1887f');
      ell(0, 14, 42, 22, '#222'); ell(0, 13, 38, 19, lg(0, -6, 0, 32, ['#3a3a3a', '#111']));
      blob(-8, 10, 18, lg(-20, -6, 4, 26, ['#8b4a2b', '#5a2c14']), 6, 9, 0.15); line(-20, 4, 2, 14, 'rgba(30,10,0,.55)', 2.5); line(-18, 12, 0, 20, 'rgba(30,10,0,.55)', 2.5);
      blob(20, 4, 11, '#fff', 8, 9, 0.2); circ(21, 4, 5, lg(17, 0, 25, 8, ['#ffd54f', '#f39c12']));
      ctx.strokeStyle = '#e8c27a'; ctx.lineWidth = 2.4; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(16, 22, 6 + i * 2, 3.3, 5.6); ctx.stroke(); }
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 18, -8); ctx.bezierCurveTo(-26 + i * 18, -18, -14 + i * 18, -22, -20 + i * 18, -32); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.stroke(); }
    } else if (k === 'bourou') {
      path(() => { ctx.moveTo(-44, 8); ctx.lineTo(40, -6); ctx.lineTo(46, 30); ctx.lineTo(-38, 40); ctx.closePath(); }, '#fdfaf2');
      for (let i = 0; i < 7; i++) { ctx.save(); ctx.translate(-26 + i * 9, 10 + (i % 3) * 4); ctx.rotate(-0.5 + hash(i, 2) * 0.8); fillRR(-5, -18, 10, 34, 5, lg(-5, 0, 5, 0, ['#f0b04b', '#c97a12'])); speckle(-4, -16, 8, 30, 8, 'rgba(255,240,190,.6)', 0.5, 1.2, i); ctx.restore(); }
      speckle(-30, -10, 60, 14, 10, '#c0392b', 0.6, 1, 3);
    }
  },
  bowl(p) {
    const k = p.k;
    const tint = { rice: '#c0392b', douhua: '#e84393', wagui: '#8e5a2b', taro: '#8e44ad', fenyuan: '#16a085', luwei: '#d35400', geng: '#27ae60', saltchicken: '#f39c12' }[k];
    bowlBack(16, tint);
    const top = { herb: '#5d3a1a', misua: '#8e4b2a', rice: '#fdfaf2', beef: '#e9d8a6', douhua: '#f3e6c4', wagui: '#b07a4a', taro: '#d4a373', congee: '#f6f1e1', saltchicken: '#f6e7c1', luwei: '#7b3f1e', geng: '#8d5a2b', fenyuan: '#e9c29b' }[k];
    bowlFill(lg(0, -16, 0, 12, [shade(top, 0.18), top, shade(top, -0.12)]));
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, -1, 40.5, 13, 0, 0, TAU); ctx.clip();
    ctx.translate(0, -1); ctx.scale(1.08, 1.55); ctx.translate(0, 1.5); // contents seen from a bit higher up
    if (k === 'herb') { for (let i = 0; i < 3; i++) { fillRR(-24 + i * 16, -8, 14, 9, 4, '#a0522d'); fillRR(-21 + i * 16, -6, 8, 3, 1, '#f0e0d0'); } speckle(-30, -8, 60, 10, 8, '#e74c3c', 1.2, 1.8, 3); }
    if (k === 'misua') { for (let i = 0; i < 4; i++) { ell(-20 + i * 13, -4 + (i % 2) * 3, 5, 3.5, '#b8b2a7'); } speckle(-30, -8, 60, 10, 12, '#27ae60', 1, 1.6, 5); }
    if (k === 'rice') { speckle(-36, -8, 72, 12, 40, '#fff', 1, 1.6, 2); blob(-4, -4, 16, lg(0, -12, 0, 6, ['#8b4513', '#4a2208']), 4, 9, 0.25); shine(-8, -7, 5, 2, 0.5); fillRR(14, -7, 14, 6, 2, '#f7dc6f'); fillRR(18, -3, 12, 5, 2, '#f4d03f'); }
    if (k === 'beef') { for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(-20 + i * 13, -3); ctx.rotate(i); ell(0, 0, 9, 5, '#e79a9a'); ell(-2, -1, 4, 2, '#f5c6c6'); ctx.restore(); } for (let i = 0; i < 5; i++) line(-14 + i * 7, -6, -10 + i * 7, -1, '#f7dc6f', 1.4); }
    if (k === 'douhua') { speckle(-30, -8, 60, 10, 12, '#b9770e', 1.6, 2.4, 3); for (let i = 0; i < 3; i++) circ(-16 + i * 15, -3, 4, '#d35400'); ctx.globalAlpha = .4; ell(8, -3, 20, 4, '#8e5a2b'); ctx.globalAlpha = 1; }
    if (k === 'wagui') { ell(0, -3, 26, 6, '#6e3b16'); ell(-4, -5, 6, 2, '#f7dc6f'); ell(8, -2, 5, 2, '#d35400'); }
    if (k === 'taro') { const c = ['#9b59b6', '#f39c12', '#fdfefe', '#a569bd', '#f5b041']; for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(-28 + i * 7, -5 + (i % 2) * 4); ctx.rotate(i); fillRR(-4, -3, 8, 6, 2.5, c[i % 5]); ctx.restore(); } }
    if (k === 'congee') { for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(-14 + i * 20, -3, 6, 0.3, 3.4); ctx.strokeStyle = '#ff8a65'; ctx.lineWidth = 3.5; ctx.stroke(); } ell(18, -4, 6, 4, '#bfa98f'); speckle(-30, -8, 60, 10, 14, '#27ae60', 0.8, 1.4, 2); }
    if (k === 'saltchicken') { for (let i = 0; i < 3; i++) ell(-20 + i * 16, -4, 7, 5, '#fff3dc'); blob(14, -5, 5, '#27ae60', 2, 7, 0.3); speckle(-20, -8, 30, 8, 8, '#f4d03f', 1.4, 2, 7); }
    if (k === 'luwei') { ell(-16, -4, 7, 5, '#5d2e0f'); ell(-16, -5, 3, 2, '#f7dc6f'); fillRR(0, -8, 12, 8, 2, '#c9822c'); ell(22, -3, 8, 4, '#2e8b57'); }
    if (k === 'geng') { ctx.globalAlpha = .4; ell(0, -3, 24, 5, '#c08552'); ctx.globalAlpha = 1; speckle(-24, -6, 48, 8, 10, '#4e342e', 1.2, 2, 4); blob(10, -4, 5, '#2e7d32', 5, 6, 0.3); }
    if (k === 'fenyuan') { for (let i = 0; i < 6; i++) { circ(-24 + i * 10, -3, 5.5, 'rgba(255,250,240,.55)'); circ(-24 + i * 10, -3, 2.4, '#6e2c00'); } speckle(-30, -8, 60, 10, 6, 'rgba(255,255,255,.6)', 1.6, 2.6, 2); }
    ctx.restore();
    shine(-26, 6, 4, 10, 0.5);
    if (['herb', 'beef', 'geng', 'misua', 'congee'].includes(k)) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 14, -12); ctx.bezierCurveTo(-20 + i * 14, -22, -8 + i * 14, -28, -14 + i * 14, -40); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke(); }
    if (k === 'taro' || k === 'fenyuan') { fillRR(18, -40, 6, 36, 3, '#e8e8e8'); ell(21, -4, 7, 4, '#d0d0d0'); }
  },
  bun(p) {
    const k = p.k;
    if (k === 'shengjian') {
      plateOval(18, 46, 22);
      for (let i = 0; i < 3; i++) { const x = -24 + i * 24, y = 4 + (i % 2) * -6; ell(x, y + 8, 15, 7, '#a0522d'); ell(x, y, 15, 12, lg(x, y - 12, x, y + 10, ['#fffdf5', '#efe3c8'])); speckle(x - 10, y - 10, 20, 10, 8, '#3e2723', 0.5, 1, i); speckle(x - 9, y - 10, 18, 10, 4, '#27ae60', 0.9, 1.4, i + 9); for (let j = 0; j < 5; j++) line(x, y - 11, x - 8 + j * 4, y - 4, 'rgba(180,150,110,.4)', 1); }
    } else if (k === 'pepper') {
      ell(0, 30, 38, 8, 'rgba(0,0,0,.25)');
      ell(0, 8, 38, 28, lg(-30, -20, 30, 36, ['#f0c27b', '#c98b3c', '#8e5a1f'])); ell(0, 0, 30, 18, 'rgba(255,255,255,.12)');
      speckle(-28, -16, 56, 34, 60, '#fff8e0', 0.6, 1.4, 3); ell(-8, -4, 9, 5, 'rgba(90,40,10,.45)', -0.4);
      path(() => { ctx.moveTo(6, -6); ctx.lineTo(30, 4); ctx.lineTo(24, 22); ctx.lineTo(4, 14); ctx.closePath(); }, '#6d4c41'); speckle(8, -2, 18, 18, 10, '#2e7d32', 0.8, 1.6, 5);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-12 + i * 12, -26); ctx.bezierCurveTo(-18 + i * 12, -34, -6 + i * 12, -40, -12 + i * 12, -50); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke(); }
    } else if (k === 'wrap') {
      ctx.save(); ctx.rotate(-0.35);
      fillRR(-18, -44, 36, 92, 16, lg(-18, 0, 18, 0, ['#f6e2b3', '#fbf0d5', '#e8cf98'])); speckle(-16, -40, 32, 84, 24, 'rgba(180,120,50,.4)', 1, 2.2, 6);
      fillRR(-14, -40, 28, 20, 8, '#e9c46a'); for (let i = 0; i < 5; i++) line(-12, -38 + i * 4, 12, -38 + i * 4, '#c98b3c', 1.2);
      ell(0, -30, 10, 3, '#27ae60'); fillRR(-20, 10, 40, 30, 4, '#fff'); text('餅', 0, 25, 14, '#c0392b', 'center', '900');
      ctx.restore();
    } else if (k === 'scallion' || k === 'congbing') {
      if (k === 'scallion') {
        path(() => { ctx.moveTo(-40, -10); ctx.lineTo(40, -10); ctx.lineTo(34, 44); ctx.lineTo(-34, 44); ctx.closePath(); }, '#fdfaf2');
        blob(0, -16, 34, lg(0, -46, 0, 10, ['#f6d28b', '#d49a3a']), 7, 12, 0.08); ell(0, -16, 26, 14, '#f9e3a3');
        for (let i = 0; i < 4; i++) ctx.beginPath(), ctx.arc(0, -16, 6 + i * 6, 0.2, 2.6), ctx.strokeStyle = 'rgba(160,100,20,.35)', ctx.lineWidth = 1.6, ctx.stroke();
        speckle(-24, -30, 48, 26, 20, '#2ecc71', 1, 1.8, 3); ell(10, -12, 10, 7, '#fff'); circ(12, -12, 4, '#f5b041');
        fillRR(-16, 14, 32, 14, 4, '#e74c3c'); text('加蛋', 0, 21, 9, '#fff', 'center', '900');
      } else {
        ell(0, 30, 40, 8, 'rgba(0,0,0,.25)');
        ell(0, 10, 40, 24, lg(0, -14, 0, 34, ['#f3c06b', '#b97a1f'])); ell(0, 6, 34, 18, lg(0, -12, 0, 24, ['#f9dc96', '#e0a548']));
        speckle(-30, -10, 60, 30, 70, '#2ecc71', 1, 2.2, 8); speckle(-30, -10, 60, 30, 30, '#a9dfbf', 0.8, 1.6, 2);
        shine(-16, -4, 8, 3, 0.35);
      }
    }
  },
  cake(p) {
    if (p.k === 'wheel') {
      for (const [x, y, cut] of [[-14, 10, 0], [16, -2, 1]]) {
        ell(x, y + 18, 26, 6, 'rgba(0,0,0,.2)');
        fillRR(x - 26, y - 4, 52, 22, 10, lg(0, y - 4, 0, y + 18, ['#d68910', '#a0620a']));
        ell(x, y - 4, 26, 10, lg(x - 20, y - 14, x + 20, y + 6, ['#f7c46c', '#e09a2c'])); ring(x, y - 4, 15, 'rgba(140,80,0,.35)', 1.5);
        shine(x - 10, y - 8, 7, 2.5, 0.5);
        if (cut) { path(() => { ctx.moveTo(x, y - 4); ctx.lineTo(x + 26, y - 4); ctx.lineTo(x + 26, y + 14); ctx.lineTo(x, y + 18); ctx.closePath(); }, '#6e2c1f'); speckle(x + 4, y - 2, 20, 16, 12, '#8e3b2a', 1, 2, 3); }
      }
    } else {
      path(() => { ctx.moveTo(-36, -4); ctx.lineTo(36, -4); ctx.lineTo(30, 44); ctx.lineTo(-30, 44); ctx.closePath(); }, lg(-34, 0, 34, 0, ['#c8a274', '#e2c597', '#b58b5a']));
      for (let i = 0; i < 4; i++) {
        const x = -21 + (i % 2) * 22 + (i > 1 ? 10 : 0), y = -14 - (i > 1 ? 16 : 0);
        ctx.save(); ctx.translate(x, y);
        poly([-11, -6, -8, -16, -3, -9], '#e09a2c'); poly([11, -6, 8, -16, 3, -9], '#e09a2c');
        ell(0, 0, 12, 11, lg(0, -11, 0, 11, ['#f7c46c', '#d68910']));
        circ(-4, -1, 1.5, '#7a4a10'); circ(4, -1, 1.5, '#7a4a10'); ctx.beginPath(); ctx.arc(0, 3, 2, 0.2, Math.PI - 0.2); ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 1; ctx.stroke();
        shine(-5, -6, 3, 1.6, 0.5); ctx.restore();
      }
      circ(0, 22, 11, '#fff'); paw(0, 23, 7, '#e67e22');
    }
  },
  ice(p) {
    const k = p.k;
    if (k === 'cotton') {
      stick(0, 48, 0, 0);
      blob(0, -16, 32, rg(-10, -26, 4, 40, ['#ffe0f0', '#ffb3d6', '#f78fc0']), 4, 12, 0.18);
      blob(-12, -26, 14, 'rgba(255,240,250,.7)', 9, 8, 0.25); blob(14, -10, 10, 'rgba(255,200,230,.7)', 3, 8, 0.25);
      return;
    }
    if (k === 'roll') {
      ctx.save(); ctx.rotate(-0.2);
      fillRR(-26, -22, 52, 60, 12, lg(-26, 0, 26, 0, ['#fbf3df', '#fffaf0', '#efe0bd']));
      for (const [x, c] of [[-11, '#f8c8dc'], [0, '#fffdf5'], [11, '#c8e6c9']]) { circ(x, -24, 11, c); shine(x - 4, -28, 3, 1.5, 0.7); }
      speckle(-24, -30, 48, 20, 30, '#d4a056', 0.8, 1.8, 3); speckle(-22, -36, 44, 12, 6, '#27ae60', 1, 1.8, 5);
      ctx.restore();
      return;
    }
    // shaved ice bowl
    bowlBack(14, k === 'mango' ? '#f39c12' : '#8e5a2b');
    const mound = k === 'mango' ? '#fff3cd' : '#f3e4d0';
    blob(0, -22, 34, lg(0, -56, 0, 0, ['#ffffff', mound]), 12, 14, 0.12);
    speckle(-26, -48, 52, 40, 30, 'rgba(255,255,255,.9)', 0.6, 1.4, 4);
    if (k === 'mango') {
      for (let i = 0; i < 10; i++) { ctx.save(); ctx.translate(-22 + (i % 5) * 11, -34 + Math.floor(i / 5) * 14 + (i % 2) * 3); ctx.rotate(i); fillRR(-5.5, -5.5, 11, 11, 2.5, lg(-5, -5, 5, 5, ['#ffd54f', '#f39c12'])); shine(-2, -2, 2, 1, 0.6); ctx.restore(); }
      path(() => { ctx.moveTo(-20, -46); ctx.quadraticCurveTo(0, -38, 20, -46); }, null, 'rgba(255,255,245,.95)', 3);
      circ(0, -50, 10, '#fff8dc'); shine(-3, -53, 3, 1.5, 0.8);
    } else {
      ctx.globalAlpha = 0.85; blob(0, -32, 26, '#7b3f1e', 2, 10, 0.25); ctx.globalAlpha = 1;
      for (let i = 0; i < 7; i++) { circ(-18 + i * 6, -22 + (i % 2) * 4, 3.6, '#2b1a14'); circ(-19 + i * 6, -23 + (i % 2) * 4, 1, 'rgba(255,255,255,.6)'); }
      // cat-ear scoop on top
      circ(0, -50, 11, '#5d3a1a'); poly([-10, -54, -9, -66, -2, -58], '#5d3a1a'); poly([10, -54, 9, -66, 2, -58], '#5d3a1a');
      circ(-4, -51, 1.5, '#fff'); circ(4, -51, 1.5, '#fff'); shine(-4, -56, 3, 1.5, 0.5);
    }
  },
  game(p) {
    const k = p.k;
    if (k === 'balloon') {
      fillRR(-42, -42, 84, 76, 6, '#5d4037'); fillRR(-38, -38, 76, 68, 4, '#f5e6cc');
      const c = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22'];
      for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { const x = -27 + q * 18, y = -24 + r * 20; if (r === 1 && q === 2) { for (let j = 0; j < 6; j++) line(x, y, x + Math.cos(j) * 9, y + Math.sin(j) * 9, '#e74c3c', 1.6); continue; } ell(x, y, 7.5, 9, c[(r * 4 + q) % 6]); shine(x - 2.5, y - 3.5, 2, 3, 0.65); line(x, y + 9, x, y + 13, '#777', 1); }
      ctx.save(); ctx.translate(26, 34); ctx.rotate(-2.3); fillRR(-2, -4, 34, 4, 2, '#7f8c8d'); poly([32, -6, 40, -2, 32, 2], '#bdc3c7'); poly([-2, -8, 6, -2, -2, 4], '#e74c3c'); ctx.restore();
    } else if (k === 'fish') {
      ell(0, 16, 46, 26, '#1f5f8b'); ell(0, 14, 42, 22, lg(0, -8, 0, 36, ['#7fd3f7', '#2e86c1']));
      for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(-24 + i * 16, 10 + (i % 2) * 10); ctx.rotate(i % 2 ? 0.4 : -0.3); ell(0, 0, 8, 4.5, '#ff7043'); poly([-7, 0, -14, -5, -14, 5], '#ff8a65'); circ(4, -1, 1.2, '#222'); ctx.restore(); }
      ctx.save(); ctx.translate(20, -20); ctx.rotate(0.6); fillRR(-3, 0, 6, 34, 2, '#e8c27a'); ring(0, -10, 13, '#ecf0f1', 3); circ(0, -10, 11.5, 'rgba(255,255,255,.55)'); ctx.restore();
      ring(-10, 6, 5, 'rgba(255,255,255,.6)', 1.2);
    } else if (k === 'ring') {
      fillRR(-44, 20, 88, 22, 4, '#8d6e63');
      // lucky cat target
      ctx.save(); ctx.translate(0, 8);
      ell(0, 6, 16, 14, '#fdfefe'); circ(0, -12, 13, '#fdfefe'); poly([-11, -18, -9, -30, -2, -22], '#fdfefe'); poly([11, -18, 9, -30, 2, -22], '#fdfefe');
      circ(-5, -13, 1.6, '#333'); circ(5, -13, 1.6, '#333'); fillRR(-9, -2, 18, 4, 2, '#e74c3c'); circ(0, 2, 3, '#f1c40f'); ell(13, -14, 4, 7, '#fdfefe');
      ctx.restore();
      ctx.save(); ctx.translate(0, -26); ctx.scale(1, 0.35); ring(0, 0, 22, '#e74c3c', 7); ctx.restore();
      for (const [x, c] of [[-30, '#3498db'], [30, '#f1c40f']]) { ctx.save(); ctx.translate(x, 24); ctx.scale(1, 0.35); ring(0, 0, 12, c, 5); ctx.restore(); }
    } else if (k === 'pachinko') {
      fillRR(-40, -46, 80, 90, 10, '#8e44ad'); fillRR(-34, -40, 68, 72, 6, lg(0, -40, 0, 32, ['#fef9e7', '#f9e79f']));
      for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) circ(-26 + q * 13 + (r % 2) * 6, -30 + r * 12, 1.8, '#7f8c8d');
      circ(4, -10, 5, rg(2, -12, 1, 6, ['#fff', '#bdc3c7', '#7f8c8d']));
      fillRR(-10, 18, 20, 10, 3, '#e74c3c'); text('大獎', 0, 23, 7, '#fff', 'center', '900');
      fillRR(-30, 34, 60, 8, 3, '#5b2c6f');
    } else if (k === 'claw') {
      fillRR(-36, -48, 72, 94, 8, '#e84393'); fillRR(-30, -38, 60, 52, 4, 'rgba(200,235,255,.85)');
      fillRR(-36, -48, 72, 10, 6, '#fd79a8'); text('夾娃娃', 0, -43, 7.5, '#fff', 'center', '900');
      line(4, -38, 4, -18, '#636e72', 1.5); line(4, -18, -2, -10, '#636e72', 2.4); line(4, -18, 10, -10, '#636e72', 2.4);
      circ(-14, 6, 8, '#f39c12'); poly([-21, 2, -19, -6, -14, 0], '#f39c12'); poly([-7, 2, -9, -6, -14, 0], '#f39c12'); circ(-17, 5, 1.2, '#333'); circ(-11, 5, 1.2, '#333');
      circ(12, 8, 8, '#a29bfe'); circ(20, 4, 7, '#55efc4');
      fillRR(-30, 18, 60, 22, 4, '#c0396b'); circ(-16, 29, 5, '#fdcb6e'); fillRR(4, 25, 18, 8, 3, '#2d3436');
    }
  },
};
function snack(sn, cx, cy, size) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(size / 100, size / 100);
  try { SN[sn.t](sn.p); } catch (e) { }
  ctx.restore();
}
// die-cut sticker: white outline + soft shadow, cached per snack & size
const stickCache = {};
function stickerCanvas(sn, px, idx) {
  const key = idx + ':' + px;
  if (stickCache[key]) return stickCache[key];
  const mk = (w) => { const c = document.createElement('canvas'); c.width = c.height = w; return c; };
  const a = mk(px), pa = a.getContext('2d'), prev = ctx;
  use(pa); snack(sn, px / 2, px / 2 + px * 0.04, px * 0.78); use(prev);
  const sil = mk(px), ps = sil.getContext('2d'); ps.drawImage(a, 0, 0); ps.globalCompositeOperation = 'source-in'; ps.fillStyle = '#fff'; ps.fillRect(0, 0, px, px);
  const out = mk(px), po = out.getContext('2d'), o = Math.max(2, px * 0.035);
  po.save(); po.globalAlpha = 0.28; po.filter = 'blur(' + (px * 0.02) + 'px)'; po.drawImage(sil, 0, px * 0.03); po.restore();
  po.globalCompositeOperation = 'source-over';
  const sh = mk(px), psh = sh.getContext('2d'); psh.drawImage(sil, 0, 0); psh.globalCompositeOperation = 'source-in'; psh.fillStyle = '#3b2a4a'; psh.fillRect(0, 0, px, px);
  po.globalAlpha = 0.28; po.drawImage(sh, 0, px * 0.03); po.globalAlpha = 1;
  for (let i = 0; i < 16; i++) { const an = i / 16 * TAU; po.drawImage(sil, Math.cos(an) * o, Math.sin(an) * o); }
  po.drawImage(a, 0, 0);
  stickCache[key] = out; return out;
}

/* ---------- icons ---------- */
function coin(x, y, r) {
  circ(x, y + r * 0.12, r, '#b7791f'); circ(x, y, r, lg(x - r, y - r, x + r, y + r, ['#ffe082', '#f6b93b']));
  ring(x, y, r * 0.75, 'rgba(160,100,0,.45)', Math.max(1, r * 0.1)); paw(x, y + r * 0.05, r * 0.42, '#c98a00'); shine(x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.14, 0.6);
}

/* ---------- my stall (the den) ---------- */
const CARTS = [{ n: '原木攤車', c: '#b07444' }, { n: '紅色鐵皮', c: '#c0392b' }, { n: '薄荷綠', c: '#48c9b0' }, { n: '霓虹紫', c: '#8e44ad' }];
const SIGNS = [{ n: '木板招牌' }, { n: '紅布條' }, { n: '霓虹招牌' }, { n: '大燈箱' }];
const LAMPS = [{ n: '紅燈籠' }, { n: '黃燈泡串' }, { n: '彩色燈串' }, { n: '貓咪燈籠' }];
const SEATS = [{ n: '紅色塑膠椅' }, { n: '木頭板凳' }, { n: '摺疊桌椅' }, { n: '野餐墊' }];
const DECOS = [{ n: '招財貓' }, { n: '盆栽' }, { n: '小旗子' }, { n: '收音機' }, { n: '氣球' }, { n: '金魚缸' }];
function stool(x, y, s, c) {
  poly([x - s * 0.5, y, x - s * 0.38, y - s, x + s * 0.38, y - s, x + s * 0.5, y], shade(c, -0.15));
  fillRR(x - s * 0.55, y - s * 1.12, s * 1.1, s * 0.18, s * 0.06, c);
  path(() => { ctx.moveTo(x - s * 0.25, y); ctx.arc(x, y, s * 0.25, Math.PI, 0); ctx.closePath(); }, shade(c, -0.45));
}
function myStall(x, y, w, cfg, t, feat) {
  // x,y = top-left of the scene, w = width; height ≈ w*1.1
  const s = w / 100; const P = (a, b) => [x + a * s, y + b * s];
  const cart = CARTS[cfg.cart || 0].c, lit = true;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // ground
  fillRR(-2, 86, 104, 26, 4, lg(0, 86, 0, 112, ['#3b3050', '#241e33']));
  for (let i = 0; i < 6; i++) line(i * 20, 88, i * 20 - 6, 112, 'rgba(255,255,255,.05)', 1);
  glow(50, 60, 60, '#ffb347', 0.25);
  // seats
  const seat = cfg.seat || 0;
  if (seat === 0) { stool(16, 104, 9, '#e74c3c'); stool(84, 104, 9, '#e74c3c'); stool(30, 108, 8, '#3498db'); }
  else if (seat === 1) { fillRR(6, 96, 26, 4, 1, '#a0663a'); line(9, 100, 9, 108, '#7d4f2e', 2.4); line(29, 100, 29, 108, '#7d4f2e', 2.4); fillRR(70, 96, 26, 4, 1, '#a0663a'); line(73, 100, 73, 108, '#7d4f2e', 2.4); line(93, 100, 93, 108, '#7d4f2e', 2.4); }
  else if (seat === 2) { fillRR(4, 92, 30, 4, 1, '#ecf0f1'); line(8, 96, 14, 108, '#95a5a6', 1.6); line(30, 96, 24, 108, '#95a5a6', 1.6); fillRR(72, 98, 14, 3, 1, '#3498db'); line(74, 101, 74, 108, '#95a5a6', 1.4); line(84, 101, 84, 108, '#95a5a6', 1.4); }
  else { poly([2, 110, 14, 94, 40, 94, 34, 110], '#e74c3c'); ctx.save(); ctx.beginPath(); ctx.moveTo(2, 110); ctx.lineTo(14, 94); ctx.lineTo(40, 94); ctx.lineTo(34, 110); ctx.clip(); for (let i = 0; i < 6; i++) { fillRR(0, 94 + i * 6, 44, 3, 0, 'rgba(255,255,255,.7)'); fillRR(4 + i * 7, 92, 3, 20, 0, 'rgba(255,255,255,.45)'); } ctx.restore(); }
  // cart body
  fillRR(14, 52, 72, 36, 4, lg(0, 52, 0, 88, [shade(cart, 0.15), cart, shade(cart, -0.35)]));
  ctx.strokeStyle = shade(cart, -0.4); ctx.lineWidth = 0.6; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(14 + i * 12, 58); ctx.lineTo(14 + i * 12, 86); ctx.stroke(); }
  fillRR(10, 49, 80, 6, 2, shade(cart, 0.4));
  for (const wx of [24, 76]) { circ(wx, 90, 7, '#2d3436'); circ(wx, 90, 4.5, '#636e72'); circ(wx, 90, 1.6, '#b2bec3'); }
  // back + cat behind the counter
  fillRR(16, 22, 68, 28, 2, lg(0, 22, 0, 50, ['#ffe7a3', '#f7b955']));
  cat(50, 64, 34, { t, mood: 'happy' });
  fillRR(10, 49, 80, 6, 2, shade(cart, 0.4));
  // featured snack on the counter
  if (feat) { ctx.save(); ctx.scale(1 / s, 1 / s); ctx.drawImage(feat, (68) * s - 11 * s, (36) * s, 22 * s, 22 * s); ctx.restore(); }
  // poles + roof
  line(15, 52, 15, 18, '#dfe6e9', 1.6); line(85, 52, 85, 18, '#dfe6e9', 1.6);
  const n = 6, aw = 92 / n;
  for (let i = 0; i < n; i++) { const c = i % 2 ? '#fff6e6' : cart; poly([4 + i * aw, 10, 4 + (i + 1) * aw, 10, 4 + (i + 1) * aw, 20, 4 + i * aw, 20], c); ctx.beginPath(); ctx.arc(4 + (i + 0.5) * aw, 20, aw / 2, 0, Math.PI); ctx.fillStyle = c; ctx.fill(); }
  fillRR(2, 7, 96, 4, 2, shade(cart, -0.25));
  // sign
  const sg = cfg.sign || 0;
  if (sg === 0) { fillRR(28, -6, 44, 14, 2, lg(0, -6, 0, 8, ['#c8a274', '#a0663a'])); strokeRR(28, -6, 44, 14, 2, '#6d4c41', 0.8); text('黑糖小吃', 50, 1.5, 7.5, '#fff8e1', 'center', '900'); }
  else if (sg === 1) { path(() => { ctx.moveTo(22, -6); ctx.lineTo(78, -6); ctx.lineTo(74, 2); ctx.lineTo(78, 9); ctx.lineTo(22, 9); ctx.lineTo(26, 2); ctx.closePath(); }, '#e74c3c'); text('黑糖小吃', 50, 1.5, 7.5, '#fff', 'center', '900'); }
  else if (sg === 2) { glow(50, 1, 30, '#ff4fd8', 0.45); strokeRR(26, -6, 48, 14, 4, '#ff7ae6', 1.4); strokeRR(26, -6, 48, 14, 4, '#fff', 0.5); textO('黑糖小吃', 50, 1.5, 7.5, '#fff', '#ff4fd8', 1.6); }
  else { fillRR(26, -8, 48, 17, 3, '#fdfefe'); glow(50, 0, 26, '#fffbe6', 0.45); strokeRR(26, -8, 48, 17, 3, '#2980b9', 1.2); text('黑糖小吃', 50, 0.5, 8, '#2c3e50', 'center', '900'); text('營業中', 50, 6.5, 3.5, '#e74c3c', 'center', '900'); }
  // lights
  const lp = cfg.lamp || 0;
  if (lp === 0) { lantern(8, 28, 4.5, '#e74c3c', lit, t); lantern(92, 28, 4.5, '#e74c3c', lit, t); }
  else if (lp === 1) bulbString(4, 12, 96, 12, 4, 9, t, ['#ffe08a']);
  else if (lp === 2) bulbString(4, 12, 96, 12, 4, 9, t, ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff']);
  else { for (const lx of [8, 92]) { lantern(lx, 28, 4.8, '#f5b041', lit, t); poly([lx - 3.6, 24.5, lx - 2.6, 21, lx - 1, 24], '#f5b041'); poly([lx + 3.6, 24.5, lx + 2.6, 21, lx + 1, 24], '#f5b041'); } }
  // decorations
  const dc = cfg.deco || {};
  if (dc[0]) { ctx.save(); ctx.translate(22, 44); ell(0, 2, 5, 4.5, '#fff'); circ(0, -3, 4, '#fff'); poly([-3.4, -5, -3, -9, -0.6, -6.5], '#fff'); poly([3.4, -5, 3, -9, 0.6, -6.5], '#fff'); ell(4.4, -5, 1.3, 2.6, '#fff'); fillRR(-3, 0, 6, 1.4, 0.6, '#e74c3c'); circ(0, 1.4, 1, '#f1c40f'); circ(-1.4, -3.3, 0.5, '#333'); circ(1.4, -3.3, 0.5, '#333'); ctx.restore(); }
  if (dc[1]) { fillRR(88, 92, 9, 9, 1.5, '#d35400'); for (let i = 0; i < 5; i++) ell(92.5 + (i - 2) * 2, 86 - Math.abs(i - 2) * 1.5, 1.8, 5, '#27ae60', (i - 2) * 0.35); }
  if (dc[2]) { for (const [fx, c] of [[3, '#e74c3c'], [97, '#3498db']]) { line(fx, 86, fx, 56, '#bdc3c7', 0.9); poly([fx, 56, fx + (fx < 50 ? 10 : -10), 59, fx, 63], c); } }
  if (dc[3]) { fillRR(72, 40, 11, 8, 1.5, '#d35400'); circ(75, 44.5, 2.4, '#4e342e'); fillRR(78.5, 42, 3, 4, 0.5, '#f5cba7'); line(80, 40, 83, 35, '#999', 0.6); }
  if (dc[4]) { for (const [bx, by, c] of [[95, 40, '#e74c3c'], [99, 46, '#f1c40f'], [92, 46, '#9b59b6']]) { line(bx, by + 4, 90, 60, '#ccc', 0.4); ell(bx, by, 3, 3.6, c); shine(bx - 1, by - 1.4, 0.8, 1.2, 0.7); } }
  if (dc[5]) { ell(32, 45, 5.5, 5, 'rgba(160,220,255,.75)'); ell(31.5, 46, 2.2, 1.2, '#ff7043'); ring(32, 45, 5.5, 'rgba(255,255,255,.8)', 0.5); }
  ctx.restore();
}

root.Art = { use, rr, fillRR, strokeRR, circ, ring, ell, line, poly, text, textO, shade, alpha, hash, lg, rg, glow, star5, heart, paw, shine,
  sky, skyline, bulbString, lantern, cat, stall, pillar, gate, catHouse, numTag, arrowSign, queueMark, bridgeUnder, bridgeDeck,
  snack, stickerCanvas, coin, myStall, CARTS, SIGNS, LAMPS, SEATS, DECOS, FONT };
})(typeof window !== 'undefined' ? window : globalThis);
