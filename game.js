// 喵喵夜市一筆逛 — game: scenes, input, UI, audio, save
(function () {
'use strict';
const C = window.MarketCore, D = window.MarketData, A = window.Art, LV = window.LEVELS;
const { fillRR, strokeRR, circ, ring, ell, line, poly, text, textO, shade, alpha, hash, lg, rg, glow, paw, shine } = A;
const $ = id => document.getElementById(id);
let VW = 540, VH = 1040, LAND = false; // landscape phones/tablets get a wide logical stage
const cv = $('cv'), ctx = cv.getContext('2d');
A.use(ctx);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const NLV = LV.length;

/* ================= save ================= */
const SAVE_KEY = 'meowmarket_v1', PROFILES_KEY = 'meowmarket_profiles';
const PRICE = { lantern: 30, cart: [0, 120, 160, 220], sign: [0, 100, 160, 220], lamp: [0, 90, 140, 180], seat: [0, 80, 100, 140], deco: [80, 50, 60, 70, 60, 110] };
function cleanName(n) { return String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10); }
const esc = t => String(t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
// t = last change, et = last economy change (coins / lanterns / stall); daily[day] = { s, t: tenths of a second, up: uploaded }
function defSave() { return { v: 2, name: '', t: 0, et: 0, coins: 0, lanterns: 3, stars: {}, best: {}, album: {}, own: { cart: [0], sign: [0], lamp: [0], seat: [0], deco: [] }, eq: { cart: 0, sign: 0, lamp: 0, seat: 0, deco: {}, feat: -1 }, daily: {}, sfx: true, bgm: true, seen: {} }; }
function cleanSave(o) {
  const d = defSave();
  if (!o || typeof o !== 'object') return d;
  const num = (v, lo, hi, def) => { v = Math.round(Number(v)); return isFinite(v) && v >= lo && v <= hi ? v : def; };
  d.name = cleanName(o.name);
  d.t = num(o.t, 0, 1e15, 0); d.et = num(o.et, 0, 1e15, 0); d.coins = num(o.coins, 0, 1e7, 0); d.lanterns = num(o.lanterns, 0, 999, 3);
  for (const k in (o.stars || {})) { const id = num(k, 1, NLV, 0), s = num(o.stars[k], 1, 3, 0); if (id && s) d.stars[id] = s; }
  for (const k in (o.best || {})) { const id = num(k, 1, NLV, 0), s = num(o.best[k], 1, 36000, 0); if (id && s) d.best[id] = s; }
  for (const k in (o.album || {})) { const id = num(k, 1, NLV, 0); if (id && o.album[k]) d.album[id] = 1; }
  for (const c of ['cart', 'sign', 'lamp', 'seat']) { const a = (o.own && Array.isArray(o.own[c])) ? o.own[c] : []; d.own[c] = [...new Set([0, ...a.map(x => num(x, 0, 3, 0))])]; }
  d.own.deco = [...new Set(((o.own && Array.isArray(o.own.deco)) ? o.own.deco : []).map(x => num(x, 0, 5, -1)).filter(x => x >= 0))];
  const eq = (o.eq && typeof o.eq === 'object') ? o.eq : {};
  for (const c of ['cart', 'sign', 'lamp', 'seat']) { const v = num(eq[c], 0, 3, 0); d.eq[c] = d.own[c].includes(v) ? v : 0; }
  for (const k in (eq.deco || {})) { const v = num(k, 0, 5, -1); if (v >= 0 && d.own.deco.includes(v) && eq.deco[k]) d.eq.deco[v] = 1; }
  const f = num(eq.feat, -1, NLV, -1); d.eq.feat = f > 0 && d.album[f] ? f : -1;
  const tenths = Number(o.v) >= 2; // v1 kept daily times in whole seconds
  for (const k in (o.daily || {})) { const day = num(k, 1, 1e6, -1), r = o.daily[k]; if (day < 0 || !r || typeof r !== 'object') continue; const t = num(tenths ? r.t : r.t * 10, 1, 36000, 0), s = num(r.s, 1, 3, 0); if (t && s) d.daily[day] = { s, t, up: r.up === true }; }
  d.sfx = o.sfx !== false; d.bgm = o.bgm !== false;
  for (const k in (o.seen || {})) if (/^[a-z0-9_]{1,16}$/.test(k)) d.seen[k] = 1;
  return d;
}
const betterDaily = (a, b) => !b || a.s > b.s || (a.s === b.s && a.t < b.t); // a beats b?
// a = this device, b = the cloud copy
function mergeSave(a, b) {
  const m = cleanSave(a); b = cleanSave(b);
  for (const id in b.stars) m.stars[id] = Math.max(m.stars[id] || 0, b.stars[id]);
  for (const id in b.best) if (!m.best[id] || b.best[id] < m.best[id]) m.best[id] = b.best[id];
  for (const id in b.album) m.album[id] = 1;
  for (const d in b.daily) if (betterDaily(b.daily[d], m.daily[d])) m.daily[d] = Object.assign({}, b.daily[d]); // keeps b's upload flag (cloud copies arrive as uploaded)
  // things bought anywhere stay bought
  for (const c in b.own) b.own[c].forEach(v => { if (!m.own[c].includes(v)) m.own[c].push(v); });
  // wallet + stall look: whichever copy changed them last
  if (b.et > m.et) { m.coins = b.coins; m.lanterns = b.lanterns; m.eq = JSON.parse(JSON.stringify(b.eq)); m.et = b.et; }
  for (const k in b.seen) m.seen[k] = 1;
  m.t = Math.max(m.t, b.t);
  m.name = m.name || b.name;
  return cleanSave(m);
}
let save = defSave();
try { save = cleanSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); } catch (e) { save = defSave(); }
function persistQuiet() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } storeProfile(); }
// kind: 'eco' = coins / lanterns / stall changed, 'all' = progress + economy; both go to the cloud. No kind = local only (sound, tutorial flags)
function persist(kind) {
  const now = Date.now();
  if (kind === 'eco' || kind === 'all') save.et = now;
  if (kind) save.t = now;
  persistQuiet();
  if (kind && typeof Cloud !== 'undefined') Cloud.schedule(kind === 'eco' ? 2500 : 400);
}
function loadProfiles() { try { const p = JSON.parse(localStorage.getItem(PROFILES_KEY) || '{}'); return p && typeof p === 'object' ? p : {}; } catch (e) { return {}; } }
function storeProfile() {
  if (!save.name) return;
  const p = loadProfiles(); p[save.name] = save;
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(p)); } catch (e) { }
}
const totalStars = sv => Object.values((sv || save).stars).reduce((a, b) => a + b, 0);
const clearedCount = sv => Object.keys((sv || save).stars).length;
const fmtT10 = t => { const m = Math.floor(t / 600), r = (t % 600) / 10; return (m ? m + ':' + (r < 10 ? '0' : '') : '') + r.toFixed(1) + (m ? '' : ' 秒'); };

/* ================= 雲端進度 + 線上排行榜（Firebase Realtime Database REST） =================
   /market/s/<key>       = { n, v: 存檔 JSON, d }                          ← 同一個名稱就能讀回進度
   /market/b/<key>       = { n, r: 星星×100+過關數, st, lv, d }             ← 夜市榜
   /market/d/<day>/<key> = { n, c: (3-星)×100000+時間(0.1秒), s, t, d }     ← 今日一筆榜 */
