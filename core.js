// 喵喵夜市一筆逛 — rules, solver, difficulty sim. Runs in the browser (window.MarketCore) and in Node.
(function (root) {
'use strict';

// cell chars: '.' stall  '#' pillar  'S' entrance  'E' cat bed  '1'-'9' number tag
//             '>' '<' '^' 'v' one-way exit  'Q' queue stall (visit twice)  '+' bridge (cross straight, twice)
const DIRS = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], 'v': [0, 1] };
const DIR_LIST = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ARROW_OF = (dx, dy) => dx === 1 ? '>' : dx === -1 ? '<' : dy === 1 ? 'v' : '^';

function parse(def) {
  const rows = def.rows, H = rows.length, W = rows[0].length, N = W * H;
  const g = { W, H, N, ch: [], cap: new Int8Array(N), num: new Int8Array(N), arrow: new Int8Array(N).fill(-1), bridge: new Uint8Array(N), queue: new Uint8Array(N), S: -1, E: -1, nNum: 0, total: 0, nb: [] };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = rows[y][x], i = y * W + x; g.ch.push(c);
    if (c === '#') { g.cap[i] = 0; continue; }
    g.cap[i] = (c === 'Q' || c === '+') ? 2 : 1;
    if (c === 'S') g.S = i; else if (c === 'E') g.E = i;
    else if (c >= '1' && c <= '9') { g.num[i] = +c; g.nNum = Math.max(g.nNum, +c); }
    else if (DIRS[c]) g.arrow[i] = DIR_LIST.findIndex(d => d[0] === DIRS[c][0] && d[1] === DIRS[c][1]);
    else if (c === 'Q') g.queue[i] = 1;
    else if (c === '+') g.bridge[i] = 1;
    g.total += g.cap[i];
  }
  g.col = new Uint8Array(N); for (let i = 0; i < N; i++) g.col[i] = ((i % W) + ((i / W) | 0)) & 1;
  for (let i = 0; i < N; i++) {
    const x = i % W, y = (i / W) | 0, l = [];
    for (const [dx, dy] of DIR_LIST) { const nx = x + dx, ny = y + dy; l.push(nx >= 0 && ny >= 0 && nx < W && ny < H ? ny * W + nx : -1); }
    g.nb.push(l); // index matches DIR_LIST
  }
  return g;
}
const dirIndex = (g, a, b) => g.nb[a].indexOf(b);

// mutable walk state shared by the game, the solver and the sims
class Walk {
  constructor(g, path) {
    this.g = g; this.path = [g.S]; this.rem = Int8Array.from(g.cap); this.rem[g.S]--;
    this.nextNum = 1; this.axis = new Int8Array(g.N).fill(-1); // bridge: axis of the first pass (0 horiz, 1 vert)
    this.hist = [];
    if (path) for (let k = 1; k < path.length; k++) if (!this.push(path[k])) break;
  }
  get head() { return this.path[this.path.length - 1]; }
  get done() { return this.left() === 0 && (this.g.E < 0 || this.head === this.g.E); }
  left() { return this.g.total - this.path.length; }
  // why a step is illegal ('' = legal)
  why(to) {
    const g = this.g, p = this.path, h = p[p.length - 1], d = dirIndex(g, h, to);
    if (d < 0) return 'far';
    if (g.cap[to] === 0) return 'pillar';
    if (g.E >= 0 && h === g.E) return 'end';
    if (p.length >= 2 && p[p.length - 2] === to) return 'back';
    if (this.rem[to] <= 0) return 'used';
    if (g.arrow[h] >= 0 && g.arrow[h] !== d) return 'arrow';
    if (g.bridge[h] && p.length >= 2 && dirIndex(g, p[p.length - 2], h) !== d) return 'straight';
    if (g.bridge[to]) {
      const ax = d < 2 ? 0 : 1;
      if (this.axis[to] === ax) return 'axis';
      const nx = g.nb[to][d];
      if (nx < 0 || g.cap[nx] === 0) return 'straight';
    }
    if (g.arrow[to] >= 0) { const nx = g.nb[to][g.arrow[to]]; if (nx < 0 || g.cap[nx] === 0) return 'arrow'; }
    if (g.num[to] && g.num[to] !== this.nextNum) return 'order';
    if (g.E >= 0 && to === g.E && this.left() !== 1) return 'early';
    return '';
  }
  // 'early' (entering the cat bed before the end) is allowed in the game so it can complain; the solver never does it
  push(to, allowEarly) {
    const w = this.why(to);
    if (w && !(allowEarly && w === 'early')) return false;
    const g = this.g, h = this.head, d = dirIndex(g, h, to);
    const rec = { to, nn: this.nextNum, ax: -1 };
    this.rem[to]--;
    if (g.num[to]) this.nextNum++;
    if (g.bridge[to] && this.axis[to] < 0) { this.axis[to] = d < 2 ? 0 : 1; rec.ax = 1; }
    this.path.push(to); this.hist.push(rec);
    return true;
  }
  pop() {
    if (this.path.length <= 1) return false;
    const rec = this.hist.pop(), to = this.path.pop();
    this.rem[to]++; this.nextNum = rec.nn; if (rec.ax > 0) this.axis[to] = -1;
    return true;
  }
  truncate(len) { while (this.path.length > Math.max(1, len)) this.pop(); }
  count(i) { return this.g.cap[i] - this.rem[i]; }
  moves() { const out = []; for (const n of this.g.nb[this.head]) if (n >= 0 && !this.why(n)) out.push(n); return out; }
}

