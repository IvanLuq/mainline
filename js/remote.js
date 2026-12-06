/* Mainline engine, part 5: remotes (fetch, pull, push) and the simulated GitHub. */
(function (G) {
'use strict';
const ML = G.ML, P = ML.Repo.prototype;
const { own, keys, cp, plural, short, first, fail, parseArgs, mergeTrees, ago } = ML;

P.remoteEntry = function (name) {
  const r = this.remotes[name];
  if (!r) fail(`fatal: '${name}' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.`);
  const e = this.w.gh.byUrl(r.url);
  if (!e) fail(`remote: Repository not found.\nfatal: repository '${r.url}' not found`);
  return e;
};
P.importFrom = function (src, id) { for (const x of src.anc(id)) this.known.add(x); };
P.fetchFrom = function (name, opt = {}) {
  const e = this.remoteEntry(name), R = e.repo, lines = [];
  for (const b of keys(R.branches).sort()) {
    if (opt.only && opt.only !== b) continue;
    const id = R.branches[b], rn = `${name}/${b}`, old = this.rrefs[rn];
    this.importFrom(R, id);
    if (old === id) continue;
    if (!old) lines.push(` * [new branch]      ${b.padEnd(10)} -> ${rn}`);
    else if (this.isAnc(old, id)) lines.push(`   ${short(old)}..${short(id)}  ${b.padEnd(10)} -> ${rn}`);
    else lines.push(` + ${short(old)}...${short(id)} ${b.padEnd(10)} -> ${rn}  (forced update)`);
    this.rrefs[rn] = id;
  }
  for (const t of keys(R.tags).sort()) if (!own(this.tags, t)) { this.importFrom(R, R.tags[t].target); this.tags[t] = cp(R.tags[t]); lines.push(` * [new tag]         ${t.padEnd(10)} -> ${t}`); }
  if (opt.prune || this.cfg('fetch.prune') === 'true') for (const rn of keys(this.rrefs)) if (rn.startsWith(name + '/') && !own(R.branches, rn.slice(name.length + 1))) { delete this.rrefs[rn]; lines.push(` - [deleted]         (none)     -> ${rn}`); }
  if (lines.length) { this.say(`From ${e.url}`, 'dim'); lines.forEach(l => this.say(l, l.includes('[deleted]') ? 'del' : '')); }
  return e;
};
P.git_fetch = function (a) {
  if (!keys(this.remotes).length) fail('fatal: No remote repository specified.  Please, specify either a URL or a\nremote name from which new revisions should be fetched.');
  const names = a.has('--all') ? keys(this.remotes) : [a._[0] || (this.upstream[this.HEAD.b] || '').split('/')[0] || 'origin'];
  for (const n of names) { if (a.has('--all')) this.say(`Fetching ${n}`, 'dim'); this.fetchFrom(n, { prune: a.has('-p', '--prune'), only: a._[1] }); }
};
P.git_pull = function (a) {
  const cur = this.HEAD.b;
  if (!cur) fail('You are not currently on a branch.\nPlease specify which branch you want to merge with.\nSee git-pull(1) for details.\n\n    git pull <remote> <branch>\n');
  if (this.op) fail(this.op.type === 'merge' ? 'error: You have not concluded your merge (MERGE_HEAD exists).\nhint: Please, commit your changes before merging.\nfatal: Exiting because of unfinished merge.' : `error: Cannot pull with rebase: a ${this.op.type} is in progress.`);
  let remote = a._[0], br = a._[1];
  if (!remote) {
    const up = this.upstream[cur];
    if (!up) fail(`There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\nSee git-pull(1) for details.\n\n    git pull <remote> <branch>\n\nIf you wish to set tracking information for this branch you can do so with:\n\n    git branch --set-upstream-to=origin/<branch> ${cur}\n`);
    remote = up.split('/')[0]; br = up.slice(remote.length + 1);
  } else if (!br) {
    const up = this.upstream[cur];
    if (up && up.startsWith(remote + '/')) br = up.slice(remote.length + 1);
    else fail(`You asked to pull from the remote '${remote}', but did not specify\na branch. Because this is not the default configured remote\nfor your current branch, you must specify a branch on the command line.`);
  }
  const e = this.fetchFrom(remote, {});
  const ref = `${remote}/${br}`, theirs = this.rrefs[ref];
  if (!theirs) fail(`fatal: couldn't find remote ref ${br}`);
  const ours = this.head();
  const rebase = a.has('--rebase', '-r') || (this.cfg('pull.rebase') === 'true' && !a.has('--no-rebase'));
  const ffonly = a.has('--ff-only') || (this.cfg('pull.ff') === 'only' && !a.has('--rebase', '--no-rebase', '--no-ff'));
  if (ours && this.isAnc(theirs, ours)) { this.say(rebase ? `Current branch ${cur} is up to date.` : 'Already up to date.'); return; }
  if (!ours || this.isAnc(ours, theirs)) return this.doMerge(ref, theirs, { reflog: 'pull' });
  if (rebase) {
    this.requireClean('pull with rebase');
    const todo = this.toReplay(theirs, ours);
    return this.startRebase(todo.map(id => ({ action: 'pick', id })), theirs, ref, false);
  }
  if (ffonly) fail("hint: Diverging branches can't be fast-forwarded, you need to either:\nhint:\nhint: \tgit merge --no-ff\nhint:\nhint: or:\nhint:\nhint: \tgit rebase\nhint:\nhint: Disable this message with \"git config advice.diverging false\"\nfatal: Not possible to fast-forward, aborting.");
  const explicit = a.has('--no-rebase', '--ff', '--no-ff') || this.cfg('pull.rebase') !== undefined || this.cfg('pull.ff') !== undefined;
  if (!explicit) fail('hint: You have divergent branches and need to specify how to reconcile them.\nhint: You can do so by running one of the following commands sometime before\nhint: your next pull:\nhint:\nhint:   git config pull.rebase false  # merge\nhint:   git config pull.rebase true   # rebase\nhint:   git config pull.ff only       # fast-forward only\nhint:\nhint: You can replace "git config" with "git config --global" to set a default\nhint: preference for all repositories. You can also pass --rebase, --no-rebase,\nhint: or --ff-only on the command line to override the configured default per\nhint: invocation.\nfatal: Need to specify how to reconcile divergent branches.');
  return this.doMerge(ref, theirs, { msg: `Merge branch '${br}' of ${e.url.replace(/\.git$/, '')}`, reflog: 'pull' });
};
P.git_push = function (a) {
  const cur = this.HEAD.b, force = a.has('-f', '--force'), lease = a.has('--force-with-lease'), setUp = a.has('-u', '--set-upstream'), del = a.has('-d', '--delete');
  let remote = a._[0], specs = a._.slice(1);
  if (!remote) {
    if (!keys(this.remotes).length) fail('fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>\n\nand then push using the remote name\n\n    git push <name>\n');
    if (!cur) fail('fatal: You are not currently on a branch.\nTo push the history leading to the current (detached HEAD)\nstate now, use\n\n    git push origin HEAD:<name-of-remote-branch>\n');
    const up = this.upstream[cur];
    if (!up && !(this.cfg('push.autosetupremote') === 'true')) fail(`fatal: The current branch ${cur} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${cur}\n\nTo have this happen automatically for branches without a tracking\nupstream, see 'push.autoSetupRemote' in 'git help config'.\n`);
    remote = up ? up.split('/')[0] : 'origin';
    specs = [up ? `${cur}:${up.slice(remote.length + 1)}` : cur];
  }
  const e = this.remoteEntry(remote), R = e.repo, url = e.url;
  if (!specs.length && !a.has('--tags', '--all')) {
    if (!cur) fail('fatal: You are not currently on a branch.');
    const up = this.upstream[cur];
    specs = [up && up.startsWith(remote + '/') ? `${cur}:${up.slice(remote.length + 1)}` : cur];
    if (!up && this.cfg('push.autosetupremote') === 'true') this._autoUp = true;
  }
  if (a.has('--all')) specs = keys(this.branches);
  if (!e.canPush) fail(`remote: Permission to ${e.key}.git denied to ${this.w.gh.user}.\nfatal: unable to access '${url}/': The requested URL returned error: 403`);
  const out = [], remoteMsgs = [], after = []; let rejected = null, changed = false;
  for (let spec of specs) {
    let f1 = force; if (spec.startsWith('+')) { f1 = true; spec = spec.slice(1); }
    let [src, dst] = spec.includes(':') ? spec.split(':') : [spec, spec];
    if (del) { dst = src; src = ''; }
    dst = dst.replace(/^refs\/heads\//, '');
    if (!src) {
      if (dst === e.def && own(R.branches, dst)) { out.push(['err', ` ! [remote rejected] ${dst} (refusing to delete the current branch: refs/heads/${dst})`]); rejected = rejected || 'default'; continue; }
      if (!own(R.branches, dst)) { out.push(['err', `error: unable to delete '${dst}': remote ref does not exist`]); rejected = rejected || 'gone'; continue; }
      if (e.protect[dst]) { remoteMsgs.push(`remote: error: GH006: Protected branch update failed for refs/heads/${dst}.\nremote: error: Cannot delete this protected branch`); out.push(['err', ` ! [remote rejected] ${dst} (protected branch hook declined)`]); rejected = 'protect'; continue; }
      delete R.branches[dst]; delete this.rrefs[`${remote}/${dst}`]; out.push(['', ` - [deleted]         ${dst}`]); changed = true;
      this.w.gh.onBranchDeleted(e, dst); continue;
    }
    const shown = src;
    if (src === 'HEAD') {
      if (dst === 'HEAD') {
        if (!cur) fail(`error: The destination you provided is not a full refname (i.e.,\nstarting with "refs/"). You are not on a branch, so HEAD names no branch on the remote.\nhint: Name one: git push ${remote} HEAD:<branch>\nerror: failed to push some refs to '${url}'`);
        dst = cur;
      }
      if (cur) src = cur; /* git push -u origin HEAD sets the current branch's upstream */
    }
    if (own(this.tags, src) && !own(this.branches, src)) { if (!own(R.tags, src)) { R.importFrom(this, this.tags[src].target); R.tags[src] = cp(this.tags[src]); out.push(['', ` * [new tag]         ${src} -> ${src}`]); changed = true; } continue; }
    const id = this.resolve(src);
    if (!own(this.branches, src) && src !== 'HEAD' && !spec.includes(':')) fail(`error: src refspec ${src} does not match any\nerror: failed to push some refs to '${url}'`);
    const old = R.branches[dst], prot = e.protect[dst];
    if (old === id) { if (setUp && own(this.branches, src)) { this.upstream[src] = `${remote}/${dst}`; after.push(`branch '${src}' set up to track '${remote}/${dst}'.`); } this.rrefs[`${remote}/${dst}`] = id; continue; }
    if (prot && prot.pr) {
      remoteMsgs.push(`remote: error: GH006: Protected branch update failed for refs/heads/${dst}.\nremote: \nremote: - Changes must be made through a pull request.`);
      out.push(['err', ` ! [remote rejected] ${shown} -> ${dst} (protected branch hook declined)`]); rejected = 'protect'; continue;
    }
    let line;
    if (old && !R.isAnc(old, id)) {
      if (lease) { const known = this.rrefs[`${remote}/${dst}`]; if (known !== old) { out.push(['err', ` ! [rejected]        ${shown} -> ${dst} (stale info)`]); rejected = 'stale'; continue; } }
      else if (!f1) { const fetchFirst = !this.known.has(old); out.push(['err', ` ! [rejected]        ${shown} -> ${dst} (${fetchFirst ? 'fetch first' : 'non-fast-forward'})`]); rejected = fetchFirst ? 'fetch' : 'nff'; continue; }
      line = ` + ${short(old)}...${short(id)} ${shown} -> ${dst} (forced update)`;
    } else line = old ? `   ${short(old)}..${short(id)}  ${shown} -> ${dst}` : ` * [new branch]      ${shown} -> ${dst}`;
    R.importFrom(this, id); R.branches[dst] = id; if (!own(R.created, dst)) R.created[dst] = ++this.w.bseq;
    out.push(['', line]); changed = true;
    if (!old && dst !== e.def) remoteMsgs.push(`remote: \nremote: Create a pull request for '${dst}' on GitHub by visiting:\nremote:      https://github.com/${e.key}/pull/new/${dst}\nremote: `);
    this.rrefs[`${remote}/${dst}`] = id;
    if ((setUp || this._autoUp) && own(this.branches, src)) { this.upstream[src] = `${remote}/${dst}`; after.push(`branch '${src}' set up to track '${remote}/${dst}'.`); }
    this.w.gh.onPush(e, dst, id, old, this);
  }
  this._autoUp = false;
  if (a.has('--tags')) for (const t of keys(this.tags)) if (!own(R.tags, t)) { R.importFrom(this, this.tags[t].target); R.tags[t] = cp(this.tags[t]); out.push(['', ` * [new tag]         ${t} -> ${t}`]); changed = true; this.w.gh.onTag(e, t); }
  if (!out.length) { this.say('Everything up-to-date'); after.forEach(x => this.say(x)); return; }
  remoteMsgs.forEach(m => this.say(m, 'dim'));
  this.say(`To ${url}`, 'dim'); out.forEach(([c, t]) => this.say(t, c));
  after.forEach(x => this.say(x));
  if (rejected) {
    this.say(`error: failed to push some refs to '${url}'`, 'err');
    const H = { fetch: "hint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: 'git pull' before pushing again.\nhint: See the 'Note about fast-forwards' in 'git push --help' for details.",
      nff: "hint: Updates were rejected because the tip of your current branch is behind\nhint: its remote counterpart. If you want to integrate the remote changes,\nhint: use 'git pull' before pushing again.\nhint: See the 'Note about fast-forwards' in 'git push --help' for details.",
      stale: "hint: The remote branch changed since you last fetched it, so --force-with-lease\nhint: refused to overwrite work you have not seen. Fetch, look, then decide." }[rejected];
    if (H) this.say(H, 'hint');
    this.o.ok = false;
  }
};
P.git_remote = function (a) {
  const sub = a._[0];
  if (!sub || sub === '-v' || a.has('-v', '--verbose') && !['add', 'remove', 'rm', 'rename', 'set-url', 'get-url', 'show'].includes(sub)) {
    for (const n of keys(this.remotes)) { if (a.has('-v', '--verbose')) { this.say(`${n}\t${this.remotes[n].url} (fetch)`); this.say(`${n}\t${this.remotes[n].url} (push)`); } else this.say(n); }
    return;
  }
  const [, x, y] = a._;
  if (sub === 'add') { if (!x || !y) fail('usage: git remote add [<options>] <name> <url>'); if (own(this.remotes, x)) fail(`error: remote ${x} already exists.`); this.remotes[x] = { url: y }; if (a.has('-f')) this.fetchFrom(x); return; }
  if (sub === 'remove' || sub === 'rm') { if (!own(this.remotes, x)) fail(`error: No such remote: '${x}'`); delete this.remotes[x]; for (const r of keys(this.rrefs)) if (r.startsWith(x + '/')) delete this.rrefs[r]; for (const b of keys(this.upstream)) if (this.upstream[b].startsWith(x + '/')) delete this.upstream[b]; return; }
  if (sub === 'rename') {
    if (!own(this.remotes, x)) fail(`error: No such remote: '${x}'`); if (own(this.remotes, y)) fail(`error: remote ${y} already exists.`);
    this.remotes[y] = this.remotes[x]; delete this.remotes[x];
    for (const r of keys(this.rrefs)) if (r.startsWith(x + '/')) { this.rrefs[y + r.slice(x.length)] = this.rrefs[r]; delete this.rrefs[r]; }
    for (const b of keys(this.upstream)) if (this.upstream[b].startsWith(x + '/')) this.upstream[b] = y + this.upstream[b].slice(x.length);
    return;
  }
  if (sub === 'set-url') { if (!own(this.remotes, x)) fail(`error: No such remote '${x}'`); this.remotes[x].url = y; return; }
  if (sub === 'get-url') { if (!own(this.remotes, x)) fail(`error: No such remote '${x}'`); this.say(this.remotes[x].url); return; }
  if (sub === 'show') {
    const e = this.remoteEntry(x || 'origin');
    this.say(`* remote ${x || 'origin'}\n  Fetch URL: ${e.url}\n  Push  URL: ${e.url}\n  HEAD branch: ${e.def}\n  Remote branches:`);
    keys(e.repo.branches).forEach(b => this.say(`    ${b.padEnd(12)} ${own(this.rrefs, (x || 'origin') + '/' + b) ? 'tracked' : 'new (next fetch will store in remotes/' + (x || 'origin') + ')'}`));
    return;
  }
  fail(`error: unknown subcommand: \`${sub}'`);
};

/* ================= simulated GitHub ================= */
class GitHub {
  constructor(w) { this.w = w; this.repos = Object.create(null); this.user = 'you'; this.runSeq = 100; }
  url(key) { return `https://github.com/${key}.git`; }
  keyOf(u) { const m = /github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(u || ''); return m ? `${m[1]}/${m[2]}` : null; }
  byUrl(u) { const k = this.keyOf(u); return k ? this.repos[k] || null : null; }
  /* create a hosted repository; build(r) fills a scratch repo whose refs are copied */
  create(key, opt = {}, build) {
    const [owner, name] = key.split('/');
    const r = new ML.Repo(this.w, 'gh:' + key); r.init(opt.def || 'main'); r.bare = true;
    if (build) { const tmp = new ML.Repo(this.w, 'tmp:' + key); tmp.init(opt.def || 'main'); tmp.config['user.name'] = (opt.author || ML.AUTHORS.maya).name; tmp.config['user.email'] = (opt.author || ML.AUTHORS.maya).email; build(tmp); this.absorb(r, tmp); }
    const e = { key, owner, name, repo: r, url: this.url(key), def: opt.def || 'main', private: !!opt.private, desc: opt.desc || '', issues: [], prs: [], releases: [], runs: [],
      protect: opt.protect || {}, forkOf: opt.forkOf || null, num: 1, ci: opt.ci || null, canPush: opt.canPush !== false, created: this.w.seq };
    this.repos[key] = e; return e;
  }
  absorb(r, tmp) { for (const b of keys(tmp.branches)) { r.importFrom(tmp, tmp.branches[b]); r.branches[b] = tmp.branches[b]; r.created[b] = ++this.w.bseq; } for (const t of keys(tmp.tags)) { r.importFrom(tmp, tmp.tags[t].target); r.tags[t] = cp(tmp.tags[t]); } }
  /* a teammate pushes straight to a hosted branch */
  teammate(key, branch, msg, files, who = 'sam') {
    const e = this.repos[key], R = e.repo, tip = R.branches[branch], tree = cp(R.tree(tip));
    for (const [p, c] of Object.entries(files)) { if (c === null) delete tree[p]; else tree[p] = ML.nl(c); }
    const c = R.mkCommit(tip ? [tip] : [], tree, msg, ML.AUTHORS[who]);
    R.branches[branch] = c.id; if (!own(R.created, branch)) R.created[branch] = ++this.w.bseq;
    this.w.toast(`${ML.AUTHORS[who].name} pushed “${first(msg)}” to ${branch} on ${key}`, 'remote');
    this.onPush(e, branch, c.id, tip, null, true);
    return c.id;
  }
  issue(key, title, body = '', who = 'maya') { const e = this.repos[key]; const i = { n: e.num++, title, body, state: 'open', by: ML.AUTHORS[who] ? ML.AUTHORS[who].login : who, time: this.w.clock, labels: [] }; e.issues.push(i); return i; }
  prFor(e, branch, headKey) { return e.prs.find(p => p.state === 'open' && p.head === branch && p.headKey === (headKey || e.key)); }
  onPush(e, branch, id, old, fromRepo, quiet) {
    if (e.ci && branch === e.def) this.startRun(e, 'push', branch, id, null);
    for (const ent of Object.values(this.repos)) for (const pr of ent.prs) if (pr.state === 'open' && pr.headKey === e.key && pr.head === branch) {
      if (ent.ci) this.startRun(ent, 'pull_request', branch, id, pr.n);
      pr.updated = this.w.seq;
      if (!quiet) this.w.hook('prUpdated', { entry: ent, pr });
    }
    this.w.hook('pushed', { entry: e, branch, id, old });
  }
  onBranchDeleted() {}
  onTag() {}
  startRun(e, event, branch, sha, pr) {
    const run = { id: ++this.runSeq, workflow: e.ci.name || 'CI', event, branch, sha, pr, status: 'in_progress', conclusion: null, due: (this.at != null ? this.at : this.w.now()) + (this.w.instant ? 0 : (e.ci.ms || 3200)), title: first(e.repo.obj(sha).msg), log: [] };
    e.runs.unshift(run);
    this.w.toast(`${run.workflow} started on ${branch}${pr ? ' (PR #' + pr + ')' : ''}`, 'ci');
    if (this.w.instant) this.finishRun(e, run);
    return run;
  }
  finishRun(e, run) {
    const r = e.ci.test(e.repo.tree(run.sha), run);
    run.status = 'completed'; run.conclusion = r.ok ? 'success' : 'failure'; run.log = r.log || [r.msg || ''];
    this.w.toast(`${run.workflow} ${r.ok ? 'passed' : 'failed'} on ${run.branch}${run.pr ? ' (PR #' + run.pr + ')' : ''}`, r.ok ? 'pass' : 'fail');
    this.w.hook('ciDone', { entry: e, run });
  }
  tick(now) {
    /* again while something happened: a run an auto-merge starts may already be due */
    for (let more = true, k = 0; more && k < 5; k++) { more = false; for (const e of Object.values(this.repos)) more = this.tickRepo(e, now) || more; }
  }
  tickRepo(e, now) {
    let did = false;
    {
      for (const run of e.runs) if (run.status !== 'completed' && run.due <= now) { this.finishRun(e, run); did = true; }
      for (const pr of e.prs) if (pr.state === 'open' && pr.auto && !this.blockers(e, pr).length && this.checks(e, pr) !== 'pending') {
        /* the merge happens when its checks finished (and not before --auto was asked), however late the clock is read: a
           replay that jumps ahead gets the same times as live play */
        const run = e.runs.find(r => r.pr === pr.n && r.sha === this.headTip(pr) && r.status === 'completed');
        this.at = run && isFinite(run.due) ? Math.min(now, Math.max(run.due, pr.autoAt || 0)) : null;
        try { this.merge(e, pr, pr.auto, {}); did = true; } catch (err) { pr.auto = null; this.w.toast(`Auto-merge of #${pr.n} failed`, 'fail'); } finally { this.at = null; } }
    }
    return did;
  }
  headTip(pr) { const h = this.repos[pr.headKey]; return h && h.repo.branches[pr.head]; }
  checks(e, pr) {
    if (!e.ci) return 'none';
    const tip = this.headTip(pr), run = e.runs.find(r => r.pr === pr.n && r.sha === tip);
    if (!run) return 'pending';
    return run.status !== 'completed' ? 'pending' : run.conclusion === 'success' ? 'pass' : 'fail';
  }
  reviewState(pr) { const last = {}; for (const r of pr.reviews) if (r.state !== 'commented') last[r.by] = r.state; const v = Object.values(last); return { approvals: v.filter(x => x === 'approved').length, changes: v.filter(x => x === 'changes').length }; }
  mergeable(e, pr) {
    const R = e.repo, H = this.repos[pr.headKey].repo, tip = this.headTip(pr), base = R.branches[pr.base];
    if (!tip) return { ok: false, why: 'head branch was deleted' };
    R.importFrom(H, tip);
    const mb = R.mergeBase(base, tip), m = mergeTrees(R.tree(mb), R.tree(base), R.tree(tip), pr.base, pr.head);
    return { ok: !m.conflicts.length, m, mb, tip, base, files: m.conflicts.map(c => c.p) };
  }
  blockers(e, pr) {
    const p = e.protect[pr.base] || {}, out = [];
    if (p.checks && this.checks(e, pr) !== 'pass') out.push(this.checks(e, pr) === 'fail' ? 'required status check “CI / test” is failing' : 'required status check “CI / test” has not passed yet');
    const rv = this.reviewState(pr);
    if (p.approvals && rv.approvals < p.approvals) out.push(`at least ${plural(p.approvals, 'approving review')} is required`);
    if (rv.changes) out.push('a reviewer requested changes');
    return out;
  }
  merge(e, pr, method, opt) {
    const mm = this.mergeable(e, pr);
    if (!mm.ok) fail(`X Pull request ${e.key}#${pr.n} is not mergeable: the merge commit cannot be cleanly created.\nTo have the pull request merged after all the requirements have been met, add the \`--auto\` flag.\nRun the following to resolve the merge conflicts locally:\n  gh pr checkout ${pr.n} && git fetch origin ${pr.base} && git merge origin/${pr.base}`);
    const R = e.repo, me = this.w.me(), H = this.repos[pr.headKey];
    let tip = R.branches[pr.base];
    if (method === 'merge') { const c = R.mkCommit([mm.base, mm.tip], mm.m.tree, `Merge pull request #${pr.n} from ${H.owner}/${pr.head}\n\n${pr.title}`, me); tip = c.id; }
    else if (method === 'squash') { const list = R.between(mm.base, mm.tip); const c = R.mkCommit([mm.base], mm.m.tree, `${pr.title} (#${pr.n})` + (list.length > 1 ? '\n\n' + list.map(x => '* ' + first(R.obj(x).msg)).join('\n') : ''), me); tip = c.id; }
    else {
      for (const x of R.toReplay(mm.base, mm.tip)) {
        const c = R.obj(x), m = mergeTrees(R.tree(c.parents[0]), R.tree(tip), c.tree, 'base', 'pick');
        if (m.conflicts.length) fail(`X Pull request ${e.key}#${pr.n} is not mergeable: this branch can't be rebased.`);
        tip = R.mkCommit([tip], m.tree, c.msg, { name: c.author, email: c.email }).id;
      }
    }
    R.branches[pr.base] = tip; pr.state = 'merged'; pr.method = method; pr.mergedAs = tip; pr.mergedAt = this.w.clock; pr.auto = null;
    const text = [pr.title, pr.body, ...R.between(mm.base, mm.tip).map(x => R.obj(x).msg)].join('\n');
    const closed = [];
    for (const m of text.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)/gi)) { const i = e.issues.find(x => x.n === +m[1] && x.state === 'open'); if (i) { i.state = 'closed'; i.closedBy = pr.n; closed.push(i.n); } }
    if (opt.del && pr.headKey === e.key && pr.head !== e.def) delete R.branches[pr.head];
    if (e.ci) this.startRun(e, 'push', pr.base, tip, null);
    this.w.toast(`PR #${pr.n} merged into ${pr.base} (${method})${closed.length ? ', closed issue #' + closed.join(', #') : ''}`, 'pass');
    this.w.hook('prMerged', { entry: e, pr });
    return closed;
  }
  review(e, pr, who, state, body) { pr.reviews.push({ by: ML.AUTHORS[who] ? ML.AUTHORS[who].login : who, state, body, time: this.w.clock }); this.w.toast(`${ML.AUTHORS[who] ? ML.AUTHORS[who].name : who} ${state === 'approved' ? 'approved' : state === 'changes' ? 'requested changes on' : 'commented on'} PR #${pr.n}${body ? ': “' + body + '”' : ''}`, state === 'approved' ? 'pass' : state === 'changes' ? 'fail' : 'info'); }
  fork(src) {
    const key = `${this.user}/${src.name}`;
    if (this.repos[key]) return this.repos[key];
    const e = this.create(key, { def: src.def, forkOf: src.key, ci: src.ci });
    e.repo.importFrom(src.repo, src.repo.branches[src.def]);
    for (const b of keys(src.repo.branches)) { e.repo.importFrom(src.repo, src.repo.branches[b]); e.repo.branches[b] = src.repo.branches[b]; e.repo.created[b] = src.repo.created[b]; }
    for (const t of keys(src.repo.tags)) e.repo.tags[t] = cp(src.repo.tags[t]);
    return e;
  }
}
ML.GitHub = GitHub;
})(typeof window !== 'undefined' ? window : globalThis);