const Cloud = (() => {
  const local = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
  const qp = local ? new URLSearchParams(location.search).get('db') : '';
  const URL0 = qp === 'off' ? '' : String(qp || window.MARKET_DB_URL || '').replace(/\/+$/, ''); // ?db=off (local tests) = no cloud
  const keyOf = n => Array.from(n).map(ch => ch.codePointAt(0).toString(36)).join('_');
  function req(path, query, opts) {
    opts = Object.assign({ cache: 'no-store' }, opts || {});
    let timer = 0;
    if (typeof AbortController !== 'undefined') { const c = new AbortController(); timer = setTimeout(() => c.abort(), 8000); opts.signal = c.signal; }
    if (opts.body) opts.headers = { 'Content-Type': 'application/json' };
    return fetch(URL0 + path + '.json' + (query || ''), opts).then(r => { clearTimeout(timer); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  // only recent daily runs travel to the cloud (keeps the record small); older ones stay on the device
  const recentDaily = dl => { const o = {}, d0 = C.dayNumber() - 60; for (const k in dl) if (+k >= d0) o[k] = { s: dl[k].s, t: dl[k].t }; return o; };
  const cloudFields = sv => ({ v: 2, t: sv.t, et: sv.et, coins: sv.coins, lanterns: sv.lanterns, stars: sv.stars, best: sv.best, album: sv.album, own: sv.own, eq: sv.eq, daily: recentDaily(sv.daily), seen: sv.seen });
  const dailyScore = r => (3 - r.s) * 100000 + r.t;
  const CL = {
    on: !!URL0, busy: null, again: false, timer: 0, keyOf, dailyScore,
    get(name) {
      return req('/market/s/' + keyOf(name)).then(rec => {
        if (!rec || typeof rec.v !== 'string') return null;
        let o; try { o = JSON.parse(rec.v); } catch (e) { return null; }
        const sv = cleanSave(o); sv.name = name;
        for (const k in sv.daily) sv.daily[k].up = true; // what came from the cloud is already there
        return sv;
      });
    },
    put(sv) {
      const k = keyOf(sv.name), st = totalStars(sv), lv = clearedCount(sv);
      return req('/market/s/' + k, '', { method: 'PUT', body: JSON.stringify({ n: sv.name, v: JSON.stringify(cloudFields(sv)), d: { '.sv': 'timestamp' } }) })
        .then(() => req('/market/b/' + k, '', { method: 'PUT', body: JSON.stringify({ n: sv.name, r: st * 100 + lv, st, lv, d: { '.sv': 'timestamp' } }) }));
    },
    // daily runs that improved and haven't been uploaded yet (the rules only accept better runs)
    putDaily(sv) {
      const k = keyOf(sv.name), jobs = [], today = C.dayNumber();
      for (const key in sv.daily) {
        const r = sv.daily[key], day = +key;
        if (r.up) continue;
        if (day < today - 1) { r.up = true; continue; } // old days: keep locally only
        const c = dailyScore(r);
        jobs.push(req('/market/d/' + day + '/' + k, '', { method: 'PUT', body: JSON.stringify({ n: sv.name, c, s: r.s, t: r.t, d: { '.sv': 'timestamp' } }) })
          .then(() => { r.up = true; }, e => { if (/HTTP 40[013]/.test(e.message)) r.up = true; else throw e; }));
      }
      return Promise.all(jobs).then(() => persistQuiet());
    },
    // read cloud → merge → write back, so older progress never overwrites newer
    sync() {
      if (!URL0 || !save.name || typeof fetch !== 'function') return Promise.resolve(false);
      if (CL.busy) { CL.again = true; return CL.busy; }
      const name = save.name;
      CL.busy = CL.get(name).then(cloud => {
        if (save.name !== name) return false;
        if (cloud) { save = mergeSave(save, cloud); persistQuiet(); onSaveChanged(); }
        return CL.put(save).then(() => CL.putDaily(save)).then(() => true);
      }).catch(() => false)
        .then(v => { CL.busy = null; if (CL.again) { CL.again = false; CL.schedule(300); } return v; });
      return CL.busy;
    },
    schedule(ms) { if (!URL0 || !save.name) return; clearTimeout(CL.timer); CL.timer = setTimeout(() => CL.sync(), ms == null ? 800 : ms); },
    board() {
      return req('/market/b', '?orderBy=%22r%22&limitToLast=100').then(obj => Object.values(obj || {}).filter(e =>
        e && typeof e.n === 'string' && e.n.length >= 1 && e.n.length <= 24 && [e.st, e.lv].every(v => typeof v === 'number' && isFinite(v) && v >= 0)));
    },
    dailyBoard(day) {
      return req('/market/d/' + day, '?orderBy=%22c%22&limitToFirst=100').then(obj => Object.values(obj || {}).filter(e =>
        e && typeof e.n === 'string' && e.n.length >= 1 && e.n.length <= 24 && [e.c, e.s, e.t].every(v => typeof v === 'number' && isFinite(v) && v > 0)));
    },
  };
  return CL;
})();
function onSaveChanged() {
  try {
    if (G.scene === 'title') refreshTitle();
    else if (G.scene === 'stall') renderStall();
    if (G.w) updateHud();
  } catch (e) { }
}
const unlocked = id => id === 1 || !!save.stars[id - 1] || !!save.stars[id];
const snackOf = def => D.SNACKS[def.daily ? (def.day % D.SNACKS.length) : def.id - 1];

/* ================= layout ================= */
let DPR = 1, SCALE = 1;
function resize() {
  const st = $('stage'), iw = window.innerWidth, ih = window.innerHeight, dpr = window.devicePixelRatio || 1;
  LAND = iw > ih * 1.15;
  if (LAND) { VH = 720; VW = Math.round(clamp(VH * iw / Math.max(1, ih), 960, 1600)); }
  else { VW = 540; VH = Math.round(clamp(VW * ih / Math.max(1, iw), 1040, 1200)); }
  st.style.width = VW + 'px'; st.style.height = VH + 'px'; st.classList.toggle('land', LAND);
  SCALE = Math.min(iw / VW, ih / VH);
  const left = Math.round((iw - VW * SCALE) / 2 * dpr) / dpr, top = Math.round((ih - VH * SCALE) / 2 * dpr) / dpr;
  st.style.left = left + 'px'; st.style.top = top + 'px';
  st.style.transform = 'scale(' + SCALE + ')';
  const ss = Math.max(2, dpr);
  const cw = Math.round(VW * SCALE * dpr) / dpr, ch = Math.round(VH * SCALE * dpr) / dpr;
  const bw = Math.round(cw * ss), bh = Math.round(ch * ss);
  cv.width = bw; cv.height = bh;
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  cv.style.left = left + 'px'; cv.style.top = top + 'px';
  DPR = bw / VW;
  if (G.g) { layoutBoard(); buildCache(); }
}
function hiCanvas(c, w, h) {
  const k = Math.max(2, SCALE * Math.max(2, window.devicePixelRatio || 1));
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.style.width = w + 'px'; c.style.height = h + 'px';
  const p = c.getContext('2d'); p.setTransform(c.width / w, 0, 0, c.height / h, 0, 0); return p;
}
function withCtx(p, fn) { A.use(p); try { fn(); } finally { A.use(ctx); } }

/* ================= audio ================= */
const AU = { ctx: null };
function audio() {
  if (!AU.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    AU.ctx = new AC();
    AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.9; AU.master.connect(AU.ctx.destination);
    AU.sfx = AU.ctx.createGain(); AU.sfx.gain.value = save.sfx ? 0.8 : 0; AU.sfx.connect(AU.master);
    AU.bgm = AU.ctx.createGain(); AU.bgm.gain.value = save.bgm ? 0.4 : 0; AU.bgm.connect(AU.master);
    const len = AU.ctx.sampleRate;
    AU.noise = AU.ctx.createBuffer(1, len, AU.ctx.sampleRate);
    const d = AU.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (AU.ctx.state === 'suspended') AU.ctx.resume();
  return AU.ctx;
}
function tone(f, dur, type, vol, when, f2, dest) {
  const a = AU.ctx; if (!a) return;
  const t = a.currentTime + (when || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || AU.sfx); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq, when, q, type, f2, dest) {
  const a = AU.ctx; if (!a) return;
  const t = a.currentTime + (when || 0);
  const s = a.createBufferSource(); s.buffer = AU.noise;
  const f = a.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq || 1200, t); f.Q.value = q || 1;
  if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || AU.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
function meow(p, when) {
  const a = AU.ctx; if (!a) return;
  const t = a.currentTime + (when || 0);
  const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(420 * p, t); o.frequency.linearRampToValueAtTime(700 * p, t + 0.12); o.frequency.linearRampToValueAtTime(480 * p, t + 0.34);
  f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.12); f.frequency.linearRampToValueAtTime(1000, t + 0.34);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  o.connect(f); f.connect(g); g.connect(AU.sfx); o.start(t); o.stop(t + 0.42);
}
const PENTA = [0, 2, 4, 7, 9];
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const SFX = {
  step(k) { const n = 72 + PENTA[k % 5] + 12 * (Math.floor(k / 5) % 2); tone(midi(n), 0.12, 'triangle', 0.13); tone(midi(n + 12), 0.06, 'sine', 0.04, 0.01); },
  undo() { tone(520, 0.07, 'triangle', 0.08, 0, 380); },
  bad() { tone(200, 0.14, 'square', 0.045, 0, 150); noise(0.06, 0.05, 600, 0, 2); },
  ding() { tone(1568, 0.4, 'sine', 0.12); tone(2093, 0.5, 'sine', 0.07, 0.06); tone(3136, 0.3, 'sine', 0.03, 0.06); },
  queue() { meow(1.35); },
  bridge() { noise(0.12, 0.08, 400, 0, 1, 'lowpass'); tone(330, 0.1, 'triangle', 0.06); },
  hint() { [880, 1175, 1568].forEach((f, i) => tone(f, 0.25, 'sine', 0.08, i * 0.07)); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, i * 0.09)); meow(1.2, 0.55); },
  pop() { noise(0.25, 0.25, 1800, 0, 0.7, 'bandpass', 300); for (let i = 0; i < 6; i++) noise(0.05, 0.08, 4000 + Math.random() * 3000, 0.1 + i * 0.035, 3); },
  star(i) { tone(1568 + i * 220, 0.25, 'sine', 0.12); tone(2349 + i * 220, 0.3, 'sine', 0.06, 0.04); },
  coin() { tone(1319, 0.08, 'square', 0.04); tone(1976, 0.18, 'square', 0.04, 0.07); },
  click() { tone(700, 0.04, 'triangle', 0.1); },
  buy() { [988, 1319, 1760].forEach((f, i) => tone(f, 0.12, 'square', 0.035, i * 0.06)); },
};
function sfx(n, a) { if (!save.sfx || !audio()) return; try { SFX[n](a); } catch (e) { } }
// lively night-market loop: pentatonic lead, plucky chords, wood block
const CH = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]];
const MEL = [76, -1, 79, 81, 79, -1, 76, 74, 72, -1, 74, 76, 74, -1, -1, -1, 79, -1, 81, 84, 81, -1, 79, 76, 74, -1, 76, 79, 76, -1, -1, -1];
function bgmTick() {
  const a = AU.ctx; if (!a) return;
  const spb = 60 / 104 / 2;
  while (AU.next < a.currentTime + 0.3) {
    const s = AU.step, bar = (s >> 3) % 4, t = AU.next - a.currentTime;
    if (s % 4 === 0) tone(midi(CH[bar][0] - 12), spb * 1.3, 'triangle', 0.1, t, 0, AU.bgm);
    if (s % 4 === 2) CH[bar].forEach(n => tone(midi(n), spb * 0.6, 'triangle', 0.022, t, 0, AU.bgm));
    const m = MEL[s % 32];
    if (m > 0 && (s >> 5) % 4 !== 3) tone(midi(m - 12), spb * 1.3, (s >> 5) % 2 ? 'triangle' : 'square', (s >> 5) % 2 ? 0.032 : 0.011, t, 0, AU.bgm);
    if (s % 4 === 3 || s % 8 === 0) noise(0.035, 0.05, 2400, t, 6, 'bandpass', 0, AU.bgm);
    if (s % 16 === 12) noise(0.12, 0.03, 900, t, 1, 'bandpass', 0, AU.bgm);
    AU.next += spb; AU.step++;
  }
}
function startBgm() { if (!audio() || AU.timer) return; AU.next = AU.ctx.currentTime + 0.1; AU.step = 0; AU.timer = setInterval(bgmTick, 100); }
function setVolumes() { if (!AU.ctx) return; AU.sfx.gain.value = save.sfx ? 0.8 : 0; AU.bgm.gain.value = save.bgm ? 0.4 : 0; }

/* ================= state ================= */
const G = { scene: 'title', t: 0, def: null, g: null, w: null, L: null, litAt: null, fx: [], win: null, hint: null, hintUsed: false, time: 0, started: false,
  cat: { x: 0, y: 0, face: 0, mv: 0 }, drag: false, bad: { c: -1, t: 0 }, coach: null, cache: null };
function flash(msg, ms) {
  const f = $('flash'); f.textContent = msg; f.classList.remove('hide');
  clearTimeout(flash.tm); flash.tm = setTimeout(() => f.classList.add('hide'), ms || 1600);
}
function show(id, on) { $(id).classList.toggle('hide', !on); }
const anyPanel = () => ['scrIntro', 'scrPause', 'scrResult', 'scrHow', 'scrModal'].some(id => !$(id).classList.contains('hide'));

