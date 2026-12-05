/* Mainline levels, part 2: Remotes, GitHub collaboration and the final run. */
(function (G) {
'use strict';
const ML = G.ML, LV = ML.LEVELS, H = ML.LH, F = H.F;
const { first, own, keys } = ML;
const L = def => { LV.push(Object.assign({ cwd: '~/website', hints: [], learn: [], par: def.solution ? def.solution.filter(s => typeof s !== 'object' || s.write || s.plan).length : 3 }, def)); };
const URL = 'https://github.com/acme/website.git';
const priceTest = tree => { const a = tree['app.js'] || ''; const ok = /toFixed\(2\)/.test(a) && !/\* qty/.test(a); return { ok, msg: ok ? '' : '1 failing: price() must return "$49.00"', log: ['Run npm test', ok ? '✓ price() returns "$49.00"' : '✗ price() returns "$49.00" (got "$49" or NaN)', ok ? '✓ 12 passing' : '✗ 11 passing, 1 failing'] }; };
const CI = { name: 'CI', file: '.github/workflows/ci.yml', test: priceTest };
const hub = (w, opt, more) => { H.me(w); return w.gh.create('acme/website', Object.assign({ desc: 'The Acme Lamps website' }, opt), t => { t.qc('Create homepage', { 'index.html': F.index, 'README.md': '# Acme Lamps website\n\nRun `npm test` before you push.\n' }); t.qc('Add stylesheet', { 'style.css': F.style }); t.qc('Add price script', { 'app.js': F.app }, 'sam'); if (more) more(t); }); };
const clone = w => { w.sh('~', 'git clone ' + URL); return w.fs['~/website']; };
const quiet = w => { w.out = new ML.Out(); };

/* ====================== Line 5: Remotes ====================== */
L({ id: 'clone', line: 'remote', title: 'Copy the network', start: '~',
  brief: `<p>Your first day on a team that already lives on GitHub. The repository is at <code>${URL}</code>.</p><p><code>git clone</code> downloads the whole history, sets up a remote called <code>origin</code> pointing back to GitHub, and checks out <code>main</code>. Clone it, then step into the new folder.</p>`,
  setup(w) { hub(w); },
  goals: [['Clone acme/website into ~/website', g => g.r && g.r.initialized && g.r.remotes.origin && /acme\/website/.test(g.r.remotes.origin.url)], ['Step into the folder (cd)', g => g.w.shell.cwd === '~/website'], ['See where origin points: git remote -v', g => g.used(/^git remote -v/)]],
  hints: [`<code>git clone ${URL}</code>`, '<code>cd website</code>', '<code>git remote -v</code> shows the fetch and push address. On the map, the GitHub panel shows the copy that lives there.'],
  solution: ['git clone ' + URL, 'cd website', 'git remote -v'], learn: ['clone', 'remotes', 'remote-tracking'] });

L({ id: 'push', line: 'remote', title: 'Send it to origin',
  brief: `<p>You fixed the footer year and committed it, but only on your laptop. <code>git status</code> says your branch is ahead of <code>origin/main</code> by one commit.</p><p><code>origin/main</code> is a <b>remote-tracking branch</b>: your local memory of where main was on GitHub. <code>git push</code> sends your commit and moves both.</p>`,
  setup(w) { hub(w); const r = clone(w); r.qc('Update footer year', { 'index.html': F.index.replace('© Acme', '© 2026 Acme') }); quiet(w); },
  goals: [['Check git status first', g => g.used(/^git status/)], ['Push main to GitHub', g => g.rtip('acme/website') === g.id('main')], ['origin/main matches main', g => g.id('origin/main') === g.id('main')]],
  hints: ['<code>git status</code> shows “ahead of origin/main by 1 commit”.', '<code>git push</code>: main already tracks origin/main, so no arguments are needed.'],
  solution: ['git status', 'git push'], learn: ['push-upstream', 'remote-tracking'] });

L({ id: 'fetch-pull', line: 'remote', title: 'Check the arrivals board',
  brief: `<p>Sam and Priya pushed while you were at lunch. <code>git fetch</code> downloads their commits and moves <code>origin/main</code> without touching your files, so you can look before you integrate.</p><p>Fetch, inspect what arrived with <code>git log main..origin/main</code>, then bring it in. <code>git pull</code> is fetch plus merge in one go.</p>`,
  setup(w) { hub(w); clone(w); w.gh.teammate('acme/website', 'main', 'Add FAQ page', { 'faq.html': '<h1>FAQ</h1>\n' }, 'sam'); w.gh.teammate('acme/website', 'main', 'Add reviews section', { 'index.html': F.index + '<section>Reviews</section>\n' }, 'priya'); w.events = []; quiet(w); },
  goals: [['Fetch without merging', g => g.used(/^git fetch/)], ['Inspect the incoming commits', g => g.used(/^git (log|diff).*origin\/main|^git status/) && g.used(/^git fetch/)], ['Your main includes both new commits', g => g.id('main') === g.rtip('acme/website')]],
  hints: ['<code>git fetch</code>. The map shows origin/main jumping ahead of main.', '<code>git log --oneline main..origin/main</code> lists commits on origin/main that main lacks.', '<code>git pull</code> (or <code>git merge origin/main</code>). It is a fast-forward here.'],
  solution: ['git fetch', 'git log --oneline main..origin/main', 'git pull'], learn: ['fetch', 'pull'] });

L({ id: 'rejected', line: 'remote', title: 'Platform occupied',
  brief: `<p>You committed a new stylesheet rule. Meanwhile Leo pushed a change to <code>README.md</code>. Your push will be <b>rejected</b>: GitHub will not let you overwrite commits you have not seen.</p><p>The team keeps <code>main</code> linear. Integrate with <code>git pull --rebase</code>, which replays your commit on top of Leo’s, then push again.</p>`,
  setup(w) { hub(w); const r = clone(w); r.qc('Round the buttons', { 'style.css': F.style + 'button { border-radius: 8px; }\n' }); w.gh.teammate('acme/website', 'main', 'Document the test command', { 'README.md': '# Acme Lamps website\n\nRun `npm test` before you push.\nCI runs it again on every pull request.\n' }, 'leo'); w.events = []; quiet(w); },
  goals: [['Experience the rejected push', g => g.tried(/^git push/) && g.w.cmdlog.some(c => /^git push/.test(c.line) && !c.ok)], ['GitHub has both commits', g => { const m = g.w.gh.repos['acme/website']; const R = m.repo; const msgs = [...R.anc(R.branches.main)].map(i => first(g.w.obj[i].msg)); return msgs.includes('Round the buttons') && msgs.includes('Document the test command'); }], ['History stays linear (no merge commit)', g => { const R = g.w.gh.repos['acme/website'].repo; let c = R.branches.main; while (c) { const o = g.w.obj[c]; if (o.parents.length > 1) return false; c = o.parents[0]; } return true; }], ['Local main matches GitHub', g => g.id('main') === g.rtip('acme/website')]],
  hints: ['Try <code>git push</code> and read the hint: “fetch first”.', '<code>git pull --rebase</code> fetches Leo’s commit and replays yours on top of it.', '<code>git push</code> again. Plain <code>git pull</code> would also work, but it adds a merge commit.'],
  solution: ['git push', 'git pull --rebase', 'git push'], learn: ['non-fast-forward', 'pull'] });

L({ id: 'upstream', line: 'remote', title: 'Publish a new line',
  brief: `<p>Your branch <code>feature/newsletter</code> exists only on your laptop. A plain <code>git push</code> fails because the branch has no <b>upstream</b>: Git does not know where on GitHub it belongs.</p><p>Push it with <code>-u</code> to create it on GitHub and remember the link, so later <code>git push</code> and <code>git pull</code> need no arguments.</p>`,
  setup(w) { hub(w); const r = clone(w); r.newBranchSwitch('feature/newsletter'); r.qc('Add newsletter form', { 'newsletter.html': '<form>\n<input type="email">\n</form>\n' }); r.qc('Thank subscribers', { 'thanks.html': '<p>Thanks!</p>\n' }); quiet(w); },
  goals: [['feature/newsletter exists on GitHub', g => g.rtip('acme/website', 'feature/newsletter') === g.id('feature/newsletter')], ['Its upstream is origin/feature/newsletter', g => g.r.upstream['feature/newsletter'] === 'origin/feature/newsletter'], ['Check tracking with git branch -vv', g => g.used(/^git branch -vv/)]],
  hints: ['Try <code>git push</code> once and read the message: it hands you the right command.', '<code>git push -u origin feature/newsletter</code>', '<code>git branch -vv</code> shows <code>[origin/feature/newsletter]</code> next to the branch.'],
  solution: ['git push -u origin feature/newsletter', 'git branch -vv'], learn: ['push-upstream'] });

L({ id: 'remote-add', line: 'remote', title: 'Connect an existing project', cwd: '~/portfolio',
  brief: `<p>Your personal portfolio has lived only on your laptop. You just created an empty repository for it on GitHub: <code>https://github.com/you/portfolio.git</code>.</p><p>Tell your local repo about it with <code>git remote add origin …</code>, then push main with <code>-u</code>.</p>`,
  setup(w) { H.me(w); const r = w.repo('~/portfolio'); r.qc('Start portfolio', { 'index.html': '<h1>My work</h1>\n' }); r.qc('Add projects list', { 'projects.html': '<ul><li>Mainline</li></ul>\n' }); w.gh.create('you/portfolio', { desc: 'My portfolio' }); w.shell.cwd = '~/portfolio'; },
  goals: [['Add a remote named origin for you/portfolio', g => g.r.remotes.origin && /you\/portfolio/.test(g.r.remotes.origin.url)], ['Push main to it', g => g.rtip('you/portfolio', 'main') === g.id('main')], ['main tracks origin/main', g => g.r.upstream.main === 'origin/main']],
  hints: ['<code>git remote add origin https://github.com/you/portfolio.git</code>', '<code>git push -u origin main</code>', 'All in one, if the GitHub repo did not exist yet: <code>gh repo create portfolio --public --source=. --push</code>.'],
  solution: ['git remote add origin https://github.com/you/portfolio.git', 'git push -u origin main'], learn: ['remotes', 'github-repository'] });

L({ id: 'force-lease', line: 'remote', title: 'Force, carefully',
  brief: `<p>You rebased your already-pushed <code>feature/search</code> onto the latest main. Your local branch and the GitHub copy now have different histories, so a normal push is refused.</p><p>This is the one time to overwrite a remote branch, and only because nobody else works on it. Use <code>--force-with-lease</code>: it refuses if someone pushed something you have not seen. Plain <code>--force</code> would not check.</p>`,
  setup(w) { hub(w); const r = clone(w); r.newBranchSwitch('feature/search'); r.qc('Add search box', { 'search.html': '<input type="search">\n' }); r.git_push(ML.parseArgs(['-u', 'origin', 'feature/search'])); w.gh.teammate('acme/website', 'main', 'Add sale banner', { 'index.html': F.index + '<div class="sale">-20%</div>\n' }, 'maya'); r.fetchFrom('origin'); r.git_rebase(ML.parseArgs(['origin/main'])); w.events = []; quiet(w); },
  goals: [['GitHub’s feature/search matches your rebased branch', g => g.rtip('acme/website', 'feature/search') === g.id('feature/search')], ['Use --force-with-lease, not --force', g => g.used(/^git push.*--force-with-lease/) && !g.used(/^git push.*(--force(?!-)|-f\b)/)]],
  hints: ['<code>git status</code> says the branches have diverged.', '<code>git push --force-with-lease</code>'],
  solution: ['git status', 'git push --force-with-lease'], learn: ['force-push', 'golden-rule'] });

/* ====================== Line 6: GitHub collaboration ====================== */
L({ id: 'issue', line: 'github', title: 'Report a fault',
  brief: `<p>On a phone, the footer covers the buy button. Before anyone fixes it, the team tracks it as an <b>issue</b>: a numbered conversation that pull requests can later close.</p><p>Use the GitHub CLI: <code>gh issue create</code> with a title containing the word “footer” and a short body. Then list the open issues.</p>`,
  setup(w) { hub(w); clone(w); w.gh.issue('acme/website', 'Add a dark mode', 'Many visitors browse at night.', 'priya'); quiet(w); },
  goals: [['Create an issue whose title mentions the footer', g => g.remote('acme/website').issues.some(i => i.by === g.w.gh.user && /footer/i.test(i.title))], ['Give it a body describing the problem', g => g.remote('acme/website').issues.some(i => i.by === g.w.gh.user && (i.body || '').length > 5)], ['List the open issues', g => g.used(/^gh issue list/)]],
  hints: ['<code>gh issue create --title "Footer covers the buy button on phones" --body "Below 400px the footer overlaps the button."</code>', '<code>gh issue list</code>. Note the number of your issue: commit messages and pull requests can refer to it as <code>#2</code>.'],
  solution: ['gh issue create --title "Footer covers the buy button on phones" --body "Below 400px wide the footer overlaps the buy button."', 'gh issue list'], learn: ['issues', 'gh-cli'] });

L({ id: 'pull-request', line: 'github', title: 'Your first pull request',
  brief: `<p>Issue <b>#1</b> says the footer covers the buy button. The team’s rule (GitHub Flow): never commit to main directly. Make a branch, commit the fix, push it, and open a <b>pull request</b> that says <code>Fixes #1</code>, so merging it will close the issue.</p><p>Every PR runs the CI workflow. Watch the GitHub panel while it goes from running to green.</p>`,
  setup(w) { hub(w, { ci: CI }); clone(w); w.gh.issue('acme/website', 'Footer covers the buy button on phones', 'Below 400px the footer overlaps the button.', 'maya'); quiet(w); },
  goals: [['Commit the fix on a new branch', g => g.branch() && g.branch() !== 'main' && g.ahead('HEAD', 'origin/main') >= 1], ['Push the branch to GitHub', g => !!g.branch() && g.branch() !== 'main' && g.rtip('acme/website', g.branch()) === g.head()], ['Open a PR whose description says Fixes #1', g => g.remote('acme/website').prs.some(p => /\b(fix(es|ed)?|close[sd]?|resolve[sd]?) #1\b/i.test(p.title + ' ' + p.body))], ['CI passes on the PR', g => g.remote('acme/website').prs.some(p => g.w.gh.checks(g.remote('acme/website'), p) === 'pass')]],
  hints: ['<code>git switch -c fix/footer</code>', 'Edit <code>style.css</code> (for example <code>echo "footer { position: static; }" >> style.css</code>), then <code>git commit -am "Stop footer covering buy button"</code>.', '<code>git push -u origin fix/footer</code>, then <code>gh pr create --title "Fix footer overlap" --body "Fixes #1"</code>. <code>gh pr checks</code> shows CI.'],
  solution: ['git switch -c fix/footer', 'echo "footer { position: static; }" >> style.css', 'git commit -am "Stop footer covering buy button"', 'git push -u origin fix/footer', 'gh pr create --title "Fix footer overlap on phones" --body "Fixes #1"', 'gh pr checks'], learn: ['pull-requests', 'github-flow', 'issues', 'github-actions'] });

L({ id: 'review', line: 'github', title: 'Code review',
  brief: `<p>Your PR <b>#2</b> adds the company logo. <code>main</code> is protected: it needs one approving review. Maya reviewed it and <b>requested changes</b>: the image has no <code>alt</code> text, so screen readers announce nothing.</p><p>Fix it on the same branch and push: the PR updates itself. When Maya approves, merge with <code>--squash</code> and let <code>--delete-branch</code> tidy up.</p>`,
  setup(w) {
    hub(w, { ci: CI, protect: { main: { pr: true, approvals: 1 } } });
    const r = clone(w); r.newBranchSwitch('feature/logo'); r.qc('Add logo to header', { 'index.html': F.index.replace('<h1>Acme Lamps</h1>', '<h1><img src="logo.svg"> Acme Lamps</h1>') });
    r.git_push(ML.parseArgs(['-u', 'origin', 'feature/logo']));
    const e = w.gh.repos['acme/website']; e.num = 2;
    const pr = { n: 2, title: 'Add logo to header', body: 'Adds the SVG logo next to the heading.', head: 'feature/logo', headKey: e.key, base: 'main', state: 'open', by: w.gh.user, reviews: [], comments: [], time: w.clock, requested: ['mayachen'] };
    e.prs.push(pr); e.num = 3; w.gh.startRun(e, 'pull_request', 'feature/logo', r.head(), 2);
    w.gh.review(e, pr, 'maya', 'changes', 'Please add alt text to the logo image.');
    w.events = []; quiet(w);
  },
  hooks: { prUpdated(w, { entry, pr }) { const tip = w.gh.headTip(pr), html = entry.repo.tree(tip)['index.html'] || ''; w.later(1600, () => { if (/<img[^>]*alt="[^"]+"/.test(html)) w.gh.review(entry, pr, 'maya', 'approved', 'Perfect, thank you!'); else w.gh.review(entry, pr, 'maya', 'commented', 'The img still has no alt text.'); }); } },
  goals: [['Push a commit that adds alt text', g => /<img[^>]*alt="[^"]+"/.test(g.remote('acme/website').repo.tree(g.w.gh.headTip(g.remote('acme/website').prs[0]) || g.remote('acme/website').prs[0].mergedAs)['index.html'] || '')], ['Get Maya’s approval', g => g.w.gh.reviewState(g.remote('acme/website').prs[0]).approvals >= 1], ['Squash-merge PR #2', g => g.remote('acme/website').prs[0].state === 'merged' && g.remote('acme/website').prs[0].method === 'squash'], ['Your local main is up to date', g => g.remote('acme/website').prs[0].state === 'merged' && g.id('main') === g.rtip('acme/website')]],
  hints: ['<code>gh pr view 2</code> shows the review. Edit <code>index.html</code> and give the img an <code>alt="Acme logo"</code>.', '<code>git commit -am "Add alt text to logo"</code>, then <code>git push</code>. Wait for Maya in the GitHub panel.', '<code>gh pr merge 2 --squash --delete-branch</code>. Without --delete-branch, finish with <code>git switch main</code> and <code>git pull</code>.'],
  solution: ['gh pr view 2', { write: 'index.html', text: F.index.replace('<h1>Acme Lamps</h1>', '<h1><img src="logo.svg" alt="Acme logo"> Acme Lamps</h1>') }, 'git commit -am "Add alt text to logo"', 'git push', { wait: true }, 'gh pr merge 2 --squash --delete-branch'], learn: ['code-review', 'branch-protection', 'merge-strategies'] });

L({ id: 'strategies', line: 'github', title: 'Three ways to join',
  brief: `<p>Three teammates’ PRs are approved and green. GitHub offers three merge buttons, and each leaves a different shape on main:</p><ul><li><b>Merge commit</b> keeps every commit and adds a junction.</li><li><b>Squash</b> turns the whole PR into one new commit.</li><li><b>Rebase</b> replays each commit on top of main, no junction.</li></ul><p>Merge #1 with a merge commit, #2 squashed, #3 rebased. Then pull and look at the result with <code>git log --oneline --graph</code>.</p>`,
  setup(w) {
    hub(w); const e = w.gh.repos['acme/website'], R = e.repo, base = R.branches.main;
    const mk = (b, who, commits) => { let tip = base; for (const [m, f] of commits) { const t = Object.assign({}, R.tree(tip)); Object.assign(t, f); tip = R.mkCommit([tip], t, m, ML.AUTHORS[who]).id; } R.branches[b] = tip; R.created[b] = ++w.bseq; };
    mk('feature/faq', 'sam', [['Add FAQ page', { 'faq.html': '<h1>FAQ</h1>\n' }], ['Answer shipping questions', { 'faq.html': '<h1>FAQ</h1>\n<p>We ship in 2 days.</p>\n' }]]);
    mk('feature/reviews', 'priya', [['Add reviews section', { 'reviews.html': '<h1>Reviews</h1>\n' }], ['wip', { 'reviews.html': '<h1>Reviews</h1>\n<p>★★★★★</p>\n' }], ['Fix star alignment', { 'reviews.html': '<h1>Reviews</h1>\n<p class="stars">★★★★★</p>\n' }]]);
    mk('feature/sitemap', 'leo', [['Add sitemap', { 'sitemap.xml': '<urlset/>\n' }], ['Add robots.txt', { 'robots.txt': 'User-agent: *\n' }]]);
    [['Add FAQ page', 'feature/faq', 'samortiz'], ['Customer reviews', 'feature/reviews', 'priyanair'], ['Sitemap and robots', 'feature/sitemap', 'leonovak']].forEach(([t, b, by], i) => e.prs.push({ n: i + 1, title: t, body: '', head: b, headKey: e.key, base: 'main', state: 'open', by, reviews: [{ by: 'mayachen', state: 'approved' }], comments: [], time: w.clock }));
    e.num = 4; clone(w); quiet(w);
  },
  goals: [['#1 merged with a merge commit', g => g.remote('acme/website').prs[0].method === 'merge'], ['#2 squashed', g => g.remote('acme/website').prs[1].method === 'squash'], ['#3 rebased', g => g.remote('acme/website').prs[2].method === 'rebase'], ['Pull, so local main matches GitHub', g => g.remote('acme/website').prs.every(p => p.state === 'merged') && g.id('main') === g.rtip('acme/website')], ['Look at the shape with git log --graph', g => g.used(/^git (log .*--graph|lg)/)]],
  hints: ['<code>gh pr list</code>, then <code>gh pr merge 1 --merge</code>.', '<code>gh pr merge 2 --squash</code> and <code>gh pr merge 3 --rebase</code>.', '<code>git pull</code>, then <code>git log --oneline --graph</code>: one junction, one single squashed commit, two rebased copies.'],
  solution: ['gh pr list', 'gh pr merge 1 --merge', 'gh pr merge 2 --squash', 'gh pr merge 3 --rebase', 'git pull', 'git log --oneline --graph'], learn: ['merge-strategies'] });

L({ id: 'ci-fail', line: 'github', title: 'Red signal',
  brief: `<p>Your PR <b>#4</b> changed how prices are formatted, and the CI check is <b>red</b>. <code>main</code> is protected: changes must come through a PR whose checks pass. Pushing straight to main is not an option either.</p><p>Read the failure, fix <code>app.js</code> on your branch, push, wait for green, merge.</p>`,
  setup(w) {
    hub(w, { ci: Object.assign({}, CI, { ms: 2600 }), protect: { main: { pr: true, checks: true } } });
    const r = clone(w); r.newBranchSwitch('feature/prices'); r.qc('Show whole-dollar prices', { 'app.js': F.app.replace('PRICE.toFixed(2)', 'Math.round(PRICE)') });
    r.git_push(ML.parseArgs(['-u', 'origin', 'feature/prices']));
    const e = w.gh.repos['acme/website']; e.num = 4;
    e.prs.push({ n: 4, title: 'Simplify price display', body: '', head: 'feature/prices', headKey: e.key, base: 'main', state: 'open', by: w.gh.user, reviews: [], comments: [], time: w.clock }); e.num = 5;
    const run = w.gh.startRun(e, 'pull_request', 'feature/prices', r.head(), 4); w.gh.finishRun(e, run);
    w.events = []; quiet(w);
  },
  goals: [['Read why the check failed', g => g.tried(/^gh (pr checks|run view)/)], ['Push a fix to feature/prices', g => /toFixed\(2\)/.test(g.remote('acme/website').repo.tree(g.rtip('acme/website', 'feature/prices') || g.remote('acme/website').prs[0].mergedAs)['app.js'] || '')], ['Checks turn green', g => g.w.gh.checks(g.remote('acme/website'), g.remote('acme/website').prs[0]) === 'pass' || g.remote('acme/website').prs[0].state === 'merged'], ['Merge PR #4', g => g.remote('acme/website').prs[0].state === 'merged']],
  hints: ['<code>gh pr checks</code> or <code>gh run view</code> shows the failing test.', 'Put <code>PRICE.toFixed(2)</code> back in <code>app.js</code>, commit, <code>git push</code>.', 'Wait until <code>gh pr checks</code> is green, then <code>gh pr merge 4 --merge</code>. Or merge right away with <code>gh pr merge 4 --merge --auto</code>.'],
  solution: ['gh pr checks', { write: 'app.js', text: F.app }, 'git commit -am "Keep two decimals in prices"', 'git push', { wait: true }, 'gh pr merge 4 --merge'], learn: ['github-actions', 'branch-protection'] });

const LUMEN = 'https://github.com/openlamp/lumen.git';
const lumen = w => { H.me(w); return w.gh.create('openlamp/lumen', { canPush: false, desc: 'Open source lighting toolkit' }, t => { t.config['user.name'] = ML.AUTHORS.rosa.name; t.config['user.email'] = ML.AUTHORS.rosa.email; t.qc('Initial import', { 'README.md': '# Lumen\n\nLumen is a ligthweight toolkit for lamps.\n', 'lumen.js': 'export const on = () => true;\n' }); t.qc('Add dimmer', { 'lumen.js': 'export const on = () => true;\nexport const dim = n => n;\n' }); }); };
L({ id: 'fork', line: 'github', title: 'Contribute to open source', start: '~', cwd: '~/lumen',
  brief: `<p>The open source project <code>openlamp/lumen</code> has a typo in its README: “ligthweight”. You cannot push to their repository, and that is normal.</p><p>The open source route: <b>fork</b> it (your own copy on GitHub), clone your fork, fix the typo on a branch, push to your fork, and open a PR back to <code>openlamp/lumen</code>.</p>`,
  setup(w) { lumen(w); },
  goals: [['Fork openlamp/lumen to your account', g => !!g.remote('you/lumen') || Object.values(g.w.gh.repos).some(e => e.forkOf === 'openlamp/lumen')], ['Clone your fork with an upstream remote', g => g.r && g.r.initialized && g.r.remotes.upstream && /openlamp\/lumen/.test(g.r.remotes.upstream.url) && /\/lumen/.test(g.r.remotes.origin.url) && !/openlamp/.test(g.r.remotes.origin.url)], ['Fix “ligthweight” on a branch in your fork', g => Object.values(g.w.gh.repos).filter(e => e.forkOf === 'openlamp/lumen').some(e => keys(e.repo.branches).some(b => b !== 'main' && (e.repo.tree(e.repo.branches[b])['README.md'] || '').includes('lightweight')))], ['Open a PR into openlamp/lumen', g => g.remote('openlamp/lumen').prs.some(p => p.headKey !== 'openlamp/lumen')]],
  hints: ['<code>gh repo fork openlamp/lumen --clone</code> forks and clones in one go, with <code>upstream</code> pointing at the original.', '<code>cd lumen</code>, <code>git switch -c fix-readme-typo</code>, fix README.md (try <code>edit README.md</code>), commit.', '<code>git push -u origin fix-readme-typo</code>, then <code>gh pr create --title "Fix typo in README" --body "ligthweight → lightweight"</code>.'],
  solution: ['gh repo fork openlamp/lumen --clone', 'cd lumen', 'git remote -v', 'git switch -c fix-readme-typo', { write: 'README.md', text: '# Lumen\n\nLumen is a lightweight toolkit for lamps.\n' }, 'git commit -am "Fix typo in README"', 'git push -u origin fix-readme-typo', 'gh pr create --title "Fix typo in README" --body "ligthweight to lightweight"'], learn: ['forks', 'pull-requests'] });

L({ id: 'sync-fork', line: 'github', title: 'Keep your fork fresh', cwd: '~/lumen',
  brief: `<p>A month later, <code>openlamp/lumen</code> has moved on, but your fork and your clone are stuck in the past. Before starting new work, sync.</p><p>Fetch from <code>upstream</code>, fast-forward your local main to <code>upstream/main</code>, then push main to your fork (<code>origin</code>).</p>`,
  setup(w) { const e = lumen(w); w.gh.user = 'you'; w.gh.fork(e); w.sh('~', 'git clone https://github.com/you/lumen.git'); w.sh('~/lumen', 'git remote add upstream ' + LUMEN); w.sh('~/lumen', 'git fetch upstream'); w.gh.teammate('openlamp/lumen', 'main', 'Add colour temperature', { 'temp.js': 'export const kelvin = 2700;\n' }, 'rosa'); w.gh.teammate('openlamp/lumen', 'main', 'Document dimmer', { 'README.md': '# Lumen\n\nLumen is a lightweight toolkit for lamps.\n\n`dim(n)` sets brightness.\n' }, 'rosa'); w.events = []; w.shell.cwd = '~/lumen'; quiet(w); },
  goals: [['Fetch the latest from upstream', g => g.used(/^git fetch upstream|^git fetch --all|^git pull upstream|^gh repo sync/)], ['Local main matches upstream/main', g => g.id('main') === g.rtip('openlamp/lumen')], ['Your fork on GitHub is up to date too', g => g.rtip('you/lumen') === g.rtip('openlamp/lumen')]],
  hints: ['<code>git fetch upstream</code>', '<code>git merge upstream/main</code> (a fast-forward) while on main.', '<code>git push origin main</code>. The CLI shortcut for the GitHub side is <code>gh repo sync you/lumen</code>.'],
  solution: ['git fetch upstream', 'git merge upstream/main', 'git push origin main'], learn: ['forks'] });

L({ id: 'release', line: 'github', title: 'Opening day',
  brief: `<p>The site is ready for its first stable version. Releases are built on tags: create an <b>annotated</b> tag <code>v1.0.0</code> on main, push it (tags do not travel with a normal <code>git push</code>), and publish a GitHub release for it.</p>`,
  setup(w) { hub(w); clone(w); quiet(w); },
  goals: [['Annotated tag v1.0.0 on main', g => g.r.tags['v1.0.0'] && g.r.tags['v1.0.0'].ann && g.r.tags['v1.0.0'].target === g.id('main')], ['Push the tag to GitHub', g => !!g.remote('acme/website').repo.tags['v1.0.0'] && g.remote('acme/website').repo.tags['v1.0.0'].ann], ['Publish the v1.0.0 release', g => g.remote('acme/website').releases.some(x => x.tag === 'v1.0.0')]],
  hints: ['<code>git tag -a v1.0.0 -m "First stable release"</code>', '<code>git push origin v1.0.0</code> (or <code>git push --tags</code>).', '<code>gh release create v1.0.0 --title "v1.0.0" --notes "First stable release"</code>'],
  solution: ['git tag -a v1.0.0 -m "First stable release"', 'git push origin v1.0.0', 'gh release create v1.0.0 --title "v1.0.0" --notes "First stable release"'], learn: ['releases', 'tags'] });

/* ====================== Final run ====================== */
L({ id: 'rush-hour', line: 'github', title: 'Rush hour', boss: true,
  brief: `<p>The final run. You are deep in <code>feature/search</code> with uncommitted work when Maya opens issue <b>#7</b>: the checkout total shows <code>NaN</code> on the live site. Main is protected and needs green checks.</p><ol><li>Park your work.</li><li>Branch a hotfix from the latest main, fix <code>app.js</code>, push, open a PR that closes #7, merge it when green.</li><li>Return to your feature, rebase it onto the new main, and unpark your work.</li></ol>`,
  setup(w) {
    hub(w, { ci: Object.assign({}, CI, { ms: 2200 }), protect: { main: { pr: true, checks: true } } }, t => t.qc('Add order total', { 'app.js': F.app + 'const TOTAL = PRICE * qty;\n' }, 'leo'));
    const r = clone(w); r.newBranchSwitch('feature/search'); r.qc('Add search box', { 'search.html': '<input type="search">\n' });
    r.work['search.html'] += '<ul id="results"></ul>\n';
    w.gh.issue('acme/website', 'Checkout total shows NaN', 'app.js multiplies by an undefined qty.', 'maya'); const e = w.gh.repos['acme/website']; e.issues[0].n = 7; e.num = 8;
    w.gh.teammate('acme/website', 'main', 'Add FAQ page', { 'faq.html': '<h1>FAQ</h1>\n' }, 'sam'); w.events = []; quiet(w);
  },
  goals: [['Park your unfinished search work', g => g.used(/^git stash/)], ['Fix the NaN on a hotfix branch and merge it through a PR', g => g.remote('acme/website').prs.some(p => p.state === 'merged') && !/\* qty/.test(g.remote('acme/website').repo.tree(g.rtip('acme/website'))['app.js'])], ['Issue #7 is closed by the PR', g => g.remote('acme/website').issues.some(i => i.n === 7 && i.state === 'closed' && typeof i.closedBy === 'number')], ['feature/search sits on top of the new main', g => g.isAnc(g.rtip('acme/website'), 'feature/search') && g.branch() === 'feature/search'], ['Your unfinished work is back, stash empty', g => (g.file('search.html') || '').includes('results') && g.r.stash.length === 0]],
  hints: ['<code>git stash</code>, <code>git switch main</code>, <code>git pull</code>, <code>git switch -c hotfix/nan-total</code>.', 'Change the total line to <code>const TOTAL = PRICE * 1;</code> (or delete it), commit with “Fix NaN total (fixes #7)”, <code>git push -u origin hotfix/nan-total</code>, <code>gh pr create --fill</code>.', 'When green: <code>gh pr merge --squash --delete-branch</code>. Then <code>git switch feature/search</code>, <code>git rebase main</code>, <code>git stash pop</code>.'],
  solution: ['git stash', 'git switch main', 'git pull', 'git switch -c hotfix/nan-total', { write: 'app.js', text: F.app + 'const TOTAL = PRICE * 1;\n' }, 'git commit -am "Fix NaN total (fixes #7)"', 'git push -u origin hotfix/nan-total', 'gh pr create --fill', { wait: true }, 'gh pr merge --squash --delete-branch', 'git switch feature/search', 'git rebase main', 'git stash pop'], learn: ['github-flow', 'stash', 'rebase'] });

/* line metadata for the network map */
ML.LINES = [
  { id: 'basics', name: 'Snapshots', color: '#0057b8', code: 'S' },
  { id: 'branches', name: 'Branches', color: '#00a651', code: 'B' },
  { id: 'rewrite', name: 'Rewriting history', color: '#8e3fa8', code: 'R' },
  { id: 'undo', name: 'Undo & rescue', color: '#f39200', code: 'U' },
  { id: 'pro', name: 'Pro toolkit', color: '#7a5c3e', code: 'P' },
  { id: 'remote', name: 'Remotes', color: '#00a0b0', code: 'O' },
  { id: 'github', name: 'GitHub collaboration', color: '#e4007c', code: 'G' }
];
const order = ML.LINES.map(l => l.id);
LV.sort((a, b) => order.indexOf(a.line) - order.indexOf(b.line));
LV.forEach((l, i) => { l.index = i; });
})(typeof window !== 'undefined' ? window : globalThis);
