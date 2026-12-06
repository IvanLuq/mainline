/* Mainline levels, part 1: Snapshots, Branches, Rewriting history, Undo & rescue, Pro toolkit. */
(function (G) {
'use strict';
const ML = G.ML, LV = ML.LEVELS = ML.LEVELS || [];
const { short, first, own, keys } = ML;

const F = {
  index: '<!doctype html>\n<title>Acme Lamps</title>\n<h1>Acme Lamps</h1>\n<p>Lamps for every desk.</p>\n<footer>© Acme</footer>\n',
  style: 'body { font-family: sans-serif; }\nh1 { color: #222; }\n',
  app: "const PRICE = 49;\nfunction price() { return '$' + PRICE.toFixed(2); }\n"
};
const H = ML.LH = {
  F,
  me(w) { const p = w.vars.player || {}; w.gconfig['user.name'] = p.name || 'You'; w.gconfig['user.email'] = p.email || 'you@example.com'; },
  site(w, extra) {
    H.me(w);
    const r = w.repo('~/website');
    r.qc('Create homepage', { 'index.html': F.index }, 'maya');
    r.qc('Add stylesheet', { 'style.css': F.style }, 'maya');
    if (extra !== false) r.qc('Add price script', { 'app.js': F.app }, 'sam');
    return r;
  },
  edit(r, p, from, to) { r.work[p] = r.work[p].replace(from, to); },
  line(r, p, l) { r.work[p] = (r.work[p] || '') + l + '\n'; }
};
/* goal context shared by the game and the tests */
ML.goalCtx = function (w, level) {
  const r = w.fs[level.cwd] || w.shell.repo;
  const g = {
    w, r, gh: w.gh, v: w.vars,
    ok: () => r && r.initialized,
    used: re => w.cmdlog.some(c => c.ok && re.test(c.line)),
    tried: re => w.cmdlog.some(c => re.test(c.line)),
    head: () => r.head(), branch: () => r.HEAD.b,
    obj: id => w.obj[id],
    msg: ref => { const id = r.tryResolve(ref); return id ? first(w.obj[id].msg) : null; },
    id: ref => r.tryResolve(ref),
    tree: ref => r.tree(r.tryResolve(ref)),
    file: p => r.work[p],
    status: () => r.statusData(),
    clean: () => { const s = r.statusData(); return s.clean && !s.untracked.length; },
    fp: ref => { const out = []; let c = r.tryResolve(ref); while (c) { out.push(w.obj[c]); c = w.obj[c].parents[0]; } return out; },
    msgs: ref => g.fp(ref).map(c => first(c.msg)),
    ahead: (a, b) => { const x = r.tryResolve(a), y = r.tryResolve(b); return x && y ? r.between(y, x).length : -1; },
    isAnc: (a, b) => { const x = r.tryResolve(a), y = r.tryResolve(b); return !!(x && y && r.isAnc(x, y)); },
    find: m => { const ids = [...r.known].filter(i => first(w.obj[i].msg) === m).sort((a, b) => w.obj[b].seq - w.obj[a].seq); return ids.length ? short(ids[0]) : '<hash>'; },
    noMarkers: () => !keys(r.work).some(p => ML.hasMarkers(r.work[p])),
    remote: key => w.gh.repos[key],
    rtip: (key, b) => { const e = w.gh.repos[key]; return e && e.repo.branches[b || e.def]; },
    linear: ref => g.fp(ref).every(c => c.parents.length < 2)
  };
  return g;
};
const L = def => { LV.push(Object.assign({ cwd: '~/website', hints: [], learn: [], par: def.solution ? def.solution.length : 3 }, def)); };

/* ====================== Line 1: Snapshots ====================== */
L({ id: 'init', line: 'basics', title: 'Open the line',
  brief: `<p>Welcome aboard. The Acme Lamps team keeps its website in a folder called <code>website</code>, but nobody ever turned it into a Git repository, so there is no history at all.</p><p>A repository is just a folder with a hidden <code>.git</code> directory inside, where Git keeps every snapshot. Create one here.</p>`,
  setup(w) { const r = w.mkdir('~/website'); r.work['index.html'] = F.index; r.work['style.css'] = F.style; },
  goals: [['Turn ~/website into a Git repository', g => g.ok()], ['Look at the result with git status', g => g.used(/^git status/)]],
  hints: ['Every Git story starts with one command run inside the project folder: <code>git init</code>.', 'Then run <code>git status</code>: both files show up as untracked, because Git sees them but does not track them yet.'],
  solution: ['git init', 'git status'], learn: ['repository', 'working-tree'] });

L({ id: 'identity', line: 'basics', title: 'Tell Git who you are',
  brief: `<p>Every commit records an author: a name and an email. Git refuses to commit until it knows yours.</p><p>Set them once for your whole computer with <code>--global</code>. Use your real name if you like: the next levels will sign your commits with it.</p>`,
  setup(w) { const r = w.repo('~/website'); r.work['index.html'] = F.index; r.work['style.css'] = F.style; },
  goals: [['Set user.name globally', g => !!g.w.cfg('user.name')], ['Set user.email globally', g => /.+@.+\..+/.test(g.w.cfg('user.email') || '')], ['Check them with git config --list (or --get)', g => g.used(/^git config (--global )?(--list|-l|--get|user\.(name|email)$)/)]],
  hints: ['The command is <code>git config --global user.name "Your Name"</code>. The quotes keep the space inside the name.', 'Then <code>git config --global user.email "you@example.com"</code>.', 'Finally <code>git config --list</code> shows everything Git knows about you.'],
  solution: ['git config --global user.name "Ada Lovelace"', 'git config --global user.email "ada@example.com"', 'git config --list'], learn: ['git-config'] });

L({ id: 'stage', line: 'basics', title: 'Board the platform',
  brief: `<p>Git commits only what waits in the <b>staging area</b>. You choose who boards.</p><p>The folder holds the homepage, the stylesheet and <code>notes.txt</code>, your private to-do list. Stage the two website files and leave the notes behind.</p>`,
  setup(w) { H.me(w); const r = w.repo('~/website'); r.work['index.html'] = F.index; r.work['style.css'] = F.style; r.work['notes.txt'] = 'ask Maya about the logo\nbuy coffee\n'; },
  goals: [['Stage index.html', g => !!g.r.index['index.html']], ['Stage style.css', g => !!g.r.index['style.css']], ['Keep notes.txt out of the staging area', g => !g.r.index['notes.txt']]],
  hints: ['<code>git status</code> lists untracked files in red.', '<code>git add</code> takes file names: <code>git add index.html style.css</code>.', 'Staged something by mistake? <code>git rm --cached notes.txt</code> takes it back off the platform and leaves it in your folder. Before the first commit that is the way, as <code>git status</code> says; after it, <code>git restore --staged</code> does the same.'],
  solution: ['git status', 'git add index.html style.css', 'git status'], par: 3, learn: ['staging-area', 'git-status'] });

L({ id: 'first-commit', line: 'basics', title: 'First departure',
  brief: `<p>Two files are staged. A <b>commit</b> takes a snapshot of exactly what is staged and gives it a unique hash, like a station on the map.</p><p>Write a message that says what the commit does, in the imperative: “Add homepage”, not “added stuff”.</p>`,
  setup(w) { H.me(w); const r = w.repo('~/website'); r.work['index.html'] = F.index; r.work['style.css'] = F.style; r.work['notes.txt'] = 'buy coffee\n'; r.index['index.html'] = F.index; r.index['style.css'] = F.style; },
  goals: [['Commit the staged files', g => !!g.head() && !!g.tree('HEAD')['index.html'] && !!g.tree('HEAD')['style.css']], ['Use a message of at least 2 words', g => g.head() && first(g.obj(g.head()).msg).trim().split(/\s+/).length >= 2], ['Leave notes.txt untracked', g => g.head() && !g.tree('HEAD')['notes.txt']]],
  hints: ['<code>git commit -m "Your message"</code> commits with a message.', 'Afterwards, <code>git log</code> shows your first station.'],
  solution: ['git commit -m "Add homepage and styles"', 'git log'], learn: ['commits-snapshots', 'commit-messages'] });

L({ id: 'diff', line: 'basics', title: 'Spot the difference',
  brief: `<p>You added opening hours to <code>index.html</code>. While testing, you also put a red debug outline in <code>style.css</code> that must never ship.</p><p>Use <code>git diff</code> to see both changes, then commit <b>only</b> the homepage. <code>git diff --staged</code> shows what is about to board.</p>`,
  setup(w) { const r = H.site(w, false); H.line(r, 'index.html', '<p>Open 9:00 to 18:00</p>'); H.line(r, 'style.css', '* { outline: 1px solid red; }'); },
  goals: [['Inspect your changes with git diff', g => g.used(/^git diff/)], ['Commit the opening hours in index.html', g => (g.tree('HEAD')['index.html'] || '').includes('Open 9:00')], ['Do not commit the debug outline', g => !(g.tree('HEAD')['style.css'] || '').includes('outline')], ['Keep the outline as a local change for now', g => (g.file('style.css') || '').includes('outline')]],
  hints: ['<code>git diff</code> compares your working files with the staging area.', 'Stage one file: <code>git add index.html</code>, then check <code>git diff --staged</code>.', '<code>git commit -m "Add opening hours"</code>. Avoid <code>git commit -a</code> here: it would stage style.css too.'],
  solution: ['git diff', 'git add index.html', 'git diff --staged', 'git commit -m "Add opening hours"'], learn: ['git-diff', 'staging-area'] });

L({ id: 'restore', line: 'basics', title: 'Wrong platform',
  brief: `<p>Two accidents. You staged a half-finished <code>index.html</code>, and <code>style.css</code> is full of experiments you want to throw away.</p><p>Unstage the homepage but keep your edits in the file. Then put <code>style.css</code> back exactly as it was in the last commit.</p>`,
  setup(w) { const r = H.site(w, false); H.line(r, 'index.html', '<p>Newsletter: coming soo'); r.index['index.html'] = r.work['index.html']; H.edit(r, 'style.css', '#222', 'hotpink'); H.line(r, 'style.css', 'p { font-size: 40px; }'); },
  goals: [['Unstage index.html', g => g.r.index['index.html'] === g.tree('HEAD')['index.html']], ['Keep your newsletter edit in index.html', g => (g.file('index.html') || '').includes('Newsletter')], ['Discard every change to style.css', g => g.file('style.css') === g.tree('HEAD')['style.css']]],
  hints: ['<code>git status</code> tells you the exact commands in its hints.', '<code>git restore --staged index.html</code> unstages but keeps the file as it is.', '<code>git restore style.css</code> overwrites the file with the committed version. That cannot be undone: the experiments are gone.'],
  solution: ['git status', 'git restore --staged index.html', 'git restore style.css'], learn: ['git-restore'] });

L({ id: 'ignore', line: 'basics', title: 'No ticket, no ride',
  brief: `<p>The folder is full of things that must never be committed: <code>debug.log</code>, a <code>.env</code> file with a password, and a whole <code>node_modules/</code> folder.</p><p>Create a <code>.gitignore</code> that keeps them out, then commit <code>app.js</code> together with the <code>.gitignore</code>. Afterwards <code>git status</code> should be completely clean.</p>`,
  setup(w) { const r = H.site(w, false); r.work['app.js'] = F.app; r.work['debug.log'] = 'GET / 200\n'; r.work['.env'] = 'DB_PASSWORD=hunter2\n'; r.work['node_modules/lamp-ui/index.js'] = 'module.exports = {};\n'; r.work['node_modules/lamp-ui/package.json'] = '{}\n'; },
  goals: [['Commit a .gitignore', g => !!g.tree('HEAD')['.gitignore']], ['Commit app.js', g => !!g.tree('HEAD')['app.js']], ['Never commit .env, logs or node_modules', g => !keys(g.tree('HEAD')).some(p => p === '.env' || p.endsWith('.log') || p.startsWith('node_modules/'))], ['End with a clean git status', g => g.clean()]],
  hints: ['Write patterns, one per line: <code>echo "*.log" > .gitignore</code>, then append with <code>>></code>: <code>echo ".env" >> .gitignore</code>.', 'A folder pattern ends with a slash: <code>node_modules/</code>. You can also open the file with <code>edit .gitignore</code>.', 'Check with <code>git status</code>, then <code>git add .</code> and commit.'],
  solution: ['echo "*.log" > .gitignore', 'echo ".env" >> .gitignore', 'echo "node_modules/" >> .gitignore', 'git status', 'git add .', 'git commit -m "Add price script and gitignore"'], par: 6, learn: ['gitignore'] });

L({ id: 'history', line: 'basics', title: 'Read the timetable',
  brief: `<p>The team wants to mark the moment the footer arrived as version <code>v0.1</code>. Somebody called Sam wrote it, weeks ago.</p><p>Search the history with <code>git log</code>, look at the commit with <code>git show</code>, and put a tag named <code>v0.1</code> on it.</p>`,
  setup(w) { const r = H.site(w); H.line(r, 'index.html', '<nav>Shop · About</nav>'); r.qc('Add navigation', { 'index.html': r.work['index.html'] }, 'priya'); r.qc('Add footer links', { 'index.html': r.work['index.html'] + '<footer><a href="/about">About</a></footer>\n' }, 'sam'); r.qc('Use darker headings', { 'style.css': F.style.replace('#222', '#111') }, 'maya'); r.qc('Fix typo in footer', { 'index.html': r.work['index.html'].replace('About</a></footer>', 'About us</a></footer>') }, 'leo'); r.qc('Add sale banner', { 'index.html': r.work['index.html'] + '<div class="sale">-20%</div>\n' }, 'priya'); },
  goals: [['Search the history (git log)', g => g.used(/^git log/)], ['Inspect a commit with git show', g => g.used(/^git show/)], ['Tag the “Add footer links” commit as v0.1', g => g.r.tags['v0.1'] && first(g.obj(g.r.tags['v0.1'].target).msg) === 'Add footer links']],
  hints: ['<code>git log --oneline</code> fits one commit per line. <code>git log --author=Sam</code> filters by author.', 'Click a station on the map to copy its hash into the terminal.', '<code>git tag v0.1 &lt;hash&gt;</code> tags any commit, not only the latest.'],
  solution: ['git log --oneline --author=Sam', g => `git show ${g.find('Add footer links')}`, g => `git tag v0.1 ${g.find('Add footer links')}`], learn: ['git-log', 'git-show', 'tags'] });

L({ id: 'mv-rm', line: 'basics', title: 'Rename the stops',
  brief: `<p>The page <code>about.html</code> should now be called <code>team.html</code>, and <code>old.css</code> is dead weight.</p><p>Let Git do both: <code>git mv</code> renames and stages the rename in one go, <code>git rm</code> deletes and stages the deletion. Then commit.</p>`,
  setup(w) { const r = H.site(w); r.qc('Add about page and legacy styles', { 'about.html': '<h1>Our team</h1>\n<p>Maya, Sam, Priya and Leo.</p>\n', 'old.css': '.legacy { display: none; }\n' }, 'leo'); },
  goals: [['Rename about.html to team.html', g => !!g.tree('HEAD')['team.html'] && !g.tree('HEAD')['about.html']], ['Delete old.css', g => g.head() && !g.tree('HEAD')['old.css'] && !g.file('old.css')], ['Commit with a clean working tree', g => g.clean() && g.msg('HEAD') !== 'Add about page and legacy styles']],
  hints: ['<code>git mv about.html team.html</code>', '<code>git rm old.css</code>', '<code>git status</code> shows the rename as <code>renamed: about.html -> team.html</code>. Commit it.'],
  solution: ['git mv about.html team.html', 'git rm old.css', 'git status', 'git commit -m "Rename about page to team"'], learn: ['rm-mv'] });

/* ====================== Line 2: Branches ====================== */
L({ id: 'branch', line: 'branches', title: 'A new line',
  brief: `<p>A branch is a movable label pointing at a commit. Making one costs nothing: no files are copied.</p><p>You are about to build a menu page. Start a branch called <code>feature/menu</code> and switch onto it, so <code>main</code> stays untouched.</p>`,
  setup(w) { H.site(w); },
  goals: [['Create a branch named feature/menu', g => own(g.r.branches, 'feature/menu')], ['Switch onto it (HEAD → feature/menu)', g => g.branch() === 'feature/menu'], ['List your branches with git branch', g => g.used(/^git branch$|^git branch -(v|a|vv)/)]],
  hints: ['<code>git switch -c feature/menu</code> creates and switches in one step. The old way is <code>git checkout -b feature/menu</code>.', 'Watch the map: the you-are-here marker moves to the new label, on the same station.', '<code>git branch</code> lists branches with a star on the current one.'],
  solution: ['git switch -c feature/menu', 'git branch'], learn: ['branches', 'head', 'switch-checkout'] });

L({ id: 'branch-commit', line: 'branches', title: 'Two tracks',
  brief: `<p>You are on <code>feature/menu</code>, and <code>menu.html</code> is waiting. Commit it, add a second dish in another commit, then switch back to <code>main</code>.</p><p>Watch the files panel when you switch: <code>menu.html</code> vanishes on main because main has never seen it. It is safe on its branch.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/menu', r.head()); r.toBranch('feature/menu'); w.out = new ML.Out(); r.work['menu.html'] = '<h1>Menu</h1>\n<ul>\n<li>Coffee</li>\n</ul>\n'; },
  goals: [['Make at least 2 commits on feature/menu', g => g.ahead('feature/menu', 'main') >= 2], ['Switch back to main', g => g.branch() === 'main'], ['main does not contain menu.html', g => !g.tree('main')['menu.html'] && !g.file('menu.html')]],
  hints: ['<code>git add menu.html</code> then <code>git commit -m "Add menu page"</code>.', 'Add a line: <code>echo "&lt;li&gt;Tea&lt;/li&gt;" >> menu.html</code>, then <code>git commit -am "Add tea"</code>. <code>-a</code> stages tracked files for you.', '<code>git switch main</code>'],
  solution: ['git add menu.html', 'git commit -m "Add menu page"', 'echo "<li>Tea</li>" >> menu.html', 'git commit -am "Add tea to menu"', 'git switch main'], learn: ['branches', 'switch-checkout'] });

L({ id: 'ff-merge', line: 'branches', title: 'Straight through',
  brief: `<p>The menu is finished and <code>main</code> has not moved since the branch started. Merging now is a <b>fast-forward</b>: Git just slides the <code>main</code> label forward. No new commit is needed.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/menu', r.head()); r.toBranch('feature/menu'); r.qc('Add menu page', { 'menu.html': '<h1>Menu</h1>\n<ul>\n<li>Coffee</li>\n</ul>\n' }); r.qc('Add tea to menu', { 'menu.html': '<h1>Menu</h1>\n<ul>\n<li>Coffee</li>\n<li>Tea</li>\n</ul>\n' }); r.toBranch('main'); w.out = new ML.Out(); },
  goals: [['Bring feature/menu into main', g => g.isAnc('feature/menu', 'main')], ['As a fast-forward: no merge commit', g => g.obj(g.id('main')).parents.length === 1 && g.id('main') === g.id('feature/menu')], ['Stay on main', g => g.branch() === 'main']],
  hints: ['You merge <i>into</i> the branch you are on. You are on main already.', '<code>git merge feature/menu</code>. The output says <code>Fast-forward</code>.'],
  solution: ['git merge feature/menu'], learn: ['fast-forward'] });

L({ id: 'three-way', line: 'branches', title: 'The junction',
  brief: `<p>While you built the contact form on <code>feature/contact</code>, Maya committed to <code>main</code>. The lines have diverged, so a fast-forward is impossible.</p><p>Merge anyway: Git compares both tips with their common ancestor and records a <b>merge commit</b> with two parents, a junction on the map.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/contact', r.head()); r.toBranch('feature/contact'); r.qc('Add contact form', { 'contact.html': '<form>\n<input name="email">\n</form>\n' }); r.qc('Validate the email field', { 'contact.html': '<form>\n<input name="email" type="email" required>\n</form>\n' }); r.toBranch('main'); r.qc('Bigger headings', { 'style.css': F.style.replace('#222; }', '#222; font-size: 3rem; }') }, 'maya'); w.out = new ML.Out(); },
  goals: [['Merge feature/contact into main', g => g.isAnc('feature/contact', 'main') && g.branch() === 'main'], ['Create a merge commit with two parents', g => g.obj(g.id('main')).parents.length === 2], ['Keep Maya’s change and yours', g => !!g.tree('main')['contact.html'] && g.tree('main')['style.css'].includes('3rem')]],
  hints: ['Stay on main and run <code>git merge feature/contact</code>.', 'Git writes the message “Merge branch ’feature/contact’” for you.', 'Then try <code>git log --oneline --graph</code> to see the junction in text.'],
  solution: ['git merge feature/contact', 'git log --oneline --graph'], par: 2, learn: ['three-way-merge'] });

L({ id: 'conflict', line: 'branches', title: 'Signal failure',
  brief: `<p>Both lines changed the <b>same line</b> of <code>index.html</code>. On <code>main</code> the heading became “Acme Lighting”; on <code>tagline</code> it became “Acme Lamps · since 1987”. Git cannot guess, so the merge stops with a <b>conflict</b>.</p><p>Open the file (<code>edit index.html</code>, or click it in the files panel), combine both ideas into <code>&lt;h1&gt;Acme Lighting · since 1987&lt;/h1&gt;</code>, delete the markers, then <code>git add</code> and commit.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('tagline', r.head()); r.toBranch('tagline'); r.qc('Add founding year to heading', { 'index.html': F.index.replace('<h1>Acme Lamps</h1>', '<h1>Acme Lamps · since 1987</h1>') }, 'priya'); r.toBranch('main'); r.qc('Rename brand to Acme Lighting', { 'index.html': F.index.replace('<h1>Acme Lamps</h1>', '<h1>Acme Lighting</h1>') }, 'maya'); w.out = new ML.Out(); },
  goals: [['Merge tagline into main', g => g.obj(g.id('main')).parents.length === 2 && g.isAnc('tagline', 'main')], ['Leave no conflict markers', g => g.noMarkers() && !(g.tree('HEAD')['index.html'] || '').includes('<<<<<<<')], ['Heading combines both: Acme Lighting · since 1987', g => /<h1>[^<]*Lighting[^<]*1987[^<]*<\/h1>/.test(g.tree('HEAD')['index.html'] || '')]],
  hints: ['<code>git merge tagline</code> stops with CONFLICT. <code>git status</code> shows the file under “Unmerged paths”.', 'Between <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</code> and <code>=======</code> is your side; below it until <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt; tagline</code> is theirs. Keep one heading line and delete the three marker lines.', 'Then <code>git add index.html</code> and <code>git commit</code> (Git already wrote the message). Lost? <code>git merge --abort</code> starts over.'],
  solution: ['git merge tagline', 'git status', { write: 'index.html', text: F.index.replace('<h1>Acme Lamps</h1>', '<h1>Acme Lighting · since 1987</h1>') }, 'git add index.html', 'git commit --no-edit'], par: 5, learn: ['merge-conflicts', 'merge-abort'] });

L({ id: 'branch-cleanup', line: 'branches', title: 'Depot clean-up',
  brief: `<p>Old labels clutter the map. <code>fix-typo</code> and <code>feature/menu</code> are already merged into main: delete them. The branch called <code>stuff</code> holds unmerged newsletter work: keep it, but give it a proper name, <code>feature/newsletter</code>.</p><p>Notice how <code>git branch -d</code> protects you: it refuses to delete work that is not merged.</p>`,
  setup(w) { const r = H.site(w); const base = r.head(); r.mkBranch('fix-typo', base); r.mkBranch('feature/menu', base); r.toBranch('feature/menu'); r.qc('Add menu page', { 'menu.html': '<h1>Menu</h1>\n' }); r.toBranch('main'); r.doMerge('feature/menu', r.branches['feature/menu'], {}); r.mkBranch('stuff', base); r.toBranch('stuff'); r.qc('Draft newsletter signup', { 'newsletter.html': '<form>Sign up</form>\n' }); r.toBranch('main'); w.out = new ML.Out(); },
  goals: [['Delete fix-typo', g => !own(g.r.branches, 'fix-typo')], ['Delete feature/menu', g => !own(g.r.branches, 'feature/menu')], ['Rename stuff to feature/newsletter', g => !own(g.r.branches, 'stuff') && own(g.r.branches, 'feature/newsletter') && g.msg('feature/newsletter') === 'Draft newsletter signup']],
  hints: ['<code>git branch --merged</code> lists branches already contained in your current branch.', '<code>git branch -d fix-typo feature/menu</code> deletes both.', '<code>git branch -m stuff feature/newsletter</code> renames.'],
  solution: ['git branch --merged', 'git branch -d fix-typo feature/menu', 'git branch -m stuff feature/newsletter'], learn: ['branches'] });

L({ id: 'detached', line: 'branches', title: 'Off the map',
  brief: `<p>A customer runs the old release tagged <code>v1.0</code> and found a typo in the price. You need a fix that starts from that exact commit.</p><p>Check out the tag. You land in <b>detached HEAD</b>: you are on a station, not on a line. Commit the fix there, then give it a branch named <code>hotfix</code> so it is not lost.</p>`,
  setup(w) { const r = H.site(w); r.git_tag(ML.parseArgs(['v1.0'])); r.qc('Add newsletter section', { 'index.html': F.index + '<section>Newsletter</section>\n' }, 'priya'); r.qc('Add reviews', { 'index.html': F.index + '<section>Newsletter</section>\n<section>Reviews</section>\n' }, 'sam'); w.out = new ML.Out(); },
  goals: [['Visit v1.0 in detached HEAD', g => g.used(/^git (checkout|switch --detach|switch -d) v1\.0/)], ['Commit a fix on top of v1.0', g => { const h = g.id('hotfix'); return !!h && g.obj(h).parents[0] === g.id('v1.0'); }], ['Save it on a branch named hotfix and be on it', g => g.branch() === 'hotfix']],
  hints: ['<code>git checkout v1.0</code> (or <code>git switch --detach v1.0</code>). Read Git’s long note: it explains exactly this situation.', 'Fix the price: <code>echo "const PRICE = 39;" > app.js</code>, then <code>git commit -am "Fix price"</code>.', '<code>git switch -c hotfix</code> puts a label on where you stand.'],
  solution: ['git checkout v1.0', 'echo "const PRICE = 39;" > app.js', 'git commit -am "Fix price for v1.0 customers"', 'git switch -c hotfix'], learn: ['detached-head', 'head'] });

L({ id: 'relative', line: 'branches', title: 'Counting stations',
  brief: `<p>You do not need hashes to name a commit. <code>main~2</code> means “two stations back along the first parent”. On a merge commit, <code>main^2</code> means “the second parent”, the line that was merged in.</p><p>Move the existing <code>release</code> label to <code>main~2</code>, and create a branch <code>demo</code> on the second parent of main’s merge commit.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('release', r.resolve('HEAD~2')); r.mkBranch('feature/cart', r.head()); r.toBranch('feature/cart'); r.qc('Add cart page', { 'cart.html': '<h1>Cart</h1>\n' }); r.toBranch('main'); r.qc('Tweak colours', { 'style.css': F.style.replace('#222', '#333') }, 'maya'); r.doMerge('feature/cart', r.branches['feature/cart'], {}); r.git_branch(ML.parseArgs(['-D', 'feature/cart'])); w.out = new ML.Out(); },
  goals: [['release points at main~2', g => g.id('release') === g.id('main~2')], ['demo points at main^2 (the cart commit)', g => g.id('demo') === g.id('main^2')], ['Stay on main', g => g.branch() === 'main']],
  hints: ['<code>git log --oneline --graph</code> to see the shape.', '<code>git branch -f release main~2</code> forces an existing label to move.', '<code>git branch demo main^2</code>. Compare it with <code>main~2</code> on the map: different stations.'],
  solution: ['git branch -f release main~2', 'git branch demo main^2'], learn: ['relative-refs'] });

/* ====================== Line 3: Rewriting history ====================== */
L({ id: 'amend', line: 'rewrite', title: 'Fix the last stop',
  brief: `<p>You just committed “Add contcat page”. Two problems: a typo in the message, and you forgot to include <code>contact.css</code>.</p><p>Do not add a second commit. <code>git commit --amend</code> replaces the last commit with a new one (new hash), with the staged changes and a new message.</p>`,
  setup(w) { const r = H.site(w); r.qc('Add contcat page', { 'contact.html': '<h1>Contact</h1>\n' }); r.work['contact.css'] = '.contact { padding: 2rem; }\n'; w.vars.parent = r.obj(r.head()).parents[0]; },
  goals: [['Include contact.css in the commit', g => !!g.tree('HEAD')['contact.css']], ['Fix the message to “Add contact page”', g => g.msg('HEAD') === 'Add contact page'], ['Still one commit, not two', g => g.obj(g.head()).parents[0] === g.v.parent]],
  hints: ['Stage the forgotten file first: <code>git add contact.css</code>.', '<code>git commit --amend -m "Add contact page"</code>. The old commit becomes a ghost station on the map.'],
  solution: ['git add contact.css', 'git commit --amend -m "Add contact page"'], learn: ['commit-amend'] });

L({ id: 'rebase', line: 'rewrite', title: 'Re-route the line',
  brief: `<p>Your <code>feature/search</code> branch started from an old main. Since then, main moved on twice. Instead of a merge junction, <b>rebase</b> replays your commits on top of the current main, as if you had started today.</p><p>Watch the map: your commits are copied as new stations, and the old ones turn into ghosts.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/search', r.head()); r.toBranch('feature/search'); r.qc('Add search box', { 'search.html': '<input type="search">\n' }); r.qc('Search as you type', { 'search.js': "input.oninput = find;\n" }); r.toBranch('main'); r.qc('Add sale banner', { 'index.html': F.index + '<div class="sale">-20%</div>\n' }, 'maya'); r.qc('Speed up price script', { 'app.js': F.app + '// cached\n' }, 'sam'); r.toBranch('feature/search'); w.out = new ML.Out(); },
  goals: [['main is an ancestor of feature/search', g => g.isAnc('main', 'feature/search')], ['Linear history: no merge commits', g => g.linear('feature/search')], ['Both your commits are on top', g => { const m = g.msgs('feature/search'); return m[0] === 'Search as you type' && m[1] === 'Add search box'; }], ['Stay on feature/search', g => g.branch() === 'feature/search']],
  hints: ['From your feature branch: <code>git rebase main</code>.', 'After rebasing, <code>git log --oneline --graph --all</code> shows a straight line.'],
  solution: ['git rebase main', 'git log --oneline --graph --all'], par: 2, learn: ['rebase', 'golden-rule'] });

L({ id: 'rebase-conflict', line: 'rewrite', title: 'Re-route around a jam',
  brief: `<p>Same move, but this time your branch and main both changed the heading colour in <code>style.css</code>. The rebase stops on your commit with a conflict.</p><p>Keep main’s new font size and your colour <code>#0a5</code>, mark the file resolved with <code>git add</code>, then <code>git rebase --continue</code>.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/theme', r.head()); r.toBranch('feature/theme'); r.qc('Green headings', { 'style.css': F.style.replace('h1 { color: #222; }', 'h1 { color: #0a5; }') }); r.qc('Add theme notes', { 'THEME.md': '# Theme\nGreen headings.\n' }); r.toBranch('main'); r.qc('Bigger headings', { 'style.css': F.style.replace('h1 { color: #222; }', 'h1 { color: #222; font-size: 3rem; }') }, 'maya'); r.toBranch('feature/theme'); w.out = new ML.Out(); },
  goals: [['Finish the rebase onto main', g => !g.r.op && g.isAnc('main', 'feature/theme') && g.branch() === 'feature/theme'], ['No conflict markers', g => g.noMarkers()], ['Heading is green and 3rem', g => /h1 \{[^}]*#0a5[^}]*3rem|h1 \{[^}]*3rem[^}]*#0a5/.test(g.tree('feature/theme')['style.css'] || '')], ['Both your commits survive', g => g.ahead('feature/theme', 'main') === 2]],
  hints: ['<code>git rebase main</code> stops: “could not apply … Green headings”. The prompt shows <code>REBASE 1/2</code>.', 'Edit <code>style.css</code> so the line reads <code>h1 { color: #0a5; font-size: 3rem; }</code>.', '<code>git add style.css</code>, then <code>git rebase --continue</code>. Panicking? <code>git rebase --abort</code> puts everything back.'],
  solution: ['git rebase main', { write: 'style.css', text: F.style.replace('h1 { color: #222; }', 'h1 { color: #0a5; font-size: 3rem; }') }, 'git add style.css', 'git rebase --continue'], learn: ['rebase', 'merge-conflicts'] });

L({ id: 'squash', line: 'rewrite', title: 'Tidy timetable',
  brief: `<p>Your gallery branch tells an embarrassing story: “Add gallery”, “wip”, “fix typo”, “wip again”. Before anyone reviews it, turn the four commits into one commit called <b>Add photo gallery</b>.</p><p><code>git rebase -i main</code> opens the todo list: keep the first commit as <code>reword</code> and mark the others <code>fixup</code>.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/gallery', r.head()); r.toBranch('feature/gallery'); r.qc('Add gallery', { 'gallery.html': '<h1>Galery</h1>\n' }); r.qc('wip', { 'gallery.html': '<h1>Galery</h1>\n<img src="lamp1.jpg">\n' }); r.qc('fix typo', { 'gallery.html': '<h1>Gallery</h1>\n<img src="lamp1.jpg">\n' }); r.qc('wip again', { 'gallery.html': '<h1>Gallery</h1>\n<img src="lamp1.jpg">\n<img src="lamp2.jpg">\n' }); w.vars.tree = JSON.stringify(r.headTree()); w.out = new ML.Out(); },
  goals: [['Exactly one commit ahead of main', g => g.ahead('feature/gallery', 'main') === 1], ['Its message is “Add photo gallery”', g => g.msg('feature/gallery') === 'Add photo gallery'], ['No work lost: same files as before', g => JSON.stringify(g.tree('feature/gallery')) === g.v.tree]],
  hints: ['<code>git rebase -i main</code> opens the todo editor with your four commits.', 'Set the first to <b>reword</b> and type the new message; set the other three to <b>fixup</b> (melt into the previous one, drop its message).', 'Shortcut without the editor: <code>git reset --soft main</code> then <code>git commit -m "Add photo gallery"</code>.'],
  solution: ['git rebase -i main', { plan: [['reword', 'Add photo gallery'], ['fixup'], ['fixup'], ['fixup']] }], learn: ['interactive-rebase'] });

L({ id: 'drop', line: 'rewrite', title: 'Skip a station',
  brief: `<p>In the middle of your checkout branch sits a commit “Add debug logging” that prints customer emails to the console. It must disappear from history before you share the branch.</p><p>Use interactive rebase and <code>drop</code> that one commit. The commits after it stay.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/checkout', r.head()); r.toBranch('feature/checkout'); r.qc('Add checkout page', { 'checkout.html': '<h1>Checkout</h1>\n' }); r.qc('Add debug logging', { 'debug.js': 'console.log(customer.email);\n' }); r.qc('Add pay button', { 'checkout.html': '<h1>Checkout</h1>\n<button>Pay</button>\n' }); w.out = new ML.Out(); },
  goals: [['debug.js is gone from the branch', g => !g.tree('feature/checkout')['debug.js']], ['“Add debug logging” is not in the history', g => !g.msgs('feature/checkout').includes('Add debug logging')], ['The other two commits remain', g => { const m = g.msgs('feature/checkout'); return m.includes('Add checkout page') && m.includes('Add pay button') && g.ahead('feature/checkout', 'main') === 2; }]],
  hints: ['<code>git rebase -i main</code>', 'Mark “Add debug logging” as <b>drop</b> and save.', 'Why not <code>git revert</code>? Revert adds a new commit; the emails would still be in history. Dropping rewrites history, which is fine on a branch nobody else has.'],
  solution: ['git rebase -i main', { plan: [['pick'], ['drop'], ['pick']] }], learn: ['interactive-rebase', 'golden-rule'] });

L({ id: 'cherry-pick', line: 'rewrite', title: 'Borrow one carriage',
  brief: `<p>The <code>experiment</code> branch is half-baked, but one of its commits, “Fix broken logo link”, is exactly what production needs today.</p><p>Copy just that commit onto <code>main</code> with <code>git cherry-pick</code>. The rest of the experiment stays where it is.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('experiment', r.head()); r.toBranch('experiment'); r.qc('Try a 3D logo', { 'logo.js': 'spin(logo);\n' }); r.qc('Fix broken logo link', { 'index.html': F.index.replace('<h1>Acme Lamps</h1>', '<h1><img src="/img/logo.svg" alt="Acme"> Acme Lamps</h1>') }); r.qc('Autoplay music', { 'music.js': 'play();\n' }); r.toBranch('main'); w.out = new ML.Out(); },
  goals: [['main has the logo fix', g => (g.tree('main')['index.html'] || '').includes('logo.svg') && g.msg('main') === 'Fix broken logo link'], ['main has nothing else from experiment', g => !g.tree('main')['logo.js'] && !g.tree('main')['music.js']], ['experiment is untouched', g => g.msg('experiment') === 'Autoplay music']],
  hints: ['<code>git log --oneline experiment</code> shows its commits. Click the station to copy its hash.', '<code>git cherry-pick &lt;hash&gt;</code> while on main. The copy gets a new hash: same change, new station.'],
  solution: ['git log --oneline experiment', g => `git cherry-pick ${g.find('Fix broken logo link')}`], learn: ['cherry-pick'] });