const SIDE = 236;
function layoutBoard() {
  // landscape: info sidebar on the left (SIDE wide), buttons on the right (176), board uses the full height between
  const g = G.g, top = LAND ? 16 : 150, bot = LAND ? VH - 16 : VH - 118, x0 = LAND ? SIDE : 0, x1 = LAND ? VW - 176 : VW;
  const cs = Math.floor(Math.min(LAND ? 112 : 104, (x1 - x0 - 26) / g.W, (bot - top - 16) / g.H));
  const bw = cs * g.W, bh = cs * g.H;
  G.L = { cs, x: Math.round(x0 + (x1 - x0 - bw) / 2), y: Math.round(top + (bot - top - bh) / 2), w: bw, h: bh };
}
const cellXY = i => [i % G.g.W, (i / G.g.W) | 0];
function cellCenter(i) { const [x, y] = cellXY(i), L = G.L; return { x: L.x + (x + 0.5) * L.cs, y: L.y + (y + 0.5) * L.cs }; }
function cellAt(p) {
  const L = G.L, x = Math.floor((p.x - L.x) / L.cs), y = Math.floor((p.y - L.y) / L.cs);
  return x >= 0 && y >= 0 && x < G.g.W && y < G.g.H ? y * G.g.W + x : -1;
}
// pre-rendered static cell art (lit and unlit) at device resolution
function buildCache() {
  const g = G.g, cs = G.L.cs, px = Math.ceil(cs * DPR);
  G.cache = [];
  for (let i = 0; i < g.N; i++) {
    const mk = lit => {
      const c = document.createElement('canvas'); c.width = c.height = px;
      const p = c.getContext('2d'); p.setTransform(px / cs, 0, 0, px / cs, 0, 0);
      withCtx(p, () => drawCellStatic(g, i, 0, 0, cs, lit, 0));
      return c;
    };
    G.cache.push([mk(false), mk(true)]);
  }
}
function drawCellStatic(g, i, x, y, cs, lit, t) {
  const ch = g.ch[i], seed = i * 7 + (G.def ? (G.def.id || 0) * 131 : 3);
  if (ch === '#') A.pillar(x, y, cs, seed);
  else if (ch === 'S') A.gate(x, y, cs, lit, t);
  else if (ch === 'E') A.catHouse(x, y, cs, lit, t);
  else if (ch === '+') A.bridgeUnder(x, y, cs, lit);
  else A.stall(x, y, cs, seed, lit, t, 0);
}

/* ================= level flow ================= */
function startLevel(def, opts) {
  opts = opts || {};
  G.def = def; G.g = C.parse(def); G.w = new C.Walk(G.g);
  G.litAt = new Float32Array(G.g.N).fill(-1); G.litAt[G.g.S] = G.t;
  G.win = null; G.hint = null; G.hintUsed = false; G.time = 0; G.started = false; G.fx = []; G.drag = false; G.coach = null;
  G.scene = 'play';
  layoutBoard(); buildCache();
  const c = cellCenter(G.g.S); G.cat = { x: c.x, y: c.y, face: 0, mv: 0 };
  ['scrTitle', 'scrSelect', 'scrAlbum', 'stallHud', 'scrResult', 'scrPause', 'scrIntro', 'scrHow', 'scrModal'].forEach(id => show(id, false));
  show('hud', true); $('bPause').style.pointerEvents = 'auto'; $('hudBot').style.pointerEvents = 'auto';
  updateHud();
  setupCoach();
  if (!opts.noIntro) showIntro(def);
}
function updateHud() { $('hintN').textContent = save.lanterns; $('bHint').classList.toggle('off', save.lanterns <= 0); }
function mechs(def) {
  const s = def.rows.join(''), out = [];
  out.push(['basic', '從<b>入口</b>出發，每一攤都要經過，最後回到<b>貓窩</b>。']);
  if (s.includes('#')) out.push(['pillar', '機車、垃圾桶、路燈會擋路，不能走。']);
  if (/[1-9]/.test(s)) out.push(['num', '<b>號碼牌</b>：要照 ①→②→③ 的順序經過。']);
  if (/[<>^v]/.test(s)) out.push(['arrow', '<b>單行道</b>：走進箭頭格後，只能往箭頭方向離開。']);
  if (s.includes('Q')) out.push(['queue', '<b>排隊攤</b>：人很多，要經過兩次（不能原地折返）。']);
  if (s.includes('+')) out.push(['bridge', '<b>天橋</b>：直直穿過兩次，一次橫、一次直。']);
  return out;
}
function mechIcon(c, k) {
  const p = hiCanvas(c, 52, 52);
  withCtx(p, () => {
    if (k === 'basic') { A.gate(2, 2, 48, true, 0); }
    else if (k === 'pillar') A.pillar(2, 2, 48, 1);
    else if (k === 'num') { fillRR(2, 2, 48, 48, 8, '#2a2540'); A.numTag(26, 26, 64, 2, false, false, 0); }
    else if (k === 'arrow') { fillRR(2, 2, 48, 48, 8, '#2a2540'); A.arrowSign(26, 26, 64, 0, false); }
    else if (k === 'queue') { A.stall(2, 2, 48, 5, true, 0, 0); A.queueMark(2, 2, 48, 0, 0); }
    else if (k === 'bridge') { A.bridgeUnder(2, 2, 48, true); A.bridgeDeck(2, 2, 48, true); }
  });
}
const levelLabel = def => def.daily ? '每日一筆' : D.CHAPTERS[def.ch].n + ' ' + (def.ch + 1) + '-' + (((def.id - 1) % 10) + 1);
const fmtTime = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function showIntro(def) {
  const sn = snackOf(def), chc = def.daily ? '#7b52d6' : D.CHAPTERS[def.ch].col;
  $('inNum').textContent = levelLabel(def); $('inNum').style.background = chc;
  $('inName').textContent = def.daily ? '今日特選：' + sn.n : '今晚要吃：' + sn.n;
  const p = hiCanvas($('inCv'), 150, 150);
  p.drawImage(A.stickerCanvas(sn, 300, D.SNACKS.indexOf(sn)), 0, 0, 150, 150);
  const box = $('inRules'); box.innerHTML = '';
  for (const [k, h] of mechs(def)) {
    const d = document.createElement('div'); d.className = 'rule';
    const c = document.createElement('canvas'); d.appendChild(c); mechIcon(c, k);
    const s = document.createElement('div'); s.innerHTML = h; d.appendChild(s); box.appendChild(d);
  }
  const db0 = def.daily && save.daily[def.day];
  const best = def.daily ? (db0 ? { s: db0.s, tx: fmtT10(db0.t) } : null) : (save.stars[def.id] ? { s: save.stars[def.id], tx: save.best[def.id] ? fmtTime(save.best[def.id]) : '' } : null);
  $('inGoal').innerHTML = '<span style="white-space:nowrap">⭐ 逛完</span>　<span style="white-space:nowrap">⭐⭐ 不用提示</span><br><span style="white-space:nowrap">⭐⭐⭐ 不用提示，' + fmtTime(def.par) + ' 內逛完</span>' +
    (best ? '<br><small>最佳紀錄：' + '⭐'.repeat(best.s) + (best.tx ? '　' + best.tx : '') + '</small>' : '');
  show('scrIntro', true);
}
const stepFace = (a, b) => { const d = b - a; return d === 1 ? 1 : d === -1 ? -1 : 0; };
function stepTo(c) {
  const w = G.w, why = w.why(c);
  if (why === 'back') { w.pop(); sfx('undo'); return true; }
  if (why) { badStep(c, why); return false; }
  const h = w.head;
  w.push(c);
  if (!G.started) G.started = true;
  if (G.litAt[c] < 0 || w.count(c) === 1) G.litAt[c] = G.t;
  G.cat.face = stepFace(h, c) || G.cat.face; G.cat.mv = 0.25;
  const g = G.g;
  if (g.num[c]) { sfx('ding'); const p = cellCenter(c); sparkle(p.x, p.y, '#ffe066'); }
  else if (g.queue[c]) sfx('queue');
  else if (g.bridge[c]) sfx('bridge');
  sfx('step', w.path.length);
  if (G.hint && G.hint.cells[0] === c) { G.hint.cells.shift(); if (!G.hint.cells.length) G.hint = null; }
  else if (G.hint) G.hint = null;
  if (G.coach && G.coach.step === 0 && w.path.length > 1) G.coach.step = 1;
  if (w.done) startWin();
  return true;
}
const BAD = {
  used: '這攤已經逛過了', arrow: '單行道！要照箭頭方向走', straight: '天橋要直直走過去', axis: '天橋另一個方向還沒走喔',
  end: '已經到貓窩了', far: '', pillar: '', back: '',
};
function badStep(c, why) {
  if (G.bad.c === c && G.t - G.bad.t < 0.8) return;
  G.bad = { c, t: G.t };
  let msg = BAD[why];
  if (why === 'order') msg = '要先去號碼牌 ' + G.w.nextNum + ' 號';
  if (why === 'early') msg = '還差 ' + (G.w.left() - 1) + ' 攤沒逛，逛完再回貓窩';
  if (why === 'used' && G.g.queue[c]) msg = '排隊攤已經排兩次了';
  if (!msg) return;
  sfx('bad'); flash(msg, 1300);
  const p = cellCenter(c); G.fx.push({ k: 'x', x: p.x, y: p.y, t: 0, max: 0.5 });
}
function doUndo() {
  if (G.win || !G.w) return;
  if (G.w.pop()) { sfx('undo'); G.hint = null; } else sfx('bad');
}
function doRestart() { if (G.win || !G.w) return; show('scrPause', false); G.w.truncate(1); G.hint = null; sfx('undo'); }
function doHint() {
  if (G.win || !G.w) return;
  if (save.lanterns <= 0) { askLantern(); return; }
  const g = G.g, w = G.w, sol = G.def.sol;
  let path = w.path.slice(), r = C.hintSolve(g, path, 12000);
  if (!r.path) {
    // find the longest still-solvable prefix (solvability only shrinks as the path grows)
    let lo = 1, hi = path.length - 1, best = null, k = 0;
    while (k < path.length && sol[k] === path[k]) k++;
    lo = Math.max(1, k);
    best = { len: k, path: sol };
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, rr = C.hintSolve(g, path.slice(0, mid), 5000);
      if (rr.path) { best = { len: mid, path: rr.path }; lo = mid + 1; } else hi = mid - 1;
    }
    w.truncate(best.len); r = { path: best.path };
    flash('先退回這裡，再照燈籠走 🏮', 1800);
  }
  const n = w.path.length;
  G.hint = { cells: r.path.slice(n, n + 3), t: 0 };
  save.lanterns--; G.hintUsed = true; persist('eco'); updateHud(); sfx('hint');
}
function askLantern() {
  openModal('<div class="mt">燈籠用完了</div><div style="font-size:18px;line-height:1.6">用 <b>' + PRICE.lantern + '</b> 金幣買一盞提示燈籠？<br><small style="color:#a3836a">你有 🪙 ' + save.coins + '</small></div>' +
    '<div class="trow"><button class="btn alt" id="mNo">先不要</button><button class="btn gold" id="mYes">買一盞</button></div>', card => {
    bindEl(card.querySelector('#mNo'), () => { sfx('click'); closeModal(); });
    bindEl(card.querySelector('#mYes'), () => {
      if (save.coins < PRICE.lantern) { sfx('bad'); flash('金幣不夠，先去逛幾攤吧'); return; }
      save.coins -= PRICE.lantern; save.lanterns++; persist('eco'); updateHud(); sfx('buy'); closeModal();
    });
  });
}
function starsFor() { return G.hintUsed ? 1 : (G.time <= G.def.par ? 3 : 2); }
function startWin() {
  G.win = { t: 0, stars: starsFor(), time: G.time };
  sfx('win'); G.coach = null; G.hint = null;
  for (let i = 0; i < 5; i++) setTimeout(() => { if (G.scene === 'play') { firework(); sfx('pop'); } }, 400 + i * 380);
  setTimeout(() => { if (G.scene === 'play' && G.win) showResult(); }, 2300);
}
function firework() {
  const x = (LAND ? SIDE : 0) + 80 + Math.random() * ((LAND ? VW - 176 - SIDE : VW) - 160), y = 130 + Math.random() * 240, c = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff7ae6'][Math.floor(Math.random() * 5)];
  G.fx.push({ k: 'flash', x, y, c, t: 0, max: 0.35 });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 + r * 0.1, sp = r ? 95 : 185; G.fx.push({ k: 'fw', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: r ? '#fff3c4' : c, t: 0, max: 1.2 + Math.random() * 0.3 }); }
}
function sparkle(x, y, c) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; G.fx.push({ k: 'spark', x, y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, c: c || '#fff', t: 0, max: 0.55 }); } }
function showResult() {
  const def = G.def, st = G.win.stars, tm = Math.max(1, Math.round(G.win.time)), t10 = Math.max(1, Math.min(36000, Math.round(G.win.time * 10))), sn = snackOf(def);
  let coins = 0, lan = 0, newSticker = false, lines = [];
  if (def.daily) {
    const prev = save.daily[def.day];
    if (!prev) { coins = 20; lan = 1; }
    if (betterDaily({ s: st, t: t10 }, prev)) save.daily[def.day] = { s: st, t: t10, up: false };
  } else {
    const prev = save.stars[def.id] || 0;
    if (!prev) { coins = 10 + st * 5; if (def.id % 10 === 0) lan = 2; }
    else if (st > prev) coins = (st - prev) * 5;
    else coins = 3;
    if (st > prev) save.stars[def.id] = st;
    if (!save.best[def.id] || tm < save.best[def.id]) save.best[def.id] = tm;
    if (!save.album[def.id]) { save.album[def.id] = 1; newSticker = true; if (save.eq.feat < 0) save.eq.feat = def.id; }
  }
  save.coins += coins; save.lanterns += lan; persist('all');
  $('reTitle').textContent = newSticker ? '新小吃入手！' : def.daily ? '今日一筆完成！' : '吃到了！';
  $('reStars').innerHTML = [1, 2, 3].map(i => '<span class="st" data-i="' + i + '">★</span>').join('');
  const p = hiCanvas($('reSnack'), 150, 150);
  p.drawImage(A.stickerCanvas(sn, 300, D.SNACKS.indexOf(sn)), 0, 0, 150, 150);
  lines.push('⏱ ' + (def.daily ? fmtT10(t10) : fmtTime(tm)) + '　<small>（三星 ' + fmtTime(def.par) + ' 內、不用提示）</small>');
  if (def.daily && save.daily[def.day]) lines.push('<small>今日最佳：' + '⭐'.repeat(save.daily[def.day].s) + ' ' + fmtT10(save.daily[def.day].t) + '</small>');
  show('reBoard', Cloud.on);
  $('reBoard').textContent = def.daily ? '🏆 今日一筆排行榜' : '🏆 夜市排行榜';
  if (coins || lan) lines.push('🪙 +' + coins + (lan ? '　🏮 +' + lan : ''));
  if (G.hintUsed) lines.push('<small>用了提示，這次最多一顆星</small>');
  $('reInfo').innerHTML = lines.join('<br>');
  $('reSay').textContent = '黑糖：「' + sn.s + '」';
  $('bReNext').textContent = def.daily ? '回首頁' : (def.id >= NLV ? '回選關' : '下一攤 ▶');
  show('scrResult', true);
  [1, 2, 3].forEach(i => setTimeout(() => { const el = $('reStars').querySelector('[data-i="' + i + '"]'); if (el && i <= st) { el.classList.add('on', 'pop'); sfx('star', i); } }, 250 + i * 260));
  if (coins) setTimeout(() => sfx('coin'), 1100);
}

