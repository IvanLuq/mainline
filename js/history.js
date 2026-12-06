/* Mainline engine, part 3: merge, rebase, cherry-pick, revert, reset, stash, tags. */
(function (G) {
'use strict';
const ML = G.ML, P = ML.Repo.prototype;
const { own, keys, uni, cp, teq, plural, short, first, mergeTrees, fail, fdate, parseArgs } = ML;

P.mergeMsg = function (name) {
  const cur = this.HEAD.b;
  const what = own(this.rrefs, name) ? `remote-tracking branch '${name}'` : own(this.branches, name) ? `branch '${name}'` : own(this.tags, name) ? `tag '${name}'` : `commit '${short(this.resolve(name))}'`;
  return `Merge ${what}` + (cur && cur !== 'main' && cur !== 'master' ? ` into ${cur}` : '');
};
P.doMerge = function (name, theirs, opt = {}) {
  const ours = this.head();
  if (!ours) { this.updateTree(theirs, false, 'merge'); this.setHead(theirs, `merge ${name}: Fast-forward`); this.say(`Updating to ${short(theirs)}\nFast-forward`); return; }
  if (this.isAnc(theirs, ours)) { this.say('Already up to date.'); return; }
  const ff = this.isAnc(ours, theirs);
  if (ff && !opt.noff && !opt.squash) {
    const before = this.headTree();
    this.updateTree(theirs, false, 'merge');
    this.setHead(theirs, `${opt.reflog || 'merge ' + name}: Fast-forward`);
    this.say(`Updating ${short(ours)}..${short(theirs)}`); this.say('Fast-forward'); this.stat(before, this.tree(theirs), 'stat');
    return;
  }
  if (opt.ffonly) fail("hint: Diverging branches can't be fast-forwarded, you need to either:\nhint:\nhint: \tgit merge --no-ff\nhint:\nhint: or:\nhint:\nhint: \tgit rebase\nhint:\nhint: Disable this message with \"git config advice.diverging false\"\nfatal: Not possible to fast-forward, aborting.");
  const base = this.mergeBase(ours, theirs);
  if (!base && !opt.unrelated) fail('fatal: refusing to merge unrelated histories');
  const m = mergeTrees(this.tree(base), this.headTree(), this.tree(theirs), 'HEAD', name);
  this.guardMerge(m, 'merge');
  const before = this.headTree();
  this.applyResult(m);
  this.sayConflicts(m);
  const msg = opt.msg || this.mergeMsg(name);
  if (opt.squash) {
    this.op = { type: 'squash', msg: `Squashed commit of the following:\n\n` + this.between(ours, theirs).reverse().map(x => `commit ${x}\nAuthor: ${this.obj(x).author}\n\n    ${first(this.obj(x).msg)}`).join('\n\n') };
    if (m.conflicts.length) { this.say('Squash commit -- not updating HEAD\nAutomatic merge failed; fix conflicts and then commit the result.', 'err'); this.o.ok = false; return; }
    this.say('Squash commit -- not updating HEAD\nAutomatic merge went well; stopped before committing as requested');
    return;
  }
  if (m.conflicts.length) { this.op = { type: 'merge', theirs, msg, name }; this.say('Automatic merge failed; fix conflicts and then commit the result.', 'err'); this.o.ok = false; return; }
  if (opt.nocommit) { this.op = { type: 'merge', theirs, msg, name }; this.say('Automatic merge went well; stopped before committing as requested'); return; }
  const c = this.mkCommit([ours, theirs], this.index, msg);
  this.setHead(c.id, `${opt.reflog || 'merge ' + name}: Merge made by the 'ort' strategy.`);
  this.say("Merge made by the 'ort' strategy.");
  this.stat(before, this.index, 'stat');
};
P.git_merge = function (a) {
  if (a.has('--quit')) { if (this.op && ['merge', 'squash'].includes(this.op.type)) this.op = null; return; } /* forget the merge, keep the files */
  if (a.has('--abort')) {
    if (!this.op || !['merge', 'squash'].includes(this.op.type)) fail('fatal: There is no merge to abort (MERGE_HEAD missing).');
    this.updateTree(this.head(), true); this.op = null; return;
  }
  if (a.has('--continue')) { if (!this.op || this.op.type !== 'merge') fail('fatal: There is no merge in progress (MERGE_HEAD missing).'); return this.git_commit(parseArgs(['--no-edit'])); }
  if (this.op) fail(this.op.type === 'merge' ? 'fatal: You have not concluded your merge (MERGE_HEAD exists).\nPlease, commit your changes before you merge.' : `fatal: a ${this.op.type} is in progress. Finish it (--continue) or --abort it first.`);
  if (keys(this.conflicts).length) fail('error: Merging is not possible because you have unmerged files.');
  let name = a._[0];
  if (!name) { const up = this.upstream[this.HEAD.b]; if (!up) fail('fatal: No remote for the current branch.'); name = up; }
  const theirs = this.resolve(name);
  return this.doMerge(name, theirs, { noff: a.has('--no-ff'), ffonly: a.has('--ff-only'), squash: a.has('--squash'), msg: a.vals('-m').join('\n\n') || null, nocommit: a.has('--no-commit'), unrelated: a.has('--allow-unrelated-histories') });
};

/* ---- rebase ---- */
P.requireClean = function (what) {
  const s = this.statusData();
  if (s.unmerged.length) fail(`error: cannot ${what}: You have unmerged files.`);
  if (s.unstaged.length) fail(`error: cannot ${what}: You have unstaged changes.\nerror: Please commit or stash them.`);
  if (s.staged.length) fail(`error: cannot ${what}: Your index contains uncommitted changes.\nerror: Please commit or stash them.`);
};
P.toReplay = function (upId, head) { return this.between(upId, head).filter(x => this.obj(x).parents.length < 2); };
P.git_rebase = function (a) {
  const op = this.op;
  if (a.has('--quit')) { if (!op || op.type !== 'rebase') fail('fatal: No rebase in progress?'); this.op = null; return; } /* forget the rebase, HEAD stays where it is */
  if (a.has('--abort')) {
    if (!op || op.type !== 'rebase') fail('fatal: No rebase in progress?');
    this.updateTree(op.orig, true);
    if (op.branch) { this.branches[op.branch] = op.orig; this.HEAD = { b: op.branch }; } else this.HEAD = { d: op.orig };
    this.logRef(op.orig, `rebase (abort): returning to ${op.branch ? 'refs/heads/' + op.branch : short(op.orig)}`); this.op = null; return;
  }
  if (a.has('--continue')) {
    if (!op || op.type !== 'rebase') fail('fatal: No rebase in progress?');
    if (keys(this.conflicts).length) fail(`${keys(this.conflicts)[0]}: needs merge\nYou must edit all merge conflicts and then\nmark them as resolved using git add`);
    if (op.cur) { this.rebaseCommit(op.cur, this.obj(op.cur.id), true); op.cur = null; }
    else if (op.stopped && !teq(this.index, this.headTree())) { const H = this.obj(this.head()); const n = this.mkCommit(H.parents, this.index, H.msg, { name: H.author, email: H.email }); this.HEAD = { d: n.id }; this.logRef(n.id, 'rebase (continue): ' + first(H.msg)); }
    op.stopped = null; return this.rebaseRun();
  }
  if (a.has('--skip')) {
    if (!op || op.type !== 'rebase') fail('fatal: No rebase in progress?');
    this.updateTree(this.head(), true); op.cur = null; op.stopped = null; return this.rebaseRun();
  }
  if (op) fail(op.type === 'rebase' ? 'fatal: It seems that there is already a rebase-merge directory, and\nI wonder if you are in the middle of another rebase.  If that is the\ncase, please try\n\tgit rebase (--continue | --abort | --skip)' : `fatal: a ${op.type} is in progress; finish or abort it first.`);
  if (!this.head()) fail('fatal: invalid upstream: no commits yet');
  this.requireClean('rebase');
  if (a.has('--root')) fail('(Mainline: git rebase --root is not part of this simulation. To rewrite every commit after the first, use git rebase -i with the first commit\'s hash.)');
  let up = a._[0];
  if (!up) { up = this.HEAD.b && this.upstream[this.HEAD.b]; if (!up) fail('There is no tracking information for the current branch.\nPlease specify which branch you want to rebase against.\nSee git-rebase(1) for details.\n\n    git rebase \'<branch>\'\n\nIf you wish to set tracking information for this branch you can do so with:\n\n    git branch --set-upstream-to=origin/<branch> ' + this.HEAD.b); }
  if (a._[1]) { if (!own(this.branches, a._[1])) fail(`fatal: no such branch/commit '${a._[1]}'`); if (this.HEAD.b !== a._[1]) this.toBranch(a._[1]); }
  const upId = this.resolve(up), ontoRev = a.val('--onto'), onto = ontoRev ? this.resolve(ontoRev) : upId, head = this.head();
  const todo = this.toReplay(upId, head);
  if (a.has('-i', '--interactive')) {
    if (!todo.length) { this.say(`Successfully rebased and updated ${this.HEAD.b ? 'refs/heads/' + this.HEAD.b : 'detached HEAD'}.`); return; }
    this.o.ui = { rebase: { onto, label: ontoRev || up, items: todo.map(id => ({ id, msg: first(this.obj(id).msg) })) } };
    this.say(`hint: Waiting for your editor to close the file... (${plural(todo.length, 'commit')} to plan)`, 'dim');
    return;
  }
  if (!ontoRev && this.isAnc(upId, head)) { this.say(`Current branch ${this.HEAD.b || 'HEAD'} is up to date.`); return; }
  if (!todo.length && this.isAnc(head, onto)) {
    this.updateTree(onto); this.setHead(onto, `rebase (finish): ${this.HEAD.b ? 'refs/heads/' + this.HEAD.b : 'HEAD'} onto ${onto}`);
    this.say(`Successfully rebased and updated ${this.HEAD.b ? 'refs/heads/' + this.HEAD.b : 'detached HEAD'}.`); return;
  }
  this.startRebase(todo.map(id => ({ action: 'pick', id })), onto, ontoRev || up, false);
};
P.startRebase = function (plan, onto, label, interactive) {
  if (plan.length && (plan.find(s => s.action !== 'drop') || {}).action in { squash: 1, fixup: 1 }) fail("error: cannot 'squash' without a previous commit\nYou can fix this with 'git rebase --edit-todo' and then run 'git rebase --continue'.\nOr you can abort the rebase with 'git rebase --abort'.");
  this.op = { type: 'rebase', branch: this.HEAD.b || null, orig: this.head(), onto, todo: plan.slice(), done: 0, total: plan.length, label, cur: null, interactive };
  this.updateTree(onto); this.HEAD = { d: onto }; this.logRef(onto, `rebase (start): checkout ${label}`);
  this.rebaseRun();
};
P.rebaseRun = function () {
  const op = this.op;
  while (op.todo.length) {
    const step = op.todo.shift(); op.done++;
    if (step.action === 'drop') continue;
    const c = this.obj(step.id);
    const m = mergeTrees(this.tree(c.parents[0]), this.headTree(), c.tree, 'HEAD', `${short(c.id)} (${first(c.msg)})`);
    this.applyResult(m);
    if (m.conflicts.length) {
      op.cur = step; this.sayConflicts(m);
      this.say(`error: could not apply ${short(c.id)}... ${first(c.msg)}\nhint: Resolve all conflicts manually, mark them as resolved with\nhint: "git add/rm <conflicted_files>", then run "git rebase --continue".\nhint: You can instead skip this commit: run "git rebase --skip".\nhint: To abort and get back to the state before "git rebase", run "git rebase --abort".\nCould not apply ${short(c.id)}... ${first(c.msg)}`, 'err');
      this.o.ok = false; return;
    }
    this.rebaseCommit(step, c);
    if (step.action === 'edit') {
      op.stopped = 'edit';
      this.say(`Stopped at ${short(this.head())}...  ${first(c.msg)}\nYou can amend the commit now, with\n\n  git commit --amend \n\nOnce you are satisfied with your changes, run\n\n  git rebase --continue`);
      return;
    }
  }
  const fin = this.head();
  if (op.branch) { this.branches[op.branch] = fin; this.HEAD = { b: op.branch }; }
  this.logRef(fin, `rebase (finish): returning to ${op.branch ? 'refs/heads/' + op.branch : 'HEAD'}`);
  this.op = null;
  this.say(`Successfully rebased and updated ${op.branch ? 'refs/heads/' + op.branch : 'detached HEAD'}.`, 'ok');
};
P.rebaseCommit = function (step, c, fromContinue) {
  const head = this.head(), H = this.obj(head);
  if (step.action === 'squash' || step.action === 'fixup') {
    const msg = step.action === 'fixup' ? H.msg : (step.msg || H.msg + '\n\n' + c.msg);
    const n = this.mkCommit(H.parents, this.index, msg, { name: H.author, email: H.email });
    this.HEAD = { d: n.id }; this.logRef(n.id, `rebase (${step.action}): ${first(msg)}`); return;
  }
  /* a commit that becomes empty is dropped; one that started empty (git commit --allow-empty) is kept, as in real Git */
  if (teq(this.index, this.headTree()) && !(c.parents.length && teq(this.tree(c.parents[0]), c.tree))) {
    if (fromContinue) fail("No changes - did you forget to use 'git add'?\nIf there is nothing left to stage, chances are that something else\nalready introduced the same changes; you might want to skip this patch.");
    this.say(`dropping ${short(c.id)} ${first(c.msg)} -- patch contents already upstream`, 'dim'); return;
  }
  const n = this.mkCommit([head], this.index, step.msg || c.msg, { name: c.author, email: c.email });
  this.HEAD = { d: n.id }; this.logRef(n.id, `rebase (${step.action === 'reword' ? 'reword' : 'pick'}): ${first(n.msg)}`);
};
P.rebasePlan = function (onto, label, plan) { this.requireClean('rebase'); this.startRebase(plan, onto, label, true); };

/* ---- cherry-pick & revert ---- */
P.seqCmd = function (a, type) {
  const name = type === 'cherry' ? 'cherry-pick' : 'revert', op = this.op;
  if (a.has('--abort')) { if (!op || op.type !== type) fail(`error: no ${name} in progress`); this.updateTree(op.orig, true); this.setHead(op.orig, `${name}: abort`); this.op = null; return; }
  if (a.has('--quit')) { this.op = null; return; }
  if (a.has('--skip')) { if (!op || op.type !== type) fail(`error: no ${name} in progress`); this.updateTree(this.head(), true); op.cur = null; return this.seqRun(); }
  if (a.has('--continue')) {
    if (!op || op.type !== type) fail(`error: no ${name} in progress`);
    if (keys(this.conflicts).length) fail(`error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add/rm <file>'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.`);
    if (op.cur) { this.seqCommit(op.cur); op.cur = null; }
    return this.seqRun();
  }
  if (op) fail(`error: ${op.type === type ? name + ' is already in progress' : 'another operation (' + op.type + ') is in progress'}\nhint: try "git ${name} (--continue | --abort | --quit)"`);
  if (!a._.length) fail(`usage: git ${name} [--edit] [-n] [-m <parent-number>] [-x] <commit>...`);
  if (keys(this.conflicts).length) fail(`error: ${name} is not possible because you have unmerged files.`);
  const ids = [];
  for (const r of a._) { if (r.includes('..')) { const [x, y] = r.split('..'); ids.push(...this.toReplay(this.resolve(x || 'HEAD'), this.resolve(y || 'HEAD'))); } else ids.push(this.resolve(r)); }
  if (type === 'revert') ids.sort((x, y) => this.obj(y).seq - this.obj(x).seq);
  if (this.statusData().staged.length) fail(`error: your local changes would be overwritten by ${name}.\nhint: commit your changes or stash them to proceed.\nfatal: ${name} failed`);
  this.op = { type, todo: ids, orig: this.head(), x: a.has('-x'), nocommit: a.has('-n', '--no-commit'), mainline: +(a.val('-m', '--mainline') || 0), cur: null };
  this.seqRun();
};
P.seqRun = function () {
  const op = this.op, type = op.type;
  while (op.todo.length) {
    const id = op.todo.shift(), c = this.obj(id);
    let parent = c.parents[0];
    if (c.parents.length > 1) {
      if (!op.mainline) { this.op = null; fail(`error: commit ${id} is a merge but no -m option was given.\nfatal: ${type === 'cherry' ? 'cherry-pick' : 'revert'} failed`); }
      parent = c.parents[op.mainline - 1];
    }
    const label = `${short(id)} (${first(c.msg)})`;
    const m = type === 'cherry' ? mergeTrees(this.tree(parent), this.headTree(), c.tree, 'HEAD', label) : mergeTrees(c.tree, this.headTree(), this.tree(parent), 'HEAD', `parent of ${label}`);
    try { this.guardMerge(m, type === 'cherry' ? 'cherry-pick' : 'revert'); }
    catch (e) { if (!op.applied) this.op = null; throw e; } /* refused before it changed anything: no operation in progress */
    this.applyResult(m); op.applied = (op.applied || 0) + 1;
    const msg = type === 'cherry' ? c.msg + (op.x ? `\n\n(cherry picked from commit ${id})` : '') : `Revert "${first(c.msg)}"\n\nThis reverts commit ${id}.`;
    const step = { id, msg, author: type === 'cherry' ? { name: c.author, email: c.email } : null };
    if (m.conflicts.length) {
      op.cur = step; op.msg = msg; op.author = step.author; this.sayConflicts(m);
      const n = type === 'cherry' ? 'cherry-pick' : 'revert';
      this.say(`error: could not ${type === 'cherry' ? 'apply' : 'revert'} ${short(id)}... ${first(c.msg)}\nhint: After resolving the conflicts, mark them with\nhint: "git add/rm <pathspec>", then run\nhint: "git ${n} --continue".\nhint: You can instead skip this commit with "git ${n} --skip".\nhint: To abort and get back to the state before "git ${n}",\nhint: run "git ${n} --abort".`, 'err');
      this.o.ok = false; return;
    }
    if (op.nocommit) continue;
    if (teq(this.index, this.headTree())) {
      op.cur = step; op.msg = msg;
      this.say(`${this.HEAD.b ? 'On branch ' + this.HEAD.b : 'HEAD detached at ' + short(this.head())}\nYou are currently ${type === 'cherry' ? 'cherry-picking' : 'reverting'} commit ${short(id)}.\n\nnothing to commit, working tree clean\nThe previous ${type === 'cherry' ? 'cherry-pick' : 'revert'} is now empty, possibly due to conflict resolution.\nIf you wish to commit it anyway, use:\n\n    git commit --allow-empty\n\nOtherwise, please use 'git ${type === 'cherry' ? 'cherry-pick' : 'revert'} --skip'`);
      this.o.ok = false; return;
    }
    this.seqCommit(step);
  }
  this.op = null;
};
P.seqCommit = function (step) {
  const type = this.op.type, base = this.headTree();
  const n = this.mkCommit([this.head()], this.index, step.msg, step.author || this.ident());
  this.setHead(n.id, `${type === 'cherry' ? 'cherry-pick' : 'revert'}: ${first(step.msg)}`);
  this.say(`[${this.HEAD.b || 'detached HEAD'} ${short(n.id)}] ${first(step.msg)}`);
  if (type === 'cherry') this.say(` Date: ${fdate(this.obj(step.id).time)}`);
  this.stat(base, this.index);
};
P.git_cherry_pick = function (a) { return this.seqCmd(a, 'cherry'); };
P.git_revert = function (a) { return this.seqCmd(a, 'revert'); };

/* ---- reset ---- */
P.git_reset = function (a) {
  const mode = a.has('--soft') ? 'soft' : a.has('--hard') ? 'hard' : a.has('--keep') ? 'keep' : 'mixed';
  let args = a._.slice(), paths = a.paths.slice();
  if (!paths.length && args.length) { const id = this.tryResolve(args[0]); if (!id) { if (/[~^@]/.test(args[0]) && !own(this.index, args[0]) && !own(this.work, args[0])) fail(`fatal: ambiguous argument '${args[0]}': unknown revision or path not in the working tree.\nUse '--' to separate paths from revisions, like this:\n'git <command> [<revision>...] -- [<file>...]'`); paths = args; args = []; } else if (args.length > 1) { paths = args.slice(1); args = [args[0]]; } }
  if (paths.length) {
    if (mode !== 'mixed') fail(`fatal: Cannot do ${mode} reset with paths.`);
    const src = args[0] ? this.tree(this.resolve(args[0])) : this.headTree();
    for (const p of this.match(uni(src, this.index), paths, 'error')) { if (own(src, p)) this.index[p] = src[p]; else delete this.index[p]; delete this.conflicts[p]; }
    const s = this.statusData();
    if (s.unstaged.length) { this.say('Unstaged changes after reset:'); s.unstaged.forEach(x => this.say(`${x.k === 'deleted' ? 'D' : 'M'}\t${x.p}`)); }
    return;
  }
  const rev = args[0] || 'HEAD';
  if (rev === 'HEAD' && !this.head()) { if (mode !== 'soft') { this.index = {}; this.conflicts = {}; } return; } /* before the first commit: unstage everything */
  const target = this.resolve(rev);
  if (!target) fail(`fatal: ambiguous argument 'HEAD': unknown revision or path not in the working tree.`);
  if (mode === 'keep') this.updateTree(target, false, 'reset');
  if (mode === 'hard') this.updateTree(target, true);
  if (mode === 'mixed') { this.index = cp(this.tree(target)); this.conflicts = {}; }
  if (mode !== 'soft' && this.op && this.op.type !== 'rebase') this.op = null;
  this.setHead(target, `reset: moving to ${rev}`);
  if (mode === 'hard' || mode === 'keep') this.say(`HEAD is now at ${short(target)} ${first(this.obj(target).msg)}`);
  if (mode === 'mixed') { const s = this.statusData(); if (s.unstaged.length) { this.say('Unstaged changes after reset:'); s.unstaged.forEach(x => this.say(`${x.k === 'deleted' ? 'D' : 'M'}\t${x.p}`)); } }
};

/* ---- stash ---- */
P.git_stash = function (a) {
  const sub = ['push', 'save', 'list', 'pop', 'apply', 'drop', 'clear', 'show', 'branch'].includes(a._[0]) ? a._.shift() : 'push';
  const pick = () => { if (!this.stash.length) fail('No stash entries found.'); const r = a._[0] || 'stash@{0}', m = /^(?:stash@\{)?(\d+)\}?$/.exec(r); const i = m ? +m[1] : -1; if (!this.stash[i]) fail(`error: ${r} is not a valid reference`); return i; };
  if (sub === 'list') { this.stash.forEach((s, i) => this.say(`stash@{${i}}: ${s.msg}`)); return; }
  if (sub === 'clear') { this.stash = []; return; }
  if (sub === 'drop') { const i = pick(); const s = this.stash.splice(i, 1)[0]; this.say(`Dropped stash@{${i}} (${s.id})`); return; }
  if (sub === 'show') { const s = this.stash[pick()]; const bt = this.tree(s.base); if (a.has('-p', '--patch')) this.diffTrees(bt, s.work); else this.stat(bt, s.work, 'stat'); return; }
  if (sub === 'push' || sub === 'save') {
    const H = this.headTree(), s = this.statusData(), withU = a.has('-u', '--include-untracked');
    if (!this.head()) fail('You do not have the initial commit yet');
    if (s.unmerged.length) fail(`${s.unmerged[0].p}: needs merge\nerror: could not save index tree`);
    if (s.clean && !(withU && s.untracked.length)) { this.say('No local changes to save'); return; }
    const work = {}; for (const p of uni(this.index)) if (own(this.work, p)) work[p] = this.work[p];
    const untracked = {}; if (withU) for (const p of s.untracked) untracked[p] = this.work[p];
    const custom = a.vals('-m', '--message').join(' ') || (sub === 'save' ? a._.join(' ') : '');
    const hc = this.obj(this.head());
    const msg = custom ? `On ${this.HEAD.b || '(no branch)'}: ${custom}` : `WIP on ${this.HEAD.b || '(no branch)'}: ${short(hc.id)} ${first(hc.msg)}`;
    this.w.tick();
    const entry = { id: ML.sha('stash' + this.w.seq + msg), base: this.head(), index: cp(this.index), work, untracked, msg, branch: this.HEAD.b };
    this.stash.unshift(entry);
    for (const p of keys(this.index)) if (!own(H, p)) { delete this.index[p]; delete this.work[p]; }
    this.updateTree(this.head(), true);
    for (const p of keys(untracked)) delete this.work[p];
    this.say(`Saved working directory and index state ${msg}`);
    return;
  }
  if (sub === 'branch') {
    const name = a._.shift(); if (!name) fail('fatal: No branch name specified');
    const i = pick(), s = this.stash[i];
    this.newBranchSwitch(name, s.base);
    this.applyStash(s); this.stash.splice(i, 1); this.say(`Dropped refs/stash@{${i}} (${s.id})`); return;
  }
  if (sub === 'apply' || sub === 'pop') {
    if (!this.stash.length) fail('No stash entries found.');
    const i = pick(), s = this.stash[i];
    const ok = this.applyStash(s);
    if (!ok) { this.o.ok = false; if (sub === 'pop') this.say('The stash entry is kept in case you need it again.'); return; }
    this.git_status(parseArgs([]));
    if (sub === 'pop') { this.stash.splice(i, 1); this.say(`Dropped refs/stash@{${i}} (${s.id})`); }
  }
};
P.applyStash = function (s) {
  const B = this.tree(s.base), cur = cp(this.work);
  const cur2 = {}; for (const p of uni(this.index)) if (own(cur, p)) cur2[p] = cur[p];
  const m = mergeTrees(B, cur2, s.work, 'Updated upstream', 'Stashed changes');
  const touched = uni(cur2, m.tree).filter(p => cur2[p] !== m.tree[p]);
  const bad = touched.filter(p => own(this.index, p) && this.work[p] !== this.index[p]);
  if (bad.length) fail(`error: Your local changes to the following files would be overwritten by merge:\n${bad.map(p => '\t' + p).join('\n')}\nPlease commit your changes or stash them before you merge.\nAborting`);
  for (const p of uni(cur2, m.tree)) { if (m.conflicts.find(c => c.p === p)) continue; if (own(m.tree, p)) this.work[p] = m.tree[p]; else delete this.work[p]; }
  for (const p of keys(s.index)) if (!own(B, p) && own(m.tree, p)) this.index[p] = m.tree[p];
  for (const [p, c] of Object.entries(s.untracked || {})) if (!own(this.work, p)) this.work[p] = c;
  for (const c of m.conflicts) { this.work[c.p] = c.text; this.conflicts[c.p] = c.kind; (this.sides || (this.sides = {}))[c.p] = { ours: c.ours, theirs: c.theirs }; }
  if (m.conflicts.length) { this.sayConflicts(m); return false; }
  return true;
};

/* ---- tags ---- */
P.git_tag = function (a) {
  if (a.has('-d', '--delete')) { for (const n of a._) { if (!own(this.tags, n)) fail(`error: tag '${n}' not found.`); this.say(`Deleted tag '${n}' (was ${short(this.tags[n].target)})`); delete this.tags[n]; } return; }
  if (!a._.length || a.has('-l', '--list')) {
    const pat = a._[0]; const re = pat ? new RegExp('^' + ML.globRe(pat) + '$') : null;
    keys(this.tags).sort((x, y) => x.localeCompare(y, undefined, { numeric: true })).filter(t => !re || re.test(t)).forEach(t => this.say(t + (a.has('-n') ? '  ' + first(this.tags[t].msg || this.obj(this.tags[t].target).msg) : '')));
    return;
  }
  const name = a._[0]; this.validName(name);
  if (own(this.tags, name) && !a.has('-f', '--force')) fail(`fatal: tag '${name}' already exists`);
  const target = this.resolve(a._[1] || 'HEAD'), msg = a.vals('-m', '--message').join('\n\n') || null, ann = a.has('-a', '--annotate', '-s') || !!msg;
  if (ann && !msg) { this.o.ui = { ask: { kind: 'tag', prefill: '' } }; this.say('hint: Waiting for your editor to close the file...', 'dim'); return; }
  const id = this.ident();
  this.tags[name] = { target, ann, msg, tagger: id.name, email: id.email, time: this.w.clock };
};
})(typeof window !== 'undefined' ? window : globalThis);