/* ====================== Line 4: Undo & rescue ====================== */
L({ id: 'reset-soft', line: 'undo', title: 'Back up, keep the cargo',
  brief: `<p>Your last two commits, “Add checkout flow part 1” and “part 2”, should be one. <code>git reset --soft HEAD~2</code> moves the branch back two stations but leaves all the changes staged, ready to commit again as one.</p><p>Compare the three modes: <code>--soft</code> keeps changes staged, <code>--mixed</code> (the default) keeps them unstaged, <code>--hard</code> throws them away.</p>`,
  setup(w) { const r = H.site(w); r.qc('Add checkout flow part 1', { 'checkout.html': '<h1>Checkout</h1>\n' }); r.qc('Add checkout flow part 2', { 'checkout.js': 'pay();\n' }); w.vars.tree = JSON.stringify(r.headTree()); w.vars.base = r.resolve('HEAD~2'); },
  goals: [['Exactly one commit after “Add price script”', g => g.obj(g.head()).parents[0] === g.v.base], ['Message: “Add checkout flow”', g => g.msg('HEAD') === 'Add checkout flow'], ['Nothing lost', g => JSON.stringify(g.tree('HEAD')) === g.v.tree]],
  hints: ['<code>git reset --soft HEAD~2</code> then look at <code>git status</code>: everything is staged.', '<code>git commit -m "Add checkout flow"</code>'],
  solution: ['git reset --soft HEAD~2', 'git status', 'git commit -m "Add checkout flow"'], learn: ['reset'] });