/* ================= tutorial coach ================= */
function setupCoach() {
  const d = G.def, s = d.rows.join('');
  G.coach = null;
  if (d.id === 1 && !d.daily) G.coach = { step: 0, msgs: ['按住入口，拖出一條路線 👆', '每一攤都要逛到，最後回到貓窩 🏠'], hand: true };
  else if (d.id === 2 && !d.daily) G.coach = { step: 0, msgs: ['放開手指也沒關係，從黑糖身上繼續畫', '畫錯就往回滑，或點路線上任一格退回'], hand: false };
  else {
    const first = [['num', /[1-9]/, '號碼牌要照 1→2→3 的順序經過'], ['arrow', /[<>^v]/, '走進箭頭格，只能往箭頭方向離開'], ['queue', /Q/, '排隊攤要經過兩次，數字是還要再來幾次'], ['bridge', /\+/, '天橋：一次橫、一次直，都要直直穿過']];
    for (const [k, re, msg] of first) if (re.test(s) && !save.seen['m_' + k]) { save.seen['m_' + k] = 1; persist(); G.coach = { step: 0, msgs: [msg, msg], hand: false, mech: k }; break; }
  }
}

/* ================= input ================= */
function toLogical(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * VW / r.width, y: (e.clientY - r.top) * VH / r.height }; }
let ptr = null;
cv.addEventListener('pointerdown', e => {
  audio(); startBgm();
  if (ptr) return;
  const p = toLogical(e);
  ptr = { id: e.pointerId, x: p.x, y: p.y, sx: p.x, sy: p.y };
  if (G.scene === 'play') playDown(p);
});
window.addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) return;
  const p = toLogical(e);
  if (G.scene === 'play') playMove(p);
  ptr.x = p.x; ptr.y = p.y;
});
const endPtr = e => { if (!ptr || e.pointerId !== ptr.id) return; G.drag = false; ptr = null; };
window.addEventListener('pointerup', endPtr);
window.addEventListener('pointercancel', endPtr);
function playDown(p) {
  if (G.win || anyPanel()) return;
  const c = cellAt(p); if (c < 0) return;
  const w = G.w, idx = w.path.lastIndexOf(c);
  if (idx >= 0) {
    if (idx < w.path.length - 1) { w.truncate(idx + 1); sfx('undo'); G.hint = null; }
    G.drag = true;
  } else if (C.dirIndex(G.g, w.head, c) >= 0) { G.drag = true; stepTo(c); }
  else { flash('從黑糖的位置開始畫喔 🐾', 1300); G.fx.push({ k: 'ping', c: w.head, t: 0, max: 0.8 }); }
}
function playMove(p) {
  if (!G.drag || G.win || anyPanel()) return;
  const cs = G.L.cs, dx = p.x - ptr.x, dy = p.y - ptr.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (cs * 0.2)));
  for (let k = 1; k <= n; k++) {
    const q = { x: ptr.x + dx * k / n, y: ptr.y + dy * k / n };
    const c = cellAt(q), w = G.w;
    if (c < 0 || c === w.head) continue;
    // only switch cells once the finger is well inside the new one (avoids corner jitter)
    const cc = cellCenter(c);
    if (Math.abs(q.x - cc.x) > cs * 0.42 || Math.abs(q.y - cc.y) > cs * 0.42) continue;
    if (C.dirIndex(G.g, w.head, c) < 0) continue;
    if (!stepTo(c)) break;
    if (G.win) break;
  }
}

