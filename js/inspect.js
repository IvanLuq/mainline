/* Mainline engine, part 4: log, show, diff, reflog, bisect, blame and friends. */
(function (G) {
'use strict';
const ML = G.ML, P = ML.Repo.prototype;
const { own, keys, uni, plural, short, first, L, diffOps, fail, fdate, fdateShort, parseArgs, pathMatch } = ML;

P.decoSegs = function (id) {
  const d = this.decorations(id); if (!d.length) return [];
  const segs = [['hash', ' (']];
  d.forEach(([k, t], i) => { if (i) segs.push(['hash', ', ']); segs.push([k === 'head' ? 'info' : k === 'branch' ? 'ok' : k === 'remote' ? 'del' : 'hash', t]); });
  segs.push(['hash', ')']);
  return segs;
};
P.logOrder = function (roots) {
  const seen = new Set(); for (const r of roots) for (const x of this.anc(r)) seen.add(x);
  return [...seen].sort((x, y) => this.obj(y).seq - this.obj(x).seq);
};
P.git_log = function (a) {
  if (!this.head() && !a._.length && !a.has('--all')) fail(`fatal: your current branch '${this.HEAD.b}' does not have any commits yet`);
  let ids;
  const range = a._.find(x => x.includes('..'));
  if (range) { const [x, y] = range.split('..'); const ex = this.anc(this.resolve(x || 'HEAD')); ids = this.logOrder([this.resolve(y || 'HEAD')]).filter(i => !ex.has(i)); }
  else {
    const roots = a._.filter(x => !x.startsWith('^')).map(r => this.resolve(r));
    if (a.has('--all')) roots.push(...this.refRoots());
    if (!roots.length) roots.push(this.head());
    ids = this.logOrder(roots);
    for (const x of a._.filter(x => x.startsWith('^'))) { const ex = this.anc(this.resolve(x.slice(1))); ids = ids.filter(i => !ex.has(i)); }
  }
  if (a.has('--first-parent')) { const fp = new Set(); let c = this.resolve(a._[0] || 'HEAD'); while (c) { fp.add(c); c = this.obj(c).parents[0]; } ids = ids.filter(i => fp.has(i)); }
  const au = a.val('--author'), gr = a.val('--grep');
  if (au) ids = ids.filter(i => this.obj(i).author.toLowerCase().includes(au.toLowerCase()) || this.obj(i).email.includes(au));
  if (gr) ids = ids.filter(i => this.obj(i).msg.toLowerCase().includes(gr.toLowerCase()));
  if (a.has('--merges')) ids = ids.filter(i => this.obj(i).parents.length > 1);
  if (a.has('--no-merges')) ids = ids.filter(i => this.obj(i).parents.length < 2);
  if (a.paths.length) ids = ids.filter(i => { const c = this.obj(i), t = c.tree, pt = this.tree(c.parents[0]); return uni(t, pt).some(p => t[p] !== pt[p] && a.paths.some(s => pathMatch(s, p))); });
  const n = +(a.val('-n', '--max-count') || 0); if (n) ids = ids.slice(0, n);
  if (a.has('--reverse')) ids.reverse();
  const one = a.has('--oneline') || a.val('--pretty', '--format') === 'oneline';
  const graph = a.has('--graph') ? this.asciiGraph(ids) : null;
  ids.forEach((id, k) => {
    const c = this.obj(id), g = graph ? graph[k] : null;
    if (g) g.before.forEach(x => this.o.seg(['info', x]));
    if (one) { this.o.seg(...(g ? [['info', g.row]] : []), ['hash', short(id)], ...this.decoSegs(id), ['', ' ' + first(c.msg)]); if (g) g.after.forEach(x => this.o.seg(['info', x])); return; }
    const pre = g ? g.row : '', bar = g ? g.cont : '';
    this.o.seg(['info', pre], ['hash', 'commit ' + id], ...this.decoSegs(id));
    if (c.parents.length > 1) this.say(bar + 'Merge: ' + c.parents.map(short).join(' '));
    this.say(bar + `Author: ${c.author} <${c.email}>`); this.say(bar + `Date:   ${fdate(c.time)}`); this.say(bar);
    c.msg.split('\n').forEach(l => this.say(bar + '    ' + l));
    if (a.has('-p', '--patch')) this.diffTrees(this.tree(c.parents[0]), c.tree);
    else if (a.has('--stat')) this.stat(this.tree(c.parents[0]), c.tree, 'stat');
    if (g) g.after.forEach(x => this.o.seg(['info', x]));
    if (k < ids.length - 1) this.say(g ? g.cont : '');
  });
};
P.asciiGraph = function (ids) {
  let cols = []; const rows = [];
  const line = (n, f) => { const ch = new Array(2 * n + 1).fill(' '); f(ch); return ch.join('').replace(/\s+$/, ''); };
  for (const id of ids) {
    const before = [], after = [];
    let idx = cols.map((x, j) => (x === id ? j : -1)).filter(j => j >= 0);
    if (idx.length > 1) {
      const dups = idx.slice(1), n = cols.length;
      before.push(line(n, ch => { let sh = 0; for (let j = 0; j < n; j++) { if (dups.includes(j)) { sh++; ch[2 * j - 1] = '/'; } else if (sh) ch[2 * j - 1] = '/'; else ch[2 * j] = '|'; } }));
      cols = cols.filter((x, j) => !dups.includes(j)); idx = [idx[0]];
    }
    if (!idx.length) { cols.push(id); idx = [cols.length - 1]; }
    const i = idx[0], n = cols.length;
    const row = line(n, ch => { for (let j = 0; j < n; j++) ch[2 * j] = j === i ? '*' : '|'; }) + ' ';
    const ps = this.obj(id).parents.filter(p => ids.includes(p));
    if (!ps.length) cols.splice(i, 1);
    else {
      cols[i] = ps[0];
      const extra = ps.slice(1);
      if (extra.length) {
        const n2 = cols.length;
        after.push(line(n2 + extra.length, ch => { for (let j = 0; j < n2; j++) { if (j < i) ch[2 * j] = '|'; else if (j === i) { ch[2 * j] = '|'; ch[2 * j + 1] = '\\'; } else ch[2 * j + 1] = '\\'; } }));
        cols.splice(i + 1, 0, ...extra);
      }
    }
    rows.push({ row, before, cont: cols.map(() => '|').join(' ') + ' ', after });
  }
  return rows;
};
P.diffTrees = function (A, B, specs, stat, names) {
  const paths = uni(A, B).filter(p => A[p] !== B[p] && (!specs || !specs.length || specs.some(s => pathMatch(s, p))));
  if (stat) return this.stat(Object.fromEntries(paths.map(p => [p, A[p]]).filter(x => x[1] !== undefined)), Object.fromEntries(paths.map(p => [p, B[p]]).filter(x => x[1] !== undefined)), 'stat');
  if (names) { paths.forEach(p => this.say(p)); return; }
  for (const p of paths) this.udiff(p, A[p], B[p]);
};
P.udiff = function (p, a, b) {
  const o = this.o;
  o.seg(['head', `diff --git a/${p} b/${p}`]);
  if (a === undefined) o.seg(['head', 'new file mode 100644']); if (b === undefined) o.seg(['head', 'deleted file mode 100644']);
  o.seg(['head', a === undefined ? '--- /dev/null' : `--- a/${p}`]); o.seg(['head', b === undefined ? '+++ /dev/null' : `+++ b/${p}`]);
  const ops = diffOps(L(a), L(b)), idx = []; ops.forEach((x, i) => { if (x[0] !== ' ') idx.push(i); });
  if (!idx.length) return;
  const groups = []; let s = Math.max(0, idx[0] - 3), e = Math.min(ops.length, idx[0] + 4);
  for (const i of idx.slice(1)) { if (i - 3 <= e) e = Math.min(ops.length, i + 4); else { groups.push([s, e]); s = Math.max(0, i - 3); e = Math.min(ops.length, i + 4); } }
  groups.push([s, e]);
  for (const [gs, ge] of groups) {
    let al = 1, bl = 1, ac = 0, bc = 0;
    for (let i = 0; i < gs; i++) { if (ops[i][0] !== '+') al++; if (ops[i][0] !== '-') bl++; }
    for (let i = gs; i < ge; i++) { if (ops[i][0] !== '+') ac++; if (ops[i][0] !== '-') bc++; }
    const r = (st, c) => c === 1 ? `${st}` : `${c ? st : st - 1},${c}`;
    o.seg(['info', `@@ -${r(al, ac)} +${r(bl, bc)} @@`]);
    for (let i = gs; i < ge; i++) { const [t, l] = ops[i]; o.seg([t === '+' ? 'add' : t === '-' ? 'del' : '', t + l]); }
  }
};
P.git_diff = function (a) {
  const staged = a.has('--staged', '--cached'), stat = a.has('--stat'), names = a.has('--name-only');
  let revs = a._.slice(), specs = a.paths.slice();
  revs = revs.filter(r => { if (r.includes('..') || this.tryResolve(r)) return true; specs.push(r); return false; });
  const work = () => { const W = {}; for (const p of uni(this.index, this.conflicts)) if (own(this.work, p)) W[p] = this.work[p]; return W; };
  let A, B;
  if (revs.length === 1 && revs[0].includes('..')) { const tri = revs[0].includes('...'); const [x, y] = revs[0].split(tri ? '...' : '..'); const X = this.resolve(x || 'HEAD'), Y = this.resolve(y || 'HEAD'); A = this.tree(tri ? this.mergeBase(X, Y) : X); B = this.tree(Y); }
  else if (revs.length === 2) { A = this.tree(this.resolve(revs[0])); B = this.tree(this.resolve(revs[1])); }
  else if (staged) { A = this.tree(revs[0] ? this.resolve(revs[0]) : this.head()); B = this.index; }
  else if (revs.length === 1) { A = this.tree(this.resolve(revs[0])); B = work(); }
  else { A = this.index; B = work(); for (const p of keys(this.conflicts)) if (own(this.work, p)) { this.o.seg(['head', `diff --cc ${p}`]); L(this.work[p]).forEach(l => this.o.seg([/^(<<<<<<<|=======|>>>>>>>)/.test(l) ? 'del' : '', '  ' + l])); } A = Object.fromEntries(Object.entries(A).filter(([p]) => !this.conflicts[p])); B = Object.fromEntries(Object.entries(B).filter(([p]) => !this.conflicts[p])); }
  this.diffTrees(A, B, specs, stat, names);
};
P.showCommit = function (id, a) {
  const c = this.obj(id);
  this.o.seg(['hash', 'commit ' + id], ...this.decoSegs(id));
  if (c.parents.length > 1) this.say('Merge: ' + c.parents.map(short).join(' '));
  this.say(`Author: ${c.author} <${c.email}>\nDate:   ${fdate(c.time)}\n`);
  c.msg.split('\n').forEach(l => this.say('    ' + l));
  this.say('');
  if (c.parents.length < 2) this.diffTrees(this.tree(c.parents[0]), c.tree, null, a && a.has('--stat'), a && a.has('--name-only'));
};
P.git_show = function (a) {
  const rev = a._[0] || 'HEAD';
  const m = /^([^:]*):(.+)$/.exec(rev);
  if (m) { const t = this.tree(this.resolve(m[1] || 'HEAD')); if (!own(t, m[2])) fail(`fatal: path '${m[2]}' does not exist in '${m[1] || 'HEAD'}'`); L(t[m[2]]).forEach(l => this.say(l)); return; }
  if (own(this.tags, rev) && this.tags[rev].ann) { const t = this.tags[rev]; this.say(`tag ${rev}`, 'hash'); this.say(`Tagger: ${t.tagger} <${t.email}>\nDate:   ${fdate(t.time)}\n\n${t.msg}\n`); }
  if (a.has('--oneline')) { const id = this.resolve(rev); this.o.seg(['hash', short(id)], ...this.decoSegs(id), ['', ' ' + first(this.obj(id).msg)]); this.diffTrees(this.tree(this.obj(id).parents[0]), this.tree(id)); return; }
  this.showCommit(this.resolve(rev), a);
};
P.git_reflog = function (a) {
  if (a._[0] === 'expire' || a._[0] === 'delete') { this.say('(Mainline: reflog expiry is not simulated; entries live for the session)', 'tip'); return; }
  const n = +(a.val('-n') || 0); const list = n ? this.reflog.slice(0, n) : this.reflog;
  list.forEach((e, i) => this.o.seg(['hash', short(e.id)], ...this.decoSegs(e.id), ['', ` HEAD@{${i}}: ${e.msg}`]));
};
P.git_shortlog = function (a) {
  const ids = this.logOrder([this.head()]), by = {};
  for (const i of ids) { const c = this.obj(i), k = c.author + (a.has('-e') ? ` <${c.email}>` : ''); (by[k] = by[k] || []).push(first(c.msg)); }
  const ks = keys(by).sort((x, y) => a.has('-n') ? by[y].length - by[x].length : x.localeCompare(y));
  for (const k of ks) { if (a.has('-s')) this.say(`${String(by[k].length).padStart(6)}\t${k}`); else { this.say(`${k} (${by[k].length}):`); by[k].forEach(m => this.say('      ' + m)); this.say(''); } }
};
P.git_ls_files = function (a) { keys(this.index).concat(a.has('-u') ? keys(this.conflicts) : []).sort().forEach(p => this.say(p)); };
P.git_rev_parse = function (a) {
  if (a.has('--show-toplevel')) return this.say(this.w.real(this.path));
  if (a.has('--git-dir')) return this.say('.git');
  if (a.has('--is-inside-work-tree')) return this.say('true');
  for (const r of a._) {
    if (a.has('--abbrev-ref')) { this.say(r === 'HEAD' ? (this.HEAD.b || 'HEAD') : r); continue; }
    const id = this.resolve(r); this.say(a.has('--short') ? short(id) : id);
  }
};
P.git_describe = function (a) {
  const id = this.resolve(a._[0] || 'HEAD');
  const tags = keys(this.tags).filter(t => a.has('--tags') || this.tags[t].ann);
  let best = null, dist = 1e9;
  for (const t of tags) { const tg = this.tags[t].target; if (this.isAnc(tg, id)) { const d = this.between(tg, id).length; if (d < dist) { dist = d; best = t; } } }
  if (!best) fail(`fatal: No ${a.has('--tags') ? 'tags' : 'annotated tags'} can describe '${id}'.\nTry --always, or create some tags.`);
  this.say(dist ? `${best}-${dist}-g${short(id)}` : best);
};
P.git_clean = function (a) {
  const dry = a.has('-n', '--dry-run'), force = a.has('-f', '--force'), x = a.has('-x');
  if (!dry && !force) fail('fatal: clean.requireForce is true and -f not given: refusing to clean');
  const s = this.statusData(); let victims = s.untracked.concat(x ? s.ignored : []);
  if (!a.has('-d')) victims = victims.filter(p => !p.includes('/') || keys(this.index).some(q => q.startsWith(p.split('/')[0] + '/')));
  for (const p of victims) { this.say(`${dry ? 'Would remove' : 'Removing'} ${p}`); if (!dry) delete this.work[p]; }
};
P.git_blame = function (a) {
  const file = a._[0] || a.paths[0]; if (!file) fail('usage: git blame [<options>] [<rev-opts>] [<rev>] [--] <file>');
  const start = this.head(); if (!own(this.tree(start), file)) fail(`fatal: no such path '${file}' in HEAD`);
  const lines = L(this.tree(start)[file]); const owner = new Array(lines.length).fill(null);
  let map = lines.map((_, i) => i), cid = start;
  while (cid && map.some(i => i !== null)) {
    const c = this.obj(cid), cur = L(c.tree[file]), par = c.parents[0] ? this.tree(c.parents[0])[file] : undefined;
    if (par === undefined) { map.forEach((i, k) => { if (i !== null && owner[k] === null) owner[k] = cid; }); break; }
    const pairs = ML.lcs(L(par), cur), back = new Map(pairs.map(([x, y]) => [y, x]));
    map = map.map((i, k) => { if (i === null) return null; if (back.has(i)) return back.get(i); if (owner[k] === null) owner[k] = cid; return null; });
    cid = c.parents[0];
  }
  const roots = new Set([...this.anc(start)].filter(i => !this.obj(i).parents.length));
  const wd = Math.max(...owner.map(o => this.obj(o).author.length));
  lines.forEach((l, k) => { const c = this.obj(owner[k]); this.o.seg(['hash', (roots.has(owner[k]) ? '^' + short(owner[k]).slice(0, 6) : short(owner[k]))], ['', ` (${c.author.padEnd(wd)} ${fdateShort(c.time)} ${String(k + 1).padStart(2)}) ${l}`]); });
};

/* ---- bisect ---- */
P.git_bisect = function (a) {
  const sub = a._[0], B = this.bisect;
  const need = () => { if (!this.bisect) fail("You need to start by \"git bisect start\"\n\nDo you want me to do it for you [Y/n]? n"); };
  if (sub === 'start') {
    if (this.dirtyTracked()) fail('error: Your local changes to the following files would be overwritten by checkout.\nPlease commit your changes or stash them before you bisect.');
    this.bisect = { orig: this.HEAD.b ? { b: this.HEAD.b } : { d: this.head() }, good: [], bad: null, log: ['git bisect start'] };
    if (a._[1]) this.bisect.bad = this.resolve(a._[1]);
    for (const g of a._.slice(2)) this.bisect.good.push(this.resolve(g));
    return this.bisectNext();
  }
  if (sub === 'bad' || sub === 'new') { need(); this.bisect.bad = this.resolve(a._[1] || 'HEAD'); this.bisect.log.push(`# bad: [${short(this.bisect.bad)}] ${first(this.obj(this.bisect.bad).msg)}`); return this.bisectNext(); }
  if (sub === 'good' || sub === 'old') { need(); const ids = a._.length > 1 ? a._.slice(1).map(r => this.resolve(r)) : [this.head()]; for (const g of ids) { this.bisect.good.push(g); this.bisect.log.push(`# good: [${short(g)}] ${first(this.obj(g).msg)}`); } return this.bisectNext(); }
  if (sub === 'skip') { need(); this.bisect.skip = (this.bisect.skip || []).concat([this.head()]); return this.bisectNext(); }
  if (sub === 'log') { need(); this.bisect.log.forEach(l => this.say(l)); return; }
  if (sub === 'reset') {
    if (!B) { this.say('We are not bisecting.'); return; }
    const old = this.head();
    if (B.orig.b) { this.updateTree(this.branches[B.orig.b], true); this.HEAD = { b: B.orig.b }; this.logRef(this.head(), `checkout: moving from ${short(old)} to ${B.orig.b}`); this.say(`Previous HEAD position was ${short(old)} ${first(this.obj(old).msg)}\nSwitched to branch '${B.orig.b}'`); }
    else { this.updateTree(B.orig.d, true); this.HEAD = { d: B.orig.d }; }
    this.bisect = null; return;
  }
  if (sub === 'run') {
    need(); const cmd = a._.slice(1).join(' ');
    if (!this.bisect.bad || !this.bisect.good.length) fail('git bisect run needs one good and one bad commit first.');
    let guard = 0;
    while (!this.bisect.found && guard++ < 20) {
      this.say('running  ' + cmd, 'dim');
      const r = this.w.runTest(this.work);
      this.say(r.ok ? '✓ tests passed' : '✗ ' + r.msg, r.ok ? 'add' : 'del');
      if (r.ok) { this.bisect.good.push(this.head()); } else { this.bisect.bad = this.head(); }
      this.bisectNext();
    }
    if (this.bisect.found) this.say('bisect found first bad commit', 'ok');
    return;
  }
  fail(`usage: git bisect [help|start|bad|good|new|old|skip|reset|log|run]`);
};
P.bisectNext = function () {
  const B = this.bisect;
  if (!B.bad || !B.good.length) { this.say(`status: waiting for ${!B.bad && !B.good.length ? 'both good and bad commits' : !B.bad ? 'bad commit, ' + plural(B.good.length, 'good commit') + ' known' : 'good commit(s), bad commit known'}`); return; }
  const goodAnc = new Set(); B.good.forEach(g => this.anc(g).forEach(x => goodAnc.add(x)));
  const cand = [...this.anc(B.bad)].filter(x => !goodAnc.has(x)).sort((x, y) => this.obj(x).seq - this.obj(y).seq);
  const testable = cand.filter(x => x !== B.bad && !(B.skip || []).includes(x));
  if (cand.length === 1 || !testable.length) {
    B.found = cand.length === 1 ? cand[0] : B.bad;
    this.say(`${B.found} is the first bad commit`, 'err'); this.showCommit(B.found);
    return;
  }
  const cs = new Set(cand); let best = null, score = -1;
  for (const c of testable) { const n = [...this.anc(c)].filter(x => cs.has(x)).length, s = Math.min(n, cand.length - n); if (s > score) { score = s; best = c; } }
  const left = cand.length - 1, after = Math.floor(left / 2), steps = Math.max(0, Math.ceil(Math.log2(left + 1)) - 1);
  this.updateTree(best, true); this.HEAD = { d: best }; this.logRef(best, `checkout: moving to ${short(best)}`);
  this.say(`Bisecting: ${after} revision${after === 1 ? '' : 's'} left to test after this (roughly ${plural(steps, 'step')})`);
  this.o.seg(['hash', `[${best}]`], ['', ' ' + first(this.obj(best).msg)]);
};

/* ---- config (repo scope) ---- */
P.git_config = function (a) { return this.w.config(a, this); };
})(typeof window !== 'undefined' ? window : globalThis);