L({ id: 'reset-hard', line: 'undo', title: 'Scrap the experiment',
  brief: `<p>The last two commits on main are a failed experiment, never pushed anywhere. Throw them away completely, along with the messy uncommitted edit in <code>style.css</code>.</p><p><code>git reset --hard</code> moves the branch and overwrites the staging area and your files. It is the one command in this line that destroys work, so read the map first.</p>`,
  setup(w) { const r = H.site(w); w.vars.good = r.head(); r.qc('Experiment: parallax', { 'parallax.js': 'scroll();\n' }); r.qc('Experiment: more parallax', { 'parallax.js': 'scroll();\nscroll();\n' }); H.line(r, 'style.css', '.parallax { transform: none; }'); },
  goals: [['main is back on “Add price script”', g => g.id('main') === g.v.good], ['Working tree clean', g => g.clean()]],
  hints: ['<code>git reset --hard HEAD~2</code>', 'The experiment commits become ghosts. Not quite gone: <code>git reflog</code> still knows them for a while.'],
  solution: ['git reset --hard HEAD~2'], learn: ['reset'] });

L({ id: 'revert', line: 'undo', title: 'Undo in public',
  brief: `<p>Three commits ago, someone pushed “Set all prices to zero” to <code>main</code>, and the whole team already pulled it. Rewriting shared history would break everyone’s copy.</p><p>Use <code>git revert</code>: it adds a <b>new</b> commit that undoes the old one. History only grows. Then push it.</p>`,
  setup(w) { H.me(w); w.gh.create('acme/website', {}, t => { t.qc('Create homepage', { 'index.html': F.index }); t.qc('Add price script', { 'app.js': F.app }, 'sam'); t.qc('Set all prices to zero', { 'app.js': F.app.replace('49', '0') }, 'leo'); t.qc('Add reviews', { 'index.html': F.index + '<section>Reviews</section>\n' }, 'priya'); t.qc('Add FAQ', { 'faq.html': '<h1>FAQ</h1>\n' }, 'maya'); }); w.sh('~', 'git clone https://github.com/acme/website.git'); w.vars.pushed = w.gh.repos['acme/website'].repo.branches.main; },
  goals: [['A revert commit undoes the zero prices', g => (g.tree('main')['app.js'] || '').includes('49') && /^Revert "Set all prices to zero"/.test(g.msg('main') || '')], ['History not rewritten: old tip still in main', g => g.isAnc(g.v.pushed, 'main')], ['Push it to GitHub', g => /^Revert/.test(g.msg('main') || '') && g.rtip('acme/website') === g.id('main')]],
  hints: ['Find the hash with <code>git log --oneline</code>.', '<code>git revert &lt;hash&gt;</code>. Git writes the message “Revert …” itself.', '<code>git push</code>. Reverting works because nobody has to rewrite their copy.'],
  solution: ['git log --oneline', g => `git revert --no-edit ${g.find('Set all prices to zero')}`, 'git push'], learn: ['revert', 'reset-vs-revert'] });