/* ================= update / draw ================= */
function update(dt) {
  G.t += dt;
  if (G.scene === 'play' && G.w) {
    if (G.started && !G.win && !anyPanel() && !document.hidden) G.time += dt;
    const h = cellCenter(G.w.head), k = 1 - Math.pow(0.0005, dt);
    G.cat.x = lerp(G.cat.x, h.x, k); G.cat.y = lerp(G.cat.y, h.y, k); G.cat.mv = Math.max(0, G.cat.mv - dt);
    if (G.win) G.win.t += dt;
    if (G.hint) G.hint.t += dt;
  }
  for (const f of G.fx) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.96; f.vy = f.vy * 0.96 + (f.k === 'fw' ? 60 * dt : 0); } }
  G.fx = G.fx.filter(f => f.t < f.max);
}
function drawBg(chIdx) {
  const sky = chIdx >= 0 ? D.CHAPTERS[chIdx].sky : ['#1d1846', '#3b2a5f'];
  A.sky(VW, VH, sky[0], sky[1], G.t);
  A.skyline(VW, 150, 70, 'rgba(10,8,25,.55)', 3, true);
  A.bulbString(-10, 96, VW / 2, 84, 16, 9, G.t, ['#ffcf5c', '#ff6b6b', '#6bcb77', '#4d96ff']);
  A.bulbString(VW / 2, 84, VW + 10, 98, 16, 9, G.t + 1, ['#ff7ae6', '#ffcf5c', '#4d96ff', '#6bcb77']);
}
function pathPts(path) { return path.map(cellCenter); }
function strokePath(pts, w, c) { if (pts.length < 2) return; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
function drawPathRibbon(pts, cs, winT) {
  strokePath(pts, cs * 0.34, 'rgba(25,12,45,.55)');
  strokePath(pts, cs * 0.24, winT > 0 ? '#ffe066' : '#ffc94d');
  strokePath(pts, cs * 0.1, 'rgba(255,250,220,.85)');
}
function drawBoard() {
  const g = G.g, w = G.w, L = G.L, cs = L.cs, t = G.t;
  // board frame
  fillRR(L.x - 10, L.y - 10, L.w + 20, L.h + 20, 22, 'rgba(10,6,24,.55)');
  strokeRR(L.x - 10, L.y - 10, L.w + 20, L.h + 20, 22, 'rgba(255,200,120,.35)', 2);
  const cnt = i => w.count(i);
  for (let i = 0; i < g.N; i++) {
    const [x, y] = cellXY(i), px = L.x + x * cs, py = L.y + y * cs, lit = cnt(i) > 0 || g.ch[i] === 'S';
    const pop = G.litAt[i] >= 0 && lit ? clamp((t - G.litAt[i]) / 0.35, 0, 1) : 1;
    if (pop < 1 && g.ch[i] !== '#') {
      const k = 1 + Math.sin(pop * Math.PI) * 0.1;
      ctx.save(); ctx.translate(px + cs / 2, py + cs / 2); ctx.scale(k, k); ctx.drawImage(G.cache[i][1], -cs / 2, -cs / 2, cs, cs); ctx.restore();
    } else ctx.drawImage(G.cache[i][lit ? 1 : 0], px, py, cs, cs);
    if (lit && g.ch[i] !== '#') {
      // live bits: steam + flickering lantern glow
      const fl = 0.75 + 0.25 * Math.sin(t * 5 + i);
      glow(px + cs * 0.83, py + cs * 0.42, cs * 0.24, '#ffb347', 0.25 * fl);
      for (let k2 = 0; k2 < 2; k2++) { const ph = (t * 0.6 + hash(i, 20 + k2)) % 1; ctx.globalAlpha = (1 - ph) * 0.35; circ(px + cs * (0.35 + k2 * 0.3) + Math.sin(ph * 6 + k2) * cs * 0.03, py + cs * 0.44 - ph * cs * 0.3, cs * (0.025 + ph * 0.04), '#fff'); ctx.globalAlpha = 1; }
    }
  }
  // win wave
  if (G.win) {
    const pts = pathPts(w.path), wv = G.win.t * 26;
    pts.forEach((p, k) => { const d = Math.abs(k - wv); if (d < 4) glow(p.x, p.y, cs * 0.9, '#ffd36b', 0.35 * (1 - d / 4)); });
  }
  // path ribbon (+ bridge decks over the vertical passes)
  const pts = pathPts(w.path);
  if (pts.length > 1) {
    const p2 = pts.slice(); p2[p2.length - 1] = { x: G.cat.x, y: G.cat.y };
    drawPathRibbon(p2, cs, G.win ? 1 : 0);
  }
  for (let i = 0; i < g.N; i++) if (g.bridge[i]) {
    const [x, y] = cellXY(i); A.bridgeDeck(L.x + x * cs, L.y + y * cs, cs, cnt(i) > 0);
    // horizontal passes run over the deck
    for (let k = 1; k < w.path.length - 1; k++) if (w.path[k] === i && Math.abs(w.path[k + 1] - i) === 1) drawPathRibbon([pts[k - 1], pts[k], pts[k + 1]].map((p, j) => j === 1 ? p : { x: (p.x + pts[k].x) / 2, y: p.y }), cs, G.win ? 1 : 0);
  }
  // paw prints along the path
  for (let k = 1; k < pts.length - 1; k++) {
    const a = pts[k - 1], b = pts[k + 1];
    paw(pts[k].x, pts[k].y, cs * 0.085, 'rgba(150,80,10,.55)', Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2);
  }
  // overlays: queue badges, number tags, arrows
  for (let i = 0; i < g.N; i++) {
    const [x, y] = cellXY(i), px = L.x + x * cs, py = L.y + y * cs, c = { x: px + cs / 2, y: py + cs / 2 };
    if (g.queue[i]) A.queueMark(px, py, cs, cnt(i), t);
    if (g.num[i]) A.numTag(c.x, c.y, cs, g.num[i], cnt(i) > 0, !G.win && g.num[i] === w.nextNum && (G.coach && G.coach.mech === 'num'), t);
    if (g.arrow[i] >= 0) A.arrowSign(c.x, c.y, cs, g.arrow[i], cnt(i) > 0, false);
  }
  // mechanic highlight for the coach
  if (G.coach && G.coach.mech && !G.win) {
    const m = G.coach.mech, a = 0.5 + 0.5 * Math.sin(t * 5);
    for (let i = 0; i < g.N; i++) if ((m === 'arrow' && g.arrow[i] >= 0) || (m === 'queue' && g.queue[i]) || (m === 'bridge' && g.bridge[i])) {
      const [x, y] = cellXY(i); strokeRR(L.x + x * cs + 3, L.y + y * cs + 3, cs - 6, cs - 6, cs * 0.14, 'rgba(255,230,90,' + (0.4 + a * 0.5) + ')', 3);
    }
  }
  // hint lanterns
  if (G.hint) G.hint.cells.forEach((c, k) => {
    const p = cellCenter(c), a = 0.6 + 0.4 * Math.sin(G.hint.t * 6 - k);
    glow(p.x, p.y, cs * 0.6, '#ffe066', 0.5 * a);
    ring(p.x, p.y, cs * 0.3, 'rgba(255,240,150,' + a + ')', 3);
    textO(String(k + 1), p.x, p.y, cs * 0.3, '#fff', '#c27c0e', 4);
  });
  // the cat
  const wk = G.cat.mv > 0;
  const atBed = w.head === g.E;
  A.cat(G.cat.x, G.cat.y + cs * 0.34, cs * 0.78, { t, face: G.cat.face, mood: G.win ? (G.win.t > 0.8 ? 'sleep' : 'happy') : atBed ? 'look' : wk ? 'walk' : '' });
}
function wrapText(s, maxW) { const out = []; let cur = ''; for (const ch of s) { if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur); return out; }
function drawHudSide() { // landscape: everything stacked in the left sidebar
  const def = G.def, w = G.w, X = 14, Wd = SIDE - 28;
  const label = levelLabel(def), chc = def.daily ? '#7b52d6' : D.CHAPTERS[def.ch].col;
  fillRR(X, 76, Wd, 40, 20, chc); strokeRR(X, 76, Wd, 40, 20, 'rgba(255,255,255,.4)', 2); text(label, X + Wd / 2, 96.5, 18, '#fff', 'center', '900');
  const sn = snackOf(def);
  text('今晚要吃：' + sn.n, X + Wd / 2, 136, 16, '#ffe2b8', 'center', '900');
  const over = G.time > def.par;
  fillRR(X, 156, Wd, 40, 20, 'rgba(0,0,0,.4)'); strokeRR(X, 156, Wd, 40, 20, over ? 'rgba(255,120,120,.6)' : 'rgba(255,215,120,.5)', 2);
  text('⏱ ' + fmtTime(G.time) + '  /  ⭐⭐⭐ ' + fmtTime(def.par), X + Wd / 2, 176.5, 16, over ? '#ffb3b3' : '#ffe9a8', 'center', '900');
  const left = w.left(), tot = G.g.total - 1, done = tot - left;
  fillRR(X, 208, Wd, 24, 12, 'rgba(0,0,0,.45)');
  if (done > 0) fillRR(X + 2, 210, (Wd - 4) * done / tot, 20, 10, lg(X, 0, X + Wd, 0, ['#ffb347', '#ffe066']));
  textO(left > 0 ? '還差 ' + left + ' 攤' : '回到貓窩了！', X + Wd / 2, 220.5, 15, '#fff', '#5a3010', 4);
  if (G.coach && !G.win) {
    const msg = G.coach.msgs[Math.min(G.coach.step, G.coach.msgs.length - 1)];
    ctx.font = '900 18px ' + A.FONT; const lines = wrapText(msg, Wd - 28), h = 22 + lines.length * 26;
    fillRR(X, 250, Wd, h, 18, 'rgba(255,250,235,.96)'); strokeRR(X, 250, Wd, h, 18, '#ffb347', 2.5);
    lines.forEach((l, i) => text(l, X + Wd / 2, 250 + 24 + i * 26, 18, '#6a3d1f', 'center', '900'));
  }
}
function drawHudTop() {
  if (LAND) return drawHudSide();
  const def = G.def, w = G.w;
  const label = levelLabel(def), chc = def.daily ? '#7b52d6' : D.CHAPTERS[def.ch].col;
  ctx.font = '900 19px ' + A.FONT; const lw = ctx.measureText(label).width + 30;
  fillRR(76, 16, lw, 38, 19, chc); strokeRR(76, 16, lw, 38, 19, 'rgba(255,255,255,.4)', 2); text(label, 76 + lw / 2, 35.5, 19, '#fff', 'center', '900');
  // timer
  const over = G.time > def.par;
  fillRR(VW - 132, 16, 118, 38, 19, 'rgba(0,0,0,.4)'); strokeRR(VW - 132, 16, 118, 38, 19, over ? 'rgba(255,120,120,.6)' : 'rgba(255,215,120,.5)', 2);
  text('⏱ ' + fmtTime(G.time), VW - 73, 35.5, 19, over ? '#ffb3b3' : '#ffe9a8', 'center', '900');
  // progress
  const left = w.left(), tot = G.g.total - 1, done = tot - left;
  const bx = 76, bw = VW - 76 - 14, by = 66;
  fillRR(bx, by, bw, 22, 11, 'rgba(0,0,0,.45)');
  if (done > 0) fillRR(bx + 2, by + 2, (bw - 4) * done / tot, 18, 9, lg(bx, 0, bx + bw, 0, ['#ffb347', '#ffe066']));
  textO(left > 0 ? '還差 ' + left + ' 攤' : '回到貓窩了！', bx + bw / 2, by + 11.5, 15, '#fff', '#5a3010', 4);
  // coach bubble
  if (G.coach && !G.win) {
    const msg = G.coach.msgs[Math.min(G.coach.step, G.coach.msgs.length - 1)];
    ctx.font = '900 19px ' + A.FONT; const mw = Math.min(VW - 40, ctx.measureText(msg).width + 36);
    const y = 98, cx = LAND ? (VW - 176) / 2 : VW / 2;
    fillRR(cx - mw / 2, y, mw, 40, 20, 'rgba(255,250,235,.96)'); strokeRR(cx - mw / 2, y, mw, 40, 20, '#ffb347', 2.5);
    text(msg, cx, y + 20.5, 19, '#6a3d1f', 'center', '900');
  }
}
function drawHand() { // tutorial: a hand tracing the first steps
  if (!G.coach || !G.coach.hand || G.w.path.length > 1 || G.win || anyPanel()) return;
  const sol = G.def.sol, n = 4, ph = (G.t * 0.7) % 1.4, k = Math.min(1, ph) * (n - 1), i = Math.floor(k), f = k - i;
  const a = cellCenter(sol[i]), b = cellCenter(sol[Math.min(n - 1, i + 1)]);
  const x = lerp(a.x, b.x, f), y = lerp(a.y, b.y, f);
  ctx.globalAlpha = ph > 1.2 ? 0 : 0.9;
  ctx.save(); ctx.translate(x + 6, y + 10); ctx.rotate(-0.35);
  fillRR(-9, 0, 18, 30, 9, '#fff3e0'); strokeRR(-9, 0, 18, 30, 9, '#6a3d1f', 2.5);
  fillRR(-16, 20, 32, 30, 12, '#fff3e0'); strokeRR(-16, 20, 32, 30, 12, '#6a3d1f', 2.5);
  ctx.restore(); circ(x, y, 10, 'rgba(255,230,120,.6)');
  ctx.globalAlpha = 1;
}
function drawFx() {
  for (const f of G.fx) {
    const u = f.t / f.max;
    if (f.k === 'fw') { ctx.globalAlpha = 1 - u; glow(f.x, f.y, 10, f.c, 0.5); circ(f.x, f.y, 3.4 * (1 - u * 0.5), f.c); line(f.x, f.y, f.x - f.vx * 0.05, f.y - f.vy * 0.05, f.c, 2); ctx.globalAlpha = 1; }
    else if (f.k === 'flash') glow(f.x, f.y, 60 + u * 40, f.c, 0.7 * (1 - u));
    else if (f.k === 'spark') { ctx.globalAlpha = 1 - u; circ(f.x, f.y, 2.6, f.c); ctx.globalAlpha = 1; }
    else if (f.k === 'x') { ctx.globalAlpha = 1 - u; const r = G.L.cs * 0.2; line(f.x - r, f.y - r, f.x + r, f.y + r, '#ff5f5f', 6); line(f.x + r, f.y - r, f.x - r, f.y + r, '#ff5f5f', 6); ctx.globalAlpha = 1; }
    else if (f.k === 'ping') { const p = cellCenter(f.c); ring(p.x, p.y, G.L.cs * (0.3 + u * 0.4), 'rgba(255,230,120,' + (1 - u) + ')', 4); }
  }
}
function drawPlay() {
  drawBg(G.def.daily ? -1 : G.def.ch);
  drawBoard(); drawFx(); drawHand(); drawHudTop();
}
// title: a lit street of stalls and 黑糖
function drawTitle() {
  // portrait: logo on top, menu below; landscape: logo + cat on the left half, menu on the right
  const lw = LAND ? VW * 0.55 : VW, cx = lw / 2;
  A.sky(VW, VH, '#1b1640', '#3a2a5e', G.t, LAND ? VW * 0.6 : VW * 0.84, VH * (LAND ? 0.14 : 0.24));
  const gy = VH * (LAND ? 0.6 : 0.5);
  A.skyline(VW, gy, 160, 'rgba(12,9,30,.7)', 8, true);
  A.bulbString(-10, 40, VW / 2, 30, 26, 10, G.t, ['#ffcf5c', '#ff6b6b', '#6bcb77', '#4d96ff']);
  A.bulbString(VW / 2, 30, VW + 10, 44, 26, 10, G.t + 2, ['#ff7ae6', '#ffcf5c', '#4d96ff']);
  ctx.fillStyle = lg(0, gy, 0, VH, ['#2c2346', '#17122b']); ctx.fillRect(0, gy, VW, VH - gy);
  const s = LAND ? 104 : 118, n = Math.ceil((VW + 40) / (s - 2));
  for (let i = 0; i < n; i++) A.stall(-20 + i * (s - 2), gy - s * 0.82, s, i * 13 + 2, true, G.t, 0);
  glow(cx, gy + 40, 220, '#ffb347', 0.2);
  A.cat(cx, LAND ? VH - 24 : gy + 150, LAND ? 150 : 170, { t: G.t, mood: Math.sin(G.t * 0.7) > 0.85 ? 'happy' : 'look' });
  A.lantern(cx - (LAND ? 190 : 210), gy - 150, 18, '#e74c3c', true, G.t); A.lantern(cx + (LAND ? 190 : 210), gy - 150, 18, '#e74c3c', true, G.t);
}
function drawStallScene() {
  const gy = LAND ? 470 : 420, sw = LAND ? 430 : 400, sx = LAND ? (VW - 480 - sw) / 2 : 70, sy = LAND ? 110 : 110;
  A.sky(VW, VH, '#1b1640', '#3a2a5e', G.t);
  A.skyline(VW, gy, 120, 'rgba(12,9,30,.7)', 5, true);
  ctx.fillStyle = lg(0, gy, 0, VH, ['#2c2346', '#17122b']); ctx.fillRect(0, gy, VW, VH - gy);
  const feat = save.eq.feat > 0 ? A.stickerCanvas(D.SNACKS[save.eq.feat - 1], 160, save.eq.feat - 1) : null;
  A.myStall(sx, sy, sw, save.eq, G.t, feat);
}
function drawMenuBg() { A.sky(VW, VH, '#1b1640', '#3a2a5e', G.t); A.skyline(VW, VH * 0.55, 140, 'rgba(12,9,30,.6)', 2, true); }

/* ================= screens ================= */
function hideAll() { ['scrTitle', 'scrSelect', 'scrAlbum', 'stallHud', 'hud', 'scrIntro', 'scrPause', 'scrResult', 'scrHow', 'scrModal'].forEach(id => show(id, false)); }
function refreshTitle() {
  $('tCoins').textContent = '🪙 ' + save.coins;
  const today = C.dayNumber(); $('dailyTag').textContent = save.daily[today] ? '✓ 已完成' : 'NEW';
  $('bName').textContent = save.name ? '🐱 ' + save.name : '🐱 設定名稱'; $('bName').classList.toggle('unnamed', !save.name);
}
/* ---------- player name + leaderboard ---------- */
let askedName = false;
// same name = same progress: merge this device's copy of that name with the cloud copy
async function login(name) {
  if (name === save.name) { const ok = await Cloud.sync(); return { kind: 'same', ok }; }
  storeProfile();
  const profs = loadProfiles();
  let cloud = null, offline = !Cloud.on;
  if (Cloud.on) { try { cloud = await Cloud.get(name); } catch (e) { offline = true; } }
  const prof = profs[name] ? cleanSave(profs[name]) : null;
  let base, kind;
  if (cloud) { base = prof ? mergeSave(prof, cloud) : cloud; kind = 'cloud'; }
  else if (prof) { base = prof; kind = 'local'; }
  else if (!save.name) { base = cleanSave(save); kind = 'claim'; }
  else { base = cleanSave(null); kind = 'new'; }
  base.name = name; base.sfx = save.sfx; base.bgm = save.bgm; for (const k in save.seen) base.seen[k] = 1;
  save = base; persistQuiet();
  let ok = false;
  if (Cloud.on) ok = await Cloud.sync();
  return { kind, ok, offline };
}
function openName(then) {
  askedName = true;
  const names = Object.keys(loadProfiles()).filter(n => n && n !== save.name).slice(0, 6);
  openModal(`<button class="mx" id="mX">✕</button><div class="mt">你叫什麼名字？</div>
    <div class="ms">取個名字就能登上線上排行榜！<br>換手機或電腦時輸入<b>同一個名稱</b>就能接著逛。</div>
    <input id="nmIn" class="nm-in" maxlength="10" placeholder="最多 10 個字" autocomplete="off" value="${esc(save.name)}">
    ${names.length ? '<div class="chips"><small>這台裝置玩過：</small>' + names.map(n => `<button class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join('') + '</div>' : ''}
    <div class="nm-msg" id="nmMsg"></div>
    <button class="btn" id="nmOk">確定</button>${then && !save.name ? '<button class="btn alt" id="nmSkip">先不用，直接玩</button>' : ''}`, card => {
    const inp = card.querySelector('#nmIn'), msg = card.querySelector('#nmMsg'), okb = card.querySelector('#nmOk');
    let busy = false;
    const go = async () => {
      if (busy) return;
      const name = cleanName(inp.value);
      if (!name) { msg.textContent = '請輸入名稱（1～10 個字）'; inp.focus(); return; }
      busy = true; okb.disabled = true; okb.textContent = Cloud.on ? '讀取雲端進度…' : '設定中…';
      const r = await login(name);
      closeModal();
      const lv = clearedCount(save), st = totalStars(save);
      if (r.kind === 'cloud' || (r.kind === 'same' && lv)) flash(`歡迎回來，${name}！已讀取進度：逛完 ${lv} 攤、⭐${st}`, 3000);
      else if (r.kind === 'local') flash(`歡迎回來，${name}！` + (r.offline ? '（離線中，先用這台裝置的進度）' : ''), 3000);
      else if (r.kind === 'claim' && lv) flash(`你好，${name}！目前的進度已經記在這個名稱下`, 3000);
      else flash(`你好，${name}！一起去逛夜市吧～` + (r.offline ? '（離線中，連上網路後會自動同步）' : ''), 3000);
      sfx('buy');
      if (Cloud.on && !r.ok && !r.offline) setTimeout(() => flash('暫時連不上雲端，進度會先存在這台裝置', 2600), 3100);
      onSaveChanged();
      if (then) then();
    };
    bindEl(okb, go);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    card.querySelectorAll('.chip').forEach(b => bindEl(b, () => { inp.value = b.dataset.n; go(); }));
    bindEl(card.querySelector('#mX'), () => { sfx('click'); closeModal(); });
    const sk = card.querySelector('#nmSkip');
    if (sk) bindEl(sk, () => { sfx('click'); closeModal(); then(); });
    setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { } }, 60);
  });
}
function openBoard(tab) {
  tab = tab || 'b';
  const day = C.dayNumber();
  const shell = body => `<button class="mx" id="mX">✕</button><div class="mt">🏆 排行榜</div>
    <div class="tabs btabs"><button class="tab ${tab === 'b' ? 'on' : ''}" data-tab="b">⭐ 夜市榜</button><button class="tab ${tab === 'd' ? 'on' : ''}" data-tab="d">📅 今日一筆</button></div>
    <div class="ms"><small>${tab === 'd' ? '今天全世界同一題：星星多的在前，一樣多就比誰快' : '比總星星數，一樣多就比逛完幾攤'}</small></div>
    <div class="board" id="mBoard">${body}</div>
    <button class="btn alt" id="mMe">🐱 ${save.name ? '玩家：' + esc(save.name) : '設定名稱，登上排行榜'}</button>`;
  const mount = card => {
    bindEl(card.querySelector('#mX'), () => { sfx('click'); closeModal(); });
    bindEl(card.querySelector('#mMe'), () => { sfx('click'); openName(() => openBoard(tab)); });
    card.querySelectorAll('[data-tab]').forEach(b => bindEl(b, () => { sfx('click'); openBoard(b.dataset.tab); }));
  };
  if (!Cloud.on) { openModal(shell('<p class="bmsg">線上排行榜還沒開通喔</p>'), mount); return; }
  openModal(shell('<p class="bmsg">讀取中…🐾</p>'), mount);
  const work = (save.name ? Cloud.sync() : Promise.resolve()).then(() => tab === 'd' ? Cloud.dailyBoard(day) : Cloud.board());
  work.then(list => {
    const on = document.querySelector('#mCard .tab.on');
    if ($('scrModal').classList.contains('hide') || !on || on.dataset.tab !== tab) return;
    if (tab === 'd') list.sort((a, b) => a.c - b.c || (a.d || 0) - (b.d || 0));
    else list = list.filter(e => e.st > 0).sort((a, b) => b.st - a.st || b.lv - a.lv || (a.d || 0) - (b.d || 0));
    const meI = save.name ? list.findIndex(e => e.n === save.name) : -1;
    const medal = i => (i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1));
    const row = (e, i) => `<div class="brow ${i === meI ? 'me' : ''}"><span class="rk">${medal(i)}</span><span class="bn">${esc(e.n)}</span>` +
      (tab === 'd' ? `<span class="bv">${'★'.repeat(Math.min(3, e.s))}</span><span class="bl">${fmtT10(e.t)}</span>` : `<span class="bv">★${e.st}</span><span class="bl">${e.lv} 攤</span>`) + '</div>';
    let html = list.slice(0, 50).map(row).join('');
    if (meI >= 50) html += '<div class="bsep">⋯</div>' + row(list[meI], meI);
    if (!list.length) html = '<p class="bmsg">還沒有人上榜，快來搶第一名！</p>';
    if (save.name && meI < 0) html += `<p class="bmsg small">${tab === 'd' ? '完成今天的每日一筆' : '逛完第 1 攤'}就會出現在排行榜上</p>`;
    $('mBoard').innerHTML = html;
    const me = document.querySelector('#mBoard .brow.me'); if (me) me.scrollIntoView({ block: 'nearest' });
  }).catch(() => { const b = $('mBoard'); if (b) b.innerHTML = '<p class="bmsg">連不上網路，等一下再試試看 😿</p>'; });
}
function goTitle() {
  hideAll(); G.scene = 'title'; G.g = null; G.w = null; show('scrTitle', true);
  refreshTitle();
  syncToggles();
  if (!save.seen.how) { save.seen.how = 1; persist(); setTimeout(() => openHow(0), 300); }
}
function goSelect() {
  hideAll(); G.scene = 'menu'; G.g = null; G.w = null; show('scrSelect', true);
  $('totStars').textContent = '⭐' + totalStars();
  const list = $('lvList'); list.innerHTML = '';
  let nextId = 1; while (nextId <= NLV && save.stars[nextId]) nextId++;
  D.CHAPTERS.forEach((ch, ci) => {
    const lvs = LV.filter(l => l.ch === ci), got = lvs.reduce((a, l) => a + (save.stars[l.id] || 0), 0);
    const h = document.createElement('div'); h.className = 'ctitle'; h.style.background = 'linear-gradient(90deg,' + ch.col + ',' + shade(ch.col, -0.3) + ')';
    h.innerHTML = '<span>' + (ci + 1) + '. ' + ch.n + ' <small>' + ch.sub + '</small></span><small>⭐ ' + got + '/30</small>';
    list.appendChild(h);
    const grid = document.createElement('div'); grid.className = 'lvgrid';
    for (const l of lvs) {
      const b = document.createElement('button'), ok = unlocked(l.id), s = save.stars[l.id] || 0;
      b.className = 'lv' + (ok ? '' : ' locked') + (l.id === nextId ? ' next' : '') + (l.id % 10 === 0 ? ' boss' : '');
      b.innerHTML = '<b>' + (ok ? ((l.id - 1) % 10 + 1) : '🔒') + '</b><span class="lvst">' + (ok ? '<span class="st' + (s > 0 ? ' on' : '') + '">★</span><span class="st' + (s > 1 ? ' on' : '') + '">★</span><span class="st' + (s > 2 ? ' on' : '') + '">★</span>' : '') + '</span>';
      b.dataset.id = l.id;
      bindEl(b, () => { if (!ok) { sfx('bad'); flash('先逛完前一攤喔'); return; } sfx('click'); startLevel(l); });
      grid.appendChild(b);
    }
    list.appendChild(grid);
  });
  requestAnimationFrame(() => { const el = list.querySelector('.lv.next'); if (el) list.scrollTop = Math.max(0, el.offsetTop - 260); });
}
function goAlbum() {
  hideAll(); G.scene = 'menu'; show('scrAlbum', true);
  const n = Object.keys(save.album).length; $('alCount').textContent = n + '/' + NLV;
  const list = $('alList'); list.innerHTML = '';
  D.CHAPTERS.forEach((ch, ci) => {
    const h = document.createElement('div'); h.className = 'ctitle'; h.style.background = 'linear-gradient(90deg,' + ch.col + ',' + shade(ch.col, -0.3) + ')';
    h.innerHTML = '<span>' + ch.n + '</span><small>' + LV.filter(l => l.ch === ci && save.album[l.id]).length + '/10</small>'; list.appendChild(h);
    const grid = document.createElement('div'); grid.className = 'agrid';
    LV.filter(l => l.ch === ci).forEach(l => {
      const sn = D.SNACKS[l.id - 1], got = !!save.album[l.id];
      const b = document.createElement('button'); b.className = 'al' + (got ? '' : ' no');
      const c = document.createElement('canvas'); b.appendChild(c);
      const p = hiCanvas(c, 76, 76);
      const img = A.stickerCanvas(sn, 200, l.id - 1);
      if (got) p.drawImage(img, 0, 0, 76, 76);
      else { p.globalAlpha = 0.9; p.drawImage(img, 0, 0, 76, 76); p.globalCompositeOperation = 'source-atop'; p.fillStyle = '#3a3352'; p.fillRect(0, 0, 76, 76); p.globalCompositeOperation = 'source-over'; p.fillStyle = '#8c84a8'; p.font = '900 26px ' + A.FONT; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('?', 38, 40); }
      const s = document.createElement('span'); s.textContent = got ? sn.n : '???'; b.appendChild(s);
      bindEl(b, () => {
        sfx('click');
        if (!got) { flash('逛完 ' + ch.n + ' ' + (ci + 1) + '-' + ((l.id - 1) % 10 + 1) + ' 就能吃到'); return; }
        openModal('<button class="mx" id="mX">✕</button><div class="mt">' + sn.n + '</div><canvas id="mCv"></canvas><div class="say" style="margin-top:10px">黑糖：「' + sn.s + '」</div>' +
          '<div class="trow"><button class="btn gold" id="mFeat">' + (save.eq.feat === l.id ? '✓ 已是招牌菜' : '設成小攤招牌菜') + '</button></div>', card => {
          const q = hiCanvas(card.querySelector('#mCv'), 220, 220); q.drawImage(A.stickerCanvas(sn, 440, l.id - 1), 0, 0, 220, 220);
          bindEl(card.querySelector('#mX'), () => { sfx('click'); closeModal(); });
          bindEl(card.querySelector('#mFeat'), () => { save.eq.feat = l.id; persist('eco'); sfx('buy'); closeModal(); flash('「' + sn.n + '」擺上小攤了！'); });
        });
      });
      grid.appendChild(b);
    });
    list.appendChild(grid);
  });
}
/* ---------- my stall ---------- */
const STALL_TABS = [['cart', '攤車', A.CARTS], ['sign', '招牌', A.SIGNS], ['lamp', '燈光', A.LAMPS], ['seat', '座位', A.SEATS], ['deco', '擺飾', A.DECOS], ['feat', '招牌菜', null]];
let stallTab = 'cart';
const REGION = { cart: [8, 6, 92, 96], sign: [18, -12, 82, 14], seat: [0, 84, 46, 114] };
function regionFor(cat, i) {
  if (REGION[cat]) return REGION[cat];
  if (cat === 'lamp') return i === 1 || i === 2 ? [0, 4, 52, 26] : [0, 14, 22, 40];
  return [[13, 32, 31, 50], [84, 78, 100, 104], [0, 52, 18, 72], [69, 32, 87, 50], [86, 34, 104, 52], [24, 37, 40, 53]][i];
}
function stallIcon(c, cat, i) {
  const p = hiCanvas(c, 64, 64);
  const cfg = JSON.parse(JSON.stringify(save.eq));
  if (cat === 'deco') cfg.deco = { [i]: 1 }; else cfg[cat] = i;
  const Z = 64, [x0, y0, x1, y1] = regionFor(cat, i), s = Z / Math.max(x1 - x0, y1 - y0);
  p.fillStyle = '#2c2346'; p.beginPath(); p.roundRect ? p.roundRect(0, 0, Z, Z, 12) : p.rect(0, 0, Z, Z); p.fill();
  p.save(); p.beginPath(); p.rect(0, 0, Z, Z); p.clip();
  withCtx(p, () => A.myStall(-x0 * s + (Z - (x1 - x0) * s) / 2, -y0 * s + (Z - (y1 - y0) * s) / 2, 100 * s, cfg, 0, null));
  p.restore();
}
function goStall() {
  hideAll(); G.scene = 'stall'; G.g = null; G.w = null; show('stallHud', true);
  renderStall();
}
function renderStall() {
  $('sCoins').textContent = '🪙 ' + save.coins;
  const tabs = $('stTabs'); tabs.innerHTML = '';
  for (const [k, n] of STALL_TABS) { const b = document.createElement('button'); b.className = 'tab' + (k === stallTab ? ' on' : ''); b.textContent = n; bindEl(b, () => { stallTab = k; sfx('click'); renderStall(); }); tabs.appendChild(b); }
  const box = $('stOpts'); box.innerHTML = '';
  if (stallTab === 'feat') {
    const got = LV.filter(l => save.album[l.id]);
    if (!got.length) { box.innerHTML = '<div style="grid-column:span 2;text-align:center;color:#a3836a;font-weight:bold;padding:30px">逛完關卡就能收集小吃，擺上小攤當招牌菜！</div>'; return; }
    for (const l of got) {
      const sn = D.SNACKS[l.id - 1], b = document.createElement('button'); b.className = 'op' + (save.eq.feat === l.id ? ' eq' : '');
      const c = document.createElement('canvas'); b.appendChild(c); const p = hiCanvas(c, 64, 64); p.drawImage(A.stickerCanvas(sn, 160, l.id - 1), 0, 0, 64, 64);
      const d = document.createElement('div'); d.innerHTML = '<b>' + sn.n + '</b><small>' + (save.eq.feat === l.id ? '擺在攤上' : '點一下擺上去') + '</small>'; b.appendChild(d);
      bindEl(b, () => { save.eq.feat = l.id; persist('eco'); sfx('click'); renderStall(); });
      box.appendChild(b);
    }
    return;
  }
  const list = STALL_TABS.find(t => t[0] === stallTab)[2];
  list.forEach((it, i) => {
    const own = save.own[stallTab].includes(i), price = PRICE[stallTab][i];
    const eq = stallTab === 'deco' ? !!save.eq.deco[i] : save.eq[stallTab] === i;
    const b = document.createElement('button'); b.className = 'op' + (eq ? ' eq' : '') + (!own && save.coins < price ? ' no' : '');
    const c = document.createElement('canvas'); b.appendChild(c); stallIcon(c, stallTab, i);
    const d = document.createElement('div');
    d.innerHTML = '<b>' + it.n + '</b><small>' + (own ? (eq ? (stallTab === 'deco' ? '✓ 擺著（點一下收起）' : '✓ 使用中') : (stallTab === 'deco' ? '點一下擺出來' : '點一下換上')) : '🪙 ' + price) + '</small>';
    b.appendChild(d);
    bindEl(b, () => {
      if (!own) {
        if (save.coins < price) { sfx('bad'); flash('金幣不夠，再去逛幾攤吧'); return; }
        save.coins -= price; save.own[stallTab].push(i); sfx('buy');
        if (stallTab === 'deco') save.eq.deco[i] = 1; else save.eq[stallTab] = i;
        flash('買到「' + it.n + '」了！');
      } else {
        sfx('click');
        if (stallTab === 'deco') { if (save.eq.deco[i]) delete save.eq.deco[i]; else save.eq.deco[i] = 1; } else save.eq[stallTab] = i;
      }
      persist('eco'); renderStall();
    });
    box.appendChild(b);
  });
  if (stallTab === 'cart') {
    const b = document.createElement('button'); b.className = 'op';
    const c = document.createElement('canvas'); b.appendChild(c); const p = hiCanvas(c, 64, 64); withCtx(p, () => { fillRR(0, 0, 64, 64, 12, '#2c2346'); A.lantern(32, 33, 15, '#e74c3c', true, 0); });
    const d = document.createElement('div'); d.innerHTML = '<b>提示燈籠 ×1</b><small>🪙 ' + PRICE.lantern + '（有 ' + save.lanterns + ' 盞）</small>'; b.appendChild(d);
    bindEl(b, () => { if (save.coins < PRICE.lantern) { sfx('bad'); flash('金幣不夠'); return; } save.coins -= PRICE.lantern; save.lanterns++; persist('eco'); sfx('buy'); renderStall(); });
    box.appendChild(b);
  }
}
/* ---------- how to play ---------- */
const HOW = [
  { t: '一筆逛完夜市', s: '從<b>入口</b>按住往外拖，畫出一條不斷掉的路線。<br>每一攤都要經過一次，最後回到<b>貓窩</b>！', rows: ['S..', '...', '..E'], path: [0, 1, 2, 5, 4, 3, 6, 7, 8] },
  { t: '畫錯了沒關係', s: '手指<b>往回滑</b>就能撤回；點路線上<b>任一格</b>，直接退回那裡。<br>放開手指後，從黑糖身上繼續畫。', rows: ['S..', '...', '..E'], path: [0, 3, 4, 1, 2], undo: true },
  { t: '號碼牌', s: '有號碼牌的攤位，要照 <b>1→2→3</b> 的順序經過。<br>下一個要去的號碼牌會發亮。', rows: ['S1.', '..2', '3.E'], path: [0, 1, 2, 5, 4, 3, 6, 7, 8] },
  { t: '單行道', s: '走進<b>箭頭格</b>之後，只能往箭頭方向離開。<br>箭頭會告訴你路線怎麼轉彎！', rows: ['S.v', '...', '..E'], path: [0, 1, 2, 5, 4, 3, 6, 7, 8] },
  { t: '排隊攤和天橋', s: '<b>排隊攤</b>要經過兩次；<b>天橋</b>要直直穿過兩次（一橫一直）。<br>卡關就點 🏮 提示，亮出接下來 3 步。', rows: ['S...', '.+Q.', '...E'], path: [0, 1, 5, 9, 8, 4, 5, 6, 7, 3, 2, 6, 10, 11] },
];
let howI = 0;
function openHow(i) { howI = i || 0; show('scrHow', true); renderHow(); }
function renderHow() {
  const h = HOW[howI]; $('howT').textContent = h.t; $('howTxt').innerHTML = h.s;
  $('howDots').innerHTML = HOW.map((_, i) => '<i class="' + (i === howI ? 'on' : '') + '"></i>').join('');
  $('bHowP').style.visibility = howI ? 'visible' : 'hidden';
  $('bHowN').textContent = howI < HOW.length - 1 ? '下一張 ▶' : '開始玩！';
}
function drawHowCanvas() {
  if ($('scrHow').classList.contains('hide')) return;
  const c = $('howCv'); if (!c._p) c._p = hiCanvas(c, 300, 250);
  const p = c._p, h = HOW[howI];
  p.clearRect(0, 0, 300, 250);
  withCtx(p, () => {
    fillRR(0, 0, 300, 250, 20, lg(0, 0, 0, 250, ['#241d45', '#3a2a5e']));
    const g = C.parse({ rows: h.rows }), W = g.W, cs = Math.min(66, 280 / W, 206 / g.H), ox = (300 - cs * W) / 2, oy = 22 + (206 - cs * g.H) / 2;
    const path = h.path;
    const ph = (G.t * 1.6) % (path.length + 3), n = Math.min(path.length, Math.floor(ph) + 1);
    let shown = path.slice(0, n);
    if (h.undo && ph > path.length) shown = path.slice(0, Math.max(1, path.length - Math.floor((ph - path.length) * 1.5)));
    const cnt = new Array(g.N).fill(0); shown.forEach(i => cnt[i]++);
    const cx = i => ox + (i % W) * cs, cy = i => oy + Math.floor(i / W) * cs;
    for (let i = 0; i < g.N; i++) drawCellStatic(g, i, cx(i), cy(i), cs, cnt[i] > 0 || g.ch[i] === 'S', G.t);
    const pts = shown.map(i => ({ x: cx(i) + cs / 2, y: cy(i) + cs / 2 }));
    if (pts.length > 1) {
      const sp = (q, wd, cl) => { p.beginPath(); p.moveTo(q[0].x, q[0].y); for (const t of q.slice(1)) p.lineTo(t.x, t.y); p.strokeStyle = cl; p.lineWidth = wd; p.lineCap = 'round'; p.lineJoin = 'round'; p.stroke(); };
      sp(pts, cs * 0.34, 'rgba(25,12,45,.55)'); sp(pts, cs * 0.24, '#ffc94d'); sp(pts, cs * 0.1, 'rgba(255,250,220,.85)');
    }
    for (let i = 0; i < g.N; i++) {
      const x = cx(i), y = cy(i);
      if (g.bridge[i]) A.bridgeDeck(x, y, cs, cnt[i] > 0);
      if (g.queue[i]) A.queueMark(x, y, cs, Math.min(2, cnt[i]), G.t);
      if (g.num[i]) A.numTag(x + cs / 2, y + cs / 2, cs, g.num[i], cnt[i] > 0, false, G.t);
      if (g.arrow[i] >= 0) A.arrowSign(x + cs / 2, y + cs / 2, cs, g.arrow[i], cnt[i] > 0, false);
    }
    const hd = pts.length ? pts[pts.length - 1] : { x: ox + cs / 2, y: oy + cs / 2 };
    A.cat(hd.x, hd.y + cs * 0.34, cs * 0.78, { t: G.t, mood: n >= path.length && !h.undo ? 'happy' : 'walk' });
    if (h.undo && ph > path.length) text('↶ 往回滑', 150, 238, 16, '#ffe9a8', 'center', '900');
  });
}
/* ---------- modal & buttons ---------- */
function openModal(html, mount) { $('mCard').innerHTML = html; show('scrModal', true); mount($('mCard')); }
function closeModal() { show('scrModal', false); }
function syncToggles() {
  ['tgSfx', 'tgSfx2'].forEach(id => $(id).classList.toggle('on', save.sfx));
  ['tgBgm', 'tgBgm2'].forEach(id => $(id).classList.toggle('on', save.bgm));
  $('tgSfx').textContent = save.sfx ? '🔊' : '🔇'; $('tgBgm').textContent = save.bgm ? '🎵' : '🔕';
}
// buttons fire on pointerup (a click can be swallowed right after a canvas drag on touch screens)
// lastFire is shared: the browser's follow-up click after a touch must not hit a button that just appeared under the finger
let lastFire = 0;
function bindEl(el, fn) {
  let down = false;
  const fire = e => { lastFire = performance.now(); audio(); startBgm(); fn(e); };
  el.addEventListener('pointerdown', e => { down = true; el._sy = e.clientY; e.stopPropagation(); });
  el.addEventListener('pointerleave', () => { down = false; });
  el.addEventListener('pointercancel', () => { down = false; });
  el.addEventListener('pointerup', e => { if (down) { down = false; if (Math.abs(e.clientY - (el._sy || 0)) < 14 * SCALE + 4) fire(e); } });
  el.addEventListener('click', e => { if (performance.now() - lastFire > 600) fire(e); });
}
const bind = (id, fn) => bindEl($(id), fn);
bind('bPlay', () => { sfx('click'); if (Cloud.on && !save.name && !askedName) openName(goSelect); else goSelect(); });
bind('bName', () => { sfx('click'); openName(); });
bind('bBoard', () => { sfx('click'); openBoard('b'); });
bind('reBoard', () => { sfx('click'); openBoard(G.def && G.def.daily ? 'd' : 'b'); });
function dailyDef(day) { const pool = LV.daily, d = pool[day % pool.length]; return Object.assign({ id: 0, daily: true, day, ch: -1 }, d); }
bind('bDaily', () => { sfx('click'); startLevel(dailyDef(C.dayNumber())); });
bind('bStall', () => { sfx('click'); goStall(); });
bind('bAlbum', () => { sfx('click'); goAlbum(); });
bind('bHow', () => { sfx('click'); openHow(0); });
bind('bSelBack', () => { sfx('click'); goTitle(); });
bind('bAlBack', () => { sfx('click'); goTitle(); });
bind('bStBack', () => { sfx('click'); goTitle(); });
bind('bInBack', () => { sfx('click'); show('scrIntro', false); G.def.daily ? goTitle() : goSelect(); });
bind('bInGo', () => { sfx('click'); show('scrIntro', false); });
bind('bPause', () => { sfx('click'); if (!G.win) show('scrPause', true); });
bind('bResume', () => { sfx('click'); show('scrPause', false); });
bind('bPRestart', () => { sfx('click'); startLevel(G.def, { noIntro: true }); });
bind('bPHow', () => { sfx('click'); show('scrPause', false); openHow(0); });
bind('bQuit', () => { sfx('click'); G.def && G.def.daily ? goTitle() : goSelect(); });
bind('bUndo', () => doUndo());
bind('bRestart', () => doRestart());
bind('bHint', () => doHint());
bind('bReRetry', () => { sfx('click'); show('scrResult', false); startLevel(G.def, { noIntro: true }); });
bind('bReNext', () => {
  sfx('click'); show('scrResult', false);
  if (G.def.daily) return goTitle();
  const nx = LV.find(l => l.id === G.def.id + 1);
  nx ? startLevel(nx) : goSelect();
});
bind('bReMenu', () => { sfx('click'); G.def.daily ? goTitle() : goSelect(); });
bind('bHowX', () => { sfx('click'); show('scrHow', false); });
bind('bHowP', () => { sfx('click'); if (howI > 0) { howI--; renderHow(); } });
bind('bHowN', () => { sfx('click'); if (howI < HOW.length - 1) { howI++; renderHow(); } else show('scrHow', false); });
['tgSfx', 'tgSfx2'].forEach(id => bind(id, () => { save.sfx = !save.sfx; persist(); setVolumes(); syncToggles(); sfx('click'); }));
['tgBgm', 'tgBgm2'].forEach(id => bind(id, () => { save.bgm = !save.bgm; persist(); setVolumes(); syncToggles(); }));
window.addEventListener('keydown', e => {
  if (G.scene !== 'play') return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); doUndo(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && G.scene === 'play' && !G.win && !anyPanel()) show('scrPause', true); });

/* ================= main loop ================= */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, VW, VH);
  if (G.scene === 'play' && G.w) drawPlay();
  else if (G.scene === 'stall') drawStallScene();
  else if (G.scene === 'title') drawTitle();
  else drawMenuBg();
  drawHowCanvas();
  requestAnimationFrame(frame);
}
resize();
window.addEventListener('resize', resize);
goTitle();
requestAnimationFrame(frame);
if (save.name) Cloud.schedule(600);
window.addEventListener('online', () => Cloud.schedule(300));
document.addEventListener('visibilitychange', () => { if (!document.hidden) Cloud.schedule(500); });

window.MeowMarket = { Cloud, dailyDef, stepTo, login, openName, openBoard, mergeSave, vw: () => VW, vh: () => VH, land: () => LAND, G, C, D, A, LV, save: () => save, setSave: s => { save = cleanSave(s); persist(); }, cleanSave, startLevel, goTitle, goSelect, goAlbum, goStall, openHow, cellCenter, doHint, doUndo, showResult, persist };
})();
