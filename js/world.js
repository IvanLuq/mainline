/* Mainline engine, part 6: the world (filesystem, config, clock) and the shell. */
(function (G) {
'use strict';
const ML = G.ML;
const { own, keys, cp, short, first, fail, tokenize, parseArgs, GitError, Out, similar, lev, nl, L } = ML;

const VALUED = {
  commit: ['-m', '--message', '-C', '-F'], branch: ['-u', '--set-upstream-to'], checkout: ['-b', '-B'], switch: ['-c', '-C', '--create', '--force-create'],
  tag: ['-m', '--message'], log: ['-n', '--max-count', '--author', '--grep', '--format', '--pretty', '--since', '--until'], merge: ['-m', '--message', '-X', '-s'],
  stash: ['-m', '--message'], restore: ['-s', '--source'], rebase: ['--onto', '-X', '--exec'], revert: ['-m', '--mainline'], 'cherry-pick': ['-m', '--mainline'],
  clone: ['-b', '--branch', '--depth', '-o', '--origin'], init: ['-b', '--initial-branch'], reflog: ['-n'], clean: ['-e'], show: ['--format', '--pretty'], diff: [], push: [], pull: []
};
const GIT_CMDS = ['add', 'bisect', 'blame', 'branch', 'checkout', 'cherry-pick', 'clean', 'clone', 'commit', 'config', 'describe', 'diff', 'fetch', 'help', 'init', 'log', 'ls-files', 'merge', 'mv', 'pull', 'push', 'rebase', 'reflog', 'remote', 'reset', 'restore', 'rev-parse', 'revert', 'rm', 'shortlog', 'show', 'stash', 'status', 'switch', 'tag', 'version'];
const SHELL_CMDS = ['ls', 'cat', 'echo', 'touch', 'rm', 'mv', 'cp', 'mkdir', 'cd', 'pwd', 'clear', 'help', 'hint', 'history', 'whoami', 'date', 'edit', 'nano', 'vim', 'vi', 'code', 'npm', 'tree', 'git', 'gh', 'open'];

class World {
  constructor(opt = {}) {
    this.seq = 0; this.bseq = 0; this.salt = opt.salt || ''; this.clock = Date.UTC(2026, 2, 2, 9, 0) / 1000; this.obj = {};
    this.gconfig = { 'init.defaultbranch': 'main' }; this.fs = {}; this.instant = !!opt.instant; this.virt = !!opt.virt; this.timers = []; this.events = []; this.hooks = {}; this.vars = {}; this.cmdlog = [];
    this.mkdir('~'); this.gh = new ML.GitHub(this); this.shell = new Shell(this); this.out = new Out(); this.test = null; this.fakeNow = 0;
  }
  now() { return this.instant || this.virt ? this.fakeNow : Date.now(); }
  tick() { this.seq++; this.clock += 300 + ((this.seq * 137) % 900); return this.seq; }
  cfg(k) { return this.gconfig[k.toLowerCase()]; }
  me() { const n = this.cfg('user.name') || 'You', e = this.cfg('user.email') || 'you@example.com'; return { name: n, email: e }; }
  real(p) { return p.replace(/^~/, '/home/' + this.gh.user); }
  mkdir(path) { if (!this.fs[path]) this.fs[path] = new ML.Repo(this, path); return this.fs[path]; }
  /* level-setup helper: a ready repository with identity configured */
  repo(path, branch) { const r = this.mkdir(path); if (!r.initialized) r.init(branch); return r; }
  toast(text, kind = 'info') { this.events.push({ text, kind }); }
  hook(name, data) { const f = this.hooks[name]; if (f) f(this, data); }
  later(ms, fn) { if (this.instant) this.timers.push({ due: -1, fn }); else this.timers.push({ due: this.now() + ms, fn }); }
  pump(now) {
    now = now == null ? this.now() : now;
    let guard = 0;
    for (;;) {
      const due = this.timers.filter(t => t.due <= now); if (!due.length || guard++ > 50) break;
      this.timers = this.timers.filter(t => t.due > now); due.forEach(t => t.fn(this));
      this.gh.tick(now);
    }
    this.gh.tick(now);
  }
  runTest(work) { if (!this.test) return { ok: true, msg: 'no test script configured', log: ['No tests found.'] }; return this.test(work); }
  sh(cwd, line) { const s = this.shell, prev = s.cwd; s.cwd = cwd; const r = s.run(line); s.cwd = prev; if (!r.ok) throw new Error(`setup failed: ${line}\n${r.lines.map(l => l.map(x => x[1]).join('')).join('\n')}`); return r; }
  config(a, repo) {
    const glob = a.has('--global', '--system') || !repo, store = glob ? this.gconfig : repo.config, o = this.out;
    if (!glob && (!repo || !repo.initialized)) fail('fatal: not in a git directory');
    if (a.has('-l', '--list')) { const all = glob ? this.gconfig : Object.assign({}, this.gconfig, repo.config); keys(all).forEach(k => o.say(`${k}=${all[k]}`)); return; }
    if (a.has('--unset')) { const k = (a.val('--unset') || a._[0] || '').toLowerCase(); delete store[k]; return; }
    const [k, ...v] = a._;
    if (!k) fail('usage: git config [<options>]');
    if (!/^[a-z][\w-]*(\.[\w./-]+)+$/i.test(k)) fail(`error: key does not contain a section: ${k}`);
    const kk = k.replace(/^([^.]+)\.(.*)\.([^.]+)$/, (m, s, mid, n) => `${s.toLowerCase()}.${mid}.${n.toLowerCase()}`).replace(/^([^.]+)\.([^.]+)$/, (m, s, n) => `${s.toLowerCase()}.${n.toLowerCase()}`);
    if (!v.length || a.has('--get')) { const val = glob ? this.gconfig[kk] : repo.cfg(kk); if (val === undefined) { o.ok = false; return; } o.say(val); return; }
    store[kk] = v.join(' ');
  }
}

class Shell {
  constructor(w) { this.w = w; this.cwd = '~'; this.hist = []; this.pending = null; }
  get repo() { return this.w.fs[this.cwd]; }
  prompt() {
    const r = this.repo; let g = '';
    if (r && r.initialized) {
      g = r.HEAD.b ? r.HEAD.b : `(${short(r.HEAD.d)}...)`;
      if (r.op) g += '|' + ({ merge: 'MERGING', squash: 'MERGING', rebase: `REBASE ${r.op.done}/${r.op.total}`, cherry: 'CHERRY-PICKING', revert: 'REVERTING' })[r.op.type];
      if (r.bisect) g += '|BISECTING';
    }
    return { path: this.cwd, git: g };
  }
  resolveDir(p) {
    if (!p || p === '~') return '~';
    if (p === '-') return this.oldcwd || this.cwd;
    let parts = p.startsWith('~') ? p.split('/') : p.startsWith('/') ? ['~'] : this.cwd.split('/').concat(p.split('/'));
    if (p.startsWith('/home/' + this.w.gh.user)) parts = ['~'].concat(p.slice(('/home/' + this.w.gh.user).length).split('/'));
    const st = [];
    for (const x of parts) { if (!x || x === '.') continue; if (x === '..') { if (st.length > 1) st.pop(); } else st.push(x); }
    return st.join('/') || '~';
  }
  children(dir) { return keys(this.w.fs).filter(k => k.startsWith(dir + '/') && !k.slice(dir.length + 1).includes('/')).map(k => k.slice(dir.length + 1)); }
  run(line) {
    const w = this.w, o = w.out = new Out();
    line = line.trim(); if (!line) return o;
    this.hist.push(line);
    const toks = tokenize(line);
    if (toks.error) { o.say('bash: ' + toks.error, 'err'); o.ok = false; return o; }
    let seg = [], lastOk = true, skip = false;
    const flush = op => {
      if (seg.length && !skip) { lastOk = this.exec(seg); }
      seg = [];
      skip = (op === '&&' && !lastOk) || (op === '||' && lastOk);
    };
    for (const t of toks) {
      if (typeof t === 'object' && ['&&', '||', ';'].includes(t.op)) { flush(t.op); continue; }
      if (typeof t === 'object' && t.op === '|') { o.say('(Mainline: pipes are not simulated. Run the commands one at a time.)', 'tip'); o.ok = false; return o; }
      seg.push(t);
    }
    flush(';');
    o.ok = lastOk;
    return o;
  }
  exec(argv) {
    const o = this.w.out, before = o.ok; o.ok = true;
    let redir = null; const ri = argv.findIndex(t => typeof t === 'object');
    if (ri >= 0) { redir = { op: argv[ri].op, file: argv[ri + 1] }; argv = argv.slice(0, ri); if (!redir.file || typeof redir.file !== 'string') { o.say('bash: syntax error near unexpected token `newline\'', 'err'); return false; } }
    const line = argv.map(t => typeof t === 'string' ? (/\s/.test(t) ? JSON.stringify(t) : t) : t.op).join(' ');
    try { this.cmd(argv, redir); }
    catch (e) { if (e instanceof GitError) { o.say(e.message, 'err'); o.ok = false; } else { o.say('internal error: ' + e.message, 'err'); o.ok = false; if (typeof console !== 'undefined') console.error(e); } }
    const ok = o.ok; o.ok = before && ok;
    this.w.cmdlog.push({ line, ok, cwd: this.cwd });
    return ok;
  }
  write(path, text) { const r = this.repo; r.work[path] = text; this.w.cmdlog.push({ line: 'edit ' + path, ok: true, cwd: this.cwd }); }
  plan(info, plan) {
    const o = this.w.out = new Out();
    try { this.repo.rebasePlan(info.onto, info.label, plan); } catch (e) { if (e instanceof GitError) { o.say(e.message, 'err'); o.ok = false; } else throw e; }
    this.w.cmdlog.push({ line: 'git rebase -i (todo list saved)', ok: o.ok, cwd: this.cwd });
    return o;
  }
  cmd(argv, redir) {
    const [c, ...args] = argv, w = this.w, o = w.out, r = this.repo;
    if (redir && !['echo', 'printf', 'cat', 'git'].includes(c)) fail(`(Mainline: redirection is simulated for echo only, e.g. echo "text" > file.txt)`);
    switch (c) {
      case 'git': return this.git(args, redir);
      case 'gh': return w.gh.cli(this, args);
      case 'pwd': return o.say(w.real(this.cwd));
      case 'whoami': return o.say(w.gh.user);
      case 'date': return o.say(ML.fdate(w.clock));
      case 'cd': { const d = this.resolveDir(args[0]); if (!w.fs[d]) fail(`bash: cd: ${args[0]}: No such file or directory`); this.oldcwd = this.cwd; this.cwd = d; return; }
      case 'ls': case 'tree': {
        const all = args.includes('-a') || args.includes('-la') || args.includes('-al'), tgt = args.find(x => !x.startsWith('-'));
        const files = keys(r.work).filter(p => !tgt || p.startsWith(tgt.replace(/\/$/, '') + '/') || p === tgt).map(p => tgt && p !== tgt ? p.slice(tgt.replace(/\/$/, '').length + 1) : p);
        const top = new Set(); files.forEach(p => top.add(c === 'tree' ? p : p.includes('/') ? p.split('/')[0] + '/' : p));
        /* folders: at the top, or inside the one asked for (ls docs never lists docs/ inside itself) */
        if (!tgt) { this.children(this.cwd).forEach(d => top.add(d + '/')); r.dirs.forEach(d => top.add(d.split('/')[0] + '/')); }
        else { const t = tgt.replace(/\/$/, '') + '/'; r.dirs.forEach(d => { if (d.startsWith(t)) top.add(d.slice(t.length).split('/')[0] + '/'); }); }
        const list = [...top].filter(x => all || !x.startsWith('.')).sort();
        if (all && r.initialized) list.unshift('.git/');
        if (tgt && !files.length && !w.fs[this.resolveDir(tgt)] && !r.dirs.has(tgt.replace(/\/$/, ''))) fail(`ls: cannot access '${tgt}': No such file or directory`);
        if (tgt && w.fs[this.resolveDir(tgt)] && !files.length) { const d = w.fs[this.resolveDir(tgt)]; return o.say(keys(d.work).sort().join('  ')); }
        if (list.length) o.seg(...list.map((x, i) => [x.endsWith('/') ? 'info' : '', (i ? '  ' : '') + x]));
        return;
      }
      case 'cat': {
        if (!args.length) fail('(Mainline: cat needs a file name)');
        for (const p of args) { if (!own(r.work, p)) fail(`cat: ${p}: No such file or directory`); L(r.work[p]).forEach(l => o.say(l, /^(<<<<<<<|=======$|>>>>>>>)/.test(l) ? 'del' : '')); }
        return;
      }
      case 'echo': case 'printf': {
        let a = args.slice(), e = false, n = c === 'printf';
        while (a[0] === '-e' || a[0] === '-n' || a[0] === '-en' || a[0] === '-ne') { const f = a.shift(); if (f.includes('e')) e = true; if (f.includes('n')) n = true; }
        let text = a.join(' '); if (e || c === 'printf') text = text.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
        if (!n) text += '\n';
        if (!redir) { o.say(text.replace(/\n$/, '')); return; }
        const p = redir.file; if (p.endsWith('/')) fail(`bash: ${p}: Is a directory`);
        r.work[p] = redir.op === '>>' ? (r.work[p] || '') + text : text;
        return;
      }
      case 'touch': for (const p of args) if (!own(r.work, p)) r.work[p] = ''; return;
      case 'mkdir': { for (const p of args.filter(x => !x.startsWith('-'))) { if (r.initialized) r.dirs.add(p); else { const d = this.resolveDir(p); if (w.fs[d]) fail(`mkdir: cannot create directory '${p}': File exists`); w.mkdir(d); } } return; }
      case 'rm': {
        const rec = args.some(x => /^-\w*r/.test(x)), list = args.filter(x => !x.startsWith('-'));
        if (!list.length) fail('rm: missing operand');
        for (const p of list) {
          const d = this.resolveDir(p);
          if (w.fs[d] && d !== this.cwd && d !== '~') { if (!rec) fail(`rm: cannot remove '${p}': Is a directory`); for (const k of keys(w.fs)) if (k === d || k.startsWith(d + '/')) delete w.fs[k]; continue; }
          const hits = keys(r.work).filter(x => x === p || (rec && x.startsWith(p.replace(/\/$/, '') + '/')) || (p.includes('*') && ML.pathMatch(p, x)));
          if (!hits.length) fail(`rm: cannot remove '${p}': No such file or directory`);
          hits.forEach(x => delete r.work[x]);
        }
        return;
      }
      case 'mv': case 'cp': {
        const [s, d] = args; if (!s || !d) fail(`${c}: missing file operand`);
        if (!own(r.work, s)) fail(`${c}: cannot stat '${s}': No such file or directory`);
        const dir = d.replace(/\/$/, ''), into = d.endsWith('/') || keys(r.work).some(p => p.startsWith(dir + '/'));
        const dst = into ? dir + '/' + s.split('/').pop() : d;
        if (dst === s) fail(`${c}: '${s}' and '${dst}' are the same file`);
        r.work[dst] = r.work[s]; if (c === 'mv') delete r.work[s]; return;
      }
      case 'history': this.hist.slice(-30).forEach((h, i) => o.say(`${String(this.hist.length - Math.min(30, this.hist.length) + i + 1).padStart(4)}  ${h}`)); return;
      case 'edit': case 'nano': case 'vim': case 'vi': case 'code': case 'open': {
        const p = args.find(x => !x.startsWith('-')); if (!p) fail(`(Mainline: ${c} needs a file name, e.g. ${c} index.html)`);
        if (!r) fail('no such directory');
        o.ui = { edit: p }; o.say(`Opening ${p} in the editor…`, 'dim'); return;
      }
      case 'npm': case './test.sh': case 'pytest': case 'make': {
        if (c === 'npm' && !['test', 't', 'run'].includes(args[0])) fail(`(Mainline: only "npm test" is simulated)`);
        const t = w.runTest(r.work);
        o.say(`\n> ${r.name}@1.0.0 test\n> node test.js\n`, 'dim');
        (t.log || []).forEach(l => o.say(l, l.startsWith('✓') ? 'add' : l.startsWith('✗') ? 'del' : ''));
        o.say(t.ok ? '\n✓ all tests passed' : '\n✗ ' + t.msg, t.ok ? 'add' : 'del'); o.ok = t.ok; return;
      }
      case 'help': o.ui = { help: true }; return;
      case 'hint': o.ui = { hint: true }; return;
      case 'clear': o.ui = { clear: true }; return;
      default: {
        if (c === undefined) return;
        if (/^git[a-z]/.test(c)) fail(`bash: ${c}: command not found\n(Mainline: did you mean "git ${c.slice(3)}"?)`);
        /* the usual first-day slips: a Git or gh command typed without its prefix, or "git" mistyped */
        const rest = args.map(x => /[\s"'$]/.test(x) ? JSON.stringify(x) : x).join(' '), whole = p => `${p} ${c}${rest ? ' ' + rest : ''}`;
        if (GIT_CMDS.includes(c)) fail(`bash: ${c}: command not found\n(Mainline: Git commands start with "git". Try: ${whole('git')})`);
        if (['pr', 'issue', 'repo', 'release', 'run', 'workflow', 'auth'].includes(c)) fail(`bash: ${c}: command not found\n(Mainline: GitHub commands start with "gh". Try: ${whole('gh')})`);
        if (c.length <= 4 && c !== 'gh' && lev(c, 'git') <= 1 + (c.length === 3 && [...c].sort().join('') === 'git')) fail(`bash: ${c}: command not found\n(Mainline: did you mean "git${rest ? ' ' + rest : ''}"?)`);
        const s = similar(c, SHELL_CMDS);
        fail(`bash: ${c}: command not found` + (s ? `\n(Mainline: did you mean "${s}"?)` : ''));
      }
    }
  }
  git(args, redir) {
    const w = this.w, o = w.out, r = this.repo;
    if (!args.length || args[0] === '--help' || (args[0] === 'help' && !args[1])) { o.say('usage: git [-v | --version] [-h | --help] <command> [<args>]\n\nstart a working area      init, clone\nwork on the current change add, mv, restore, rm\nexamine history and state  bisect, diff, log, show, status, blame, reflog\ngrow, mark and tweak       branch, commit, merge, rebase, reset, switch, tag, stash, cherry-pick, revert\ncollaborate                fetch, pull, push, remote\n\nType "help" for the Mainline guide, or "git <command> --help" for a command.'); return; }
    if (args[0] === '--version' || args[0] === '-v' || args[0] === 'version') { o.say('git version 2.47.1'); return; }
    let sub = args[0], rest = args.slice(1);
    if (sub === '-C') { const d = this.resolveDir(args[1]); if (!w.fs[d]) fail(`fatal: cannot change to '${args[1]}': No such file or directory`); const prev = this.cwd; this.cwd = d; try { return this.git(args.slice(2), redir); } finally { this.cwd = prev; } }
    const alias = (r && r.initialized && r.config['alias.' + sub.toLowerCase()]) || w.gconfig['alias.' + sub.toLowerCase()];
    if (alias && !GIT_CMDS.includes(sub)) { const t = tokenize(alias).filter(x => typeof x === 'string'); o.say(`(alias: git ${alias})`, 'dim'); sub = t[0]; rest = t.slice(1).concat(rest); }
    if (sub === 'help' || rest.includes('--help') || (rest.length === 1 && rest[0] === '-h')) { o.ui = { help: 'git ' + (sub === 'help' ? args[1] : sub) }; o.say(`Opening the Field Guide entry for git ${sub === 'help' ? args[1] : sub}…`, 'dim'); return; }
    if (redir) fail('(Mainline: redirection is simulated for echo only)');
    if (sub === 'init') return this.gitInit(parseArgs(rest, VALUED.init));
    if (sub === 'clone') return this.gitClone(parseArgs(rest, VALUED.clone));
    if (sub === 'config' && (rest.includes('--global') || rest.includes('--system') || !r || !r.initialized)) return w.config(parseArgs(rest), null);
    if (!r || !r.initialized) fail(ML.Repo.NOREPO);
    const fn = r['git_' + sub.replace(/-/g, '_')];
    if (!fn || !GIT_CMDS.includes(sub)) {
      if (['gc', 'fsck', 'prune', 'submodule', 'worktree', 'lfs', 'archive', 'notes', 'grep', 'format-patch', 'am', 'apply', 'sparse-checkout', 'maintenance', 'cat-file', 'hash-object', 'whatchanged', 'range-diff', 'request-pull', 'filter-branch', 'switch-branch'].includes(sub)) fail(`(Mainline: "git ${sub}" is real, but it is not simulated here. Read about it in the Field Guide.)`);
      const s = similar(sub, GIT_CMDS);
      fail(`git: '${sub}' is not a git command. See 'git --help'.` + (s ? `\n\nThe most similar command is\n\t${s}` : ''));
    }
    if (r.bisect && ['commit', 'merge', 'rebase'].includes(sub) && sub !== 'bisect') o.say('(Mainline: you are in the middle of a bisect; "git bisect reset" ends it)', 'tip');
    return fn.call(r, parseArgs(rest, VALUED[sub]));
  }
  gitInit(a) {
    const w = this.w, o = w.out;
    let dir = this.cwd;
    if (a._[0]) { dir = this.resolveDir(a._[0]); w.mkdir(dir); }
    const r = w.fs[dir];
    if (r.initialized) { o.say(`Reinitialized existing Git repository in ${w.real(dir)}/.git/`); return; }
    r.init(a.val('-b', '--initial-branch'));
    o.say(`Initialized empty Git repository in ${w.real(dir)}/.git/`);
  }
  gitClone(a) {
    const w = this.w, o = w.out, url = a._[0];
    if (!url) fail('fatal: You must specify a repository to clone.');
    const key = w.gh.keyOf(url), e = key && w.gh.repos[key];
    const name = a._[1] || (key ? key.split('/')[1] : url.split('/').pop().replace(/\.git$/, ''));
    const dir = this.resolveDir(name);
    if (w.fs[dir] && (keys(w.fs[dir].work).length || w.fs[dir].initialized)) fail(`fatal: destination path '${name}' already exists and is not an empty directory.`);
    o.say(`Cloning into '${name}'...`);
    if (!e) fail(`remote: Repository not found.\nfatal: repository '${url.replace(/\.git$/, '')}/' not found`);
    const r = w.mkdir(dir), R = e.repo, n = R.reachable().size;
    r.init(e.def); r.remotes[a.val('-o', '--origin') || 'origin'] = { url: e.url };
    const rem = a.val('-o', '--origin') || 'origin';
    o.say(`remote: Enumerating objects: ${n * 3}, done.\nremote: Total ${n * 3} (delta 0), reused 0 (delta 0), pack-reused 0\nReceiving objects: 100% (${n * 3}/${n * 3}), done.`, 'dim');
    for (const b of keys(R.branches)) { r.importFrom(R, R.branches[b]); r.rrefs[`${rem}/${b}`] = R.branches[b]; }
    for (const t of keys(R.tags)) { r.importFrom(R, R.tags[t].target); r.tags[t] = cp(R.tags[t]); }
    const br = a.val('-b', '--branch') || e.def;
    if (R.branches[br]) { r.branches[br] = R.branches[br]; r.created[br] = ++w.bseq; r.upstream[br] = `${rem}/${br}`; r.HEAD = { b: br }; r.updateTree(R.branches[br], true); r.logRef(R.branches[br], `clone: from ${e.url}`); }
    else if (!keys(R.branches).length) o.say('warning: You appear to have cloned an empty repository.', 'tip');
    if (e.forkOf && w.gh.repos[e.forkOf] && !a.val('-o', '--origin')) { /* plain git clone does not add upstream; gh does */ }
    return r;
  }
}

ML.World = World; ML.Shell = Shell; ML.GIT_CMDS = GIT_CMDS; ML.SHELL_CMDS = SHELL_CMDS;
})(typeof window !== 'undefined' ? window : globalThis);