L({ id: 'stash', line: 'undo', title: 'Park it on a siding',
  brief: `<p>You are halfway through the cart page on <code>feature/cart</code> when Maya messages: the buy button on <code>main</code> says “Buyy”. Fix it now.</p><p>Your half-done work is not ready to commit. <code>git stash</code> parks it, leaving a clean tree. Fix main, come back, and <code>git stash pop</code> it.</p>`,
  setup(w) { const r = H.site(w); r.qc('Add buy button', { 'index.html': F.index + '<button>Buyy</button>\n' }, 'leo'); r.mkBranch('feature/cart', r.head()); r.toBranch('feature/cart'); r.qc('Start cart page', { 'cart.html': '<h1>Cart</h1>\n' }); r.work['cart.html'] += '<ul id="items">\n'; r.work['style.css'] += '.cart { display: grid; }\n'; w.out = new ML.Out(); },
  goals: [['main has a commit fixing “Buyy” → “Buy”', g => (g.tree('main')['index.html'] || '').includes('<button>Buy</button>')], ['Back on feature/cart', g => g.branch() === 'feature/cart'], ['Your half-done edits are back', g => (g.file('cart.html') || '').includes('items') && (g.file('style.css') || '').includes('.cart')], ['The stash is empty again', g => g.r.stash.length === 0]],
  hints: ['Try <code>git switch main</code> first: Git carries your changes along when it can, but they do not belong there. <code>git stash</code> is cleaner.', 'On main: edit <code>index.html</code> (or <code>echo</code> the fix), then <code>git commit -am "Fix buy button label"</code>.', '<code>git switch feature/cart</code>, then <code>git stash pop</code>.'],
  solution: ['git stash', 'git switch main', { write: 'index.html', text: F.index + '<button>Buy</button>\n' }, 'git commit -am "Fix buy button label"', 'git switch feature/cart', 'git stash pop'], learn: ['stash'] });

