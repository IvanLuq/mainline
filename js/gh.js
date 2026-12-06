/* Mainline engine, part 7: the gh command-line tool. */
(function (G) {
'use strict';
const ML = G.ML, P = ML.GitHub.prototype;
const { own, keys, short, first, fail, parseArgs, ago, plural } = ML;

const BASEV = ['-R', '--repo', '-b', '--body', '-t', '--title'];
const GV = {
  'pr create': ['-B', '--base', '-H', '--head', '-r', '--reviewer', '-a', '--assignee', '-l', '--label'],
  'pr list': ['-s', '--state', '-L', '--limit', '-l', '--label', '-a', '--assignee', '-B', '--base'],
  'issue create': ['-l', '--label', '-a', '--assignee'],
  'issue list': ['-s', '--state', '-L', '--limit', '-l', '--label', '-a', '--assignee'],
  'repo create': ['-d', '--description', '--source', '--remote', '--homepage'],
  'repo fork': ['--remote', '--fork-name', '--org'],
  'release create': ['-n', '--notes', '--target'],
  'workflow run': ['--ref'],
  'run list': ['-L', '--limit', '-w', '--workflow', '-b', '--branch']
};

P.ctx = function (sh, a) {
  const R = a.val('-R', '--repo');
  if (R) { const e = this.repos[R.replace(/^https:\/\/github\.com\//, '')]; if (!e) fail(`GraphQL: Could not resolve to a Repository with the name '${R}'. (repository)`); return e; }
  const r = sh.repo;
  if (!r || !r.initialized) fail('failed to run git: fatal: not a git repository (or any of the parent directories): .git');
  const name = own(r.remotes, 'upstream') ? 'upstream' : own(r.remotes, 'origin') ? 'origin' : keys(r.remotes)[0];
  if (!name) fail('no git remotes found');
  const e = this.byUrl(r.remotes[name].url);
  if (!e) fail(`none of the git remotes configured for this repository point to a known GitHub host.`);
  return e;
};
P.findPR = function (sh, e, arg) {
  if (arg) { const n = +String(arg).replace(/^#/, ''); const pr = n ? e.prs.find(p => p.n === n) : e.prs.find(p => p.head === arg && p.state === 'open'); if (!pr) fail(`no pull requests found for ${n ? '#' + n : 'branch "' + arg + '"'}`); return pr; }
  const r = sh.repo, b = r && r.HEAD.b, pr = e.prs.slice().reverse().find(p => p.head === b && p.state === 'open') || e.prs.slice().reverse().find(p => p.head === b);
  if (!pr) fail(`no pull requests found for branch "${b}"`);
  return pr;
};
P.cli = function (sh, args) {
  const w = this.w, o = w.out, [g, s, ...rest] = args, a = parseArgs(rest, BASEV.concat(GV[g + ' ' + s] || []));
  if (!g || g === '--help' || g === 'help') { o.say('Work seamlessly with GitHub from the command line.\n\nUSAGE\n  gh <command> <subcommand> [flags]\n\nCORE COMMANDS\n  auth:     Authenticate gh and git with GitHub\n  browse:   Open repositories, issues, pull requests in the browser\n  issue:    Manage issues\n  pr:       Manage pull requests\n  release:  Manage releases\n  repo:     Manage repositories\n  run:      View details about workflow runs\n  workflow: View details about GitHub Actions workflows'); return; }
  if (g === '--version' || g === 'version') { o.say('gh version 2.63.0 (2026-11-20)'); return; }
  if (g === 'auth') {
    if (s === 'status') { o.say(`github.com\n  ✓ Logged in to github.com account ${this.user} (keyring)\n  - Active account: true\n  - Git operations protocol: https\n  - Token scopes: 'gist', 'read:org', 'repo', 'workflow'`); return; }
    if (s === 'login') { o.say(`? Where do you use GitHub? GitHub.com\n? What is your preferred protocol for Git operations on this host? HTTPS\n? Authenticate Git with your GitHub credentials? Yes\n? How would you like to authenticate GitHub CLI? Login with a web browser\n\n! First copy your one-time code: 4F2A-91C3\n✓ Authentication complete.\n- gh config set -h github.com git_protocol https\n✓ Configured git protocol\n✓ Logged in as ${this.user}`); return; }
    if (s === 'logout') { o.say(`✓ Logged out of github.com account ${this.user}`); return; }
    fail(`unknown command "${s}" for "gh auth"`);
  }
  if (g === 'browse') { const e = this.ctx(sh, a); o.say(`Opening https://github.com/${e.key} in your browser.`); o.ui = { panel: 'github' }; return; }
  if (g === 'repo') return this.cliRepo(sh, s, a);
  if (g === 'issue') return this.cliIssue(sh, s, a);
  if (g === 'pr') return this.cliPR(sh, s, a);
  if (g === 'release') return this.cliRelease(sh, s, a);
  if (g === 'run' || g === 'workflow') return this.cliRun(sh, g, s, a);
  const sim = ML.similar(g, ['auth', 'browse', 'issue', 'pr', 'release', 'repo', 'run', 'workflow']);
  fail(`unknown command "${g}" for "gh"` + (sim ? `\n\nDid you mean this?\n\t${sim}` : ''));
};
P.cliRepo = function (sh, s, a) {
  const w = this.w, o = w.out;
  if (s === 'create') {
    let name = a._[0]; if (!name) fail('name argument required when not running interactively');
    if (!a.has('--public', '--private', '--internal')) fail('--public, --private, or --internal required when not running interactively');
    const key = name.includes('/') ? name : `${this.user}/${name}`;
    if (this.repos[key]) fail(`GraphQL: Name already exists on this account (createRepository)`);
    const e = this.create(key, { private: a.has('--private'), desc: a.val('-d', '--description') || '' }, a.has('--add-readme') ? (t => { t.config['user.name'] = w.me().name; t.config['user.email'] = w.me().email; t.qc('Initial commit', { 'README.md': `# ${key.split('/')[1]}\n` }); }) : null);
    o.say(`✓ Created repository ${key} on GitHub\n  https://github.com/${key}`, 'ok');
    const src = a.val('--source');
    if (src) {
      const r = w.fs[sh.resolveDir(src)]; if (!r || !r.initialized) fail(`current directory is not a git repository. Run \`git init\` to initialize it`);
      const rem = a.val('--remote') || 'origin'; if (own(r.remotes, rem)) fail(`Unable to add remote "${rem}"`);
      r.remotes[rem] = { url: e.url }; o.say(`✓ Added remote ${e.url}`, 'ok');
      if (a.has('--push')) { const prev = sh.cwd; sh.cwd = r.path; try { r.git_push(parseArgs(['--set-upstream', rem, 'HEAD:' + (r.HEAD.b || 'main')])); if (r.HEAD.b) r.upstream[r.HEAD.b] = `${rem}/${r.HEAD.b}`; } finally { sh.cwd = prev; } o.say(`✓ Pushed commits to ${e.url}`, 'ok'); }
    } else if (a.has('-c', '--clone')) { sh.gitClone(parseArgs([e.url])); }
    o.ui = { panel: 'github' }; return;
  }
  if (s === 'clone') {
    const k = a._[0]; if (!k) fail('cannot clone: repository argument required');
    const key = k.includes('/') ? k.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '') : `${this.user}/${k}`;
    if (!this.repos[key]) fail(`GraphQL: Could not resolve to a Repository with the name '${key}'. (repository)`);
    const r = sh.gitClone(parseArgs([this.url(key)].concat(a._[1] ? [a._[1]] : [])));
    const e = this.repos[key];
    if (e.forkOf) { r.remotes.upstream = { url: this.url(e.forkOf) }; r.fetchFrom('upstream'); o.say(`! Repository ${e.forkOf} set as the default repository. To learn more or change the selection, see: gh repo set-default`, 'tip'); }
    return;
  }
  if (s === 'fork') {
    const r = sh.repo, k = a._[0];
    let src;
    if (k) { src = this.repos[k.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '')]; if (!src) fail(`GraphQL: Could not resolve to a Repository with the name '${k}'. (repository)`); }
    else { if (!r || !r.initialized || !r.remotes.origin) fail('unable to determine base repository'); src = this.byUrl(r.remotes.origin.url); if (!src) fail('unable to determine base repository'); }
    if (src.owner === this.user) fail(`failed to fork: you already own ${src.key}`);
    const existed = !!this.repos[`${this.user}/${src.name}`];
    const e = this.fork(src);
    o.say(existed ? `! ${e.key} already exists` : `✓ Created fork ${e.key}`, existed ? 'tip' : 'ok');
    if (!k && r && r.remotes.origin && this.keyOf(r.remotes.origin.url) === src.key && a.val('--remote') !== 'false') {
      r.git_remote(parseArgs(['rename', 'origin', 'upstream'])); r.remotes.origin = { url: e.url }; r.fetchFrom('origin');
      o.say('✓ Renamed remote origin to upstream\n✓ Added remote origin', 'ok');
    } else if (a.has('--clone')) {
      const c = sh.gitClone(parseArgs([e.url])); c.remotes.upstream = { url: src.url }; c.fetchFrom('upstream');
      o.say(`✓ Cloned fork\n! Repository ${src.key} set as the default repository. To learn more or change the selection, see: gh repo set-default`, 'ok');
    }
    o.ui = { panel: 'github' }; return;
  }
  if (s === 'sync') {
    const k = a._[0];
    if (k) {
      const e = this.repos[k]; if (!e) fail(`GraphQL: Could not resolve to a Repository with the name '${k}'. (repository)`);
      if (!e.forkOf) fail(`can't determine source repository for ${k} because repository is not fork`);
      const src = this.repos[e.forkOf], tip = src.repo.branches[src.def], cur = e.repo.branches[e.def];
      if (cur && !e.repo.isAnc(cur, tip) && !a.has('--force')) { e.repo.importFrom(src.repo, tip); if (!e.repo.isAnc(cur, tip)) fail(`can't sync because there are diverging changes; you can use \`--force\` to overwrite the destination branch`); }
      e.repo.importFrom(src.repo, tip); e.repo.branches[e.def] = tip;
      o.say(`✓ Synced the "${this.user}:${e.def}" branch from "${src.owner}:${src.def}"`, 'ok'); return;
    }
    const r = sh.repo; if (!r || !r.initialized) fail('not a git repository');
    const rem = own(r.remotes, 'upstream') ? 'upstream' : 'origin'; r.fetchFrom(rem);
    const b = r.HEAD.b; if (!b) fail(`can't sync a detached HEAD: switch to a branch first`);
    const tip = r.rrefs[`${rem}/${b}`]; if (!tip) fail(`can't find branch ${b} on ${rem}`);
    if (!r.isAnc(r.head(), tip)) fail(`can't sync because there are diverging changes; you can use \`--force\` to overwrite the destination branch`);
    r.updateTree(tip); r.setHead(tip, 'gh repo sync');
    o.say(`✓ Synced the "${b}" branch from "${rem}/${b}"`, 'ok'); return;
  }
  if (s === 'view' || !s) {
    const e = a._[0] ? this.repos[a._[0]] : this.ctx(sh, a); if (!e) fail(`GraphQL: Could not resolve to a Repository with the name '${a._[0]}'. (repository)`);
    const R = e.repo, tip = R.branches[e.def];
    o.say(e.key, 'head'); o.say(e.desc || 'No description provided', 'dim'); o.say('');
    const readme = tip && (R.tree(tip)['README.md']);
    if (readme) ML.L(readme).forEach(l => o.say('  ' + l)); else o.say('This repository does not have a README', 'dim');
    o.say(`\nView this repository on GitHub: https://github.com/${e.key}`, 'dim');
    o.ui = { panel: 'github' }; return;
  }
  if (s === 'list') { Object.values(this.repos).filter(e => e.owner === this.user).forEach(e => o.say(`${e.key.padEnd(28)} ${e.private ? 'private' : 'public'}${e.forkOf ? ', fork' : ''}`)); return; }
  if (s === 'set-default') { o.say('✓ Set ' + (a._[0] || 'repository') + ' as the default repository for the current directory', 'ok'); return; }
  if (s === 'delete') fail('(Mainline: deleting repositories is disabled in this simulation)');
  fail(`unknown command "${s}" for "gh repo"`);
};
P.cliIssue = function (sh, s, a) {
  const o = this.w.out, e = this.ctx(sh, a);
  if (s === 'create') {
    const t = a.val('-t', '--title'); if (!t) fail('must provide `--title` and `--body` when not running interactively');
    const i = this.issue(e.key, t, a.val('-b', '--body') || '', this.user); i.by = this.user; i.labels = a.vals('-l', '--label');
    o.say(`\nCreating issue in ${e.key}\n`); o.say(`https://github.com/${e.key}/issues/${i.n}`, 'info'); o.ui = { panel: 'github' }; this.w.hook('issueCreated', { entry: e, issue: i }); return;
  }
  if (s === 'list' || !s) {
    const st = a.val('-s', '--state') || 'open', list = e.issues.filter(i => st === 'all' || i.state === st).reverse();
    if (!list.length) { o.say(`no ${st === 'all' ? '' : st + ' '}issues match your search in ${e.key}`); return; }
    o.say(`\nShowing ${list.length} of ${list.length} ${st === 'all' ? '' : st + ' '}issue${list.length > 1 ? 's' : ''} in ${e.key}\n`);
    list.forEach(i => o.seg([i.state === 'open' ? 'ok' : 'dim', `#${i.n}`.padEnd(5)], ['', i.title.padEnd(40)], ['info', (i.labels || []).join(', ').padEnd(10)], ['dim', ago(i.time, this.w.clock)]));
    return;
  }
  if (!['view', 'close', 'reopen', 'comment'].includes(s)) fail(`unknown command "${s}" for "gh issue"`);
  if (!a._[0]) fail(`accepts 1 arg(s), received 0`);
  const n = +String(a._[0]).replace(/^#/, ''), i = e.issues.find(x => x.n === n);
  if (!Number.isInteger(n) || n < 1) fail(`invalid issue format: "${a._[0]}"`);
  if (!i) fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
  if (s === 'view') { o.say(`${i.title} #${i.n}`, 'head'); o.say(`${i.state === 'open' ? 'Open' : 'Closed'} • ${i.by} opened ${ago(i.time, this.w.clock)}${i.closedBy ? ' • closed by #' + i.closedBy : ''}\n`, i.state === 'open' ? 'ok' : 'dim'); o.say('  ' + (i.body || 'No description provided')); return; }
  if (s === 'close') { if (i.state === 'closed') { o.say(`! Issue ${e.key}#${n} (${i.title}) is already closed`, 'tip'); return; } i.state = 'closed'; i.closedBy = 'you'; o.say(`✓ Closed issue ${e.key}#${n} (${i.title})`, 'del'); return; }
  if (s === 'reopen') { i.state = 'open'; o.say(`✓ Reopened issue ${e.key}#${n} (${i.title})`, 'ok'); return; }
  if (s === 'comment') { (i.comments = i.comments || []).push({ by: this.user, body: a.val('-b', '--body') }); o.say(`https://github.com/${e.key}/issues/${n}#issuecomment-1`, 'info'); return; }
  fail(`unknown command "${s}" for "gh issue"`);
};
P.cliPR = function (sh, s, a) {
  const w = this.w, o = w.out, r = sh.repo;
  if (s === 'create') {
    if (!r || !r.initialized) fail('not a git repository');
    const head = a.val('-H', '--head') || r.HEAD.b; if (!head) fail('could not determine the current branch: not on any branch');
    const pushName = own(r.remotes, 'origin') ? 'origin' : keys(r.remotes)[0], pushE = pushName && this.byUrl(r.remotes[pushName].url);
    if (!pushE) fail('no git remotes found');
    const base = a.val('-R', '--repo') ? this.ctx(sh, a) : pushE.forkOf ? this.repos[pushE.forkOf] : pushE;
    const baseB = a.val('-B', '--base') || base.def;
    if (!own(base.repo.branches, baseB)) fail(`pull request create failed: GraphQL: Base ref must be a branch (createPullRequest)`);
    if (!own(pushE.repo.branches, head)) fail(`aborted: you must first push the current branch to a remote, or use the --head flag`);
    if (r.branches[head] && pushE.repo.branches[head] !== r.branches[head] && r.isAnc(pushE.repo.branches[head], r.branches[head])) o.say(`Warning: 1 or more commits on ${head} are not pushed yet: the pull request only sees what is on GitHub`, 'tip');
    const ex = base.prs.find(p => p.state === 'open' && p.head === head && p.headKey === pushE.key);
    if (ex) fail(`a pull request for branch "${pushE.owner === base.owner ? head : pushE.owner + ':' + head}" into branch "${baseB}" already exists:\nhttps://github.com/${base.key}/pull/${ex.n}`);
    const tip = pushE.repo.branches[head]; base.repo.importFrom(pushE.repo, tip);
    if (base.repo.isAnc(tip, base.repo.branches[baseB])) fail(`pull request create failed: GraphQL: No commits between ${baseB} and ${head} (createPullRequest)`);
    let title = a.val('-t', '--title'), body = a.val('-b', '--body') || '';
    if (a.has('-f', '--fill')) { const c = pushE.repo.obj(tip); title = title || first(c.msg); body = body || c.msg.split('\n').slice(2).join('\n'); }
    if (!title) fail('must provide `--title` and `--body` (or `--fill`) when not running interactively');
    const pr = { n: base.num++, title, body, head, headKey: pushE.key, base: baseB, state: 'open', draft: a.has('-d', '--draft'), by: this.user, reviews: [], comments: [], time: w.clock, auto: null, requested: a.vals('-r', '--reviewer') };
    base.prs.push(pr);
    o.say(`\nCreating ${pr.draft ? 'draft ' : ''}pull request for ${pushE.owner === base.owner ? '' : pushE.owner + ':'}${head} into ${baseB} in ${base.key}\n`);
    o.say(`https://github.com/${base.key}/pull/${pr.n}`, 'info');
    if (base.ci) this.startRun(base, 'pull_request', head, tip, pr.n);
    o.ui = { panel: 'github' };
    w.hook('prCreated', { entry: base, pr });
    return;
  }
  const e = this.ctx(sh, a);
  if (s === 'list' || !s) {
    const st = a.val('-s', '--state') || 'open', list = e.prs.filter(p => st === 'all' || p.state === st).reverse();
    if (!list.length) { o.say(`no ${st === 'all' ? '' : st + ' '}pull requests match your search in ${e.key}`); return; }
    o.say(`\nShowing ${list.length} of ${list.length} ${st === 'all' ? '' : st + ' '}pull request${list.length > 1 ? 's' : ''} in ${e.key}\n`);
    list.forEach(p => o.seg([p.state === 'open' ? 'ok' : p.state === 'merged' ? 'info' : 'dim', `#${p.n}`.padEnd(5)], ['', p.title.padEnd(36)], ['info', (p.headKey === e.key ? p.head : this.repos[p.headKey].owner + ':' + p.head).padEnd(18)], ['dim', p.state.toUpperCase()]));
    return;
  }
  if (s === 'status') {
    const b = r && r.HEAD.b, mine = e.prs.filter(p => p.by === this.user && p.state === 'open'), cur = e.prs.find(p => p.head === b && p.state === 'open');
    o.say(`\nRelevant pull requests in ${e.key}\n`);
    o.say('Current branch'); o.say(cur ? `  #${cur.n}  ${cur.title} [${cur.head}]\n    - Checks: ${this.checks(e, cur)} - Review: ${this.reviewLabel(cur)}` : `  There is no pull request associated with [${b}]`, cur ? '' : 'dim');
    o.say('\nCreated by you'); mine.length ? mine.forEach(p => o.say(`  #${p.n}  ${p.title} [${p.head}]`)) : o.say('  You have no open pull requests', 'dim');
    return;
  }
  const pr = this.findPR(sh, e, a._[0]);
  if (s === 'view') {
    o.say(`${pr.title} #${pr.n}`, 'head');
    o.say(`${pr.state === 'open' ? 'Open' : pr.state === 'merged' ? 'Merged' : 'Closed'} • ${pr.by} wants to merge into ${pr.base} from ${pr.head}`, pr.state === 'open' ? 'ok' : 'info');
    o.say(`Checks: ${this.checks(e, pr)}   Review: ${this.reviewLabel(pr)}\n`);
    o.say('  ' + (pr.body || 'No description provided'));
    for (const rv of pr.reviews) o.say(`\n${rv.by} ${rv.state === 'approved' ? 'approved' : rv.state === 'changes' ? 'requested changes' : 'commented'}${rv.body ? ': ' + rv.body : ''}`, rv.state === 'approved' ? 'add' : rv.state === 'changes' ? 'del' : 'dim');
    o.say(`\nView this pull request on GitHub: https://github.com/${e.key}/pull/${pr.n}`, 'dim'); o.ui = { panel: 'github' }; return;
  }
  if (s === 'checks') {
    const st = this.checks(e, pr);
    if (st === 'none') { o.say(`no checks reported on the '${pr.head}' branch`); return; }
    const tip = this.headTip(pr), run = e.runs.find(x => x.pr === pr.n && x.sha === tip);
    o.say(st === 'pending' ? 'Some checks are still pending' : st === 'pass' ? 'All checks were successful' : 'Some checks were not successful', st === 'pass' ? 'add' : st === 'fail' ? 'del' : 'tip');
    o.say(`0 cancelled, ${st === 'fail' ? 1 : 0} failing, ${st === 'pass' ? 1 : 0} successful, 0 skipped, and ${st === 'pending' ? 1 : 0} pending checks\n`);
    o.seg([st === 'pass' ? 'add' : st === 'fail' ? 'del' : 'tip', st === 'pass' ? '✓' : st === 'fail' ? 'X' : '*'], ['', `  ${e.ci.name || 'CI'} / test (pull_request)  ${st === 'pending' ? 'running…' : '12s'}`]);
    if (st === 'fail' && run) run.log.forEach(l => o.say('    ' + l, 'del'));
    if (st !== 'pass') o.ok = false;
    o.ui = { panel: 'github' }; return;
  }
  if (s === 'diff') { const mm = this.mergeable(e, pr), R = e.repo, saved = w.out; R.diffTrees(R.tree(mm.mb), R.tree(mm.tip)); return; }
  if (s === 'checkout') {
    if (!r || !r.initialized) fail('not a git repository');
    const he = this.repos[pr.headKey], rem = keys(r.remotes).find(k => this.keyOf(r.remotes[k].url) === he.key);
    if (rem) { r.fetchFrom(rem); if (own(r.branches, pr.head)) { r.toBranch(pr.head); if (r.head() !== r.rrefs[`${rem}/${pr.head}`] && r.isAnc(r.head(), r.rrefs[`${rem}/${pr.head}`])) r.doMerge(`${rem}/${pr.head}`, r.rrefs[`${rem}/${pr.head}`], {}); } else r.newBranchSwitch(pr.head, `${rem}/${pr.head}`); }
    else { const tip = he.repo.branches[pr.head]; r.importFrom(he.repo, tip); const name = own(r.branches, pr.head) ? `${he.owner}-${pr.head}` : pr.head; r.mkBranch(name, tip, true); r.toBranch(name); }
    return;
  }
  if (s === 'review') {
    const body = a.val('-b', '--body') || '';
    const st = a.has('-a', '--approve') ? 'approved' : a.has('-r', '--request-changes') ? 'changes' : a.has('-c', '--comment') ? 'commented' : null;
    if (!st) fail('did not understand desired review action: specify --approve, --request-changes, or --comment');
    if (pr.by === this.user && st !== 'commented') fail(`failed to create review: GraphQL: Can not ${st === 'approved' ? 'approve' : 'request changes on'} your own pull request (addPullRequestReview)`);
    pr.reviews.push({ by: this.user, state: st, body, time: w.clock });
    o.say(`✓ ${st === 'approved' ? 'Approved' : st === 'changes' ? 'Requested changes to' : 'Reviewed'} pull request ${e.key}#${pr.n}`, 'ok'); w.hook('reviewed', { entry: e, pr, state: st }); return;
  }
  if (s === 'comment') { pr.comments.push({ by: this.user, body: a.val('-b', '--body') || '' }); o.say(`https://github.com/${e.key}/pull/${pr.n}#issuecomment-1`, 'info'); w.hook('prComment', { entry: e, pr }); return; }
  if (s === 'close') { pr.state = 'closed'; o.say(`✓ Closed pull request ${e.key}#${pr.n} (${pr.title})`, 'del'); return; }
  if (s === 'ready') { pr.draft = false; o.say(`✓ Pull request ${e.key}#${pr.n} is marked as "ready for review"`, 'ok'); return; }
  if (s === 'edit') { if (a.val('-t', '--title')) pr.title = a.val('-t', '--title'); if (a.val('-b', '--body')) pr.body = a.val('-b', '--body'); o.say(`https://github.com/${e.key}/pull/${pr.n}`, 'info'); return; }
  if (s === 'merge') {
    if (pr.state === 'merged') fail(`! Pull request ${e.key}#${pr.n} (${pr.title}) was already merged`);
    if (pr.state === 'closed') fail(`X Pull request ${e.key}#${pr.n} is closed`);
    const method = a.has('-m', '--merge') ? 'merge' : a.has('-s', '--squash') ? 'squash' : a.has('-r', '--rebase') ? 'rebase' : null;
    if (!method) fail('--merge, --rebase, or --squash required when not running interactively');
    if (pr.draft) fail(`X Pull request ${e.key}#${pr.n} is still a draft. Run gh pr ready ${pr.n} first.`);
    const bl = a.has('--admin') ? [] : this.blockers(e, pr);
    if (bl.length) {
      if (a.has('--auto')) { pr.auto = method; pr.autoAt = this.w.now(); o.say(`✓ Pull request ${e.key}#${pr.n} will be automatically merged via ${method} when all requirements are met`, 'ok'); return; }
      fail(`X Pull request ${e.key}#${pr.n} is not mergeable: the base branch policy prohibits the merge.\n${bl.map(b => '  - ' + b).join('\n')}\nTo have the pull request merged after all the requirements have been met, add the \`--auto\` flag.\nTo use administrator privileges to immediately merge the pull request, add the \`--admin\` flag.`);
    }
    if (this.checks(e, pr) === 'pending' && !a.has('--admin')) {
      if (a.has('--auto')) { pr.auto = method; pr.autoAt = this.w.now(); o.say(`✓ Pull request ${e.key}#${pr.n} will be automatically merged via ${method} when all requirements are met`, 'ok'); return; }
      fail(`X Pull request ${e.key}#${pr.n} is not mergeable: checks are still running.\nWait with gh pr checks ${pr.n}, or add the \`--auto\` flag.`);
    }
    const closed = this.merge(e, pr, method, { del: a.has('-d', '--delete-branch') });
    o.say(`✓ ${method === 'squash' ? 'Squashed and merged' : method === 'rebase' ? 'Rebased and merged' : 'Merged'} pull request ${e.key}#${pr.n} (${pr.title})`, 'ok');
    closed.forEach(n => o.say(`✓ Closed issue #${n} (linked by “fixes #${n}”)`, 'ok'));
    if (a.has('-d', '--delete-branch') && r && r.initialized) {
      const rem = keys(r.remotes).find(k => this.keyOf(r.remotes[k].url) === e.key) || 'origin';
      if (r.HEAD.b === pr.head && own(r.branches, pr.base)) { if (!r.dirtyTracked()) { r.toBranch(pr.base); } }
      else if (r.HEAD.b === pr.head && r.rrefs[`${rem}/${pr.base}`]) r.newBranchSwitch(pr.base, `${rem}/${pr.base}`);
      if (r.HEAD.b === pr.base) { r.fetchFrom(rem, { prune: true }); const t = r.rrefs[`${rem}/${pr.base}`]; if (t && r.isAnc(r.head(), t) && r.head() !== t) { r.updateTree(t); r.setHead(t, 'pull: Fast-forward'); } }
      if (own(r.branches, pr.head) && r.HEAD.b !== pr.head) { delete r.branches[pr.head]; delete r.upstream[pr.head]; }
      if (own(r.branches, pr.head)) o.say(`! Skipped deleting the local branch ${pr.head}: you have uncommitted changes, so it could not switch to ${pr.base}\n✓ Deleted remote branch ${pr.head}`, 'tip');
      else o.say(`✓ Deleted local branch ${pr.head} and switched to branch ${r.HEAD.b}\n✓ Deleted remote branch ${pr.head}`, 'ok');
    }
    o.ui = { panel: 'github' }; return;
  }
  fail(`unknown command "${s}" for "gh pr"`);
};
P.reviewLabel = function (pr) { const v = this.reviewState(pr); return v.changes ? 'Changes requested' : v.approvals ? `Approved (${v.approvals})` : pr.requested && pr.requested.length ? 'Review required' : 'No reviews'; };
P.cliRelease = function (sh, s, a) {
  const o = this.w.out, e = this.ctx(sh, a), R = e.repo;
  if (s === 'create') {
    const tag = a._[0]; if (!tag) fail('could not create: no tag name provided');
    if (e.releases.find(x => x.tag === tag)) fail(`a release with the same tag name already exists: ${tag}`);
    if (!own(R.tags, tag)) { const tgt = a.val('--target') || e.def, id = R.branches[tgt] || R.tryResolve(tgt); if (!id) fail(`could not find target ${tgt}`); R.tags[tag] = { target: id, ann: false, msg: null }; }
    let notes = a.val('-n', '--notes') || '';
    if (a.has('--generate-notes')) { const prev = e.releases[0]; notes = "## What's Changed\n" + e.prs.filter(p => p.state === 'merged' && (!prev || p.mergedAt > prev.time)).map(p => `* ${p.title} by @${p.by} in #${p.n}`).join('\n'); }
    e.releases.unshift({ tag, title: a.val('-t', '--title') || tag, notes, time: this.w.clock, latest: true });
    e.releases.slice(1).forEach(x => x.latest = false);
    o.say(`https://github.com/${e.key}/releases/tag/${tag}`, 'info'); o.ui = { panel: 'github' }; this.w.hook('release', { entry: e, tag }); return;
  }
  if (s === 'list' || !s) { if (!e.releases.length) { o.say('no releases found'); return; } e.releases.forEach(x => o.seg(['', x.title.padEnd(24)], [x.latest ? 'ok' : 'dim', (x.latest ? 'Latest' : '').padEnd(8)], ['hash', x.tag.padEnd(10)], ['dim', ago(x.time, this.w.clock)])); return; }
  if (s === 'view') { const x = a._[0] ? e.releases.find(y => y.tag === a._[0]) : e.releases[0]; if (!x) fail('release not found'); o.say(x.title, 'head'); o.say(`${x.tag}${x.latest ? ' • Latest' : ''}\n`); ML.L(x.notes || '').forEach(l => o.say('  ' + l)); return; }
  fail(`unknown command "${s}" for "gh release"`);
};
P.cliRun = function (sh, g, s, a) {
  const o = this.w.out, e = this.ctx(sh, a);
  if (g === 'workflow') { if (!e.ci) { o.say('no workflows found'); return; } if (s === 'run') { const b = a.val('--ref') || e.def; if (!own(e.repo.branches, b)) fail(`could not create workflow dispatch event: HTTP 422: No ref found for: ${b}`); this.startRun(e, 'workflow_dispatch', b, e.repo.branches[b], null); o.say(`✓ Created workflow_dispatch event for ${e.ci.file || 'ci.yml'} at ${b}`, 'ok'); return; } o.say(`${(e.ci.name || 'CI').padEnd(8)} active  ${e.ci.file || '.github/workflows/ci.yml'}`); return; }
  if (!e.ci) { o.say('no runs found'); return; }
  if (s === 'list' || !s) {
    if (!e.runs.length) { o.say('no runs found'); return; }
    o.say('STATUS  TITLE                          WORKFLOW  BRANCH       EVENT         ID', 'dim');
    e.runs.slice(0, 10).forEach(r => o.seg([r.status !== 'completed' ? 'tip' : r.conclusion === 'success' ? 'add' : 'del', (r.status !== 'completed' ? '*' : r.conclusion === 'success' ? '✓' : 'X').padEnd(8)], ['', r.title.slice(0, 30).padEnd(31)], ['', r.workflow.padEnd(10)], ['info', r.branch.slice(0, 12).padEnd(13)], ['dim', r.event.padEnd(14)], ['hash', String(r.id)]));
    return;
  }
  if (s === 'view' || s === 'watch') {
    const r = a._[0] ? e.runs.find(x => x.id === +a._[0]) : e.runs[0]; if (!r) fail('run not found');
    o.say(`${r.status !== 'completed' ? '*' : r.conclusion === 'success' ? '✓' : 'X'} ${r.branch} ${r.workflow} · ${r.id}`, r.conclusion === 'success' ? 'add' : r.conclusion ? 'del' : 'tip');
    o.say(`Triggered via ${r.event}\n\nJOBS\n${r.status !== 'completed' ? '* test (in progress)' : (r.conclusion === 'success' ? '✓' : 'X') + ' test in 12s'}`);
    if (r.status === 'completed' && (a.has('--log', '--log-failed') || r.conclusion !== 'success')) r.log.forEach(l => o.say('  ' + l, r.conclusion === 'success' ? 'dim' : 'del'));
    if (r.status !== 'completed') o.say('\n(Mainline: the run is still going; try again in a moment.)', 'tip');
    return;
  }
  if (s === 'rerun') { const r = e.runs[0]; if (!r) fail('run not found'); this.startRun(e, r.event, r.branch, r.sha, r.pr); o.say(`✓ Requested rerun of run ${r.id}`, 'ok'); return; }
  fail(`unknown command "${s}" for "gh run"`);
};
})(typeof window !== 'undefined' ? window : globalThis);