// necessary conditions for the rest of the walk; never rejects a solvable state
function feasible(w) {
  const g = w.g, h = w.head, rem = w.rem;
  const free = g.E < 0; // generator mode: the walk may end anywhere
  if (w.left() === 0) return free || h === g.E;
  if (!free && (h === g.E || rem[g.E] <= 0)) return false;
  // dead ends: every unfinished cell needs two free sides (the cat bed needs one; in free mode one cell may be the end)
  let need = 0, ends = 0;
  for (let i = 0; i < g.N; i++) {
    if (rem[i] <= 0 || i === h) continue;
    need += rem[i];
    if (g.arrow[i] >= 0) { const t = g.nb[i][g.arrow[i]]; if (t < 0 || rem[t] <= 0) return false; }
    let fr = 0;
    for (const n of g.nb[i]) if (n >= 0 && (rem[n] > 0 || n === h)) fr++;
    if (fr < (i === g.E ? 1 : 2)) { if (fr === 0 || !free || rem[i] > 1 || g.cap[i] > 1 || ++ends > 1) return false; }
  }
  // the grid is bipartite: future visits alternate colour, starting opposite the head's colour
  let c0 = 0, c1 = 0;
  for (let i = 0; i < g.N; i++) if (rem[i] > 0) { if (g.col[i]) c1 += rem[i]; else c0 += rem[i]; }
  const n = c0 + c1, hc = g.col[h], other = hc ? c0 : c1, same = hc ? c1 : c0;
  if (other !== Math.ceil(n / 2) || same !== (n >> 1)) return false;
  // everything left must be reachable from the head
  const seen = new Uint8Array(g.N), st = [h]; seen[h] = 1; let got = 0;
  while (st.length) {
    const c = st.pop();
    for (const n of g.nb[c]) if (n >= 0 && !seen[n] && rem[n] > 0) { seen[n] = 1; got += rem[n]; st.push(n); }
  }
  // the head may still owe a visit (queue / bridge): then it must have somewhere to go and come back from
  return got === need && !(rem[h] > 0 && need === 0);
}

// depth-first search with Warnsdorff ordering; returns full path or null; res.exhausted tells a real "no"
function solve(g, prefix, opt) {
  opt = opt || {};
  const w = new Walk(g, prefix);
  if (prefix && w.path.length !== prefix.length) return { path: null, exhausted: true };
  const budget = opt.budget || 400000, rnd = opt.rnd;
  let nodes = 0, out = null, cut = false;
  const rec = () => {
    if (w.done) { out = w.path.slice(); return true; }
    if (++nodes > budget) { cut = true; return false; }
    if (!feasible(w)) return false;
    const ms = w.moves();
    if (!ms.length) return false;
    const sc = ms.map(m => { w.push(m); const k = w.done ? -1 : w.moves().length; w.pop(); return [m, k + (rnd ? rnd() * 0.9 : 0)]; });
    sc.sort((a, b) => a[1] - b[1]);
    for (const [m] of sc) {
      w.push(m);
      if (rec()) return true;
      w.pop();
      if (cut) return false;
    }
    return false;
  };
  rec();
  return { path: out, exhausted: !out && !cut, nodes };
}

// what the hint button uses: one ordered try, then random restarts
function hintSolve(g, prefix, budget) {
  budget = budget || 20000;
  let r = solve(g, prefix, { budget });
  if (r.path || r.exhausted) return r;
  const rnd = rng(1234 + (prefix ? prefix.length : 0));
  for (let k = 0; k < 4; k++) { r = solve(g, prefix, { budget, rnd }); if (r.path || r.exhausted) return r; }
  return r;
}

// count solutions up to a cap (for curation)
function countSolutions(g, cap, budget) {
  const w = new Walk(g); let n = 0, nodes = 0; budget = budget || 2e6;
  const rec = () => {
    if (n >= cap || nodes > budget) return;
    if (w.done) { n++; return; }
    nodes++;
    if (!feasible(w)) return;
    for (const m of w.moves()) { w.push(m); rec(); w.pop(); }
  };
  rec();
  return { n, capped: n >= cap || nodes > budget };
}

// a player who sees obvious dead ends (one move ahead) but nothing deeper; success rate = how forgiving a board is
function playerSim(g, runs, rnd, smart) {
  let win = 0, progress = 0;
  for (let r = 0; r < runs; r++) {
    const w = new Walk(g);
    while (!w.done) {
      let ms = w.moves();
      const ok = ms.filter(m => { w.push(m); const f = smart ? feasible(w) : localOk(w); w.pop(); return f; });
      if (ok.length) ms = ok;
      if (!ms.length) break;
      w.push(ms[Math.floor(rnd() * ms.length)]);
    }
    if (w.done) win++;
    progress += (w.path.length) / g.total;
  }
  return { rate: win / runs, prog: progress / runs };
}
function localOk(w) { // only the neighbours of the head: none of them may be left with no way out
  const g = w.g, h = w.head;
  if (w.left() === 0) return h === g.E;
  if (h === g.E) return false;
  for (const c of g.nb[h]) {
    if (c < 0 || w.rem[c] <= 0) continue;
    let free = 0;
    for (const n of g.nb[c]) if (n >= 0 && (w.rem[n] > 0 || n === h)) free++;
    if (free < (c === g.E ? 1 : 2)) return false;
  }
  return true;
}

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function dayNumber(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000); }

// check a finished path against the rules (used by tests and the win check)
function checkPath(g, path) {
  if (!path || path[0] !== g.S) return false;
  const w = new Walk(g, path);
  return w.path.length === path.length && w.done;
}

const API = { hintSolve, DIRS, DIR_LIST, ARROW_OF, parse, Walk, feasible, solve, countSolutions, playerSim, localOk, rng, dayNumber, checkPath, dirIndex };
if (typeof module !== 'undefined') module.exports = API; else root.MarketCore = API;
})(typeof window !== 'undefined' ? window : globalThis);