L({ id: 'reflog', line: 'undo', title: 'Lost and found',
  brief: `<p>Disaster: you ran <code>git branch -D feature/payments</code> on the wrong branch. Three days of work, gone from every label. Or is it?</p><p>Git keeps a diary of everywhere HEAD has been: the <b>reflog</b>. Find the last commit of the payments work and put a branch named <code>feature/payments</code> back on it.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/payments', r.head()); r.toBranch('feature/payments'); r.qc('Add payment form', { 'pay.html': '<form id="pay">\n' }); r.qc('Validate card number', { 'pay.js': 'luhn(card);\n' }); r.qc('Show payment errors', { 'pay.js': 'luhn(card);\nshowErrors();\n' }); w.vars.lost = r.head(); r.toBranch('main'); r.git_branch(ML.parseArgs(['-D', 'feature/payments'])); w.out = new ML.Out(); },
  goals: [['Look in the reflog', g => g.used(/^git reflog/)], ['feature/payments is back on “Show payment errors”', g => g.id('feature/payments') === g.v.lost]],
  hints: ['<code>git reflog</code> lists every move of HEAD, newest first. Find “commit: Show payment errors”.', 'Ghost stations on the map are commits no label points at. Click one to copy its hash.', '<code>git branch feature/payments &lt;hash&gt;</code>, or use the reflog name: <code>git branch feature/payments HEAD@{1}</code>.'],
  solution: ['git reflog', 'git branch feature/payments HEAD@{1}'], learn: ['reflog'] });

/* ====================== Line 7: Pro toolkit ====================== */
const bisectApp = (bug) => `const PRICE = 49;\nfunction price() { return '$' + ${bug ? 'Math.round(PRICE)' : 'PRICE.toFixed(2)'}; }\n`;
L({ id: 'bisect', line: 'pro', title: 'Binary search for a bug',
  brief: `<p>Prices show “$49” instead of “$49.00”. The tagged release <code>v1.0</code> was fine; ten commits later, main is broken. Which commit did it?</p><p><code>git bisect</code> checks out the middle of the range and asks “good or bad?”, halving the suspects each time. Run <code>npm test</code> at each stop, or let <code>git bisect run npm test</code> do it all. Finish with <code>git bisect reset</code>.</p>`,
  setup(w) {
    const r = H.site(w); r.git_tag(ML.parseArgs(['v1.0']));
    const steps = [['Add newsletter section', 'index.html', F.index + '<section>Newsletter</section>\n', 'priya'], ['Tune heading size', 'style.css', F.style + 'h1 { font-size: 2.5rem; }\n', 'maya'], ['Add reviews section', 'index.html', F.index + '<section>Newsletter</section>\n<section>Reviews</section>\n', 'sam'], ['Refactor price formatting', 'app.js', bisectApp(true), 'leo'], ['Add FAQ page', 'faq.html', '<h1>FAQ</h1>\n', 'priya'], ['Lazy-load images', 'index.html', F.index + '<section>Newsletter</section>\n<section>Reviews</section>\n<img loading="lazy">\n', 'sam'], ['Add sitemap', 'sitemap.xml', '<urlset/>\n', 'maya'], ['Update footer year', 'index.html', F.index.replace('© Acme', '© 2026 Acme') + '<section>Newsletter</section>\n<section>Reviews</section>\n<img loading="lazy">\n', 'leo'], ['Add robots.txt', 'robots.txt', 'User-agent: *\n', 'sam'], ['Tidy stylesheet', 'style.css', F.style + 'h1 { font-size: 2.5rem; }\n/* tidy */\n', 'maya']];
    for (const [m, p, c, who] of steps) r.qc(m, { [p]: c }, who);
    w.vars.culprit = r.known && [...r.known].find(i => first(w.obj[i].msg) === 'Refactor price formatting');
  },
  test: work => { const ok = /toFixed\(2\)/.test(work['app.js'] || ''); return { ok, msg: ok ? '' : '1 failing: price() should return "$49.00" but returned "$49"', log: [ok ? '✓ price() returns "$49.00"' : '✗ price() returns "$49.00"'] }; },
  goals: [['Start a bisect with a good and a bad end', g => g.used(/^git bisect start/) && (g.used(/^git bisect (good|bad|start \S+ \S+)/))], ['Let bisect name the first bad commit', g => !!g.v.foundSeen], ['Return to main with git bisect reset', g => !g.r.bisect && g.branch() === 'main' && !!g.v.foundSeen]],
  hints: ['<code>git bisect start</code>, then <code>git bisect bad</code> (HEAD is broken) and <code>git bisect good v1.0</code>.', 'At each stop run <code>npm test</code> and answer <code>git bisect good</code> or <code>git bisect bad</code>. Or automate: <code>git bisect run npm test</code>.', 'When Git prints “… is the first bad commit”, run <code>git bisect reset</code>.'],
  solution: ['git bisect start', 'git bisect bad', 'git bisect good v1.0', 'git bisect run npm test', 'git bisect reset'], learn: ['bisect'],
  watch(w, g) { if (g.r.bisect && g.r.bisect.found === w.vars.culprit) w.vars.foundSeen = true; } });

L({ id: 'blame', line: 'pro', title: 'Who changed this line?',
  brief: `<p>Someone set a 50% discount in <code>app.js</code>. Before you change it, you want to ask the person who wrote it.</p><p><code>git blame app.js</code> shows, for every line, the last commit that touched it and its author. Find who wrote the <code>DISCOUNT</code> line and create a branch named <code>ask-</code> plus their first name in lower case (for example <code>ask-sam</code>).</p>`,
  setup(w) { const r = H.site(w); r.qc('Add discount constant', { 'app.js': F.app + 'const DISCOUNT = 0.1;\n' }, 'sam'); r.qc('Format prices with two decimals', { 'app.js': F.app.replace("'$' +", "'$ ' +") + 'const DISCOUNT = 0.1;\n' }, 'leo'); r.qc('Black Friday discount', { 'app.js': F.app.replace("'$' +", "'$ ' +") + 'const DISCOUNT = 0.5;\n' }, 'priya'); r.qc('Comment the price helper', { 'app.js': '// prices\n' + F.app.replace("'$' +", "'$ ' +") + 'const DISCOUNT = 0.5;\n' }, 'maya'); },
  goals: [['Run git blame on app.js', g => g.used(/^git blame/)], ['Create the right ask- branch', g => own(g.r.branches, 'ask-priya')]],
  hints: ['<code>git blame app.js</code>', 'Read the DISCOUNT line: the name in brackets is the last person who touched it, not necessarily the one who first wrote the constant.', '<code>git branch ask-priya</code>'],
  solution: ['git blame app.js', 'git branch ask-priya'], learn: ['blame'] });

L({ id: 'alias-tag', line: 'pro', title: 'Shortcuts and milestones',
  brief: `<p>Typing <code>git log --oneline --graph --all</code> fifty times a day gets old. Teach Git an alias called <code>lg</code> for it, and try it.</p><p>Then mark this release properly with an <b>annotated</b> tag <code>v2.0</code>: unlike a lightweight tag, it stores a message, the tagger and a date.</p>`,
  setup(w) { const r = H.site(w); r.mkBranch('feature/x', r.head()); r.qc('Add reviews', { 'index.html': F.index + '<section>Reviews</section>\n' }, 'sam'); },
  goals: [['Create a global alias lg for log --oneline --graph --all', g => /log --oneline --graph --all/.test(g.w.gconfig['alias.lg'] || '')], ['Use it: git lg', g => g.used(/^git lg/)], ['Annotated tag v2.0 on HEAD with a message', g => g.r.tags['v2.0'] && g.r.tags['v2.0'].ann && !!g.r.tags['v2.0'].msg && g.r.tags['v2.0'].target === g.head()]],
  hints: ['<code>git config --global alias.lg "log --oneline --graph --all"</code>', '<code>git lg</code>', '<code>git tag -a v2.0 -m "Version 2.0"</code>, then <code>git show v2.0</code> to see what an annotated tag stores.'],
  solution: ['git config --global alias.lg "log --oneline --graph --all"', 'git lg', 'git tag -a v2.0 -m "Version 2.0"'], learn: ['aliases', 'tags'] });
})(typeof window !== 'undefined' ? window : globalThis);
