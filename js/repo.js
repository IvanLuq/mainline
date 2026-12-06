/* Mainline engine, part 2: the repository (state, refs, snapshots, branches). */
(function (G) {
'use strict';
const ML = G.ML;
const { own, keys, uni, cp, teq, plural, short, first, nl, sha, L, diffOps, mergeTrees, hasMarkers, ignored, pathMatch, fail, fdate } = ML;

const NOREPO = 'fatal: not a git repository (or any of the parent directories): .git';
const BADREV = r => `fatal: ambiguous argument '${r}': unknown revision or path not in the working tree.\nUse '--' to separate paths from revisions, like this:\n'git <command> [<revision>...] -- [<file>...]'`;

class Repo {
  constructor(w, path) { this.w = w; this.path = path; this.work = {}; this.initialized = false; this.bare = false; this.dirs = new Set(); }
  get name() { return this.path.split('/').pop(); }
  get o() { return this.w.out; }
  say(t, c) { this.o.say(t, c); }

  init(branch) {
    /* name-keyed maps have no prototype, so a branch, tag or remote called "constructor" or "toString" is just a name */
    const M = () => Object.create(null);
    Object.assign(this, { initialized: true, branches: M(), tags: M(), HEAD: { b: branch || this.w.cfg('init.defaultBranch') || 'main' }, index: {},
      known: new Set(), reflog: [], stash: [], remotes: M(), rrefs: M(), upstream: M(), config: M(), op: null, conflicts: {}, bisect: null, prev: null, created: M() });
  }
  cfg(k) { k = k.toLowerCase(); return own(this.config, k) ? this.config[k] : this.w.cfg(k); }
  ident() {
    const name = this.cfg('user.name'), email = this.cfg('user.email');
    if (!name || !email) fail(`Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n\nto set your account's default identity.\nOmit --global to set the identity only in this repository.\n\nfatal: unable to auto-detect email address (got 'you@laptop.(none)')`);
    return { name, email };
  }
  obj(id) { return this.w.obj[id]; }
  head() { return this.HEAD.b ? (this.branches[this.HEAD.b] || null) : this.HEAD.d; }
  tree(id) { return id ? this.w.obj[id].tree : {}; }
  headTree() { return this.tree(this.head()); }
  label() { return this.HEAD.b || 'HEAD detached at ' + short(this.HEAD.d); }
  logRef(id, msg) { this.reflog.unshift({ id, msg }); if (this.reflog.length > 200) this.reflog.pop(); }
  setHead(id, msg) {
    if (this.HEAD.b) { if (!own(this.created, this.HEAD.b)) this.created[this.HEAD.b] = ++this.w.bseq; this.branches[this.HEAD.b] = id; } else this.HEAD.d = id;
    if (msg) this.logRef(id, msg);
  }
  mkCommit(parents, tree, msg, author) {
    const w = this.w; w.tick();
    const a = author || this.ident();
    const c = { id: '', parents: parents.filter(Boolean), tree: cp(tree), msg, author: a.name, email: a.email, time: w.clock, seq: w.seq };
    c.id = sha(JSON.stringify([c.parents, c.tree, msg, a.name, w.seq, w.salt]));
    w.obj[c.id] = c; this.known.add(c.id);
    return c;
  }
  /* quick commit used by level setups (no output) */
  qc(msg, files = {}, who) {
    for (const [p, c] of Object.entries(files)) { if (c === null) { delete this.work[p]; delete this.index[p]; } else { this.work[p] = nl(c); this.index[p] = this.work[p]; } }
    const parent = this.head();
    const n = this.mkCommit(parent ? [parent] : [], this.index, msg, who ? (typeof who === 'string' ? ML.AUTHORS[who] : who) : null);
    this.setHead(n.id, (parent ? 'commit: ' : 'commit (initial): ') + first(msg));
    return n.id;
  }

  /* ---- revisions ---- */
  resolve(rev) {
    if (!this.initialized) fail(NOREPO);
    const m = /^(.*?)((?:[~^]\d*)*)$/.exec(rev);
    let id = this.resolveBase(m[1]);
    if (!id) fail(BADREV(rev));
    const re = /([~^])(\d*)/g; let mm;
    while ((mm = re.exec(m[2]))) {
      const n = mm[2] === '' ? 1 : +mm[2];
      if (mm[1] === '~') { for (let i = 0; i < n; i++) { const c = this.obj(id); if (!c.parents[0]) fail(BADREV(rev)); id = c.parents[0]; } }
      else if (n > 0) { const c = this.obj(id); if (!c.parents[n - 1]) fail(BADREV(rev)); id = c.parents[n - 1]; }
    }
    return id;
  }
  tryResolve(rev) { try { return this.resolve(rev); } catch (e) { return null; } }
  resolveBase(b) {
    if (b === 'HEAD' || b === '@') return this.head();
    let m = /^(?:HEAD|@)?@\{(\d+)\}$/.exec(b);
    if (m) { const e = this.reflog[+m[1]]; if (!e) fail(`fatal: log for 'HEAD' only has ${this.reflog.length} entries`); return e.id; }
    m = /^(.*)@\{(u|upstream)\}$/.exec(b);
    if (m) { const br = m[1] || this.HEAD.b; if (!br) fail('fatal: HEAD does not point to a branch'); const up = this.upstream[br]; if (!up) fail(`fatal: no upstream configured for branch '${br}'`); return this.rrefs[up] || null; }
    if (b === '-') { const p = this.prevRef(); if (p) return p.b ? this.branches[p.b] : p.id; }
    const bn = b.replace(/^refs\/heads\//, '');
    if (own(this.branches, bn)) return this.branches[bn];
    const rb = b.replace(/^refs\/remotes\//, '').replace(/^remotes\//, '');
    if (own(this.rrefs, rb)) return this.rrefs[rb];
    if (own(this.remotes, b)) { const d = this.rrefs[b + '/main'] || this.rrefs[b + '/master']; if (d) return d; }
    const tb = b.replace(/^refs\/tags\//, '');
    if (own(this.tags, tb)) return this.tags[tb].target;
    if (/^[0-9a-f]{4,40}$/.test(b)) {
      const hits = [...this.known].filter(id => id.startsWith(b));
      if (hits.length === 1) return hits[0];
      if (hits.length > 1) fail(`error: short object ID ${b} is ambiguous`);
    }
    return null;
  }
  anc(id) { const s = new Set(); if (!id) return s; const st = [id]; while (st.length) { const x = st.pop(); if (s.has(x)) continue; s.add(x); st.push(...this.obj(x).parents); } return s; }
  isAnc(a, b) { return !!a && this.anc(b).has(a); }
  mergeBase(a, b) {
    const A = this.anc(a), B = this.anc(b), common = [...A].filter(x => B.has(x));
    if (!common.length) return null;
    const best = common.filter(c => !common.some(d => d !== c && this.anc(d).has(c)));
    best.sort((x, y) => this.obj(y).seq - this.obj(x).seq);
    return best[0];
  }
  aheadBehind(a, b) { const A = this.anc(a), B = this.anc(b); return [[...A].filter(x => !B.has(x)).length, [...B].filter(x => !A.has(x)).length]; }
  between(from, to) { const X = this.anc(from); return [...this.anc(to)].filter(x => !X.has(x)).sort((x, y) => this.obj(x).seq - this.obj(y).seq); }
  refRoots() {
    const r = [...Object.values(this.branches), ...Object.values(this.rrefs), ...Object.values(this.tags).map(t => t.target)];
    if (this.head()) r.push(this.head());
    if (this.op && this.op.orig) r.push(this.op.orig);
    if (this.op && this.op.theirs) r.push(this.op.theirs);
    for (const s of this.stash) r.push(s.base);
    return r.filter(Boolean);
  }
  reachable() { const s = new Set(); for (const r of this.refRoots()) for (const x of this.anc(r)) s.add(x); return s; }
  decorations(id) {
    const d = [];
    const hb = this.HEAD.b && this.branches[this.HEAD.b] === id;
    if (!this.HEAD.b && this.HEAD.d === id) d.push(['head', 'HEAD']);
    for (const b of keys(this.branches)) if (this.branches[b] === id) d.push(hb && b === this.HEAD.b ? ['head', 'HEAD -> ' + b] : ['branch', b]);
    if (hb) d.sort((a, b) => (a[1].startsWith('HEAD') ? -1 : 0) - (b[1].startsWith('HEAD') ? -1 : 0));
    for (const r of keys(this.rrefs)) if (this.rrefs[r] === id) d.push(['remote', r]);
    for (const t of keys(this.tags)) if (this.tags[t].target === id) d.push(['tag', 'tag: ' + t]);
    return d;
  }
  trackMsg(br) {
    const up = this.upstream[br]; if (!up) return [];
    const r = this.rrefs[up];
    if (!r) return [`Your branch is based on '${up}', but the upstream is gone.`, '  (use "git branch --unset-upstream" to fixup)'];
    const [a, b] = this.aheadBehind(this.branches[br], r);
    if (!a && !b) return [`Your branch is up to date with '${up}'.`];
    if (a && !b) return [`Your branch is ahead of '${up}' by ${plural(a, 'commit')}.`, '  (use "git push" to publish your local commits)'];
    if (!a && b) return [`Your branch is behind '${up}' by ${plural(b, 'commit')}, and can be fast-forwarded.`, '  (use "git pull" to update your local branch)'];
    return [`Your branch and '${up}' have diverged,`, `and have ${a} and ${b} different commits each, respectively.`, '  (use "git pull" if you want to integrate the remote branch with yours)'];
  }

  /* ---- working tree / index ---- */
  ignoreRules() { return ML.L(this.work['.gitignore'] || '').map(s => s.trim()).filter(s => s && !s.startsWith('#')); }
  statusData() {
    const H = this.headTree(), I = this.index, W = this.work, C = this.conflicts;
    const staged = [], unstaged = [], untracked = [], ign = [], unmerged = [];
    for (const p of uni(H, I)) { if (C[p]) continue; if (H[p] !== I[p]) staged.push({ p, k: !own(H, p) ? 'new file' : !own(I, p) ? 'deleted' : 'modified' }); }
    const adds = staged.filter(s => s.k === 'new file');
    for (const d of staged.filter(s => s.k === 'deleted')) { const a = adds.find(x => !x.used && I[x.p] === H[d.p]); if (a) { a.used = true; d.k = 'renamed'; d.to = a.p; } }
    for (const p of keys(I).sort()) { if (C[p]) continue; if (!own(W, p)) unstaged.push({ p, k: 'deleted' }); else if (W[p] !== I[p]) unstaged.push({ p, k: 'modified' }); }
    const rules = this.ignoreRules();
    for (const p of keys(W).sort()) { if (own(I, p) || C[p]) continue; (ignored(rules, p) ? ign : untracked).push(p); }
    for (const p of keys(C).sort()) unmerged.push({ p, k: C[p] });
    const st = staged.filter(s => !s.used);
    return { staged: st, unstaged, untracked, ignored: ign, unmerged, clean: !st.length && !unstaged.length && !unmerged.length };
  }
  dirtyTracked() { const s = this.statusData(); return s.staged.length || s.unstaged.length || s.unmerged.length; }
  match(paths, specs, what) {
    const hits = new Set();
    for (const sp of specs) {
      const h = paths.filter(p => pathMatch(sp, p));
      if (!h.length && !(sp === '.' || sp === '*')) fail(`${what || 'fatal'}: pathspec '${sp}' did not match any files`);
      h.forEach(p => hits.add(p));
    }
    return [...hits].sort();
  }
  /* move index + work from HEAD's tree to target's tree, carrying local changes when safe */
  updateTree(toId, force, verb = 'checkout') {
    const from = this.headTree(), to = this.tree(toId), I = this.index, W = this.work;
    if (!force) {
      const bad = [], untr = [];
      for (const p of uni(from, to)) {
        if (from[p] === to[p]) continue;
        const dirty = I[p] !== from[p] || (own(I, p) && W[p] !== I[p]);
        if (dirty && !(I[p] === to[p] && W[p] === to[p])) bad.push(p);
        else if (!dirty && !own(I, p) && own(W, p) && W[p] !== to[p]) untr.push(p);
      }
      if (bad.length) fail(`error: Your local changes to the following files would be overwritten by ${verb}:\n${bad.map(p => '\t' + p).join('\n')}\nPlease commit your changes or stash them before you ${verb === 'checkout' ? 'switch branches' : verb}.\nAborting`);
      if (untr.length) fail(`error: The following untracked working tree files would be overwritten by ${verb}:\n${untr.map(p => '\t' + p).join('\n')}\nPlease move or remove them before you ${verb === 'checkout' ? 'switch branches' : verb}.\nAborting`);
      for (const p of uni(from, to)) {
        if (from[p] === to[p]) continue;
        if (to[p] === undefined) { delete I[p]; delete W[p]; } else { I[p] = to[p]; W[p] = to[p]; }
      }
    } else {
      for (const p of keys(I)) if (!own(to, p)) { delete I[p]; delete W[p]; }
      for (const p of keys(from)) if (!own(to, p)) delete W[p];
      for (const p in to) { I[p] = to[p]; W[p] = to[p]; }
      this.conflicts = {};
    }
  }
  applyResult(m) {
    const H = this.headTree(), cset = new Set(m.conflicts.map(c => c.p));
    for (const p of uni(H, m.tree)) {
      if (cset.has(p) || H[p] === m.tree[p]) continue;
      if (own(m.tree, p)) { this.index[p] = m.tree[p]; this.work[p] = m.tree[p]; } else { delete this.index[p]; delete this.work[p]; }
    }
    for (const c of m.conflicts) {
      this.work[c.p] = c.text; this.conflicts[c.p] = c.kind; (this.sides || (this.sides = {}))[c.p] = { ours: c.ours, theirs: c.theirs };
      if (c.ours === undefined) delete this.index[c.p]; else this.index[c.p] = c.ours;
    }
  }
  /* refuse to merge over local edits in files the merge would touch */
  guardMerge(m, verb) {
    const H = this.headTree(), touched = uni(H, m.tree).filter(p => H[p] !== m.tree[p]).concat(m.conflicts.map(c => c.p));
    const bad = touched.filter(p => this.index[p] !== H[p] || (own(this.index, p) && this.work[p] !== this.index[p]));
    const staged = this.statusData().staged;
    if (staged.length && verb === 'merge') fail(`error: Your local changes to the following files would be overwritten by merge:\n${staged.map(s => '\t' + s.p).join('\n')}\nPlease commit your changes or stash them before you merge.\nAborting`);
    if (bad.length) fail(`error: Your local changes to the following files would be overwritten by ${verb}:\n${bad.map(p => '\t' + p).join('\n')}\nPlease commit your changes or stash them before you ${verb}.\nAborting`);
    const untr = touched.filter(p => !own(this.index, p) && own(this.work, p) && own(m.tree, p) && this.work[p] !== m.tree[p] && !own(H, p));
    if (untr.length) fail(`error: The following untracked working tree files would be overwritten by ${verb}:\n${untr.map(p => '\t' + p).join('\n')}\nPlease move or remove them before you ${verb}.\nAborting`);
  }
  sayConflicts(m) {
    for (const p of m.both) this.say('Auto-merging ' + p);
    for (const c of m.conflicts) {
      if (c.kind.startsWith('deleted')) this.say(`CONFLICT (modify/delete): ${c.p} deleted in ${c.kind === 'deleted by us' ? 'HEAD' : 'theirs'} and modified in ${c.kind === 'deleted by us' ? 'theirs' : 'HEAD'}.`, 'err');
      else this.say(`CONFLICT (${c.kind === 'both added' ? 'add/add' : 'content'}): Merge conflict in ${c.p}`, 'err');
    }
  }
  stat(fromTree, toTree, mode) {
    let files = 0, ins = 0, del = 0; const rows = [], modes = [];
    for (const p of uni(fromTree, toTree)) {
      if (fromTree[p] === toTree[p]) continue;
      const ops = diffOps(L(fromTree[p]), L(toTree[p])), i = ops.filter(o => o[0] === '+').length, d = ops.filter(o => o[0] === '-').length;
      files++; ins += i; del += d; rows.push([p, i, d]);
      if (!own(fromTree, p)) modes.push(` create mode 100644 ${p}`); else if (!own(toTree, p)) modes.push(` delete mode 100644 ${p}`);
    }
    if (!files) return;
    if (mode === 'stat') { const wd = Math.max(...rows.map(r => r[0].length)); for (const [p, i, d] of rows) this.o.seg(['', ` ${p.padEnd(wd)} | ${String(i + d).padStart(2)} `], ['add', '+'.repeat(Math.min(i, 30))], ['del', '-'.repeat(Math.min(d, 30))]); }
    this.say(` ${plural(files, 'file')} changed` + (ins || !del ? `, ${ins} insertion${ins === 1 ? '' : 's'}(+)` : '') + (del || !ins ? `, ${del} deletion${del === 1 ? '' : 's'}(-)` : ''));
    modes.forEach(m => this.say(m));
  }

  /* ---- git status ---- */
  git_status(a) {
    const s = this.statusData(), br = this.HEAD.b;
    if (a.has('-s', '--short')) {
      if (a.has('-b', '--branch')) { const up = this.upstream[br]; let t = `## ${br || 'HEAD (no branch)'}${up ? '...' + up : ''}`; if (up && this.rrefs[up]) { const [x, y] = this.aheadBehind(this.branches[br], this.rrefs[up]); if (x || y) t += ` [${[x ? 'ahead ' + x : '', y ? 'behind ' + y : ''].filter(Boolean).join(', ')}]`; } this.say(t, 'ok'); }
      const rows = {};
      for (const x of s.staged) rows[x.to || x.p] = [{ 'new file': 'A', deleted: 'D', modified: 'M', renamed: 'R' }[x.k], ' ', x.k === 'renamed' ? `${x.p} -> ${x.to}` : x.p];
      for (const x of s.unstaged) { const r = rows[x.p] || [' ', ' ', x.p]; r[1] = x.k === 'deleted' ? 'D' : 'M'; rows[x.p] = r; }
      for (const x of s.unmerged) rows[x.p] = ['U', 'U', x.p];
      for (const p of keys(rows).sort()) { const [x, y, n] = rows[p]; this.o.seg([x === 'U' ? 'del' : 'add', x], ['del', y], ['', ' ' + n]); }
      for (const p of s.untracked) this.o.seg(['del', '??'], ['', ' ' + p]);
      return;
    }
    if (br) this.say('On branch ' + br); else this.say('HEAD detached at ' + short(this.HEAD.d), 'del');
    const op = this.op;
    if (op && op.type === 'rebase') {
      this.say(`${op.interactive ? 'interactive ' : ''}rebase in progress; onto ${short(op.onto)}`);
      this.say(op.branch ? `You are currently rebasing branch '${op.branch}' on '${short(op.onto)}'.` : `You are currently rebasing detached HEAD on '${short(op.onto)}'.`);
      this.say(s.unmerged.length ? '  (fix conflicts and then run "git rebase --continue")' : '  (all conflicts fixed: run "git rebase --continue")', 'dim');
      this.say('  (use "git rebase --skip" to skip this patch)\n  (use "git rebase --abort" to check out the original branch)', 'dim');
      this.say('');
    } else if (br) { const t = this.trackMsg(br); if (t.length) { this.say(t[0]); t.slice(1).forEach(x => this.say(x, x.startsWith('  (') ? 'dim' : '')); this.say(''); } else this.say(''); }
    else this.say('');
    if (op && op.type === 'merge') {
      if (s.unmerged.length) this.say('You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)\n', '');
      else this.say('All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)\n');
    }
    if (op && (op.type === 'cherry' || op.type === 'revert')) this.say(`You are currently ${op.type === 'cherry' ? 'cherry-picking' : 'reverting'} commit ${short(op.cur && op.cur.id)}.\n  (${s.unmerged.length ? 'fix conflicts and run' : 'all conflicts fixed: run'} "git ${op.type === 'cherry' ? 'cherry-pick' : 'revert'} --continue")\n  (use "git ${op.type === 'cherry' ? 'cherry-pick' : 'revert'} --abort" to cancel the operation)\n`);
    if (this.bisect) this.say(`You are currently bisecting, started from branch '${this.bisect.orig.b || short(this.bisect.orig.d)}'.\n  (use "git bisect reset" to get back to the original branch)\n`);
    if (!this.head()) this.say('No commits yet\n');
    if (s.staged.length) {
      this.say('Changes to be committed:'); this.say(this.head() ? '  (use "git restore --staged <file>..." to unstage)' : '  (use "git rm --cached <file>..." to unstage)', 'dim');
      for (const x of s.staged) this.say('\t' + (x.k + ':').padEnd(12) + (x.k === 'renamed' ? `${x.p} -> ${x.to}` : x.p), 'add');
      this.say('');
    }
    if (s.unmerged.length) {
      this.say('Unmerged paths:'); this.say('  (use "git add <file>..." to mark resolution)', 'dim');
      for (const x of s.unmerged) this.say('\t' + (x.k + ':').padEnd(17) + x.p, 'del');
      this.say('');
    }
    if (s.unstaged.length) {
      this.say('Changes not staged for commit:'); this.say('  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)', 'dim');
      for (const x of s.unstaged) this.say('\t' + (x.k + ':').padEnd(12) + x.p, 'del');
      this.say('');
    }
    if (s.untracked.length) {
      this.say('Untracked files:'); this.say('  (use "git add <file>..." to include in what will be committed)', 'dim');
      for (const p of s.untracked) this.say('\t' + p, 'del');
      this.say('');
    }
    if (a.has('--ignored') && s.ignored.length) { this.say('Ignored files:'); s.ignored.forEach(p => this.say('\t' + p, 'dim')); this.say(''); }
    if (s.clean && !s.untracked.length) this.say(op ? '' : this.head() ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)');
    else if (!s.staged.length && !s.unmerged.length) this.say(s.unstaged.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : 'nothing added to commit but untracked files present (use "git add" to track)');
  }

  /* ---- add / rm / mv / restore ---- */
  git_add(a) {
    const all = a.has('-A', '--all'), upd = a.has('-u', '--update'), force = a.has('-f', '--force');
    let specs = [...a._, ...a.paths];
    if (!specs.length && !all && !upd) fail("Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?\nhint: Disable this message with \"git config advice.addEmptyPathspec false\"");
    if (!specs.length) specs = ['.'];
    if (a.has('-p', '--patch')) this.say('(Mainline: interactive hunk staging is simulated as staging the whole file)', 'tip');
    const W = this.work, I = this.index, rules = this.ignoreRules(), ign = [];
    const paths = this.match(uni(W, I, this.conflicts), specs, 'fatal');
    const marked = [];
    for (const p of paths) {
      const inW = own(W, p), inI = own(I, p) || own(this.conflicts, p);
      if (upd && !inI) continue;
      if (inW) {
        if (!own(I, p) && !own(this.conflicts, p) && ignored(rules, p) && !force) { if (specs.includes(p)) ign.push(p); continue; }
        I[p] = W[p]; if (hasMarkers(W[p]) && this.conflicts[p]) marked.push(p);
      } else if (own(I, p)) delete I[p];
      delete this.conflicts[p];
    }
    if (ign.length) { this.say('The following paths are ignored by one of your .gitignore files:\n' + ign.join('\n') + '\nhint: Use -f if you really want to add them.\nhint: Disable this message with "git config advice.addIgnoredFile false"', 'err'); this.o.ok = false; }
    if (marked.length) this.say(`(Mainline: ${marked.join(', ')} still contains conflict markers <<<<<<< ======= >>>>>>>. Git lets you add it anyway, so check before you commit.)`, 'tip');
  }
  git_rm(a) {
    const cached = a.has('--cached'), force = a.has('-f', '--force');
    const specs = [...a._, ...a.paths]; if (!specs.length) fail('usage: git rm [<options>] [--] <file>...');
    const paths = this.match(uni(this.index, this.conflicts), specs, 'fatal');
    for (const sp of specs) if (!a.has('-r') && keys(this.index).some(p => p.startsWith(sp.replace(/\/$/, '') + '/')) && !paths.includes(sp)) fail(`fatal: not removing '${sp}' recursively without -r`);
    if (!cached && !force) { const bad = paths.filter(p => own(this.work, p) && this.work[p] !== this.index[p] && !this.conflicts[p]); if (bad.length) fail(`error: the following file has local modifications:\n${bad.map(p => '    ' + p).join('\n')}\n(use --cached to keep the file, or -f to force removal)`); }
    for (const p of paths) { delete this.index[p]; delete this.conflicts[p]; if (!cached) delete this.work[p]; this.say(`rm '${p}'`); }
  }
  git_mv(a) {
    let [src, dst] = a._; if (!src || !dst) fail('usage: git mv [<options>] <source>... <destination>');
    /* into a folder: git mv a.txt docs/ */
    const dir = dst.replace(/\/$/, '');
    if (dst.endsWith('/') || uni(this.work, this.index).some(p => p.startsWith(dir + '/'))) dst = dir + '/' + src.split('/').pop();
    if (src === dst) fail(`fatal: can not move directory into itself, source=${src}, destination=${dst}`);
    if (!own(this.index, src)) fail(`fatal: not under version control, source=${src}, destination=${dst}`);
    if (!own(this.work, src)) fail(`fatal: bad source, source=${src}, destination=${dst}`);
    if (own(this.work, dst) && !a.has('-f')) fail(`fatal: destination exists, source=${src}, destination=${dst}`);
    this.work[dst] = this.work[src]; delete this.work[src]; this.index[dst] = this.index[src]; delete this.index[src];
  }
  git_restore(a) {
    const files = [...a._, ...a.paths]; if (!files.length) fail('fatal: you must specify path(s) to restore');
    if (a.has('--ours', '--theirs')) return this.takeSide(a.has('--ours') ? 'ours' : 'theirs', files);
    /* before the first commit there is no HEAD to restore from */
    if (a.has('-S', '--staged') && !a.val('-s', '--source') && !this.head()) fail(`fatal: could not resolve 'HEAD'`);
    const staged = a.has('-S', '--staged'), wt = a.has('-W', '--worktree') || !staged, srcRev = a.val('-s', '--source');
    const srcTree = srcRev ? this.tree(this.resolve(srcRev)) : null;
    if (staged) {
      const T = srcTree || this.headTree();
      for (const p of this.match(uni(T, this.index), files, 'error')) { if (own(T, p)) this.index[p] = T[p]; else delete this.index[p]; }
    }
    if (wt) {
      const T = srcTree || (staged ? this.headTree() : this.index);
      const hits = this.match(uni(T, this.index, this.conflicts), files, 'error');
      for (const p of hits) {
        if (this.conflicts[p] && !srcTree) fail(`error: path '${p}' is unmerged`);
        if (own(T, p)) this.work[p] = T[p]; else if (own(this.index, p) || srcTree) delete this.work[p];
      }
    }
  }

  /* ---- commit ---- */
  git_commit(a) {
    const msgs = a.vals('-m', '--message'), amend = a.has('--amend'), op = this.op;
    if (a.has('-a', '--all')) for (const p of keys(this.index)) { if (own(this.work, p)) this.index[p] = this.work[p]; else delete this.index[p]; }
    if (keys(this.conflicts).length) fail("error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add/rm <file>'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.");
    const only = [...a._, ...a.paths];
    if (only.length) for (const p of this.match(uni(this.work, this.index), only, 'error')) { if (own(this.work, p)) this.index[p] = this.work[p]; else delete this.index[p]; }
    const head = this.head(), H = head ? this.obj(head) : null;
    if (amend && !head) fail('fatal: You have nothing to amend.');
    if (amend && op && op.type === 'merge') fail('fatal: You are in the middle of a merge -- cannot amend.');
    const parents = amend ? H.parents.slice() : head ? [head] : [];
    if (!amend && op && op.type === 'merge') parents.push(op.theirs);
    const base = amend ? this.tree(H.parents[0]) : this.headTree();
    if (!amend && !a.has('--allow-empty') && !(op && op.type === 'merge') && teq(this.index, base)) {
      const s = this.statusData();
      if (op && op.type === 'rebase') fail('No changes - did you forget to use \'git add\'?\nIf there is nothing left to stage, chances are that something else\nalready introduced the same changes; you might want to skip this patch.');
      this.say(this.HEAD.b ? 'On branch ' + this.HEAD.b : 'HEAD detached at ' + short(this.HEAD.d));
      if (s.unstaged.length) { this.say('Changes not staged for commit:'); s.unstaged.forEach(x => this.say('\t' + (x.k + ':').padEnd(12) + x.p, 'del')); }
      if (s.untracked.length) { this.say('Untracked files:'); s.untracked.forEach(p => this.say('\t' + p, 'del')); }
      this.say(s.unstaged.length ? '\nno changes added to commit (use "git add" and/or "git commit -a")' : s.untracked.length ? '\nnothing added to commit but untracked files present (use "git add" to track)' : 'nothing to commit, working tree clean');
      this.o.ok = false; return;
    }
    let msg = msgs.length ? msgs.join('\n\n') : null;
    if (!msg && amend && a.has('--no-edit')) msg = H.msg;
    if (!msg && op && op.msg && (a.has('--no-edit') || op.type !== 'squash')) msg = op.msg;
    if (!msg) { this.o.ui = { ask: { kind: 'commit', prefill: amend ? H.msg : (op && op.msg) || '' } }; this.say('hint: Waiting for your editor to close the file...', 'dim'); return; }
    const author = amend ? (a.has('--reset-author') ? this.ident() : { name: H.author, email: H.email }) : (op && op.author) || this.ident();
    this.ident();
    const c = this.mkCommit(parents, this.index, msg, author);
    const root = !parents.length;
    this.setHead(c.id, `commit${amend ? ' (amend)' : root ? ' (initial)' : op && op.type === 'merge' ? ' (merge)' : ''}: ${first(msg)}`);
    this.say(`[${this.HEAD.b || 'detached HEAD'}${root ? ' (root-commit)' : ''} ${short(c.id)}] ${first(msg)}`);
    if (amend) this.say(` Date: ${fdate(H.time)}`);
    this.stat(base, this.index);
    if (op && ['merge', 'squash'].includes(op.type)) this.op = null;
    else if (op && (op.type === 'cherry' || op.type === 'revert')) { op.cur = null; if (!op.todo.length) this.op = null; }
    else if (op && op.type === 'rebase') op.cur = null;
  }

  /* ---- branches ---- */
  validName(n) { if (!/^[A-Za-z0-9._\/-]+$/.test(n) || n.startsWith('-') || n.includes('..') || n.endsWith('/') || n.endsWith('.lock') || n === 'HEAD' || n.endsWith('.')) fail(`fatal: '${n}' is not a valid branch name`); }
  mkBranch(name, start, force) {
    this.validName(name);
    if (own(this.branches, name) && !force) fail(`fatal: a branch named '${name}' already exists`);
    if (!start) fail(`fatal: not a valid object name: '${this.HEAD.b || 'HEAD'}'`);
    this.branches[name] = start; if (!own(this.created, name)) this.created[name] = ++this.w.bseq;
  }
  leavingWarn(oldId, newId) {
    if (this.HEAD.b || !oldId) return;
    const keep = new Set(); for (const r of [...Object.values(this.branches), ...Object.values(this.tags).map(t => t.target), ...Object.values(this.rrefs), newId]) for (const x of this.anc(r)) keep.add(x);
    const lost = [...this.anc(oldId)].filter(x => !keep.has(x)).sort((x, y) => this.obj(y).seq - this.obj(x).seq);
    if (!lost.length) return;
    this.say(`Warning: you are leaving ${plural(lost.length, 'commit')} behind, not connected to\nany of your branches:\n\n${lost.slice(0, 4).map(x => `  ${short(x)} ${first(this.obj(x).msg)}`).join('\n')}\n\nIf you want to keep ${lost.length > 1 ? 'them' : 'it'} by creating a new branch, this may be a good time\nto do so with:\n\n git branch <new-branch-name> ${short(oldId)}\n`, 'tip');
  }
  carried() { const s = this.statusData(); for (const x of [...s.staged, ...s.unstaged]) this.say(`${x.k === 'deleted' ? 'D' : x.k === 'new file' ? 'A' : 'M'}\t${x.p}`); }
  /* @{-1}, where HEAD was before: a branch that still exists, or a commit; a branch deleted since is nowhere */
  prevRef() { const p = this.prev; if (!p) return null; if (own(this.branches, p)) return { b: p }; if (this.obj(p) && this.obj(p).parents) return { id: p }; return null; }
  toBranch(name) {
    if (this.HEAD.b === name) { this.say(`Already on '${name}'`); this.trackMsg(name).forEach(t => this.say(t)); return; }
    if (keys(this.conflicts).length) fail(`error: you need to resolve your current index first\n${keys(this.conflicts)[0]}: needs merge`);
    const id = this.branches[name], old = this.head(), from = this.HEAD.b || short(old);
    this.updateTree(id);
    this.leavingWarn(old, id);
    if (this.HEAD.b !== name) this.prev = this.HEAD.b || old;
    this.HEAD = { b: name }; this.logRef(id, `checkout: moving from ${from} to ${name}`);
    this.carried();
    this.say(`Switched to branch '${name}'`);
    this.trackMsg(name).forEach(t => this.say(t, t.startsWith('  (') ? 'dim' : ''));
  }
  toDetached(id, label, quiet) {
    if (keys(this.conflicts).length) fail(`error: you need to resolve your current index first\n${keys(this.conflicts)[0]}: needs merge`);
    const old = this.head(), from = this.HEAD.b || short(old);
    this.updateTree(id);
    this.leavingWarn(old, id);
    this.prev = this.HEAD.b || old;
    this.HEAD = { d: id }; this.logRef(id, `checkout: moving from ${from} to ${label}`);
    if (!quiet) this.say(`Note: switching to '${label}'.\n\nYou are in 'detached HEAD' state. You can look around, make experimental\nchanges and commit them, and you can discard any commits you make in this\nstate without impacting any branches by switching back to a branch.\n\nIf you want to create a new branch to retain commits you create, you may\ndo so (now or later) by using -c with the switch command. Example:\n\n  git switch -c <new-branch-name>\n\nOr undo this operation with:\n\n  git switch -\n`, 'dim');
    this.say(`HEAD is now at ${short(id)} ${first(this.obj(id).msg)}`);
  }
  newBranchSwitch(name, startRev, force) {
    if (!this.head() && !startRev) { this.validName(name); this.HEAD = { b: name }; this.say(`Switched to a new branch '${name}'`); return; }
    const start = startRev ? this.resolve(startRev) : this.head();
    const existed = own(this.branches, name);
    this.mkBranch(name, start, force);
    const old = this.head(), from = this.HEAD.b || short(old);
    try { this.updateTree(start); } catch (e) { if (!existed) delete this.branches[name]; throw e; }
    if (startRev && own(this.rrefs, startRev)) { this.upstream[name] = startRev; this.say(`branch '${name}' set up to track '${startRev}'.`); }
    this.prev = this.HEAD.b || old; this.HEAD = { b: name }; this.logRef(start, `checkout: moving from ${from} to ${name}`);
    this.carried();
    this.say(`Switched to ${existed ? 'and reset branch' : 'a new branch'} '${name}'`);
  }
  dwimRemote(t) {
    const rr = keys(this.rrefs).filter(r => r.slice(r.indexOf('/') + 1) === t);
    if (rr.length !== 1) return false;
    this.mkBranch(t, this.rrefs[rr[0]]); this.upstream[t] = rr[0];
    const old = this.head(), from = this.HEAD.b || short(old);
    try { this.updateTree(this.rrefs[rr[0]]); } catch (e) { delete this.branches[t]; delete this.upstream[t]; throw e; }
    this.prev = this.HEAD.b || old; this.HEAD = { b: t }; this.logRef(this.branches[t], `checkout: moving from ${from} to ${t}`);
    this.say(`branch '${t}' set up to track '${rr[0]}'.\nSwitched to a new branch '${t}'`);
    return true;
  }
  /* git switch refuses in the middle of an operation, as Git does */
  noSwitch() {
    const t = this.op && this.op.type, v = { merge: ['merging', 'merge'], rebase: ['rebasing', 'rebase'], cherry: ['cherry-picking', 'cherry-pick'], revert: ['reverting', 'revert'] }[t];
    if (v) fail(`fatal: cannot switch branch while ${v[0]}\nConsider "git ${v[1]} --quit" or "git worktree add".`);
  }
  git_switch(a) {
    this.noSwitch();
    const c = a.val('-c', '--create'), C = a.val('-C', '--force-create');
    if (c || C) return this.newBranchSwitch(c || C, a._[0], !!C);
    if (a.has('--detach', '-d')) { const r = a._[0] || 'HEAD'; return this.toDetached(this.resolve(r), r, true); }
    let t = a._[0]; if (!t) fail('fatal: missing branch or commit argument');
    if (t === '-') {
      const p = this.prevRef(); if (!p) fail('fatal: invalid reference: @{-1}');
      if (p.id) fail(`fatal: a branch is expected, got commit '${p.id}'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.`);
      t = p.b;
    }
    if (own(this.branches, t)) return this.toBranch(t);
    if (this.dwimRemote(t)) return;
    const id = this.tryResolve(t);
    if (id) fail(`fatal: a branch is expected, got ${own(this.tags, t) ? 'tag' : own(this.rrefs, t) ? 'remote branch' : 'commit'} '${t}'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.`);
    fail(`fatal: invalid reference: ${t}`);
  }
  checkoutPaths(src, paths) {
    const T = src ? this.tree(src) : this.index;
    const hits = this.match(uni(T, this.conflicts), paths, 'error');
    for (const p of hits) { if (!src && this.conflicts[p]) fail(`error: path '${p}' is unmerged`); if (own(T, p)) this.work[p] = T[p]; else delete this.work[p]; if (src) { if (own(T, p)) this.index[p] = T[p]; else delete this.index[p]; } }
    this.say(`Updated ${plural(hits.length, 'path')} from ${src ? short(src) : 'the index'}`);
  }
  /* git checkout --ours/--theirs and git restore --ours/--theirs: a conflicted file as one side had it (still unmerged
     until you git add it) */
  takeSide(side, paths) {
    if (!paths.length) fail(`fatal: you must specify path(s) to restore`);
    const hits = this.match(uni(this.index, this.conflicts), paths, 'error');
    for (const p of hits) {
      if (!this.conflicts[p]) continue;
      const s = (this.sides || {})[p] || {}, v = s[side];
      if (v === undefined) fail(`error: path '${p}' does not have ${side === 'ours' ? 'our' : 'their'} version`);
      this.work[p] = v;
    }
    this.say(`Updated ${plural(hits.length, 'path')} from the index`);
  }
  git_checkout(a) {
    if (a.has('--ours', '--theirs')) return this.takeSide(a.has('--ours') ? 'ours' : 'theirs', [...a._, ...a.paths]);
    const b = a.val('-b'), B = a.val('-B');
    if (b || B) return this.newBranchSwitch(b || B, a._[0], !!B);
    if (a.dd) return this.checkoutPaths(a._[0] ? this.resolve(a._[0]) : null, a.paths);
    const t = a._[0];
    if (!t) { if (this.HEAD.b) this.trackMsg(this.HEAD.b).forEach(x => this.say(x)); return; }
    if (a._.length === 1) {
      /* checking out another branch forgets a merge, cherry-pick or revert in progress, as in Git */
      const forget = () => { if (this.op && ['merge', 'squash', 'cherry', 'revert'].includes(this.op.type) && !keys(this.conflicts).length) this.op = null; };
      if (t === '-') { const p = this.prevRef(); if (!p) fail("error: pathspec '-' did not match any file(s) known to git"); p.b ? this.toBranch(p.b) : this.toDetached(p.id, short(p.id)); return forget(); }
      if (own(this.branches, t)) { const was = this.HEAD.b; this.toBranch(t); if (was !== t) forget(); return; }
      if (this.dwimRemote(t)) return forget();
      const id = this.tryResolve(t);
      if (id) { this.toDetached(id, t); return forget(); }
      if (uni(this.index, this.conflicts).some(p => pathMatch(t, p))) return this.checkoutPaths(null, [t]);
      fail(`error: pathspec '${t}' did not match any file(s) known to git`);
    }
    const id = this.tryResolve(t);
    return id ? this.checkoutPaths(id, a._.slice(1)) : this.checkoutPaths(null, a._);
  }
  git_branch(a) {
    const cur = this.HEAD.b;
    if (a.has('--show-current')) { if (cur) this.say(cur); return; }
    const del = a.has('-d', '--delete'), D = a.has('-D') || (del && a.has('-f', '--force'));
    if (del || D) {
      if (!a._.length) fail('fatal: branch name required');
      if (a.has('-r', '--remotes')) { for (const n of a._) { if (!own(this.rrefs, n)) fail(`error: remote-tracking branch '${n}' not found`); this.say(`Deleted remote-tracking branch ${n} (was ${short(this.rrefs[n])}).`); delete this.rrefs[n]; } return; }
      for (const n of a._) {
        if (!own(this.branches, n)) fail(`error: branch '${n}' not found`);
        if (n === cur) fail(`error: cannot delete branch '${n}' used by worktree at '${this.w.real(this.path)}'`);
        const id = this.branches[n], up = this.upstream[n] && this.rrefs[this.upstream[n]];
        if (!D && !this.isAnc(id, up || this.head())) fail(`error: the branch '${n}' is not fully merged\nhint: If you are sure you want to delete it, run 'git branch -D ${n}'\nhint: Disable this message with "git config advice.forceDeleteBranch false"`);
        delete this.branches[n]; delete this.upstream[n]; delete this.created[n];
        this.say(`Deleted branch ${n} (was ${short(id)}).`);
      }
      return;
    }
    if (a.has('-m', '-M', '--move')) {
      let [o, n] = a._; if (!n) { n = o; o = cur; }
      if (!o || !n) fail('fatal: branch name required');
      if (!own(this.branches, o) && !(o === cur && !this.head())) fail(`error: refname refs/heads/${o} not found\nfatal: Branch rename failed`);
      this.validName(n);
      if (o === n && own(this.branches, o)) return; /* git branch -M main on main: nothing to do */
      if (own(this.branches, n) && !a.has('-M')) fail(`fatal: a branch named '${n}' already exists`);
      if (own(this.branches, o)) { this.branches[n] = this.branches[o]; delete this.branches[o]; }
      this.created[n] = this.created[o] || ++this.w.bseq; delete this.created[o];
      if (this.upstream[o]) { this.upstream[n] = this.upstream[o]; delete this.upstream[o]; }
      if (cur === o) this.HEAD = { b: n };
      return;
    }
    const up = a.val('-u', '--set-upstream-to');
    if (up !== null && a.has('-u', '--set-upstream-to')) {
      const br = a._[0] || cur;
      if (!own(this.rrefs, up)) { if (own(this.branches, up)) fail(`fatal: the requested upstream branch '${up}' is a local branch: use a remote-tracking branch like origin/${up}`); fail(`fatal: the requested upstream branch '${up}' does not exist\nhint: If you are planning on basing your work on an upstream\nhint: branch that already exists at the remote, you may need to\nhint: run "git fetch" to retrieve it.`); }
      this.upstream[br] = up; this.say(`branch '${br}' set up to track '${up}'.`); return;
    }
    if (a.has('--unset-upstream')) { delete this.upstream[a._[0] || cur]; return; }
    if (a._.length && !a.has('-l', '--list', '--merged', '--no-merged', '-a', '-r', '-v', '-vv')) {
      const [n, start] = a._, force = a.has('-f', '--force');
      if (force && n === cur) fail(`fatal: cannot force update the branch '${n}' used by worktree at '${this.w.real(this.path)}'`);
      const id = start ? this.resolve(start) : this.head();
      this.mkBranch(n, id, force);
      if (start && own(this.rrefs, start) && !a.has('--no-track')) { this.upstream[n] = start; this.say(`branch '${n}' set up to track '${start}'.`); }
      return;
    }
    const verbose = this.count('-v', a), showR = a.has('-r', '--remotes'), showA = a.has('-a', '--all');
    let names = showR ? [] : keys(this.branches).sort();
    if (a.has('--merged')) { const t = this.resolve(a.val('--merged') || 'HEAD'); names = names.filter(n => this.isAnc(this.branches[n], t)); }
    if (a.has('--no-merged')) { const t = this.resolve(a.val('--no-merged') || 'HEAD'); names = names.filter(n => !this.isAnc(this.branches[n], t)); }
    if (!cur && !showR) this.o.seg(['ok', `* (HEAD detached at ${short(this.HEAD.d)})`]);
    const wd = Math.max(0, ...names.map(n => n.length));
    for (const n of names) {
      const isC = n === cur, id = this.branches[n];
      const segs = [[isC ? 'ok' : '', (isC ? '* ' : '  ') + (verbose ? n.padEnd(wd) : n)]];
      if (verbose) {
        segs.push(['hash', ' ' + short(id)]);
        let tr = '';
        if (verbose > 1 && this.upstream[n]) { const u = this.upstream[n], r = this.rrefs[u]; if (!r) tr = `[${u}: gone]`; else { const [x, y] = this.aheadBehind(id, r); tr = `[${u}${x || y ? ': ' + [x ? 'ahead ' + x : '', y ? 'behind ' + y : ''].filter(Boolean).join(', ') : ''}]`; } }
        if (tr) segs.push(['info', ' ' + tr]);
        segs.push(['', ' ' + first(this.obj(id).msg)]);
      }
      this.o.seg(...segs);
    }
    if (showR || showA) for (const r of keys(this.rrefs).sort()) this.o.seg(['del', `  ${showA ? 'remotes/' : ''}${r}`], ...(verbose ? [['hash', ' ' + short(this.rrefs[r])], ['', ' ' + first(this.obj(this.rrefs[r]).msg)]] : []));
  }
  count(k, a) { return a.count(k) + (a.has('-vv') ? 2 : 0) + (a.has('--verbose') ? 1 : 0); }
}
Repo.NOREPO = NOREPO;
ML.Repo = Repo;
})(typeof window !== 'undefined' ? window : globalThis);
