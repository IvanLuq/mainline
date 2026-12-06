/* Mainline engine, part 1: helpers, diff/merge, argument parsing. */
(function (G) {
'use strict';
const ML = G.ML = G.ML || {};

const own = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const keys = Object.keys;
const uni = (...os) => { const s = new Set(); for (const o of os) if (o) for (const k in o) s.add(k); return [...s].sort(); };
const cp = o => Object.assign({}, o);
const teq = (a, b) => { const x = keys(a), y = keys(b); if (x.length !== y.length) return false; for (const k of x) if (a[k] !== b[k]) return false; return true; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const short = id => id ? id.slice(0, 7) : '';
const first = m => (m || '').split('\n')[0];
const nl = s => (s == null ? s : (s === '' || s.endsWith('\n') ? s : s + '\n'));

function fnv(str, seed) { let h = seed >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function sha(str) { let s = '', seed = 2166136261; for (let i = 0; i < 5; i++) { seed = fnv(str + '#' + i, seed ^ Math.imul(i + 1, 0x9e3779b1)); s += seed.toString(16).padStart(8, '0'); } return s; }

const L = s => { if (s == null || s === '') return []; const a = s.split('\n'); if (a[a.length - 1] === '') a.pop(); return a; };
const J = a => a.length ? a.join('\n') + '\n' : '';

function lcs(a, b) {
  const n = a.length, m = b.length;
  let s = 0; while (s < n && s < m && a[s] === b[s]) s++;
  let e = 0; while (e < n - s && e < m - s && a[n - 1 - e] === b[m - 1 - e]) e++;
  const A = a.slice(s, n - e), B = b.slice(s, m - e), N = A.length, M = B.length;
  const dp = []; for (let i = 0; i <= N; i++) dp.push(new Int32Array(M + 1));
  for (let i = N - 1; i >= 0; i--) for (let j = M - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const pairs = []; for (let i = 0; i < s; i++) pairs.push([i, i]);
  let i = 0, j = 0;
  while (i < N && j < M) { if (A[i] === B[j]) { pairs.push([i + s, j + s]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
  for (let k = 0; k < e; k++) pairs.push([n - e + k, m - e + k]);
  return pairs;
}
function diffOps(a, b) {
  const ops = []; let i = 0, j = 0;
  for (const [x, y] of [...lcs(a, b), [a.length, b.length]]) {
    while (i < x) ops.push(['-', a[i++]]);
    while (j < y) ops.push(['+', b[j++]]);
    if (x < a.length) { ops.push([' ', a[i]]); i++; j++; }
  }
  return ops;
}
function changes(base, other) {
  const out = []; let i = 0, j = 0;
  for (const [x, y] of [...lcs(base, other), [base.length, other.length]]) {
    if (x > i || y > j) out.push({ bs: i, be: x, lines: other.slice(j, y) });
    i = x + 1; j = y + 1;
  }
  return out;
}
function merge3(bS, oS, tS, lo, lt) {
  const base = L(bS), ch = [...changes(base, L(oS)).map(h => ({ ...h, side: 'o' })), ...changes(base, L(tS)).map(h => ({ ...h, side: 't' }))]
    .sort((a, b) => a.bs - b.bs || a.be - b.be);
  const out = []; let pos = 0, conflict = false, k = 0;
  while (k < ch.length) {
    const cs = ch[k].bs; let ce = ch[k].be; const grp = [ch[k++]];
    while (k < ch.length && ch[k].bs <= ce) { ce = Math.max(ce, ch[k].be); grp.push(ch[k++]); }
    for (let x = pos; x < cs; x++) out.push(base[x]);
    const region = side => { const r = []; let q = cs; for (const g of grp) { if (g.side !== side) continue; for (; q < g.bs; q++) r.push(base[q]); r.push(...g.lines); q = g.be; } for (; q < ce; q++) r.push(base[q]); return r; };
    const sides = new Set(grp.map(g => g.side));
    if (sides.size === 1) out.push(...region([...sides][0]));
    else {
      const ro = region('o'), rt = region('t');
      if (ro.join('\n') === rt.join('\n')) out.push(...ro);
      else { conflict = true; out.push('<<<<<<< ' + lo, ...ro, '=======', ...rt, '>>>>>>> ' + lt); }
    }
    pos = ce;
  }
  for (let x = pos; x < base.length; x++) out.push(base[x]);
  return { text: J(out), conflict };
}
function mergeTrees(b, o, t, lo, lt) {
  const tree = {}, conflicts = [], both = [];
  for (const p of uni(b, o, t)) {
    const B = b[p], O = o[p], T = t[p];
    if (O === T) { if (O !== undefined) tree[p] = O; continue; }
    if (B === O) { if (T !== undefined) tree[p] = T; continue; }
    if (B === T) { if (O !== undefined) tree[p] = O; continue; }
    both.push(p);
    if (O !== undefined && T !== undefined) {
      const r = merge3(B || '', O, T, lo, lt);
      if (!r.conflict) { tree[p] = r.text; continue; }
      conflicts.push({ p, kind: B === undefined ? 'both added' : 'both modified', text: r.text, ours: O, theirs: T });
    } else conflicts.push({ p, kind: O === undefined ? 'deleted by us' : 'deleted by them', text: O !== undefined ? O : T, ours: O, theirs: T });
  }
  return { tree, conflicts, both };
}
function hasMarkers(s) { return /^(<<<<<<< |=======$|>>>>>>> )/m.test(s || ''); }

function globRe(p) {
  let r = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '*') { if (p[i + 1] === '*') { r += '.*'; i++; if (p[i + 1] === '/') i++; } else r += '[^/]*'; }
    else if (c === '?') r += '[^/]';
    else r += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return r;
}
function ignored(rules, path) {
  let ig = false;
  for (const raw of rules) {
    let p = raw, neg = false, dir = false;
    if (p.startsWith('!')) { neg = true; p = p.slice(1); }
    if (p.endsWith('/')) { dir = true; p = p.slice(0, -1); }
    const anchored = p.includes('/'); if (p.startsWith('/')) p = p.slice(1);
    if (!p) continue;
    const re = new RegExp('^' + globRe(p) + (dir ? '/.*' : '(/.*)?') + '$');
    let hit = false;
    if (anchored) hit = re.test(path);
    else { const s = path.split('/'); for (let i = 0; i < s.length && !hit; i++) hit = re.test(s.slice(i).join('/')); }
    if (hit) ig = !neg;
  }
  return ig;
}
function pathMatch(spec, p) {
  spec = spec.replace(/^\.\//, '');
  if (spec === '.' || spec === '*' || spec === ':/' || spec === '') return true;
  if (spec.endsWith('/')) return p.startsWith(spec);
  if (p === spec || p.startsWith(spec + '/')) return true;
  if (/[*?]/.test(spec)) { const re = new RegExp('^' + globRe(spec) + '$'); return re.test(p) || re.test(p.split('/').pop()); }
  return false;
}

/* ---- tokenizer & args ---- */
function tokenize(line) {
  const out = []; let cur = '', has = false, q = null;
  const flush = () => { if (has || cur) out.push(cur); cur = ''; has = false; };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === q) q = null;
      else if (c === '\\' && q === '"' && i + 1 < line.length && '"\\$`'.includes(line[i + 1])) cur += line[++i];
      else cur += c;
      continue;
    }
    if (c === '"' || c === "'") { q = c; has = true; continue; }
    if (c === ' ' || c === '\t') { flush(); continue; }
    if (c === '&' && line[i + 1] === '&') { flush(); out.push({ op: '&&' }); i++; continue; }
    if (c === '|' && line[i + 1] === '|') { flush(); out.push({ op: '||' }); i++; continue; }
    if (c === ';') { flush(); out.push({ op: ';' }); continue; }
    if (c === '|') { flush(); out.push({ op: '|' }); continue; }
    if (c === '>') { flush(); if (line[i + 1] === '>') { out.push({ op: '>>' }); i++; } else out.push({ op: '>' }); continue; }
    if (c === '\\' && i + 1 < line.length) { cur += line[++i]; continue; }
    cur += c;
  }
  if (q) return { error: 'unexpected EOF while looking for matching `' + q + "'" };
  flush();
  return out;
}
class Args {
  constructor() { this._ = []; this.paths = []; this.f = {}; this.dd = false; }
  has(...ks) { return ks.some(k => own(this.f, k)); }
  val(...ks) { for (const k of ks) if (own(this.f, k)) { const v = this.f[k], x = v[v.length - 1]; return x === true ? null : x; } return null; }
  vals(...ks) { const r = []; for (const k of ks) if (own(this.f, k)) r.push(...this.f[k].filter(v => v !== true)); return r; }
  count(k) { return own(this.f, k) ? this.f[k].length : 0; }
}
function parseArgs(args, valued) {
  const V = new Set(valued || []), o = new Args();
  const add = (k, v) => { (o.f[k] = o.f[k] || []).push(v); };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (o.dd) { o.paths.push(a); continue; }
    if (a === '--') { o.dd = true; continue; }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > 0) add(a.slice(0, eq), a.slice(eq + 1));
      else if (V.has(a) && i + 1 < args.length) add(a, args[++i]);
      else add(a, true);
      continue;
    }
    if (/^-\d+$/.test(a)) { add('-n', a.slice(1)); continue; }
    if (a.startsWith('-') && a.length > 1) {
      const ls = a.slice(1);
      for (let j = 0; j < ls.length; j++) {
        const k = '-' + ls[j];
        if (V.has(k)) { const rest = ls.slice(j + 1); add(k, rest ? rest : (i + 1 < args.length ? args[++i] : true)); break; }
        add(k, true);
      }
      continue;
    }
    o._.push(a);
  }
  return o;
}

class GitError extends Error { constructor(m) { super(m); } }
const fail = m => { throw new GitError(m); };

/* Output buffer: every line is a list of [class, text] segments. */
class Out {
  constructor() { this.lines = []; this.ok = true; this.ui = null; }
  say(t, c = '') { for (const l of String(t).split('\n')) this.lines.push([[c, l]]); }
  seg(...segs) { this.lines.push(segs); }
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = n => String(n).padStart(2, '0');
function fdate(t) { const d = new Date(t * 1000); return `${DAYS[d.getUTCDay()]} ${MON[d.getUTCMonth()]} ${d.getUTCDate()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())} ${d.getUTCFullYear()} +0000`; }
function fdateShort(t) { const d = new Date(t * 1000); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`; }
function ago(t, now) { const m = Math.max(1, Math.round((now - t) / 60)); return m < 60 ? `${m} minute${m > 1 ? 's' : ''} ago` : m < 1440 ? `about ${Math.round(m / 60)} hour${Math.round(m / 60) > 1 ? 's' : ''} ago` : `${Math.round(m / 1440)} day${Math.round(m / 1440) > 1 ? 's' : ''} ago`; }

function lev(a, b) { const d = []; for (let i = 0; i <= a.length; i++) { d[i] = [i]; for (let j = 1; j <= b.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j; } return d[a.length][b.length]; }
function similar(word, list) { let best = null, bd = 3; for (const w of list) { const d = lev(word, w); if (d < bd) { bd = d; best = w; } } return best; }

const AUTHORS = {
  maya: { name: 'Maya Chen', email: 'maya@acme.dev', login: 'mayachen' },
  sam: { name: 'Sam Ortiz', email: 'sam@acme.dev', login: 'samortiz' },
  priya: { name: 'Priya Nair', email: 'priya@acme.dev', login: 'priyanair' },
  leo: { name: 'Leo Novak', email: 'leo@acme.dev', login: 'leonovak' },
  rosa: { name: 'Rosa Ibarra', email: 'rosa@openlamp.org', login: 'rosaibarra' }
};

Object.assign(ML, { own, keys, uni, cp, teq, plural, short, first, nl, sha, L, J, lcs, diffOps, changes, merge3, mergeTrees, hasMarkers,
  globRe, ignored, pathMatch, tokenize, parseArgs, Args, GitError, fail, Out, fdate, fdateShort, ago, lev, similar, AUTHORS });
})(typeof window !== 'undefined' ? window : globalThis);
