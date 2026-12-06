(function (G) {
  G.BL_CONTENT = {
    lines: { basics: 'Snapshots', branches: 'Branches', rewrite: 'Rewriting history', undo: 'Undo & rescue', remote: 'Remotes', github: 'GitHub collaboration', pro: 'Pro toolkit' },

    cards: [
      // ---------------------------------------------------------------- basics
      {
        id: 'repository', line: 'basics', title: 'Repositories and the .git folder',
        summary: 'A repository is your project folder plus a hidden .git folder that stores every snapshot, branch and setting.',
        body: `<p>A <b>repository</b> (repo) is a project folder that Git is tracking. Run <code>git init</code> inside a folder and Git creates a hidden <code>.git</code> directory next to your files. That directory is the repository itself: it holds every commit, every branch, the staging area and the local configuration.</p>
<p>The files outside <code>.git</code> are just your current working copy. If you delete <code>.git</code>, the folder stops being a repository and its history is gone, but your current files stay where they are.</p>
<p>You get a repository in one of two ways: <code>git init</code> starts a new one, and <code>git clone &lt;url&gt;</code> copies an existing one, history included. To name the first branch <code>main</code>, use <code>git init -b main</code> or set <code>init.defaultBranch</code> once in your config.</p>`,
        commands: ['git init', 'git init -b main', 'git clone <url>', 'git rev-parse --show-toplevel'],
        pitfall: 'Running <code>git init</code> in your home folder by accident turns everything below it into one giant repository. <code>git rev-parse --show-toplevel</code> shows which folder is the root; delete a stray <code>.git</code> folder if you created one by mistake.',
        demo: {
          before: [],
          after: ['git init', 'echo "# Lamps" > README.md', 'git add README.md', 'git commit -m "Start the project"']
        }
      },
      {
        id: 'git-config', line: 'basics', title: 'Configuring Git and your identity',
        summary: 'Git reads settings from three levels, system, global and local, and the most specific level wins.',
        body: `<p>Before your first commit, tell Git who you are. Every commit records an author name and email:</p>
<ul><li><code>git config --global user.name "Ada Lovelace"</code></li><li><code>git config --global user.email "ada@example.com"</code></li></ul>
<p>Settings live at three levels:</p>
<ul><li><b>system</b> (<code>--system</code>): every user on the machine.</li><li><b>global</b> (<code>--global</code>): your user account, stored in <code>~/.gitconfig</code>.</li><li><b>local</b> (<code>--local</code>, the default when you are inside a repository): that repository only, stored in <code>.git/config</code>.</li></ul>
<p>When the same key is set at several levels, the most specific one wins: local beats global, and global beats system. <code>git config --list --show-origin</code> shows every value and the file it came from. Useful extras are <code>init.defaultBranch main</code>, <code>core.editor</code> and <code>pull.rebase</code>.</p>`,
        commands: ['git config --global user.name "<name>"', 'git config --global user.email "<email>"', 'git config --local user.email "<email>"', 'git config --list --show-origin', 'git config --global init.defaultBranch main'],
        pitfall: 'Committing to a work project with your personal email, or the reverse. Inside that repository, set <code>user.email</code> with <code>--local</code> to override the global value just there. On GitHub, use an email that is verified on your account so commits link to your profile.'
      },
      {
        id: 'working-tree', line: 'basics', title: 'The working tree',
        summary: 'The working tree is the set of real files you see and edit, filled from one commit and watched by Git.',
        body: `<p>The <b>working tree</b> (or working directory) is the normal folder of files you open in your editor. Git fills it from a commit when you clone or switch branches, and then watches it for changes.</p>
<p>Git sees each file in one of these states:</p>
<ul><li><b>untracked</b>: new to Git, never added.</li><li><b>unmodified</b>: identical to the last commit.</li><li><b>modified</b>: changed but not staged yet.</li><li><b>staged</b>: marked to go into the next commit.</li></ul>
<p>A file can even be staged and modified at the same time, if you edit it again after <code>git add</code>. Ignored files (matched by <code>.gitignore</code>) are left out of all of this. Editing files never changes history on its own: only a commit does.</p>`,
        commands: ['git status', 'git add <file>', 'git restore <file>'],
        pitfall: 'Switching branches with uncommitted edits. Git carries them along when it safely can and refuses when they would be overwritten, so your half-done work may end up on the wrong branch. Commit or <code>git stash</code> first.'
      },
      {
        id: 'staging-area', line: 'basics', title: 'The staging area',
        summary: 'The staging area, also called the index, is the draft of your next commit: you choose exactly what goes in with git add.',
        body: `<p>Git does not commit everything you changed. It commits what is in the <b>staging area</b>, also called the <b>index</b>. Think of it as the platform: only the passengers waiting there board the next train.</p>
<p><code>git add &lt;file&gt;</code> copies the current version of a file onto the platform. If you edit the file again afterwards, those new edits are not staged until you add it again. <code>git add -p</code> lets you pick individual chunks (hunks) of a file, so one messy session can become several clean commits.</p>
<p>To take a file back off the platform without losing your edits, use <code>git restore --staged &lt;file&gt;</code>. Before your first commit there is nothing to restore from, so use <code>git rm --cached &lt;file&gt;</code>, as <code>git status</code> suggests then. <code>git diff --staged</code> shows exactly what the next commit will contain.</p>`,
        commands: ['git add <file>', 'git add -p', 'git add .', 'git restore --staged <file>', 'git diff --staged'],
        pitfall: '<code>git commit -a</code> stages modified tracked files for you, but it skips brand-new untracked files. New files always need an explicit <code>git add</code> first.',
        demo: {
          before: ['git init', 'echo "<h1>Lamps</h1>" > index.html', 'echo "h1 { color: teal; }" > style.css'],
          after: ['git add index.html', 'git status', 'git commit -m "Add homepage"']
        }
      },
      {
        id: 'commits-snapshots', line: 'basics', title: 'Commits: snapshots with a hash',
        summary: 'A commit is a full snapshot of your tracked files plus metadata, identified by a unique hash.',
        body: `<p>A <b>commit</b> records the state of every tracked file at one moment, not just a list of changes. Git stays small because unchanged files are stored once and shared between snapshots, and everything is compressed.</p>
<p>Each commit also stores its author, committer, dates, message and a link to its <b>parent</b> commit (two parents for a merge). Following parents from any commit walks you back through history, station by station.</p>
<p>A commit is named by a <b>hash</b>: a 40-character hexadecimal ID (SHA-1 by default) computed from all of that content. Change anything, even one character of the message, and you get a different hash. That is why rewriting history always creates new commits. You can usually refer to a commit by its first seven or so characters, such as <code>a1b2c3d</code>.</p>`,
        commands: ['git commit -m "<message>"', 'git commit', 'git log --oneline', 'git cat-file -p HEAD'],
        pitfall: 'Thinking of commits as diffs makes rebase and cherry-pick confusing. Git stores snapshots and computes a diff on demand by comparing a commit with its parent.',
        demo: {
          before: ['git init'],
          after: ['git commit --allow-empty -m "Add README"', 'git commit --allow-empty -m "Add styles"', 'git commit --allow-empty -m "Add footer"']
        }
      },
      {
        id: 'commit-messages', line: 'basics', title: 'Writing good commit messages',
        summary: 'Write a short imperative subject of about 50 characters, a blank line, then a body wrapped at 72 characters that explains why.',
        body: `<p>A commit message is a note to your future self and your teammates. Most projects follow this shape:</p>
<ul><li>A <b>subject</b> line of about 50 characters, in the <b>imperative mood</b>: "Add password reset", not "Added" or "Adds". A handy test: "If applied, this commit will add password reset".</li><li>A blank line.</li><li>An optional <b>body</b> wrapped at 72 characters that explains <b>why</b> the change was made. The diff already shows what changed.</li></ul>
<p>Many teams also use <b>Conventional Commits</b>: a type prefix such as <code>feat:</code>, <code>fix:</code>, <code>docs:</code>, <code>refactor:</code>, <code>test:</code> or <code>chore:</code>, an optional scope like <code>fix(auth):</code>, and a <code>!</code> after the type or a <code>BREAKING CHANGE:</code> footer for incompatible changes. Tools can then build changelogs and choose the next version number.</p>
<p>Run <code>git commit</code> without <code>-m</code> to write a multi-line message in your editor.</p>`,
        commands: ['git commit', 'git commit -m "<subject>" -m "<body>"', 'git commit --amend'],
        pitfall: 'Messages like "fix", "wip" or "changes" are useless when you search history months later. Say what the commit does and why, and keep each commit to one logical change.'
      },
      {
        id: 'git-status', line: 'basics', title: 'git status',
        summary: 'git status tells you which branch you are on and which files are staged, modified or untracked.',
        body: `<p><code>git status</code> is the command to run whenever you are unsure what is going on. It shows the current branch, how it compares with its upstream (ahead or behind), and three groups of files: <b>changes to be committed</b> (staged), <b>changes not staged for commit</b> (modified) and <b>untracked files</b>.</p>
<p>It also tells you when you are in the middle of a merge, rebase or cherry-pick, and it prints hints for the next step, such as how to unstage a file.</p>
<p>For a compact view use <code>git status -s</code>. Each line starts with two columns: the left one describes the staging area and the right one the working tree. <code>M</code> means modified, <code>A</code> added, <code>D</code> deleted and <code>??</code> untracked. Add <code>-b</code> to include the branch line.</p>`,
        commands: ['git status', 'git status -s', 'git status -sb'],
        pitfall: '"Your branch is up to date with \'origin/main\'" only means up to date with your last fetch. Run <code>git fetch</code> first if you need to know what is really on the server.'
      },
      {
        id: 'git-diff', line: 'basics', title: 'git diff',
        summary: 'git diff shows unstaged changes, git diff --staged shows what will be committed, and git diff A B compares any two commits.',
        body: `<p><code>git diff</code> compares two versions of your files line by line. Which two depends on what you ask for:</p>
<ul><li><code>git diff</code>: working tree vs staging area, so only changes you have not staged yet.</li><li><code>git diff --staged</code> (same as <code>--cached</code>): staging area vs the last commit, exactly what <code>git commit</code> would record.</li><li><code>git diff HEAD</code>: every uncommitted change, staged or not.</li><li><code>git diff main feature</code>: the difference between the tips of two branches or commits.</li><li><code>git diff main...feature</code>: only what changed on <code>feature</code> since it split from <code>main</code>, which is what a pull request shows.</li></ul>
<p>Lines starting with <code>-</code> were removed and lines starting with <code>+</code> were added. Add <code>--stat</code> for a per-file summary, or <code>--word-diff</code> for prose.</p>`,
        commands: ['git diff', 'git diff --staged', 'git diff HEAD', 'git diff main...feature', 'git diff --stat'],
        pitfall: 'An empty <code>git diff</code> does not mean nothing changed. If you already staged everything, check <code>git diff --staged</code>. Untracked files never appear in <code>git diff</code> at all.'
      },
      {
        id: 'git-log', line: 'basics', title: 'git log',
        summary: 'git log lists commits newest first, and its flags draw the graph, show patches and filter by author, message or file.',
        body: `<p><code>git log</code> walks back from the current commit through its parents and prints each commit. On its own it is verbose, so learn a few flags:</p>
<ul><li><code>--oneline</code>: one short line per commit.</li><li><code>--graph --all</code>: draw the lines of every branch, not just the current one.</li><li><code>-p</code>: show the patch (diff) of each commit.</li><li><code>-n 5</code> or <code>-5</code>: limit the number of commits.</li><li><code>--author="Ada"</code> and <code>--grep="login"</code>: filter by author or by words in the message.</li><li><code>-- &lt;path&gt;</code>: only commits that touched that file or folder.</li><li><code>-S "token"</code>: commits that added or removed that text.</li></ul>
<p>Ranges are powerful too: <code>git log main..feature</code> lists the commits on <code>feature</code> that are not on <code>main</code>.</p>`,
        commands: ['git log --oneline --graph --all', 'git log -p -- <file>', 'git log --author="<name>"', 'git log --grep="<text>"', 'git log main..feature'],
        pitfall: 'Without <code>--all</code>, <code>git log</code> only shows commits reachable from where you are, so other branches look "missing". Add <code>--all</code> when you want the whole map.'
      },
      {
        id: 'git-show', line: 'basics', title: 'git show',
        summary: 'git show displays one object, usually a commit with its message and diff.',
        body: `<p><code>git show</code> answers "what exactly happened in this commit?". With no argument it shows <code>HEAD</code>: the author, date, message and the full diff against its parent.</p>
<p>You can point it at anything Git can name: <code>git show a1b2c3d</code>, <code>git show HEAD~2</code>, or a tag such as <code>git show v1.0</code>, which also prints the tag message of an annotated tag. Add <code>--stat</code> to see only the list of changed files.</p>
<p>A very handy form is <code>git show &lt;commit&gt;:&lt;path&gt;</code>. It prints a file as it was in that commit without touching your working tree, for example <code>git show main:package.json</code>.</p>`,
        commands: ['git show', 'git show <commit>', 'git show --stat HEAD~1', 'git show <commit>:<path>'],
        pitfall: 'For a merge commit, plain <code>git show</code> prints a combined diff that is often empty. To see everything the merge brought in, compare it with its first parent: <code>git diff HEAD^1 HEAD</code>.'
      },
      {
        id: 'gitignore', line: 'basics', title: '.gitignore',
        summary: 'A .gitignore file lists patterns for untracked files Git should leave alone, but it has no effect on files that are already tracked.',
        body: `<p>Build output, dependencies, logs and secrets should not be committed. List them in a <code>.gitignore</code> file, usually at the root and committed so the whole team shares it. Common patterns:</p>
<ul><li><code>*.log</code>: any file ending in .log, in any folder.</li><li><code>node_modules/</code>: a trailing slash matches directories only.</li><li><code>/config.local.json</code>: a leading slash anchors the pattern to the folder that holds the .gitignore.</li><li><code>docs/**/*.pdf</code>: <code>**</code> matches any number of folders in between.</li><li><code>!keep.log</code>: a leading <code>!</code> re-includes something an earlier pattern excluded.</li><li><code>#</code> starts a comment.</li></ul>
<p>Ignore rules only apply to untracked files. If a file is already committed, ignoring it does nothing: stop tracking it with <code>git rm --cached &lt;file&gt;</code> (the file stays on disk), then commit.</p>
<p>For personal patterns you do not want to share, use <code>.git/info/exclude</code> or a global file set with <code>core.excludesFile</code>. <code>git check-ignore -v &lt;file&gt;</code> tells you which rule matched.</p>`,
        commands: ['git rm --cached <file>', 'git check-ignore -v <file>', 'git status --ignored'],
        pitfall: 'Adding a secret to .gitignore after committing it does not remove it from history. Rotate the secret first, then stop tracking the file with <code>git rm --cached</code>, and purge history only if you really must.'
      },
      {
        id: 'rm-mv', line: 'basics', title: 'Removing and renaming files',
        summary: 'git rm deletes a file and stages the deletion, and git mv renames a file and stages the rename.',
        body: `<p><code>git rm &lt;file&gt;</code> deletes the file from your working tree and stages the deletion in one step. If you already deleted the file some other way, <code>git add &lt;file&gt;</code> or <code>git rm &lt;file&gt;</code> stages that deletion just the same.</p>
<p><code>git rm --cached &lt;file&gt;</code> removes the file from the repository but leaves it on your disk. Use it for files that should have been ignored. Add <code>-r</code> for folders.</p>
<p><code>git mv &lt;old&gt; &lt;new&gt;</code> renames or moves a file and stages the change. Git does not actually record renames: it stores snapshots and detects a rename later by comparing content, so <code>git mv</code> equals moving the file yourself and staging both sides. <code>git log --follow &lt;file&gt;</code> follows a file's history across renames.</p>`,
        commands: ['git rm <file>', 'git rm --cached <file>', 'git rm -r <folder>', 'git mv <old> <new>', 'git log --follow <file>'],
        pitfall: 'Renaming a file and heavily editing it in the same commit can make Git miss the rename, so history looks like a delete plus a new file. Commit the rename first, then the edits.'
      },

      // -------------------------------------------------------------- branches
      {
        id: 'branches', line: 'branches', title: 'Branches are movable pointers',
        summary: 'A branch is a lightweight, movable label pointing at a commit, and it moves forward each time you commit on it.',
        body: `<p>On the map, a branch is a coloured line. Inside Git it is much simpler: a tiny file holding the hash of one commit, the branch <b>tip</b>. When you commit on a branch, Git creates the new commit and moves the label forward to it.</p>
<p>Because a branch is only a pointer, creating one is instant and free. <code>git branch &lt;name&gt;</code> creates a label at the current commit but does not move you onto it. <code>git switch -c &lt;name&gt;</code> creates it and switches to it in one step.</p>
<p>Use a branch for every feature, fix or experiment, and keep <code>main</code> clean. Manage them with <code>git branch</code> (list), <code>git branch -m</code> (rename), <code>git branch -d</code> (delete a merged branch) and <code>git branch -D</code> (force delete).</p>`,
        commands: ['git branch', 'git branch <name>', 'git switch -c <name>', 'git branch -m <new-name>', 'git branch -d <name>'],
        pitfall: 'Deleting a branch does not delete commits, but commits that no branch reaches become hard to find and are eventually cleaned up. That is why Git refuses <code>-d</code> on unmerged work: think twice before using <code>-D</code>.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'git commit --allow-empty -m "Add menu"'],
          after: ['git branch feature', 'git switch feature', 'git commit --allow-empty -m "Add search"']
        }
      },
      {
        id: 'head', line: 'branches', title: 'HEAD: you are here',
        summary: 'HEAD marks where you are: normally it points to the current branch, which points to a commit.',
        body: `<p><code>HEAD</code> is Git's "you are here" marker. Most of the time it points to a branch, not directly to a commit. You can see it in the file <code>.git/HEAD</code>, which contains something like <code>ref: refs/heads/main</code>.</p>
<p>When you commit, the new commit's parent is the commit HEAD resolves to, and the branch HEAD points to moves forward. When you switch branches, HEAD moves to the other branch and Git updates your working tree to match its tip.</p>
<p>Many commands use HEAD as their reference point: <code>git diff HEAD</code>, <code>git reset HEAD~1</code>, <code>git show HEAD</code>. <code>@</code> on its own is a short alias for HEAD.</p>`,
        commands: ['git switch <branch>', 'git branch --show-current', 'git rev-parse HEAD', 'git log -1 HEAD'],
        pitfall: 'HEAD belongs to your working tree and is never shared. <code>origin/HEAD</code> is something else: it records the default branch of the remote.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'git branch feature', 'git commit --allow-empty -m "Update main"'],
          after: ['git switch feature', 'git commit --allow-empty -m "Work"']
        }
      },
      {
        id: 'switch-checkout', line: 'branches', title: 'git switch vs git checkout',
        summary: 'git switch changes branches and git restore restores files; git checkout is the older command that does both.',
        body: `<p>For years <code>git checkout</code> did two unrelated jobs: moving between branches and overwriting files. Mixing them up could destroy work, so Git 2.23 introduced two focused commands:</p>
<ul><li><code>git switch &lt;branch&gt;</code> moves HEAD to another branch. <code>-c</code> creates the branch first, <code>-</code> goes back to the previous branch, and <code>--detach</code> visits a commit without a branch.</li><li><code>git restore &lt;file&gt;</code> brings files back to an earlier state.</li></ul>
<p>The old forms still work and you will see them everywhere: <code>git checkout -b fix</code> equals <code>git switch -c fix</code>, and <code>git checkout -- app.js</code> equals <code>git restore app.js</code>.</p>
<p>If you switch to a name such as <code>feature</code> that exists only as <code>origin/feature</code>, both commands create a local branch that tracks it for you.</p>`,
        commands: ['git switch <branch>', 'git switch -c <branch>', 'git switch -', 'git checkout <branch>', 'git checkout -b <branch>'],
        pitfall: 'When no branch matches, <code>git checkout &lt;name&gt;</code> treats the name as a file and quietly overwrites your unstaged changes to it. With <code>git switch</code> and <code>git restore</code> your intent is always explicit.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'git commit --allow-empty -m "Add nav"'],
          after: ['git switch -c feature', 'git commit --allow-empty -m "Add search"', 'git switch main']
        }
      },
      {
        id: 'detached-head', line: 'branches', title: 'Detached HEAD',
        summary: 'Detached HEAD means HEAD points straight at a commit instead of a branch, so new commits there belong to no branch.',
        body: `<p>If you check out a commit, a tag or a remote-tracking branch directly, for example <code>git checkout a1b2c3d</code> or <code>git switch --detach v1.0</code>, HEAD points at that commit with no branch in between. Git calls this <b>detached HEAD</b>.</p>
<p>It is perfectly safe for looking around, running old code or testing. You can even commit. But those commits hang off the map with no line attached: once you switch away, nothing points to them, and Git eventually deletes unreachable commits during garbage collection.</p>
<p>If you made commits you want to keep, give them a branch before leaving: <code>git switch -c &lt;new-branch&gt;</code>. Already left? Find the hash in <code>git reflog</code> and create a branch there. Git also detaches HEAD on purpose during a rebase or a bisect.</p>`,
        commands: ['git switch --detach <commit>', 'git checkout <commit>', 'git switch -c <new-branch>', 'git reflog'],
        pitfall: 'Committing for an hour in detached HEAD and then switching to main. Watch your prompt or <code>git status</code> ("HEAD detached at ...") and create a branch as soon as the work matters.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "One"', 'git commit --allow-empty -m "Two"', 'git commit --allow-empty -m "Three"'],
          after: ['git checkout main~1', 'git commit --allow-empty -m "Experiment"', 'git switch -c experiment']
        }
      },
      {
        id: 'relative-refs', line: 'branches', title: 'Relative refs: ~, ^ and @{n}',
        summary: 'HEAD~n walks n parents back, HEAD^2 picks the second parent of a merge, and HEAD@{n} is where HEAD was n moves ago.',
        body: `<p>Instead of copying hashes, you can name commits relative to a branch or HEAD:</p>
<ul><li><code>HEAD~1</code> (also <code>HEAD~</code> or <code>HEAD^</code>): the parent of HEAD.</li><li><code>HEAD~3</code>: three generations back, always following the first parent.</li><li><code>HEAD^2</code>: the <b>second</b> parent of a merge commit, the tip of the branch that was merged in.</li><li><code>main~2</code>: the same syntax works on any branch, tag or hash.</li></ul>
<p>The <code>@{...}</code> forms read your reflog, the local diary of moves. <code>HEAD@{1}</code> is where HEAD was before its last move, <code>main@{yesterday}</code> is where <code>main</code> pointed yesterday, and <code>@{u}</code> is the upstream of the current branch, such as <code>origin/main</code>.</p>`,
        commands: ['git show HEAD~2', 'git diff HEAD^ HEAD', 'git reset --hard HEAD@{1}', 'git log @{u}..HEAD'],
        pitfall: '<code>HEAD^2</code> and <code>HEAD~2</code> are different: <code>~2</code> goes two parents up the line, while <code>^2</code> picks the second parent of a merge. On an ordinary commit, <code>HEAD^2</code> does not exist.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "A"', 'git commit --allow-empty -m "B"', 'git commit --allow-empty -m "C"', 'git commit --allow-empty -m "D"'],
          after: ['git branch -f parent HEAD^', 'git branch -f two-back HEAD~2']
        }
      },
      {
        id: 'fast-forward', line: 'branches', title: 'Fast-forward merges',
        summary: 'If the current branch has no new commits of its own, a merge simply slides its pointer forward and creates no merge commit.',
        body: `<p>Suppose you branched <code>feature</code> off <code>main</code>, made commits on <code>feature</code>, and nobody committed to <code>main</code> in the meantime. The tip of <code>main</code> is then an ancestor of <code>feature</code>. Running <code>git merge feature</code> on <code>main</code> needs no real merging: Git just moves the <code>main</code> label forward to the feature tip. This is a <b>fast-forward</b>.</p>
<p>The result is a straight line with no merge commit, so history does not show that a branch ever existed. If you want that record, use <code>git merge --no-ff feature</code> to force a merge commit.</p>
<p><code>git merge --ff-only</code> does the opposite: it merges only when a fast-forward is possible and refuses otherwise, which is a safe way to update a local branch.</p>`,
        commands: ['git merge <branch>', 'git merge --ff-only <branch>', 'git merge --no-ff <branch>'],
        pitfall: 'Expecting a merge commit and not getting one. If your team wants every feature visible as a merge, use <code>--no-ff</code>, or merge through a pull request with the merge-commit method.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'git switch -c feature', 'git commit --allow-empty -m "Add form"', 'git commit --allow-empty -m "Add check"', 'git switch main'],
          after: ['git merge feature', 'git branch -d feature']
        }
      },
      {
        id: 'three-way-merge', line: 'branches', title: 'Three-way merges and merge commits',
        summary: 'When both branches have new commits, Git combines them using their common ancestor and records a merge commit with two parents.',
        body: `<p>If <code>main</code> and <code>feature</code> have both moved on since they split, a fast-forward is impossible. Git performs a <b>three-way merge</b> from three snapshots: the two branch tips and their <b>merge base</b>, the most recent commit they share.</p>
<p>For each part of each file, Git compares both sides with the base. If only one side changed it, that change wins. If both sides changed the same lines in different ways, that is a conflict for you to resolve.</p>
<p>The result is a new <b>merge commit</b> with two parents: the first is the branch you were on, the second is the branch you merged in. Both lines meet at this station, and the history of each is preserved.</p>`,
        commands: ['git merge <branch>', 'git merge-base main feature', 'git log --oneline --graph', 'git show HEAD^2'],
        pitfall: 'Merging in the wrong direction. <code>git merge feature</code> brings feature into the branch you are on, so check <code>git status</code> first to be sure you are on the receiving branch.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'git switch -c feature', 'git commit --allow-empty -m "Add form"', 'git switch main'],
          after: ['git commit --allow-empty -m "Fix header"', 'git merge feature']
        }
      },
      {
        id: 'merge-conflicts', line: 'branches', title: 'Merge conflicts and markers',
        summary: 'A conflict happens when both sides changed the same lines: edit the file, remove the markers, git add it and finish the merge.',
        body: `<p>When Git cannot decide, it stops and marks the file as conflicted. <code>git status</code> lists it under "Unmerged paths" as <b>both modified</b>. Inside the file, Git writes both versions between markers:</p>
<ul><li><code>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</code>: your side starts here (the branch you are on).</li><li><code>=======</code>: separates the two sides.</li><li><code>&gt;&gt;&gt;&gt;&gt;&gt;&gt; feature</code>: the incoming side ends here.</li></ul>
<p>Edit the file into the version you actually want, which may be one side, the other, or a mix, and delete every marker line. Then <code>git add &lt;file&gt;</code> to mark it resolved, and <code>git commit</code> (or <code>git merge --continue</code>) to finish.</p>
<p>Setting <code>git config --global merge.conflictStyle zdiff3</code> adds a middle section with the original base text, which makes most conflicts much easier to understand.</p>`,
        commands: ['git status', 'git diff', 'git add <file>', 'git merge --continue', 'git config --global merge.conflictStyle zdiff3'],
        pitfall: 'Committing a file that still contains <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code> markers. Search for them before running <code>git add</code>, and run your tests after resolving.',
        demo: {
          before: ['git init', 'echo "Hello" > greeting.txt', 'git add greeting.txt', 'git commit -m "Start"', 'git switch -c casual', 'echo "Hi there" > greeting.txt', 'git commit -am "Say hi"', 'git switch main', 'echo "Good morning" > greeting.txt', 'git commit -am "Say good morning"'],
          after: ['git merge casual', 'echo "Hi there, good morning" > greeting.txt', 'git add greeting.txt', 'git commit --no-edit']
        }
      },
      {
        id: 'merge-abort', line: 'branches', title: 'Backing out with merge --abort',
        summary: 'git merge --abort cancels a merge in progress and puts your branch back the way it was before you started.',
        body: `<p>Not every conflict has to be solved right now. If a merge gets messy, <code>git merge --abort</code> throws away the partial merge and returns your branch and files to their state before <code>git merge</code>.</p>
<p>The same escape hatch exists for the other multi-step commands: <code>git rebase --abort</code>, <code>git cherry-pick --abort</code> and <code>git revert --abort</code>.</p>
<p>Abort works best when you start from a clean working tree. If you had uncommitted changes when the merge began, Git may not be able to restore them exactly, so commit or stash before merging.</p>`,
        commands: ['git merge --abort', 'git rebase --abort', 'git cherry-pick --abort', 'git status'],
        pitfall: 'Trying to escape a conflict by deleting files or running <code>git reset --hard</code> blindly. <code>--abort</code> is the clean, intended way out: use it before reaching for anything heavier.',
        demo: {
          before: ['git init', 'echo "Hello" > greeting.txt', 'git add greeting.txt', 'git commit -m "Start"', 'git switch -c casual', 'echo "Hi there" > greeting.txt', 'git commit -am "Say hi"', 'git switch main', 'echo "Good morning" > greeting.txt', 'git commit -am "Say good morning"'],
          after: ['git merge casual', 'git status', 'git merge --abort']
        }
      },
      {
        id: 'tags', line: 'branches', title: 'Tags and semantic versions',
        summary: 'A tag is a fixed name for one commit, usually a release; annotated tags also store a message, the tagger and a date.',
        body: `<p>A <b>tag</b> marks an important station, usually a release. Unlike a branch, a tag does not move when you commit.</p>
<ul><li><b>Lightweight</b> tag: <code>git tag v1.0</code>. Just a name pointing at a commit, like a branch that stays put.</li><li><b>Annotated</b> tag: <code>git tag -a v1.0 -m "First release"</code>. A full object with the tagger, date and message, and it can be signed. Use these for releases.</li></ul>
<p>Release tags usually follow <b>semantic versioning</b>, <code>MAJOR.MINOR.PATCH</code>: bump MAJOR for breaking changes, MINOR for new backward-compatible features and PATCH for backward-compatible bug fixes. Going from 1.4.2 to 2.0.0 warns users that something may break.</p>
<p>Tags are not pushed by default. Push one with <code>git push origin v1.0</code>, or all of them with <code>git push --tags</code>. <code>git describe</code> names the current commit relative to the nearest tag.</p>`,
        commands: ['git tag', 'git tag -a v1.0 -m "<message>"', 'git push origin v1.0', 'git push --tags', 'git tag -d v1.0'],
        pitfall: 'Moving or re-creating a tag that others have already fetched. Their copies keep the old tag, because fetch does not overwrite existing tags without <code>--force</code>. Treat published tags as permanent and release a new version instead.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'git commit --allow-empty -m "Add login"'],
          after: ['git tag -a v1.0 -m "First release"', 'git commit --allow-empty -m "Fix typo"', 'git tag v1.0.1']
        }
      },

      // --------------------------------------------------------------- rewrite
      {
        id: 'rebase', line: 'rewrite', title: 'Rebasing',
        summary: 'Rebase replays the commits of your branch on top of another commit, giving a straight line of new commits with new hashes.',
        body: `<p><code>git rebase main</code>, run on <code>feature</code>, finds the commits on <code>feature</code> that are not on <code>main</code>, sets them aside, moves <code>feature</code> to the tip of <code>main</code>, and replays them one by one. The result looks as if you had started your work from the latest <code>main</code>.</p>
<p>The replayed commits are <b>new commits</b>: same changes and messages, but different parents and therefore different hashes. The originals still exist for a while and can be found with <code>git reflog</code>.</p>
<p>If a replayed commit conflicts, Git pauses. Fix the files, <code>git add</code> them and run <code>git rebase --continue</code>. Use <code>--skip</code> to drop that commit, or <code>--abort</code> to go back to where you started.</p>
<p>Merging preserves exactly what happened; rebasing tells a cleaner, linear story. Many teams rebase their private feature branches and then merge them into <code>main</code>.</p>`,
        commands: ['git rebase main', 'git rebase --continue', 'git rebase --abort', 'git pull --rebase', 'git rebase --onto <newbase> <upstream>'],
        pitfall: 'During a rebase, "ours" and "theirs" are swapped compared with a merge: "ours" is the branch you are rebasing onto and "theirs" is your commit being replayed. Read the markers carefully before picking a side.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'git switch -c feature', 'git commit --allow-empty -m "Add form"', 'git commit --allow-empty -m "Add check"', 'git switch main', 'git commit --allow-empty -m "Fix header"', 'git switch feature'],
          after: ['git rebase main', 'git switch main', 'git merge feature']
        }
      },
      {
        id: 'golden-rule', line: 'rewrite', title: 'The golden rule of rebasing',
        summary: 'Never rewrite commits that other people already have; rewrite only history that is still yours alone.',
        body: `<p>Rebase, amend, reset and interactive rebase all <b>replace</b> commits with new ones. On your own unpublished branch that is harmless. On a branch others have pulled, it causes trouble: their copies still contain the old commits, so their next pull brings duplicated changes, confusing conflicts, or work that reappears after you removed it.</p>
<p>The rule: <b>do not rewrite commits that exist outside your repository and that others may have built on</b>. In practice, never rebase or force push <code>main</code> or any other shared branch.</p>
<p>Rebasing your own feature branch, even after pushing it for a pull request, is usually fine as long as nobody else commits to it. Push the result with <code>git push --force-with-lease</code>, and tell collaborators if anyone might have fetched it.</p>`,
        commands: ['git rebase main', 'git push --force-with-lease', 'git revert <commit>'],
        pitfall: 'Rebasing a shared branch to "tidy it up" before a release. To undo something on a shared branch, add a new commit with <code>git revert</code> instead of rewriting.'
      },
      {
        id: 'interactive-rebase', line: 'rewrite', title: 'Interactive rebase',
        summary: 'git rebase -i lets you reorder, edit, combine or delete commits by editing a to-do list before they are replayed.',
        body: `<p><code>git rebase -i HEAD~4</code> opens your editor with the last four commits, <b>oldest at the top</b>. Each line starts with a command. Change the words, save and close, and Git replays the list from top to bottom:</p>
<ul><li><code>pick</code>: keep the commit as it is.</li><li><code>reword</code>: keep the changes, edit the message.</li><li><code>edit</code>: stop after this commit so you can amend it or split it.</li><li><code>squash</code>: meld into the commit above and combine both messages.</li><li><code>fixup</code>: meld into the commit above and discard this message.</li><li><code>drop</code>: remove the commit (deleting the line does the same).</li></ul>
<p>Moving lines reorders commits. A neat workflow: record small corrections with <code>git commit --fixup=&lt;commit&gt;</code>, then <code>git rebase -i --autosquash main</code> places each fixup under its target for you.</p>
<p>Use it to polish a branch before opening a pull request, and follow the golden rule: only on commits nobody else has.</p>`,
        commands: ['git rebase -i HEAD~3', 'git rebase -i main', 'git commit --fixup=<commit>', 'git rebase -i --autosquash main', 'git rebase --continue'],
        pitfall: 'Marking the first line as <code>squash</code> or <code>fixup</code> fails, because there is no earlier commit in the list to meld it into. Both always combine with the line above.'
      },
      {
        id: 'cherry-pick', line: 'rewrite', title: 'Cherry-picking',
        summary: 'git cherry-pick copies the change from one existing commit onto your current branch as a brand new commit.',
        body: `<p>Sometimes you need one specific commit from another branch, not the whole branch. A classic case: a bug fix made on a development branch that must also ship on a release branch. <code>git cherry-pick &lt;commit&gt;</code> takes the change that commit introduced and applies it on top of HEAD as a new commit.</p>
<p>The copy has a new hash, because its parent is different. Add <code>-x</code> to append "(cherry picked from commit ...)" to the message so the origin stays traceable. You can pick several commits at once, or a range with <code>A..B</code>, which excludes A itself.</p>
<p>If the change conflicts, resolve it as in a merge, <code>git add</code> the files and run <code>git cherry-pick --continue</code>, or back out with <code>--abort</code>.</p>`,
        commands: ['git cherry-pick <commit>', 'git cherry-pick -x <commit>', 'git cherry-pick <first>^..<last>', 'git cherry-pick --continue', 'git cherry-pick --abort'],
        pitfall: 'Using cherry-pick as a habit instead of merging. The same change then lives in two commits with different hashes, which can cause confusing conflicts later. Prefer merging whole branches when you can.',
        demo: {
          before: ['git init', 'echo "run()" > app.js', 'git add app.js', 'git commit -m "Start"', 'git switch -c experiment', 'echo "font: serif" > style.css', 'git add style.css', 'git commit -m "Try new font"', 'echo "run() // no crash" > app.js', 'git commit -am "Fix crash"', 'git switch main'],
          after: ['git log --oneline experiment', 'git cherry-pick experiment']
        }
      },
      {
        id: 'commit-amend', line: 'rewrite', title: 'Amending the last commit',
        summary: 'git commit --amend replaces the last commit with a new one that includes your staged changes and, if you like, a new message.',
        body: `<p>Forgot a file or made a typo in the message? Stage the fix and run <code>git commit --amend</code>. Git builds a new commit from the previous one plus whatever is staged, opens the message for editing, and moves the branch to the new commit. Add <code>--no-edit</code> to keep the message as it is.</p>
<p>Amending does not edit the old commit in place. It replaces it with a new commit that has a new hash. It works like <code>git reset --soft HEAD~1</code> followed by a fresh commit, which is exactly what the demo shows: the misspelled "Add lgoin" is replaced by "Add login".</p>
<p>Only amend commits you have not pushed. If you already pushed them to your own branch, you will need <code>git push --force-with-lease</code> afterwards.</p>`,
        commands: ['git commit --amend', 'git commit --amend --no-edit', 'git commit --amend -m "<message>"', 'git commit --amend --reset-author --no-edit'],
        pitfall: 'Amending a commit that is already on a shared branch. Your teammates still have the old version, so their next pull gets messy. Make a new commit instead.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'echo "login()" > login.js', 'git add login.js', 'git commit -m "Add lgoin"', 'echo "test(login)" > login.test.js'],
          after: ['git add login.test.js', 'git commit --amend -m "Add login"']
        }
      },

      // ------------------------------------------------------------------ undo
      {
        id: 'git-restore', line: 'undo', title: 'git restore',
        summary: 'git restore throws away changes in your files, and git restore --staged unstages them while keeping your edits.',
        body: `<p><code>git restore</code> brings files back to an earlier version. Which version, and where, depends on the flags:</p>
<ul><li><code>git restore &lt;file&gt;</code>: discard unstaged edits, so the file matches the staging area again.</li><li><code>git restore --staged &lt;file&gt;</code>: unstage the file. Your edits stay in the working tree.</li><li><code>git restore --staged --worktree &lt;file&gt;</code>: both at once, back to the last commit.</li><li><code>git restore --source=HEAD~2 &lt;file&gt;</code>: bring back the file as it was two commits ago.</li></ul>
<p>It only changes files, never branches or history. The older equivalents are <code>git checkout -- &lt;file&gt;</code> and <code>git reset &lt;file&gt;</code>, which you will still see in many guides.</p>`,
        commands: ['git restore <file>', 'git restore --staged <file>', 'git restore --source=<commit> <file>', 'git restore .'],
        pitfall: 'Edits discarded with <code>git restore &lt;file&gt;</code> were never committed, so not even the reflog can bring them back. If in doubt, <code>git stash</code> instead.',
        demo: {
          before: ['git init', 'echo "<h1>Lamps</h1>" > index.html', 'git add index.html', 'git commit -m "Add homepage"', 'echo "<h1>Lamsp!!</h1>" > index.html'],
          after: ['git diff', 'git restore index.html']
        }
      },
      {
        id: 'reset', line: 'undo', title: 'git reset: soft, mixed and hard',
        summary: 'git reset moves the current branch to another commit; --soft keeps the changes staged, --mixed keeps them unstaged and --hard throws them away.',
        body: `<p><code>git reset &lt;commit&gt;</code> moves the branch that HEAD points to, so the commits after the target drop off the line. What happens to their changes depends on the mode:</p>
<ul><li><code>--soft</code>: only the branch moves. The changes from the removed commits stay <b>staged</b>, ready to commit again.</li><li><code>--mixed</code> (the default): the branch moves and the staging area is reset. The changes stay in your files as <b>unstaged</b> edits.</li><li><code>--hard</code>: the branch, the staging area and the working tree all match the target. Uncommitted changes are <b>lost</b>.</li></ul>
<p>Typical uses: <code>git reset --soft HEAD~3</code> to squash the last three commits into one, <code>git reset HEAD~1</code> to undo a commit but keep the work, and <code>git reset --hard origin/main</code> to make a local branch identical to the remote.</p>
<p>Reset rewrites history, so use it on commits you have not shared. Removed commits can still be found in the reflog for a while.</p>`,
        commands: ['git reset --soft HEAD~1', 'git reset HEAD~1', 'git reset --hard <commit>', 'git reset --hard origin/main'],
        pitfall: '<code>git reset --hard</code> discards uncommitted work without asking, and there is no undo for it. Run <code>git status</code> and consider <code>git stash</code> first.',
        demo: {
          before: ['git init', 'echo "v1" > app.js', 'git add app.js', 'git commit -m "Start"', 'echo "v2" > app.js', 'git commit -am "Add API"', 'echo "v3" > app.js', 'git commit -am "Add bug"'],
          after: ['git reset --soft HEAD~1', 'git reset --mixed', 'git reset --hard']
        }
      },
      {
        id: 'revert', line: 'undo', title: 'git revert',
        summary: 'git revert creates a new commit that undoes an earlier commit and leaves history intact, which makes it safe on shared branches.',
        body: `<p>Instead of removing a commit, <code>git revert &lt;commit&gt;</code> adds a new commit that applies the exact opposite change. The bad commit stays in history, followed by its undo. Nobody's copy is invalidated, so this is the right tool for anything already pushed.</p>
<p>Git opens your editor with a message like "Revert ...", and <code>--no-edit</code> accepts it as it is. You can revert any commit, not only the latest; if later commits touched the same lines, you may have to resolve a conflict.</p>
<p>Reverting a merge commit needs <code>-m 1</code> to say which parent is the mainline to keep. And if you change your mind, you can revert the revert.</p>`,
        commands: ['git revert <commit>', 'git revert --no-edit HEAD', 'git revert -m 1 <merge-commit>', 'git revert --abort'],
        pitfall: 'Reverting a merged feature and later merging the same branch again: Git sees those commits as already merged and brings nothing back. Revert the revert first, then merge the new work.',
        demo: {
          before: ['git init', 'echo "Lamps" > index.html', 'git add index.html', 'git commit -m "Start"', 'echo "Lamps: 90% off!" > index.html', 'git commit -am "Add wrong price"', 'git commit --allow-empty -m "Add footer"'],
          after: ['git revert --no-edit HEAD~1', 'cat index.html']
        }
      },
      {
        id: 'reset-vs-revert', line: 'undo', title: 'Reset or revert?',
        summary: 'Reset to rewrite history you have not shared; revert to undo commits that others already have.',
        body: `<p>Both commands "undo a commit", but in opposite directions. <code>git reset</code> moves the branch backwards, so the commits disappear from the line. <code>git revert</code> moves forwards, adding a commit that cancels the old one.</p>
<ul><li>The commit exists only on your machine: use <b>reset</b> (or amend, or interactive rebase). History stays clean and nobody is affected.</li><li>The commit is pushed to a shared branch such as <code>main</code>: use <b>revert</b>. History stays consistent for everyone, and the undo itself is recorded.</li></ul>
<p>Resetting a pushed branch means you must force push, and everyone who pulled the old commits now has a diverged copy. Protected branches on GitHub usually forbid that anyway.</p>`,
        commands: ['git reset --soft HEAD~1', 'git revert <commit>', 'git status'],
        pitfall: 'Leaked a password in a pushed commit? Neither reset nor revert removes it from copies others already fetched. Revoke or rotate the secret immediately; cleaning history comes second.'
      },
      {
        id: 'stash', line: 'undo', title: 'Stashing work in progress',
        summary: 'git stash shelves your uncommitted changes and cleans your working tree, and git stash pop brings them back.',
        body: `<p>You are halfway through something and need to switch branches for an urgent fix. <code>git stash</code> (short for <code>git stash push</code>) saves your staged and unstaged changes to tracked files on a stack and resets your files to HEAD.</p>
<ul><li><code>git stash -u</code>: also stash untracked files.</li><li><code>git stash push -m "half-done search"</code>: label the entry.</li><li><code>git stash list</code>: see the entries; the newest is <code>stash@{0}</code>.</li><li><code>git stash pop</code>: re-apply the newest entry and remove it from the stack.</li><li><code>git stash apply</code>: re-apply but keep the entry.</li><li><code>git stash drop</code>: delete an entry.</li></ul>
<p>If popping causes a conflict, Git keeps the entry so nothing is lost. <code>git stash branch &lt;name&gt;</code> creates a branch at the commit where you stashed and applies the stash there.</p>`,
        commands: ['git stash', 'git stash -u', 'git stash list', 'git stash pop', 'git stash apply stash@{1}', 'git stash show -p'],
        pitfall: 'The stash is a temporary shelf, not a filing cabinet. Entries pile up and lose their context. For anything you will keep longer than a day, commit it to a branch.',
        demo: {
          before: ['git init', 'echo "<h1>Lamps</h1>" > index.html', 'git add index.html', 'git commit -m "Start"', 'git switch -c cart', 'echo "<div>Cart</div>" >> index.html'],
          after: ['git stash', 'git switch main', 'git commit --allow-empty -m "Urgent fix"', 'git switch cart', 'git stash pop']
        }
      },
      {
        id: 'reflog', line: 'undo', title: 'The reflog, your safety net',
        summary: 'The reflog records every position HEAD and your branches have had, so you can recover commits after a bad reset or rebase.',
        body: `<p>Every time HEAD moves, by committing, switching, resetting, rebasing or merging, Git writes a line in the <b>reflog</b>. <code>git reflog</code> lists them, newest first, as <code>HEAD@{0}</code>, <code>HEAD@{1}</code> and so on.</p>
<p>That makes most "I lost my commits" moments recoverable. After an accidental <code>git reset --hard</code> or a rebase gone wrong, find the line from before the mistake and go back with <code>git reset --hard HEAD@{2}</code>, or create a branch at that point with <code>git branch rescue &lt;hash&gt;</code>.</p>
<p>The reflog is local to your clone and is never pushed. Entries expire eventually: by default after 90 days, or 30 days for commits that are no longer on any branch.</p>`,
        commands: ['git reflog', 'git reflog show <branch>', 'git reset --hard HEAD@{1}', 'git branch <name> <commit>'],
        pitfall: 'The reflog only knows about commits. Changes you never committed or stashed, and then threw away, cannot be recovered by Git.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'git commit --allow-empty -m "Add API"', 'git commit --allow-empty -m "Add tests"'],
          after: ['git reset --hard HEAD~1', 'git reflog', 'git reset --hard HEAD@{1}']
        }
      },
      {
        id: 'clean', line: 'undo', title: 'git clean',
        summary: 'git clean deletes untracked files from your working tree, so always preview it with -n first.',
        body: `<p>Build artefacts and stray files pile up. <code>git clean</code> removes files Git is not tracking. Because the deletion is permanent, Git requires <code>-f</code> (force) by default.</p>
<ul><li><code>git clean -n</code>: dry run, list what would be deleted.</li><li><code>git clean -f</code>: delete untracked files.</li><li><code>-d</code>: include untracked directories.</li><li><code>-x</code>: also delete ignored files, such as build output.</li><li><code>-X</code>: delete <b>only</b> ignored files.</li><li><code>-i</code>: choose interactively.</li></ul>
<p>Together with <code>git reset --hard</code>, <code>git clean -fd</code> gives you a working tree identical to the last commit.</p>`,
        commands: ['git clean -n', 'git clean -fd', 'git clean -fdx', 'git clean -i'],
        pitfall: 'Files removed by <code>git clean</code> were never in Git, so they cannot be recovered. <code>-x</code> also wipes ignored files such as <code>.env</code>. Always run <code>-n</code> first.'
      },

      // ---------------------------------------------------------------- remote
      {
        id: 'remotes', line: 'remote', title: 'Remotes and origin',
        summary: 'A remote is a named link to another copy of the repository, and origin is the default name for the one you cloned from.',
        body: `<p>Git is distributed: every clone is a complete repository. A <b>remote</b> is simply a short name for the URL of another copy, usually one hosted on GitHub. When you clone, Git names the source <code>origin</code>. There is nothing special about that name; it is just a convention.</p>
<ul><li><code>git remote -v</code>: list remotes and their URLs.</li><li><code>git remote add &lt;name&gt; &lt;url&gt;</code>: add one, such as <code>upstream</code> for the original project of a fork.</li><li><code>git remote set-url origin &lt;url&gt;</code>: change a URL, for instance from HTTPS to SSH.</li><li><code>git remote rename</code> and <code>git remote remove</code>: tidy up.</li></ul>
<p>Git only talks to a remote when you ask it to. <code>clone</code>, <code>fetch</code>, <code>pull</code> and <code>push</code> are the everyday commands that use the network; everything else works offline.</p>`,
        commands: ['git remote -v', 'git remote add <name> <url>', 'git remote set-url origin <url>', 'git remote remove <name>'],
        pitfall: 'Pushing to the wrong remote in a fork setup. Check <code>git remote -v</code>: usually <code>origin</code> is your fork and <code>upstream</code> is the project you contribute to.'
      },
      {
        id: 'clone', line: 'remote', title: 'Cloning a repository',
        summary: 'git clone copies a remote repository with its full history, sets up origin and checks out the default branch.',
        body: `<p><code>git clone &lt;url&gt;</code> creates a new folder, downloads every commit, branch and tag, and then:</p>
<ul><li>adds a remote called <code>origin</code> pointing at the URL,</li><li>creates remote-tracking branches such as <code>origin/main</code> and <code>origin/feature</code>,</li><li>creates one local branch, the default branch (usually <code>main</code>), set to track <code>origin/main</code>, and checks it out.</li></ul>
<p>Other branches appear locally the first time you <code>git switch</code> to them. Add a folder name to choose the directory: <code>git clone &lt;url&gt; my-app</code>.</p>
<p>For huge repositories, <code>--depth 1</code> makes a shallow clone with only recent history, and <code>--filter=blob:none</code> makes a partial clone that downloads file contents on demand. With the GitHub CLI, <code>gh repo clone &lt;owner&gt;/&lt;repo&gt;</code> does the same with less typing.</p>`,
        commands: ['git clone <url>', 'git clone <url> <folder>', 'git clone --depth 1 <url>', 'gh repo clone <owner>/<repo>'],
        pitfall: 'Cloning inside the folder of another repository creates a nested repository that the outer one does not track properly. Clone into a location outside existing working trees.'
      },
      {
        id: 'fetch', line: 'remote', title: 'git fetch',
        summary: 'git fetch downloads new commits from a remote and updates your remote-tracking branches without touching your own branches or files.',
        body: `<p><code>git fetch</code> asks the remote "what is new?", downloads the commits and moves your remote-tracking branches such as <code>origin/main</code> to match. Your local branches and working tree do not change, so fetching is always safe.</p>
<p>After a fetch you can look before you integrate: <code>git log main..origin/main</code> lists the commits waiting for you, and <code>git diff main origin/main</code> shows what they change. Merge or rebase when you are ready.</p>
<p><code>git fetch --prune</code> also removes remote-tracking branches whose branch was deleted on the server. Set <code>fetch.prune true</code> to make that automatic, and use <code>--all</code> to fetch from every remote.</p>`,
        commands: ['git fetch', 'git fetch --prune', 'git fetch --all', 'git log main..origin/main'],
        pitfall: 'Expecting <code>git fetch</code> to update your files. It only updates <code>origin/*</code>. To bring the changes into your branch, merge or rebase afterwards, or use <code>git pull</code>.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'gh repo create demo --public --source=. --push', 'cd ~', 'git clone https://github.com/you/demo.git sam', 'cd sam', 'git commit --allow-empty -m "Add FAQ"', 'git push', 'cd ~/demo'],
          after: ['git fetch', 'git status', 'git merge origin/main']
        }
      },
      {
        id: 'pull', line: 'remote', title: 'git pull: merge, rebase or fast-forward',
        summary: 'git pull is git fetch followed by integrating the upstream branch, by merge, by rebase, or only when a fast-forward is possible.',
        body: `<p><code>git pull</code> runs <code>git fetch</code> and then integrates the upstream branch (for example <code>origin/main</code>) into your current branch. If you have no local commits, that is a simple fast-forward. If both sides have new commits, the branches have <b>diverged</b> and Git needs to know how to combine them:</p>
<ul><li><code>git pull --no-rebase</code>, or the setting <code>pull.rebase false</code>: create a merge commit.</li><li><code>git pull --rebase</code>, or <code>pull.rebase true</code>: replay your local commits on top, keeping a straight line.</li><li><code>git pull --ff-only</code>, or <code>pull.ff only</code>: only fast-forward, and stop if the branches diverged.</li></ul>
<p>Modern Git refuses a divergent pull until you choose, with the message "Need to specify how to reconcile divergent branches". Pick a default once, for example <code>git config --global pull.rebase true</code>.</p>`,
        commands: ['git pull', 'git pull --rebase', 'git pull --ff-only', 'git config --global pull.rebase true'],
        pitfall: 'Pulling with uncommitted changes to the same files. Commit or stash first, or use <code>git pull --rebase --autostash</code>.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'gh repo create demo --public --source=. --push', 'cd ~', 'git clone https://github.com/you/demo.git sam', 'cd sam', 'git commit --allow-empty -m "Add FAQ"', 'git push', 'cd ~/demo', 'git commit --allow-empty -m "Add map"'],
          after: ['git pull --no-rebase', 'git push']
        }
      },
      {
        id: 'push-upstream', line: 'remote', title: 'Pushing and upstream branches',
        summary: 'git push uploads your commits to a remote branch, and -u remembers that branch as the upstream so later pushes and pulls need no arguments.',
        body: `<p><code>git push origin feature</code> sends the commits of your local <code>feature</code> branch to the remote and moves the remote <code>feature</code> branch to match. A push is only accepted as a fast-forward of the remote branch, so you cannot accidentally drop commits someone else pushed.</p>
<p>The first time, add <code>-u</code> (or <code>--set-upstream</code>): <code>git push -u origin feature</code>. Git records <code>origin/feature</code> as the branch's <b>upstream</b>. From then on plain <code>git push</code> and <code>git pull</code> know where to go, and <code>git status</code> reports how far ahead or behind you are.</p>
<p>With <code>git config --global push.autoSetupRemote true</code>, a plain <code>git push</code> does the <code>-u</code> part for new branches automatically. Tags need their own push, such as <code>git push origin v1.0</code>. To delete a remote branch, run <code>git push origin --delete feature</code>.</p>`,
        commands: ['git push', 'git push -u origin <branch>', 'git push origin --delete <branch>', 'git push origin <tag>', 'git branch -vv'],
        pitfall: '"The current branch has no upstream branch" only means this is the first push of that branch. Run the suggested <code>git push --set-upstream origin &lt;branch&gt;</code> once.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'gh repo create demo --public --source=. --push', 'git switch -c feature'],
          after: ['git commit --allow-empty -m "Add search"', 'git push -u origin feature', 'git commit --allow-empty -m "Polish search"', 'git push']
        }
      },
      {
        id: 'remote-tracking', line: 'remote', title: 'Remote-tracking branches',
        summary: 'origin/main is your local, read-only record of where main was on origin the last time you talked to it.',
        body: `<p>Remote-tracking branches have names like <code>origin/main</code>. They are references in <b>your</b> repository that remember where each branch was on the remote at your last fetch, pull or push. They move only when you communicate with that remote.</p>
<p>You never commit on them directly: checking one out with <code>git checkout origin/main</code> gives you a detached HEAD. Instead, you have a local branch <code>main</code> that <b>tracks</b> <code>origin/main</code>, and Git compares the two for you: "Your branch is ahead of 'origin/main' by 2 commits".</p>
<p>List them with <code>git branch -r</code>, all branches with <code>git branch -a</code>, and see each branch's upstream with ahead and behind counts using <code>git branch -vv</code>.</p>`,
        commands: ['git branch -r', 'git branch -a', 'git branch -vv', 'git fetch --prune'],
        pitfall: 'Treating <code>origin/main</code> as live. It can be hours or weeks old. Run <code>git fetch</code> first, then compare.'
      },
      {
        id: 'non-fast-forward', line: 'remote', title: 'Rejected pushes (non-fast-forward)',
        summary: 'A push is rejected when the remote branch has commits you do not have; fetch and integrate them, then push again.',
        body: `<p>You run <code>git push</code> and get <code>! [rejected] main -&gt; main (fetch first)</code> or <code>(non-fast-forward)</code>. Someone pushed commits to that branch since you last synced. Accepting your push would throw their commits away, so the remote refuses.</p>
<p>Integrate their work first:</p>
<ul><li><code>git pull --rebase</code> replays your commits on top of theirs, keeping history linear, or</li><li><code>git pull --no-rebase</code> joins the two lines with a merge commit.</li></ul>
<p>Resolve any conflicts, run your tests and push again. "fetch first" means the remote has commits you have never fetched; "non-fast-forward" means your branch is behind, or has diverged from, a remote state you already know about.</p>`,
        commands: ['git pull --rebase', 'git push', 'git fetch', 'git log --oneline HEAD..origin/main'],
        pitfall: 'Reaching for <code>git push --force</code> to make the error go away. That deletes your teammates\' commits from the remote. Integrate, never overwrite.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'gh repo create demo --public --source=. --push', 'cd ~', 'git clone https://github.com/you/demo.git sam', 'cd sam', 'git commit --allow-empty -m "Add FAQ"', 'git push', 'cd ~/demo', 'git commit --allow-empty -m "Add map"'],
          after: ['git push', 'git pull --rebase', 'git push']
        }
      },
      {
        id: 'force-push', line: 'remote', title: 'Force pushing safely',
        summary: 'A force push replaces the remote branch with yours; --force-with-lease only does it if the remote is still where you last saw it.',
        body: `<p>After rewriting your own branch (rebase, amend, squash), a normal push is rejected because the old commits on the remote are no longer in your history. You have to force it:</p>
<ul><li><code>git push --force</code> overwrites the remote branch unconditionally, including any commits someone else pushed in the meantime.</li><li><code>git push --force-with-lease</code> first checks that the remote branch still points where your <code>origin/&lt;branch&gt;</code> says. If someone pushed since your last fetch, it refuses and nothing is lost.</li></ul>
<p>Make <code>--force-with-lease</code> a habit. Add <code>--force-if-includes</code> if your editor fetches in the background: a background fetch can update <code>origin/&lt;branch&gt;</code> without you ever seeing the new commits, which would let the lease pass.</p>
<p>Never force push <code>main</code> or other shared branches. On GitHub, protected branches block force pushes by default.</p>`,
        commands: ['git push --force-with-lease', 'git push --force-with-lease --force-if-includes', 'git push --force'],
        pitfall: 'Running <code>git fetch</code> just before <code>--force-with-lease</code> without looking at what arrived. The lease now matches the new remote state, so the push will happily overwrite those commits. Check <code>git log HEAD..origin/&lt;branch&gt;</code> first.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"', 'gh repo create demo --public --source=. --push', 'git switch -c feature', 'git commit --allow-empty -m "Add serach"', 'git push -u origin feature'],
          after: ['git commit --amend --allow-empty -m "Add search"', 'git status', 'git push --force-with-lease']
        }
      },

      // ---------------------------------------------------------------- github
      {
        id: 'github-repository', line: 'github', title: 'GitHub repositories',
        summary: 'A GitHub repository is a hosted Git remote with a home page, settings and collaboration tools around it.',
        body: `<p>On GitHub a repository lives at <code>github.com/&lt;owner&gt;/&lt;repo&gt;</code>, where the owner is a user or an organization. It is a normal Git remote you can clone, fetch from and push to, with a web interface and collaboration tools on top.</p>
<p>A few files have a special role:</p>
<ul><li><code>README.md</code>: shown on the repository's front page. Explain what the project is, how to install it and how to use it.</li><li><code>LICENSE</code>: tells others what they may do with your code. Without one, default copyright applies and nobody else may legally reuse it.</li><li><code>.gitignore</code>: GitHub offers templates per language when you create the repository.</li><li><code>CONTRIBUTING.md</code> and <code>SECURITY.md</code>: how to contribute and how to report vulnerabilities.</li></ul>
<p><b>Visibility</b> is <b>public</b> (anyone can see it), <b>private</b> (only people you give access) or <b>internal</b> (members of an enterprise). You can change it later in Settings, but anything that was public may already have been copied.</p>`,
        commands: ['gh repo create <name> --private --clone', 'gh repo view --web', 'git remote add origin <url>', 'git push -u origin main'],
        pitfall: 'Making a private repository public without checking its history. Every old commit becomes visible, including secrets that were committed and later deleted.'
      },
      {
        id: 'authentication', line: 'github', title: 'Authenticating with GitHub',
        summary: 'Git talks to GitHub over HTTPS with a token or over SSH with a key pair; your account password does not work for Git.',
        body: `<p>GitHub stopped accepting account passwords for Git operations in 2021. You have two options:</p>
<ul><li><b>HTTPS with a personal access token (PAT)</b>: create a token in your settings, preferably a fine-grained one limited to specific repositories and permissions, with an expiry date. Use it where Git asks for a password, and let a credential helper such as Git Credential Manager store it securely.</li><li><b>SSH keys</b>: generate a pair with <code>ssh-keygen -t ed25519 -C "you@example.com"</code>, add the <b>public</b> key (the <code>.pub</code> file) to your GitHub account, and use URLs like <code>git@github.com:owner/repo.git</code>. Test with <code>ssh -T git@github.com</code>.</li></ul>
<p>The easiest path is the GitHub CLI: <code>gh auth login</code> walks you through a browser login and can configure Git to use the same credentials. Protect the account itself with <b>two-factor authentication (2FA)</b>, which GitHub requires for everyone who contributes code on github.com.</p>`,
        commands: ['gh auth login', 'gh auth status', 'ssh-keygen -t ed25519 -C "<email>"', 'ssh -T git@github.com', 'git remote set-url origin git@github.com:<owner>/<repo>.git'],
        pitfall: 'Pasting a token into a script, a URL or a commit. Treat tokens like passwords: give them the smallest scope and an expiry date, and revoke any token that leaks.'
      },
      {
        id: 'forks', line: 'github', title: 'Forks and the upstream remote',
        summary: 'A fork is your own copy of someone else\'s repository on GitHub, used to propose changes when you cannot push to the original.',
        body: `<p>To contribute to a project you cannot push to, you <b>fork</b> it: GitHub creates a copy under your account. You push branches to your fork, then open a pull request asking the original project to take your changes.</p>
<p>The usual remote setup has two names:</p>
<ul><li><code>origin</code>: your fork, where you push.</li><li><code>upstream</code>: the original project, where you fetch the latest changes.</li></ul>
<p><code>gh repo fork &lt;owner&gt;/&lt;repo&gt; --clone</code> does it all: it forks, clones your fork and adds the <code>upstream</code> remote. To stay current, run <code>git fetch upstream</code> and rebase or merge <code>upstream/main</code>, or use the "Sync fork" button on GitHub or <code>gh repo sync</code>.</p>
<p>Always work on a branch of your fork, not on its <code>main</code>, so syncing stays simple.</p>`,
        commands: ['gh repo fork <owner>/<repo> --clone', 'git remote add upstream <url>', 'git fetch upstream', 'git rebase upstream/main', 'gh repo sync'],
        pitfall: 'Committing directly to the <code>main</code> of your fork. It diverges from upstream and every sync turns into a merge. Keep <code>main</code> as a clean mirror and use feature branches.'
      },
      {
        id: 'pull-requests', line: 'github', title: 'Pull requests',
        summary: 'A pull request proposes merging one branch into another and is where discussion, review and automated checks happen.',
        body: `<p>A <b>pull request</b> (PR) asks to merge a <b>head</b> branch (your work) into a <b>base</b> branch (usually <code>main</code>). GitHub shows the commits, the combined diff and a conversation where people comment, review and see the results of checks.</p>
<p>The PR follows its branch: push more commits to the head branch and the PR updates automatically. There is no need to close it and open a new one.</p>
<ul><li>Open a <b>draft</b> PR early to share work in progress, and mark it ready for review when it is.</li><li>Write a clear title and description: what, why, how to test, and screenshots for visual changes.</li><li>Link issues with keywords such as <code>Fixes #12</code>.</li><li>Keep PRs small and focused. Small PRs get faster and better reviews.</li></ul>
<p>From the terminal, <code>gh pr create --fill</code> opens one from your current branch, and <code>gh pr status</code> shows the PRs that concern you.</p>`,
        commands: ['git push -u origin <branch>', 'gh pr create --fill', 'gh pr create --draft', 'gh pr view --web', 'gh pr status'],
        pitfall: 'Opening a PR against the wrong base branch, or from the <code>main</code> of your fork. Check the base and compare selectors before creating it.'
      },
      {
        id: 'code-review', line: 'github', title: 'Code review on GitHub',
        summary: 'Reviewers comment on lines, suggest exact changes, and finish with Comment, Approve or Request changes.',
        body: `<p>In the <b>Files changed</b> tab of a pull request, reviewers can comment on one line or a range of lines. Comments are collected into a <b>review</b> and submitted together with one of three outcomes:</p>
<ul><li><b>Comment</b>: general feedback, no verdict.</li><li><b>Approve</b>: ready to merge from this reviewer's point of view.</li><li><b>Request changes</b>: must be addressed before merging. When the branch requires approving reviews, this blocks the merge.</li></ul>
<p>A <b>suggested change</b> is a review comment with a <code>suggestion</code> block containing replacement lines. The author can commit it with one click, or batch several suggestions into a single commit.</p>
<p>Good reviews are kind and specific, explain the why, and separate blocking issues from small nits. As an author, reply to each thread, push fixes, resolve conversations and re-request review. You cannot approve your own pull request.</p>`,
        commands: ['gh pr review <number> --approve', 'gh pr review <number> --request-changes -b "<text>"', 'gh pr review <number> --comment -b "<text>"', 'gh pr diff <number>'],
        pitfall: 'Approving a huge pull request after skimming it. If it is too big to review properly, say so and ask for it to be split.'
      },
      {
        id: 'merge-strategies', line: 'github', title: 'Merge methods on GitHub',
        summary: 'GitHub can merge a pull request with a merge commit, squash it into one commit, or rebase its commits onto the base branch.',
        body: `<p>The merge button offers up to three methods, and the repository settings decide which are allowed:</p>
<ul><li><b>Create a merge commit</b>: all the PR's commits are kept and joined with a merge commit, like <code>git merge --no-ff</code>. Complete history, but a busier graph.</li><li><b>Squash and merge</b>: all the PR's changes become one <b>new commit</b> on the base branch. Tidy history with one commit per PR, but the individual commits do not reach the base branch.</li><li><b>Rebase and merge</b>: each commit is replayed onto the base branch without a merge commit. Linear history, and every commit gets a new hash.</li></ul>
<p>The demo shows the merge-commit method. Whichever your team picks, be consistent, and delete the head branch after merging (GitHub can do this automatically).</p>`,
        commands: ['gh pr merge <number> --merge', 'gh pr merge <number> --squash', 'gh pr merge <number> --rebase', 'gh pr merge <number> --auto --squash'],
        pitfall: 'After a squash merge, the commits of your local branch are not in <code>main</code>, so <code>git branch -d</code> refuses to delete it. Once the PR is merged, delete it with <code>git branch -D</code>, and do not keep building on that branch.',
        demo: {
          before: ['git init', 'echo "# Lmaps" > README.md', 'git add README.md', 'git commit -m "Start"', 'git switch -c feature', 'git commit --allow-empty -m "Add form"', 'git switch main', 'git switch -c docs', 'echo "# Lamps" > README.md', 'git commit -am "Fix typo"', 'git switch main'],
          after: ['git merge --no-ff feature', 'git merge --squash docs', 'git commit -m "Fix typo in README"']
        }
      },
      {
        id: 'issues', line: 'github', title: 'Issues and linking keywords',
        summary: 'Issues track bugs and tasks, and a keyword like Fixes #12 in a pull request closes the issue automatically when the PR is merged.',
        body: `<p><b>Issues</b> are GitHub's to-do items: bug reports, feature requests and tasks. Each has a number and a discussion thread, and can carry <b>labels</b>, <b>assignees</b>, a <b>milestone</b> and sub-issues. Issue templates help reporters give you the details you need.</p>
<p>Write <code>#12</code> anywhere on GitHub to reference issue or pull request 12. To close an issue automatically, put a <b>linking keyword</b> in the pull request description: <code>close</code>, <code>closes</code>, <code>closed</code>, <code>fix</code>, <code>fixes</code>, <code>fixed</code>, <code>resolve</code>, <code>resolves</code> or <code>resolved</code>, as in <code>Fixes #12</code>. When the PR is merged into the default branch, issue 12 closes.</p>
<p>Keywords also work in commit messages that land on the default branch. For an issue in another repository, write <code>Fixes owner/repo#12</code>, and use one keyword per issue: <code>Fixes #12, fixes #15</code>.</p>`,
        commands: ['gh issue create --title "<title>"', 'gh issue list --label bug', 'gh issue view <number>', 'gh issue close <number>'],
        pitfall: 'Writing "related to #12" and expecting the issue to close. Only linking keywords close issues, and only when the PR targets the default branch.'
      },
      {
        id: 'github-flow', line: 'github', title: 'GitHub Flow',
        summary: 'GitHub Flow is a simple loop: branch from main, commit, open a pull request, review, merge, delete the branch.',
        body: `<p>GitHub Flow is a lightweight workflow built on one rule: <b><code>main</code> is always deployable</b>. Every change follows the same loop:</p>
<ul><li>Create a branch from <code>main</code> with a descriptive name, such as <code>fix-login</code>.</li><li>Make commits and push the branch.</li><li>Open a pull request, early and as a draft if you like.</li><li>Discuss, review and let the automated checks run. Push fixes to the same branch.</li><li>Merge into <code>main</code> once it is approved and green, then deploy.</li><li>Delete the branch.</li></ul>
<p>Short-lived branches mean small reviews and few conflicts. Unlike heavier models such as Git Flow, there are no long-lived develop or release branches to maintain.</p>`,
        commands: ['git switch -c <branch>', 'git push -u origin <branch>', 'gh pr create --fill', 'gh pr merge --squash --delete-branch', 'git switch main', 'git pull'],
        pitfall: 'Letting a feature branch live for weeks. The longer it lives, the further <code>main</code> drifts and the harder the merge. Merge small pieces often, behind a feature flag if needed.',
        demo: {
          before: ['git init', 'git commit --allow-empty -m "Start"'],
          after: ['git switch -c fix-login', 'git commit --allow-empty -m "Fix login"', 'git commit --allow-empty -m "Add test"', 'git switch main', 'git merge --no-ff fix-login', 'git branch -d fix-login']
        }
      },
      {
        id: 'github-actions', line: 'github', title: 'GitHub Actions',
        summary: 'GitHub Actions runs workflows, defined in YAML files in .github/workflows, on runners whenever chosen events happen.',
        body: `<p>A <b>workflow</b> is a YAML file in <code>.github/workflows/</code>, for example <code>ci.yml</code>. It describes:</p>
<ul><li><b>Triggers</b>, under <code>on:</code>, such as <code>push</code>, <code>pull_request</code>, <code>schedule</code> (cron syntax) or <code>workflow_dispatch</code> for a manual "Run workflow" button.</li><li><b>Jobs</b>: each job runs on a fresh <b>runner</b> chosen with <code>runs-on:</code>, such as <code>ubuntu-latest</code>, or on a self-hosted machine. Jobs run in parallel unless one declares <code>needs:</code> another.</li><li><b>Steps</b> inside a job, run in order: <code>uses:</code> runs a reusable action such as <code>actions/checkout</code>, and <code>run:</code> runs shell commands like <code>npm test</code>.</li></ul>
<p><b>Secrets</b> such as API keys are stored in the repository or organization settings and read as <code>\${{ secrets.NAME }}</code>. They are masked in logs and are not passed to workflows triggered by pull requests from forks. Each run also gets an automatic <code>GITHUB_TOKEN</code>; limit what it may do with a <code>permissions:</code> block.</p>
<p>Results appear as checks on the commit and the pull request, and in the Actions tab.</p>`,
        commands: ['gh workflow list', 'gh workflow run <workflow>', 'gh run list', 'gh run watch', 'gh run view --log-failed'],
        pitfall: 'Writing a secret straight into the YAML file. Everything in the repository is readable by anyone with access and stays in history forever. Use repository secrets instead.'
      },
      {
        id: 'branch-protection', line: 'github', title: 'Status checks, branch protection and rulesets',
        summary: 'Branch protection rules and rulesets stop changes from reaching important branches unless they pass reviews and required status checks.',
        body: `<p>A <b>status check</b> is a pass or fail result attached to a commit, usually reported by a GitHub Actions job. A pull request lists all its checks near the merge button.</p>
<p>To make checks mandatory, protect the branch. In the repository settings you can add a <b>branch protection rule</b> or the newer, more flexible <b>ruleset</b>. Common requirements for <code>main</code>:</p>
<ul><li>Require a pull request before merging, with one or more approvals.</li><li>Require status checks to pass, and optionally require the branch to be up to date.</li><li>Require conversation resolution, signed commits or linear history.</li><li>Block force pushes and deletions.</li></ul>
<p>Rulesets can target many branches or tags by name pattern, several can apply at the same time, and each one lists who may bypass it.</p>`,
        commands: ['gh pr checks', 'gh pr checks --watch', 'gh ruleset list', 'gh ruleset view'],
        pitfall: 'Requiring a check whose workflow never runs on pull requests. The PR then waits forever for a result that never arrives. Make sure the workflow triggers on <code>pull_request</code>.'
      },
      {
        id: 'codeowners', line: 'github', title: 'CODEOWNERS',
        summary: 'A CODEOWNERS file maps paths to the people or teams responsible for them, who are then asked automatically to review changes there.',
        body: `<p>Create <code>.github/CODEOWNERS</code> (the repository root and <code>docs/</code> also work). Each line is a file pattern followed by one or more owners:</p>
<ul><li><code>* @org/core-team</code>: default owners for everything.</li><li><code>*.css @ada</code>: every CSS file.</li><li><code>/docs/ @org/docs</code>: everything in the docs folder at the root.</li></ul>
<p>When a pull request touches matching files, GitHub requests a review from those owners automatically. The <b>last matching pattern wins</b>, so put general rules at the top and specific ones below.</p>
<p>Turn on "Require review from Code Owners" in a branch rule and their approval becomes mandatory. Owners need write access to the repository, and the CODEOWNERS file on the PR's base branch is the one that counts.</p>`,
        commands: ['gh pr view <number> --json reviewRequests', 'gh pr edit <number> --add-reviewer <user>'],
        pitfall: 'Putting a broad rule such as <code>*</code> at the bottom of the file. Because the last match wins, it overrides every specific rule above it.'
      },
      {
        id: 'releases', line: 'github', title: 'Releases',
        summary: 'A GitHub release packages a tag with release notes and downloadable files.',
        body: `<p>A <b>release</b> is built on a Git tag such as <code>v1.4.0</code>. It adds a title, release notes and optional <b>assets</b>: binaries, installers or archives that users can download. GitHub also attaches source code archives automatically.</p>
<p>GitHub can <b>generate release notes</b> from the pull requests merged since the previous release, and you can edit them before publishing. Mark a release as a <b>pre-release</b> for betas, keep it as a <b>draft</b> until it is ready, and GitHub labels the newest stable one <b>Latest</b>.</p>
<p>From the terminal, <code>gh release create v1.4.0 --generate-notes ./dist/app.zip</code> creates the tag if needed, writes the notes and uploads the asset. Pair releases with semantic versioning so users can judge the risk of upgrading.</p>`,
        commands: ['gh release create <tag> --generate-notes', 'gh release create <tag> <file>', 'gh release list', 'gh release download <tag>'],
        pitfall: 'Releasing the wrong commit. If the tag does not exist yet, it is created on the latest commit of the target branch, so check the target, or tag the exact commit yourself and push the tag first.'
      },
      {
        id: 'github-pages', line: 'github', title: 'GitHub Pages',
        summary: 'GitHub Pages hosts a static website straight from a repository, built from a branch or by a GitHub Actions workflow.',
        body: `<p><b>GitHub Pages</b> turns the HTML, CSS and JavaScript in a repository into a website, with no server to manage. In the repository settings, under Pages, choose the source:</p>
<ul><li><b>Deploy from a branch</b>: publish the root or the <code>/docs</code> folder of a branch.</li><li><b>GitHub Actions</b>: a workflow builds the site, for example with a static site generator, and deploys the result.</li></ul>
<p>The site appears at <code>https://&lt;user&gt;.github.io/&lt;repo&gt;/</code>, or at <code>https://&lt;user&gt;.github.io</code> for a repository named exactly <code>&lt;user&gt;.github.io</code>. Custom domains with HTTPS are supported.</p>
<p>Pages serves static files only: no server-side code and no database. Branch deployments run Jekyll by default; add an empty <code>.nojekyll</code> file to publish your files exactly as they are.</p>`,
        commands: ['git push origin main', 'gh browse --settings', 'gh api repos/<owner>/<repo>/pages'],
        pitfall: 'Assuming a Pages site built from a private repository is private. On most plans the published site is public on the internet, so never publish secrets or internal data there.'
      },
      {
        id: 'projects-discussions', line: 'github', title: 'Projects and Discussions',
        summary: 'Projects plan and track issues and pull requests in tables, boards and roadmaps, while Discussions host open-ended conversations.',
        body: `<p><b>Projects</b> are planning spaces that gather issues and pull requests, even from several repositories. View them as a <b>table</b>, a <b>board</b> with columns such as Todo, In progress and Done, or a <b>roadmap</b> on a timeline. Add custom fields such as priority, size or iteration, and let built-in workflows move items for you, for example to Done when an issue closes.</p>
<p><b>Discussions</b> are a forum attached to a repository or organization, for questions, ideas, announcements and show-and-tell. In Q&amp;A categories you can mark an answer. Use them for conversations that are not actionable work yet, and create an issue from a discussion once it turns into a concrete task. An issue can also be converted into a discussion.</p>
<p>A simple split: issues for the work, Projects to organise the work, Discussions for talking about ideas.</p>`,
        commands: ['gh project list', 'gh project item-add <number> --owner <owner> --url <issue-url>', 'gh issue list'],
        pitfall: 'Using issues as a support forum. Questions clutter the backlog; enable Discussions and point people there.'
      },
      {
        id: 'dependabot', line: 'github', title: 'Dependabot and security alerts',
        summary: 'Dependabot warns you about vulnerable dependencies and opens pull requests to update them.',
        body: `<p>GitHub builds a <b>dependency graph</b> from manifest and lock files such as <code>package.json</code> or <code>requirements.txt</code>, and compares it with the GitHub Advisory Database.</p>
<ul><li><b>Dependabot alerts</b>: a notice in the Security tab when a dependency has a known vulnerability, with its severity and the fixed version.</li><li><b>Dependabot security updates</b>: automatic pull requests that bump a vulnerable dependency to a patched version.</li><li><b>Dependabot version updates</b>: regular pull requests that keep dependencies current, configured in <code>.github/dependabot.yml</code> with an ecosystem, a directory and a schedule.</li></ul>
<p>The Security tab also hosts <b>secret scanning</b>, which finds committed tokens and, with push protection, can block them before they are pushed, and <b>code scanning</b> (for example CodeQL), which looks for vulnerabilities in your own code. Treat Dependabot PRs like any other: let the checks run, read the changelog, then merge.</p>`,
        commands: ['gh pr list --author app/dependabot', 'gh api repos/<owner>/<repo>/dependabot/alerts'],
        pitfall: 'Letting Dependabot pull requests pile up unmerged. Small, regular updates are easy; a year of skipped updates is a project. Group related updates, and auto-merge minor ones that pass the tests.'
      },
      {
        id: 'gh-cli', line: 'github', title: 'The GitHub CLI (gh)',
        summary: 'gh brings pull requests, issues, releases and Actions to your terminal, next to git.',
        body: `<p><code>gh</code> is GitHub's official command-line tool. Git handles commits and branches; <code>gh</code> handles everything that lives on GitHub. Start with <code>gh auth login</code>. Inside a cloned repository, <code>gh</code> works out which GitHub repository you mean from your remotes; elsewhere, add <code>-R &lt;owner&gt;/&lt;repo&gt;</code>.</p>
<ul><li>Repositories: <code>gh repo create</code>, <code>gh repo clone</code>, <code>gh repo fork</code>, <code>gh repo view</code>.</li><li>Issues: <code>gh issue create</code>, <code>gh issue list</code>, <code>gh issue close</code>.</li><li>Pull requests: <code>gh pr create</code>, <code>gh pr checkout 42</code>, <code>gh pr checks</code>, <code>gh pr review</code>, <code>gh pr merge</code>.</li><li>Actions and releases: <code>gh run watch</code>, <code>gh workflow run</code>, <code>gh release create</code>.</li><li><code>gh browse</code>: open the current repository in your browser.</li></ul>
<p>For anything else, <code>gh api</code> calls the GitHub REST or GraphQL API with your login already applied.</p>`,
        commands: ['gh auth login', 'gh pr checkout <number>', 'gh pr status', 'gh browse', 'gh api <endpoint>'],
        pitfall: 'Confusing <code>gh repo clone</code> with <code>gh repo fork</code>. Cloning only gives you a local copy; to contribute to a project you cannot push to, fork it first.'
      },

      // ------------------------------------------------------------------- pro
      {
        id: 'bisect', line: 'pro', title: 'Finding bugs with git bisect',
        summary: 'git bisect binary-searches history between a good and a bad commit to find the one that introduced a bug.',
        body: `<p>Something worked in <code>v1.2</code> and is broken now, with 500 commits in between. <code>git bisect</code> finds the culprit in about 9 steps by halving the range each time:</p>
<ul><li><code>git bisect start</code></li><li><code>git bisect bad</code>: the current commit is broken.</li><li><code>git bisect good v1.2</code>: that one was fine.</li><li>Git checks out a commit halfway between. Test it and answer <code>git bisect good</code> or <code>git bisect bad</code>, or <code>git bisect skip</code> if it cannot be tested.</li><li>Repeat until Git prints "&lt;hash&gt; is the first bad commit".</li><li><code>git bisect reset</code> takes you back to where you started.</li></ul>
<p>If a script can tell good from bad, let Git do all the work: <code>git bisect run npm test</code>. Exit code 0 means good, 125 means skip, and any other code from 1 to 127 means bad.</p>`,
        commands: ['git bisect start', 'git bisect bad', 'git bisect good <commit>', 'git bisect run <command>', 'git bisect reset'],
        pitfall: 'Forgetting <code>git bisect reset</code> at the end. You stay in detached HEAD on some old commit and may start working there by mistake.'
      },
      {
        id: 'blame', line: 'pro', title: 'git blame',
        summary: 'git blame shows, for every line of a file, the commit and author that last changed it.',
        body: `<p><code>git blame &lt;file&gt;</code> annotates each line with the short hash, author and date of the commit that last touched it. Then <code>git show &lt;hash&gt;</code> reveals the full change and its message, which usually explains <b>why</b> the line is the way it is.</p>
<ul><li><code>-L 40,60</code>: only lines 40 to 60.</li><li><code>-w</code>: ignore whitespace-only changes.</li><li><code>-C</code>: detect lines moved or copied from other files.</li><li><code>--ignore-rev &lt;commit&gt;</code>: skip a commit such as a mass reformat. List such commits in a <code>.git-blame-ignore-revs</code> file and point <code>blame.ignoreRevsFile</code> at it; GitHub's blame view reads that file automatically.</li></ul>
<p>To follow a range of lines through its whole history, <code>git log -L</code> is even better. Despite the name, use blame to find context, not culprits.</p>`,
        commands: ['git blame <file>', 'git blame -L 40,60 <file>', 'git blame -w -C <file>', 'git log -L 40,60:<file>'],
        pitfall: 'Stopping at the last commit that touched a line. It is often a rename or a reformat; blame the commit before it with <code>git blame &lt;commit&gt;^ -- &lt;file&gt;</code> to look further back.'
      },
      {
        id: 'worktree', line: 'pro', title: 'git worktree',
        summary: 'git worktree gives one repository several working folders, each with a different branch checked out at the same time.',
        body: `<p>A repository normally has one working tree, so reviewing a colleague's branch means stashing your own work first. <code>git worktree add ../hotfix hotfix</code> creates a second folder with the <code>hotfix</code> branch checked out, sharing the same history and objects as your main folder. No second clone is needed.</p>
<ul><li><code>git worktree add -b &lt;new-branch&gt; &lt;path&gt;</code>: create a new branch in a new folder.</li><li><code>git worktree list</code>: see all of them.</li><li><code>git worktree remove &lt;path&gt;</code>: delete one when you are done.</li><li><code>git worktree prune</code>: clean up entries for folders you deleted by hand.</li></ul>
<p>Commits made in any worktree are visible from all the others immediately, because it is all one repository.</p>`,
        commands: ['git worktree add <path> <branch>', 'git worktree add -b <new-branch> <path>', 'git worktree list', 'git worktree remove <path>'],
        pitfall: 'A branch can be checked out in only one worktree at a time. If Git says it is already checked out elsewhere, switch that other worktree away or use a new branch.'
      },
      {
        id: 'submodules', line: 'pro', title: 'Submodules',
        summary: 'A submodule embeds another Git repository in a folder of yours, pinned to one specific commit.',
        body: `<p><code>git submodule add &lt;url&gt; libs/parser</code> clones another repository into <code>libs/parser</code> and records two things in yours: an entry in the <code>.gitmodules</code> file with the URL, and the exact <b>commit</b> of the submodule to use.</p>
<p>The parent stores a commit, not a branch. That makes builds reproducible, but updates are explicit: check out the new commit inside the submodule, then commit the changed pointer in the parent.</p>
<ul><li><code>git clone --recurse-submodules &lt;url&gt;</code>: clone including submodules.</li><li><code>git submodule update --init --recursive</code>: fetch and check out submodules after a normal clone or pull.</li><li><code>git submodule update --remote</code>: move submodules to the latest commit of the branch they follow.</li></ul>
<p>Submodules suit large, independently versioned components. For ordinary dependencies, a package manager is usually simpler.</p>`,
        commands: ['git submodule add <url> <path>', 'git clone --recurse-submodules <url>', 'git submodule update --init --recursive', 'git submodule update --remote', 'git submodule status'],
        pitfall: 'Committing inside a submodule while it is on a detached HEAD and then losing those commits on the next update. Switch to a branch inside the submodule before committing there.'
      },
      {
        id: 'git-lfs', line: 'pro', title: 'Git LFS for large files',
        summary: 'Git LFS stores large binary files outside normal Git history and keeps small pointer files in their place.',
        body: `<p>Every clone contains every version of every file. For large binaries such as videos, design files or datasets, that bloats a repository fast, and GitHub rejects files over 100 MB in normal Git.</p>
<p><b>Git LFS</b> (Large File Storage) solves this. Tracked files are replaced in Git by small text pointers, while the real content goes to an LFS server and is downloaded only for the versions you check out.</p>
<ul><li><code>git lfs install</code>: once per user account, sets up the filters.</li><li><code>git lfs track "*.psd"</code>: writes a rule to <code>.gitattributes</code>. Commit that file.</li><li>Then <code>git add</code>, <code>git commit</code> and <code>git push</code> as usual.</li><li><code>git lfs ls-files</code>: list the files stored in LFS.</li></ul>
<p>Hosted LFS has storage and bandwidth quotas, so track only what really needs it.</p>`,
        commands: ['git lfs install', 'git lfs track "*.psd"', 'git lfs ls-files', 'git lfs migrate import --include="*.psd"'],
        pitfall: 'Running <code>git lfs track</code> after the big files were already committed. Those earlier commits still hold the full files. Track first, or rewrite history with <code>git lfs migrate import</code>.'
      },
      {
        id: 'hooks', line: 'pro', title: 'Git hooks',
        summary: 'Hooks are scripts Git runs automatically at certain moments, such as before a commit or before a push.',
        body: `<p>Every repository has a <code>.git/hooks</code> folder with sample scripts. Create a file named after an event (or remove the <code>.sample</code> suffix from one), make it executable, and Git runs it at that moment:</p>
<ul><li><code>pre-commit</code>: before the commit is created, ideal for linters and formatters.</li><li><code>commit-msg</code>: check the message, for example to enforce Conventional Commits.</li><li><code>pre-push</code>: run the tests before anything leaves your machine.</li><li><code>post-checkout</code> and <code>post-merge</code>: tasks after switching or pulling, such as installing dependencies.</li></ul>
<p>If a <code>pre-commit</code>, <code>commit-msg</code> or <code>pre-push</code> hook exits with a non-zero code, Git aborts the operation. <code>--no-verify</code> skips those hooks.</p>
<p>The <code>.git</code> folder is not part of the history, so hooks are <b>not shared</b> by cloning. Teams keep hooks in a tracked folder and point Git at it with <code>git config core.hooksPath .githooks</code>, or use a tool such as pre-commit or Husky.</p>`,
        commands: ['git config core.hooksPath .githooks', 'chmod +x .git/hooks/pre-commit', 'git commit --no-verify'],
        pitfall: 'Relying on client-side hooks as your only safety net. Anyone can skip or uninstall them, so enforce the important rules again in CI with required status checks.'
      },
      {
        id: 'signed-commits', line: 'pro', title: 'Signed commits',
        summary: 'Signing a commit with a GPG, SSH or S/MIME key proves it really came from you, and GitHub marks it as Verified.',
        body: `<p>The author name and email of a commit are just text: anyone can set them to anything. A <b>signature</b> adds cryptographic proof that the commit was made by the holder of a particular key.</p>
<p>The simplest setup reuses an SSH key (Git 2.34 or newer):</p>
<ul><li><code>git config --global gpg.format ssh</code></li><li><code>git config --global user.signingkey ~/.ssh/id_ed25519.pub</code></li><li><code>git config --global commit.gpgsign true</code> to sign every commit, or sign a single one with <code>git commit -S</code>.</li></ul>
<p>Upload the same public key to GitHub as a <b>signing key</b>, and your commits show a <b>Verified</b> badge. GPG keys work the same way with the default <code>gpg.format</code>. Tags can be signed with <code>git tag -s</code>, and a branch rule can require signed commits.</p>`,
        commands: ['git commit -S -m "<message>"', 'git config --global commit.gpgsign true', 'git config --global gpg.format ssh', 'git log --show-signature', 'git tag -s v1.0 -m "<message>"'],
        pitfall: 'Adding your SSH key to GitHub only as an authentication key. Signing keys are registered separately: add the key again with the type "Signing key", or your commits show as Unverified.'
      },
      {
        id: 'gitattributes', line: 'pro', title: '.gitattributes and line endings',
        summary: '.gitattributes sets per-path rules for line endings, binary files, diffs and merges, and it travels with the repository.',
        body: `<p>Windows traditionally ends lines with CRLF, while macOS and Linux use LF. Mixed endings make every line look changed. A committed <code>.gitattributes</code> file fixes this for everyone, whatever their personal settings:</p>
<ul><li><code>* text=auto</code>: Git detects text files and stores them with LF in the repository.</li><li><code>*.sh text eol=lf</code>: always LF in the working tree, so scripts run on Linux.</li><li><code>*.bat text eol=crlf</code>: always CRLF, for Windows batch files.</li><li><code>*.png binary</code>: never convert line endings, and never diff or merge as text.</li></ul>
<p>The older per-user setting <code>core.autocrlf</code> (often <code>true</code> on Windows) converts on checkout and commit, but only for people who set it, so prefer <code>.gitattributes</code>. After adding it to an existing project, run <code>git add --renormalize .</code> and commit to fix files already stored.</p>
<p>Attributes also drive Git LFS (<code>filter=lfs</code>) and how GitHub's language statistics treat files.</p>`,
        commands: ['git add --renormalize .', 'git check-attr -a <file>', 'git config --global core.autocrlf true'],
        pitfall: 'Changing line-ending rules without renormalizing. The next person to touch each file commits a diff where every line changed. Renormalize everything in one dedicated commit.'
      },
      {
        id: 'aliases', line: 'pro', title: 'Aliases',
        summary: 'Aliases are your own short names for Git commands, stored in your config.',
        body: `<p>Typing <code>git log --oneline --graph --all</code> twenty times a day gets old. Define an alias once:</p>
<ul><li><code>git config --global alias.st status</code>, then use <code>git st</code>.</li><li><code>git config --global alias.lg "log --oneline --graph --all"</code>, then use <code>git lg</code>.</li><li><code>git config --global alias.unstage "restore --staged"</code>, then use <code>git unstage &lt;file&gt;</code>.</li></ul>
<p>Aliases live in the <code>[alias]</code> section of <code>~/.gitconfig</code>, where you can also edit them directly. Start a value with <code>!</code> to run a shell command instead of a Git subcommand; such commands run from the top folder of the repository.</p>
<p>An alias cannot replace a built-in command: <code>alias.status</code> is simply ignored. And learn the full commands too, because your aliases will not be there on every machine.</p>`,
        commands: ['git config --global alias.st status', 'git config --global alias.lg "log --oneline --graph --all"', 'git config --global --get-regexp alias'],
        pitfall: 'Writing your personal aliases in shared docs or instructions. Your teammates do not have them, so always write out the full command.'
      }
    ],

    quiz: [
      // ---------------------------------------------------------------- basics
      { type: 'type', line: 'basics', tier: 1, q: 'Type the command that turns the current folder into a new, empty Git repository.',
        accept: ['git init'],
        explain: 'git init creates the hidden .git folder that stores the history. Nothing is tracked until you add and commit files.' },
      { type: 'choice', line: 'basics', tier: 1, q: 'Where does Git keep the full history of your repository?',
        choices: ['In the hidden .git folder at the root of the project', 'In a file called history.git in your home folder', 'Only on GitHub; your computer keeps just the latest files', 'Inside each tracked file, as hidden metadata'], answer: 0,
        explain: 'Commits, branches, the staging area and local settings all live in .git. Delete that folder and the project is no longer a repository.' },
      { type: 'type', line: 'basics', tier: 1, q: 'Type the command that sets your email to ada@example.com for every repository on this computer.',
        accept: ['git config --global user.email ada@example.com', 'git config --global user.email "ada@example.com"', 'git config set --global user.email ada@example.com'],
        explain: 'The --global level writes to ~/.gitconfig, so it applies to all your repositories unless one of them sets its own value.' },
      { type: 'choice', line: 'basics', tier: 1, q: 'Your global <code>user.email</code> is your personal address. Inside one work repository you set <code>user.email</code> with <code>--local</code> to your work address. Which email do commits in that repository use?',
        choices: ['The personal one, because global settings always win', 'The work one, because the local level overrides global', 'Both, because Git records two emails', 'Git asks you on every commit'], answer: 1,
        explain: 'The most specific level wins: local (.git/config) overrides global (~/.gitconfig), which overrides system.' },
      { type: 'choice', line: 'basics', tier: 1, q: 'What does <code>git add notes.txt</code> do?',
        choices: ['Uploads notes.txt to GitHub', 'Creates a commit containing notes.txt', 'Copies the current version of notes.txt into the staging area for the next commit', 'Starts tracking notes.txt and records every future edit automatically'], answer: 2,
        explain: 'git add stages a snapshot of the file as it is right now. Later edits need another git add before they are committed.' },
      { type: 'type', line: 'basics', tier: 1, q: 'Type the command that stages the file index.html.',
        accept: ['git add index.html', 'git add -- index.html'],
        explain: 'git add puts the current version of index.html in the staging area, ready for the next commit.' },
      { type: 'type', line: 'basics', tier: 1, q: 'Type the command that commits the staged changes with the message Add homepage.',
        accept: ['git commit -m "Add homepage"', 'git commit --message "Add homepage"', 'git commit --message="Add homepage"'],
        explain: 'git commit -m records the staged snapshot with a one-line message. Leave out -m to write a longer message in your editor.' },
      { type: 'choice', line: 'basics', tier: 1, q: 'You edit notes.txt, run <code>git add notes.txt</code>, edit notes.txt again, and run <code>git commit</code>. What does the commit contain?',
        choices: ['Both edits', 'Nothing, because the file changed after staging', 'Only the second edit', 'Only the first edit, the version you staged'], answer: 3,
        explain: 'A commit records the staging area, not your files. git status would have listed notes.txt as both staged and modified; run git add again to include the second edit.' },
      { type: 'choice', line: 'basics', tier: 2, q: 'Which statement about commits is true?',
        choices: ['A commit is a snapshot of all tracked files, named by a hash of its content and metadata', 'A commit stores only the lines that changed', 'You can edit a commit in place and keep its hash', 'Two commits with the same files always have the same hash'], answer: 0,
        explain: 'Each commit is a full snapshot plus author, date, message and parent. Change any of that and the hash changes, so identical files can still give different hashes.' },
      { type: 'choice', line: 'basics', tier: 1, q: 'Which is the best commit subject line?',
        choices: ['fixed stuff', 'Fix crash when the cart is empty', 'I fixed the crash that happened when users with an empty cart pressed the checkout button on mobile', 'Fixes'], answer: 1,
        explain: 'Short (around 50 characters), in the imperative mood and specific. The details and the why belong in the body, after a blank line.' },
      { type: 'choice', line: 'basics', tier: 2, q: 'In Conventional Commits, which message announces a new backward-compatible feature?',
        choices: ['fix: handle empty cart', 'docs: update README', 'feat: add wishlist page', 'chore: bump dependencies'], answer: 2,
        explain: 'feat: marks a new feature (a minor version bump) and fix: a bug fix (a patch). An exclamation mark after the type, or a BREAKING CHANGE footer, marks an incompatible change.' },
      { type: 'choice', line: 'basics', tier: 1, q: 'In <code>git status -s</code> output, what does <code>??</code> before a file name mean?',
        choices: ['The file has a merge conflict', 'The file is ignored', 'The file is staged and modified', 'The file is untracked'], answer: 3,
        explain: '?? marks untracked files: Git can see them but has never stored them. git add starts tracking them.' },
      { type: 'type', line: 'basics', tier: 2, q: 'Type the command that shows the changes that are staged for the next commit.',
        accept: ['git diff --staged', 'git diff --cached'],
        explain: 'git diff --staged (or its synonym --cached) compares the staging area with the last commit. Plain git diff shows only unstaged changes.' },
      { type: 'choice', line: 'basics', tier: 2, q: 'You staged all your changes, and now plain <code>git diff</code> prints nothing. Why?',
        choices: ['git diff compares your files with the staging area, and they are now identical', 'Your changes were lost when you staged them', 'git diff only works after the first push', 'Staging hides changes until the next commit'], answer: 0,
        explain: 'Plain git diff shows only unstaged changes. Use git diff --staged for what is staged, or git diff HEAD for everything uncommitted.' },
      { type: 'type', line: 'basics', tier: 1, q: 'Type the command that shows a compact, one-line-per-commit graph of every branch.',
        accept: ['git log --oneline --graph --all', 'git log --oneline --all --graph', 'git log --graph --oneline --all', 'git log --graph --all --oneline', 'git log --all --oneline --graph', 'git log --all --graph --oneline'],
        explain: '--oneline shortens each commit to one line, --graph draws the lines and --all includes every branch, not just the one you are on.' },
      { type: 'choice', line: 'basics', tier: 2, q: 'Which command lists only the commits whose message mentions login?',
        choices: ['git log --author=login', 'git log --grep=login', 'git log -S login', 'git show login'], answer: 1,
        explain: '--grep searches commit messages. -S searches the changes themselves for text that was added or removed, and --author filters by author.' },
      { type: 'choice', line: 'basics', tier: 1, q: 'You add <code>*.log</code> to .gitignore, but debug.log, which you committed last week, still shows up as modified. Why?',
        choices: ['The pattern must be written as **/*.log', '.gitignore only takes effect after a push', '.gitignore only affects untracked files, and debug.log is already tracked', 'You must restart Git after editing .gitignore'], answer: 2,
        explain: 'Ignore rules never apply to tracked files. Run git rm --cached debug.log and commit: the file stays on disk and is ignored from then on.' },
      { type: 'type', line: 'basics', tier: 2, q: 'Type the command that stops tracking secrets.env but keeps the file on your disk.',
        accept: ['git rm --cached secrets.env', 'git rm --cached -- secrets.env'],
        explain: 'git rm --cached removes the file from the index only. Commit that, and add the file to .gitignore. If it held real secrets, rotate them too, because old commits still contain the file.' },
      { type: 'choice', line: 'basics', tier: 2, q: 'Which .gitignore line ignores the build folder only at the root of the project?',
        choices: ['build', '*build*', '!build/', '/build/'], answer: 3,
        explain: 'A leading slash anchors the pattern to the folder that holds the .gitignore, and a trailing slash matches only directories. Plain build matches at any depth.' },
      { type: 'choice', line: 'basics', tier: 3, q: 'How does Git know that a file was renamed?',
        choices: ['It compares snapshots and detects files with very similar content', 'git mv writes a rename record into the commit', 'It asks you during the next commit', 'It keeps a list of renames in .git/renames'], answer: 0,
        explain: 'Git stores only snapshots. git status, git diff and git log --follow detect renames by content similarity, so git mv is just a shortcut for moving and staging.' },
      { type: 'choice', line: 'basics', tier: 3, q: 'What does <code>git commit -a -m "Update"</code> do?',
        choices: ['Stages and commits every change, including brand-new files', 'Stages changes to files Git already tracks, then commits; new files are left out', 'Amends the previous commit', 'Commits on all branches at once'], answer: 1,
        explain: 'The -a flag stages modified and deleted tracked files before committing. Untracked files always need an explicit git add.' },

      // -------------------------------------------------------------- branches
      { type: 'choice', line: 'branches', tier: 1, q: 'What is a branch in Git?',
        choices: ['A full copy of the project files in another folder', 'A separate database of commits', 'A movable pointer to a commit', 'A copy of the repository on a server'], answer: 2,
        explain: 'A branch is a tiny reference that holds one commit hash. It moves forward when you commit on it, which is why branches are instant and cheap.' },
      { type: 'type', line: 'branches', tier: 1, q: 'Type one command that creates a branch called fix and switches to it.',
        accept: ['git switch -c fix', 'git checkout -b fix', 'git switch --create fix'],
        explain: 'git switch -c creates the branch at the current commit and moves HEAD to it. git checkout -b is the older equivalent.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'You are on main and run <code>git branch feature</code>. Which branch are you on now?',
        choices: ['feature, with a new empty commit', 'feature, with your changes stashed', 'None, you are in detached HEAD', 'Still main; feature was only created'], answer: 3,
        explain: 'git branch only creates the pointer. Use git switch feature to move onto it, or git switch -c feature to create and switch in one go.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'What does HEAD normally point to?',
        choices: ['The current branch, which in turn points to a commit', 'The newest commit in the whole repository', 'The main branch on GitHub', 'The very first commit of the project'], answer: 0,
        explain: 'HEAD is "you are here". It usually names a branch, and the branch names a commit. When it points straight at a commit, you are in detached HEAD.' },
      { type: 'type', line: 'branches', tier: 1, q: 'Type the command that switches back to the branch you were on before.',
        accept: ['git switch -', 'git checkout -'],
        explain: 'The dash means "the previous branch", like cd - in a shell. It is handy for hopping between two branches.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'Which pair of commands splits the two jobs of the old <code>git checkout</code>?',
        choices: ['git move and git reset', 'git switch for branches and git restore for files', 'git branch and git clean', 'git jump and git revert'], answer: 1,
        explain: 'Since Git 2.23, git switch changes branches and git restore restores files. git checkout still works for both.' },
      { type: 'choice', line: 'branches', tier: 2, q: 'You ran <code>git checkout a1b2c3d</code> and made two commits. How do you keep them before switching away?',
        choices: ['git commit --amend', 'git reset --hard', 'git switch -c experiment', 'git push origin main'], answer: 2,
        explain: 'In detached HEAD, new commits belong to no branch. Creating a branch where you stand puts them on the map so they cannot get lost.' },
      { type: 'choice', line: 'branches', tier: 2, q: 'Which command visits the commit tagged v1.0 in detached HEAD on purpose?',
        choices: ['git switch v1.0', 'git branch -d v1.0', 'git merge --no-ff v1.0', 'git switch --detach v1.0'], answer: 3,
        explain: 'git switch only moves to branches unless you add --detach. git checkout v1.0 does the same and prints a warning about detached HEAD.' },
      { type: 'choice', line: 'branches', tier: 2, q: 'What does <code>HEAD~2</code> refer to?',
        choices: ['The commit two generations before HEAD, following first parents', 'The second parent of a merge commit', 'Where HEAD was two moves ago', 'The second branch in alphabetical order'], answer: 0,
        explain: '~ walks back along first parents. HEAD^2 is the second parent of a merge, and HEAD@{2} comes from the reflog.' },
      { type: 'choice', line: 'branches', tier: 3, q: 'HEAD is a merge commit. Which ref names the tip of the branch that was merged in?',
        choices: ['HEAD~2', 'HEAD^2', 'HEAD@{2}', 'HEAD^1'], answer: 1,
        explain: 'The first parent of a merge commit (HEAD^1) is the branch you were on; the second parent (HEAD^2) is the branch you merged in.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'main has not moved since you created feature. On main you run <code>git merge feature</code>. What happens?',
        choices: ['Git creates a merge commit with two parents', 'Git rebases feature onto main', 'Git moves main forward to the tip of feature, with no new commit', 'Git refuses because nothing has diverged'], answer: 2,
        explain: 'That is a fast-forward: main is an ancestor of feature, so Git just slides the pointer forward. Use --no-ff if you want a merge commit anyway.' },
      { type: 'type', line: 'branches', tier: 2, q: 'Type the command that merges the branch feature into the current branch and always creates a merge commit, even when a fast-forward is possible.',
        accept: ['git merge --no-ff feature', 'git merge feature --no-ff'],
        explain: '--no-ff records a merge commit so history shows that the feature branch existed. The "Create a merge commit" button on GitHub behaves the same way.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'Both main and feature have new commits since they split. What does <code>git merge feature</code> on main create?',
        choices: ['Nothing; it fails until you rebase', 'A fast-forward', 'A copy of every feature commit on main', 'A merge commit with two parents'], answer: 3,
        explain: 'Git does a three-way merge using the two tips and their merge base, and records a merge commit whose parents are both tips.' },
      { type: 'choice', line: 'branches', tier: 2, q: 'What is the merge base of two branches?',
        choices: ['The most recent commit that both branches share', 'The branch you merge into', 'The first commit of the repository', 'The commit created by the merge'], answer: 0,
        explain: 'The merge base is their best common ancestor. Git compares each side with it to decide which changes to take. git merge-base main feature prints it.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'While merging feature into main, a file shows <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</code>, <code>=======</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt; feature</code>. What sits between the first marker and the line of equals signs?',
        choices: ['The version from feature', 'The version from main, the branch you are on', 'The original text from the merge base', 'A resolution suggested by Git'], answer: 1,
        explain: 'The top section is HEAD, your current branch, and the bottom section is the incoming branch. Edit the file into the final version and delete all three marker lines.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'You resolved the conflicts in app.js. How do you tell Git it is resolved?',
        choices: ['git resolve app.js', 'Saving the file is enough', 'git add app.js', 'git merge app.js'], answer: 2,
        explain: 'Staging the file marks the conflict as resolved. When every file is staged, finish with git commit or git merge --continue.' },
      { type: 'type', line: 'branches', tier: 2, q: 'A merge stopped with conflicts you do not want to handle now. Type the command that cancels the merge and restores the state from before it.',
        accept: ['git merge --abort'],
        explain: 'git merge --abort throws away the half-done merge. It works best when you started from a clean working tree.' },
      { type: 'choice', line: 'branches', tier: 2, q: '<code>git branch -d experiment</code> fails with "not fully merged". What does that tell you?',
        choices: ['The branch is protected on GitHub', 'You need to fetch first', 'The branch name is misspelled', 'The branch has commits that no other branch contains, so deleting it could lose them'], answer: 3,
        explain: '-d protects unmerged work. Merge the branch first, or use git branch -D only if you are sure you no longer need those commits.' },
      { type: 'type', line: 'branches', tier: 2, q: 'Type the command that creates an annotated tag v1.0 with the message First release.',
        accept: ['git tag -a v1.0 -m "First release"', 'git tag -a -m "First release" v1.0', 'git tag v1.0 -a -m "First release"', 'git tag -am "First release" v1.0', 'git tag -a v1.0 --message="First release"', 'git tag -a v1.0 --message "First release"', 'git tag --annotate v1.0 -m "First release"', 'git tag v1.0 -m "First release"', 'git tag -m "First release" v1.0'],
        explain: 'git tag -a makes an annotated tag with tagger, date and message (-m on its own implies -a). Remember to push it: git push origin v1.0.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'What is the key difference between a tag and a branch?',
        choices: ['A branch moves forward with new commits; a tag stays on its commit', 'Tags can only point at merge commits', 'Tags are pushed automatically and branches are not', 'A tag copies the files and a branch does not'], answer: 0,
        explain: 'Both are names for commits, but a tag marks one fixed point, such as a release, for good.' },
      { type: 'choice', line: 'branches', tier: 1, q: 'Your library follows semantic versioning and is at 2.3.1. You fix a bug without changing the public API. What is the next version?',
        choices: ['3.0.0', '2.3.2', '2.4.0', '2.3.1.1'], answer: 1,
        explain: 'MAJOR.MINOR.PATCH: bump PATCH for backward-compatible fixes, MINOR for backward-compatible features and MAJOR for breaking changes.' },

      // --------------------------------------------------------------- rewrite
      { type: 'choice', line: 'rewrite', tier: 1, q: 'You are on feature and run <code>git rebase main</code>. What happens?',
        choices: ['main is merged into feature with a merge commit', 'feature is deleted and its files move to main', 'The commits of feature are replayed on top of the tip of main as new commits', 'feature is uploaded to main on GitHub'], answer: 2,
        explain: 'Rebase moves the base of your branch: it sets your commits aside, moves feature to the tip of main and replays them one by one, giving a straight line.' },
      { type: 'choice', line: 'rewrite', tier: 2, q: 'Why do your commits have new hashes after a rebase?',
        choices: ['Git randomizes hashes on every rebase', 'Hashes depend only on the current time', 'They do not; rebase keeps the original hashes', 'They are new commits with different parents, and the parent is part of what is hashed'], answer: 3,
        explain: 'A commit hash covers its snapshot, metadata and parent. Replaying onto a new base changes the parent, so every replayed commit is a new one.' },
      { type: 'choice', line: 'rewrite', tier: 1, q: 'Which of these breaks the golden rule of rebasing?',
        choices: ['Rebasing main after your teammates have pulled it', 'Rebasing your local, unpushed feature branch onto main', 'Running git pull --rebase on your own branch', 'Rebasing a branch nobody else has fetched'], answer: 0,
        explain: 'Never rewrite commits that others have built on. Rebasing private work is fine; rebasing a shared branch forces everyone to untangle duplicated history.' },
      { type: 'type', line: 'rewrite', tier: 2, q: 'You resolved a conflict during a rebase and staged the files. Type the command that carries on with the rebase.',
        accept: ['git rebase --continue'],
        explain: 'git rebase --continue commits the resolved step and replays the next commit. Use --skip to drop that commit, or --abort to return to where you started.' },
      { type: 'type', line: 'rewrite', tier: 2, q: 'Type the command that starts an interactive rebase of the last 3 commits.',
        accept: ['git rebase -i HEAD~3', 'git rebase --interactive HEAD~3', 'git rebase -i HEAD^^^', 'git rebase -i @~3'],
        explain: 'git rebase -i opens a to-do list of the commits after HEAD~3, oldest first, where you can reword, squash, reorder or drop them.' },
      { type: 'choice', line: 'rewrite', tier: 2, q: 'In an interactive rebase to-do list, which command melds a commit into the one above it and discards its message?',
        choices: ['squash', 'fixup', 'reword', 'drop'], answer: 1,
        explain: 'fixup melds the commit into the previous one and keeps that commit\'s message. squash does the same but lets you edit the combined message.' },
      { type: 'choice', line: 'rewrite', tier: 3, q: 'In the interactive rebase to-do list, which commit appears on the first line?',
        choices: ['The newest commit', 'The commit HEAD points to', 'The oldest commit in the range', 'The merge base'], answer: 2,
        explain: 'The list runs from oldest to newest, in the order the commits will be replayed. That is the reverse of git log.' },
      { type: 'choice', line: 'rewrite', tier: 1, q: 'What does <code>git cherry-pick a1b2c3d</code> do?',
        choices: ['Moves a1b2c3d to your branch and removes it from its original branch', 'Checks out a1b2c3d in detached HEAD', 'Deletes a1b2c3d from history', 'Applies the change from a1b2c3d to your current branch as a new commit'], answer: 3,
        explain: 'Cherry-pick copies the change a commit introduced onto HEAD. The original stays where it was, and the copy gets a new hash.' },
      { type: 'type', line: 'rewrite', tier: 3, q: 'Type the command that copies commit a1b2c3d onto your current branch and records in the message where it came from.',
        accept: ['git cherry-pick -x a1b2c3d', 'git cherry-pick a1b2c3d -x'],
        explain: '-x appends "(cherry picked from commit ...)" to the message, which keeps backports traceable.' },
      { type: 'type', line: 'rewrite', tier: 2, q: 'You just committed but forgot a file. You have staged it now. Type the command that adds it to the last commit and keeps the message.',
        accept: ['git commit --amend --no-edit', 'git commit --no-edit --amend'],
        explain: '--amend replaces the last commit with a new one that includes the staged changes, and --no-edit keeps the existing message.' },
      { type: 'choice', line: 'rewrite', tier: 1, q: 'Which statement about <code>git commit --amend</code> is true?',
        choices: ['It replaces the last commit with a new commit that has a new hash', 'It edits the last commit in place and keeps its hash', 'It adds a second commit after the last one', 'It can change the message but not the files'], answer: 0,
        explain: 'Amending creates a new commit and moves the branch to it. That is why you should not amend commits that others already have.' },
      { type: 'choice', line: 'rewrite', tier: 3, q: 'You rebased your feature branch, which only you use and had already pushed. Now <code>git push</code> is rejected. What is the safest way to update the remote?',
        choices: ['git push --force', 'git push --force-with-lease', 'git pull, then git push', 'Delete the branch on GitHub and push again'], answer: 1,
        explain: 'The remote still has the old commits. --force-with-lease replaces them only if nobody pushed in the meantime. Pulling would merge the old commits back into your branch.' },
      { type: 'choice', line: 'rewrite', tier: 3, q: 'During <code>git rebase main</code> on feature, a conflict appears. Which side is "ours"?',
        choices: ['Your feature commit being replayed', 'The remote origin/feature', 'main, the base you are replaying onto', 'The merge base'], answer: 2,
        explain: 'Rebase builds on top of main, so main is "ours" and the commit being replayed is "theirs". It is the opposite of a merge.' },
      { type: 'choice', line: 'rewrite', tier: 2, q: 'You want to turn your last three commits into one, keeping all their changes, without an interactive rebase. What do you run?',
        choices: ['git reset --hard HEAD~3, then git commit', 'git revert HEAD~3', 'git cherry-pick HEAD~3', 'git reset --soft HEAD~3, then git commit'], answer: 3,
        explain: 'A soft reset moves the branch back three commits but keeps all their changes staged, so one new commit holds everything. --hard would throw the changes away.' },

      // ------------------------------------------------------------------ undo
      { type: 'type', line: 'undo', tier: 1, q: 'Type the command that unstages app.js but keeps your edits in the file.',
        accept: ['git restore --staged app.js', 'git restore --staged -- app.js', 'git reset app.js', 'git reset -- app.js', 'git reset HEAD app.js', 'git reset HEAD -- app.js'],
        explain: 'git restore --staged copies the committed version back into the staging area only, so your working file keeps its changes. git reset app.js is the older form.' },
      { type: 'type', line: 'undo', tier: 1, q: 'Type the command that throws away the unstaged edits in app.js.',
        accept: ['git restore app.js', 'git restore -- app.js', 'git restore --worktree app.js', 'git checkout -- app.js', 'git checkout app.js'],
        explain: 'git restore overwrites the file with the staged version. Discarded edits were never committed, so Git cannot bring them back.' },
      { type: 'choice', line: 'undo', tier: 1, q: 'Which <code>git reset</code> mode keeps the undone commit\'s changes staged?',
        choices: ['--soft', '--mixed', '--hard', '--merge'], answer: 0,
        explain: '--soft moves only the branch. --mixed, the default, also unstages the changes, and --hard throws them away.' },
      { type: 'choice', line: 'undo', tier: 1, q: 'What does <code>git reset --hard HEAD~1</code> do to uncommitted changes in your files?',
        choices: ['Stashes them automatically', 'Discards them permanently', 'Keeps them as unstaged changes', 'Moves them to a new branch'], answer: 1,
        explain: '--hard makes the staging area and the working tree match the target commit. Uncommitted work is gone, so run git status or git stash first.' },
      { type: 'choice', line: 'undo', tier: 1, q: 'You pushed a commit to main that breaks the build, and teammates have already pulled it. What is the right way to undo it?',
        choices: ['git reset --hard HEAD~1, then force push', 'git commit --amend, then push', 'git revert the commit and push the new commit', 'Delete the repository and push again'], answer: 2,
        explain: 'git revert adds a new commit that cancels the bad one, so nobody\'s history is rewritten. Reset and amend are for commits nobody else has.' },
      { type: 'type', line: 'undo', tier: 2, q: 'Type the command that undoes your last commit but keeps its changes staged.',
        accept: ['git reset --soft HEAD~1', 'git reset --soft HEAD~', 'git reset --soft HEAD^', 'git reset --soft @~1', 'git reset --soft @~', 'git reset --soft @^'],
        explain: 'A soft reset moves the branch back one commit and leaves everything that commit changed in the staging area, ready to commit again.' },
      { type: 'type', line: 'undo', tier: 2, q: 'Type the command that creates a new commit undoing the changes of the latest commit.',
        accept: ['git revert HEAD', 'git revert @', 'git revert --no-edit HEAD', 'git revert HEAD --no-edit'],
        explain: 'git revert HEAD applies the opposite of the last commit as a new commit. It is the safe undo for anything already pushed.' },
      { type: 'choice', line: 'undo', tier: 2, q: '<code>git reset HEAD~1</code>, with no mode flag, behaves like which mode?',
        choices: ['--soft', '--hard', 'It refuses to run without a mode', '--mixed'], answer: 3,
        explain: '--mixed is the default: the branch moves back and the changes stay in your files as unstaged edits.' },
      { type: 'type', line: 'undo', tier: 1, q: 'Type the command that re-applies your most recent stash and removes it from the stash list.',
        accept: ['git stash pop'],
        explain: 'git stash pop applies stash@{0} and drops it if there were no conflicts. git stash apply re-applies but keeps the entry.' },
      { type: 'choice', line: 'undo', tier: 1, q: 'You need to switch branches urgently, but your half-done work is not ready to commit. What fits best?',
        choices: ['git stash, then switch', 'git reset --hard, then switch', 'git clean -fd, then switch', 'git commit --amend, then switch'], answer: 0,
        explain: 'git stash shelves your uncommitted changes and gives you a clean working tree. git stash pop brings them back later.' },
      { type: 'choice', line: 'undo', tier: 2, q: 'You ran <code>git stash</code>, but your new file draft.md is still in the working tree. Why?',
        choices: ['draft.md is listed in .gitignore', 'git stash leaves untracked files alone unless you add -u', 'The stash failed silently', 'Stash only handles files in the root folder'], answer: 1,
        explain: 'By default the stash covers tracked files only. git stash -u (or --include-untracked) also shelves new files.' },
      { type: 'choice', line: 'undo', tier: 1, q: 'What is the difference between <code>git stash pop</code> and <code>git stash apply</code>?',
        choices: ['pop takes the oldest entry and apply the newest', 'apply also commits the changes', 'pop re-applies and removes the entry; apply re-applies and keeps it', 'There is no difference'], answer: 2,
        explain: 'Use apply when you want the same stash on several branches, and pop for the usual "put it back" case.' },
      { type: 'choice', line: 'undo', tier: 1, q: 'You ran <code>git reset --hard HEAD~3</code> and then realised you needed those three commits. Which command helps you find them?',
        choices: ['git log', 'git status', 'git clean -n', 'git reflog'], answer: 3,
        explain: 'The reflog records every position HEAD has had. Find the entry from before the reset and reset back to it, or create a branch there.' },
      { type: 'type', line: 'undo', tier: 2, q: 'Type the command that shows where HEAD has been, including commits that no branch points to anymore.',
        accept: ['git reflog', 'git reflog show', 'git reflog show HEAD', 'git log -g', 'git log --walk-reflogs'],
        explain: 'git reflog is your local safety net: every commit, switch, reset and rebase leaves an entry such as HEAD@{1}.' },
      { type: 'choice', line: 'undo', tier: 3, q: 'Which of these can the reflog NOT help you recover?',
        choices: ['Edits you never committed and then discarded with git restore', 'Commits lost after git reset --hard', 'A branch tip from before a bad rebase', 'The commit you were on before switching branches'], answer: 0,
        explain: 'The reflog only tracks commits that HEAD or a branch pointed to. Work that was never committed or stashed leaves no trace in Git.' },
      { type: 'choice', line: 'undo', tier: 2, q: 'Why does <code>git clean</code> refuse to run without <code>-f</code> by default?',
        choices: ['It needs a network connection', 'It permanently deletes untracked files, which Git cannot restore', 'It only works right after a commit', 'It needs a commit message'], answer: 1,
        explain: 'Untracked files were never stored in Git, so deleting them is final. Preview with git clean -n, then run git clean -f.' },
      { type: 'choice', line: 'undo', tier: 3, q: 'You reverted a merged feature on main. Weeks later you merge the same branch again with fixes, but the original changes do not come back. Why?',
        choices: ['Git forgets reverted commits after 30 days', 'Merging is blocked while a revert exists', 'The original commits are already in the history of main, so Git does not apply them again; revert the revert first', 'A branch can only ever be merged once'], answer: 2,
        explain: 'Git merges by history, not by content. The revert undid the changes, but the commits still count as merged. Reverting the revert brings them back.' },
      { type: 'choice', line: 'undo', tier: 3, q: 'You need to revert a merge commit. What extra information does <code>git revert</code> need?',
        choices: ['The author of the merge', 'The hash of the merge base', 'Nothing; it works like any other commit', 'Which parent is the mainline, given with -m 1'], answer: 3,
        explain: 'A merge has two parents, so Git must know which side to keep. -m 1 keeps the first parent, usually the branch that was merged into.' },

      // ---------------------------------------------------------------- remote
      { type: 'type', line: 'remote', tier: 1, q: 'Type the command that clones https://github.com/octo/app.git into a new folder.',
        accept: ['git clone https://github.com/octo/app.git', 'git clone https://github.com/octo/app', 'gh repo clone octo/app'],
        explain: 'git clone downloads the full history, sets up origin and checks out the default branch. gh repo clone octo/app does the same.' },
      { type: 'choice', line: 'remote', tier: 1, q: 'After you clone a repository, what is origin?',
        choices: ['The name Git gives the remote you cloned from', 'The first commit of the repository', 'The main branch on GitHub', 'A backup that Git keeps in .git'], answer: 0,
        explain: 'origin is just the conventional name for the source URL. git remote -v shows it.' },
      { type: 'type', line: 'remote', tier: 1, q: 'Type the command that lists your remotes together with their URLs.',
        accept: ['git remote -v', 'git remote --verbose'],
        explain: 'git remote -v prints each remote twice, once for fetching and once for pushing.' },
      { type: 'choice', line: 'remote', tier: 1, q: 'What does <code>git fetch</code> change?',
        choices: ['Your working tree files', 'Your remote-tracking branches, such as origin/main', 'Your current local branch', 'Nothing; it only prints what is new'], answer: 1,
        explain: 'fetch downloads new commits and moves origin/* to match the server. Your own branches and files stay untouched until you merge or rebase.' },
      { type: 'choice', line: 'remote', tier: 1, q: 'What does <code>git pull</code> do?',
        choices: ['Only downloads new commits', 'Uploads your commits', 'Fetches, then integrates the upstream branch into your current branch', 'Clones the repository again'], answer: 2,
        explain: 'git pull is git fetch followed by a merge, a rebase or a fast-forward, depending on your flags and settings.' },
      { type: 'type', line: 'remote', tier: 2, q: 'Type the command that pulls the upstream changes and replays your local commits on top of them instead of merging.',
        accept: ['git pull --rebase', 'git pull -r'],
        explain: 'git pull --rebase keeps history linear. Make it your default with git config --global pull.rebase true.' },
      { type: 'choice', line: 'remote', tier: 2, q: '<code>git pull</code> stops with "Need to specify how to reconcile divergent branches". What does it mean?',
        choices: ['Your SSH key is not set up', 'The remote branch was deleted', 'You have uncommitted changes', 'Both your branch and the remote have new commits, and Git wants you to choose merge, rebase or fast-forward only'], answer: 3,
        explain: 'Choose with --rebase, --no-rebase or --ff-only, or set pull.rebase or pull.ff once in your config.' },
      { type: 'type', line: 'remote', tier: 1, q: 'Type the command that pushes the branch feature to origin for the first time and sets it as the upstream.',
        accept: ['git push -u origin feature', 'git push --set-upstream origin feature', 'git push origin -u feature', 'git push origin feature -u', 'git push origin feature --set-upstream'],
        explain: '-u records origin/feature as the upstream, so later a plain git push or git pull knows where to go.' },
      { type: 'choice', line: 'remote', tier: 1, q: 'Your push is rejected with "(fetch first)". What should you do?',
        choices: ['Pull (with rebase or merge), resolve any conflicts, then push again', 'git push --force', 'Delete your local branch and clone again', 'Wait and retry, because it is a temporary server error'], answer: 0,
        explain: 'Someone pushed commits you do not have yet. Integrate them first; forcing would delete their work from the remote.' },
      { type: 'choice', line: 'remote', tier: 2, q: 'What is <code>origin/main</code>?',
        choices: ['A branch on GitHub that you edit directly', 'A local, read-only record of where main was on origin at your last fetch', 'A shortcut for git pull origin main', 'Another name for your local main'], answer: 1,
        explain: 'Remote-tracking branches move only when you fetch, pull or push. Checking one out directly, as in git checkout origin/main, puts you in detached HEAD.' },
      { type: 'choice', line: 'remote', tier: 2, q: '<code>git status</code> says your branch is up to date with origin/main, but a teammate pushed after your last fetch. Is your branch up to date with GitHub?',
        choices: ['Yes, git status always asks GitHub', 'No, and git status would show an error', 'Not necessarily; git status compares with origin/main as of your last fetch', 'Yes, because every push notifies all clones'], answer: 2,
        explain: 'git status works offline. Run git fetch first when you need the real state of the server.' },
      { type: 'type', line: 'remote', tier: 3, q: 'Type the command that force-pushes the current branch, but only if the remote branch is still where you last saw it.',
        accept: ['git push --force-with-lease', 'git push --force-with-lease --force-if-includes', 'git push --force-if-includes --force-with-lease'],
        explain: '--force-with-lease refuses if someone pushed since your last fetch, so you cannot overwrite their work by accident.' },
      { type: 'choice', line: 'remote', tier: 3, q: 'What can still let <code>git push --force-with-lease</code> overwrite a teammate\'s new commits?',
        choices: ['Using SSH instead of HTTPS', 'Pushing tags at the same time', 'Having signed commits', 'A fetch, for example by your editor in the background, that updated your remote-tracking branch after they pushed'], answer: 3,
        explain: 'The lease is checked against your remote-tracking branch. If a fetch moved it, the check passes even though you never saw their work. --force-if-includes closes that gap.' },
      { type: 'type', line: 'remote', tier: 2, q: 'Type the command that deletes the branch old-ui on origin.',
        accept: ['git push origin --delete old-ui', 'git push origin -d old-ui', 'git push --delete origin old-ui', 'git push -d origin old-ui', 'git push origin :old-ui'],
        explain: 'git push origin --delete removes the branch on the remote. Teammates can then clean up their copies with git fetch --prune.' },
      { type: 'choice', line: 'remote', tier: 2, q: 'You pushed your branch, but the tag v2.0 you created locally is not on GitHub. Why?',
        choices: ['git push does not send tags by default; push it with git push origin v2.0', 'Tags are only allowed on main', 'Tags must be created on GitHub', 'Lightweight tags can never be pushed'], answer: 0,
        explain: 'Push tags explicitly, one at a time or all with --tags. --follow-tags pushes annotated tags that point at the commits you are pushing.' },
      { type: 'choice', line: 'remote', tier: 2, q: 'Which command removes local remote-tracking branches whose branch was deleted on the server?',
        choices: ['git branch -d origin', 'git fetch --prune', 'git remote remove origin', 'git clean -fd'], answer: 1,
        explain: 'git fetch --prune deletes stale origin/* references. Set fetch.prune to true to do it on every fetch.' },
      { type: 'choice', line: 'remote', tier: 3, q: 'After fetching, which command lists the commits on origin/main that your local main does not have yet?',
        choices: ['git log origin/main..main', 'git diff main', 'git log main..origin/main', 'git status --remote'], answer: 2,
        explain: 'A..B lists the commits reachable from B but not from A, so main..origin/main shows what a pull would bring in.' },
      { type: 'choice', line: 'remote', tier: 3, q: 'Which setting makes a plain <code>git push</code> on a new branch create the upstream automatically?',
        choices: ['push.default matching', 'branch.autoSetupMerge false', 'remote.origin.mirror true', 'push.autoSetupRemote true'], answer: 3,
        explain: 'With push.autoSetupRemote set to true (Git 2.37 or newer), the first git push of a branch acts as if you had added -u.' },

      // ---------------------------------------------------------------- github
      { type: 'type', line: 'github', tier: 1, q: 'Type the command that logs the GitHub CLI into your GitHub account.',
        accept: ['gh auth login'],
        explain: 'gh auth login runs a browser or token login and can configure Git to use the same credentials.' },
      { type: 'choice', line: 'github', tier: 1, q: 'Git asks for a password when you push to GitHub over HTTPS. What do you enter?',
        choices: ['A personal access token', 'Your GitHub account password', 'Your SSH private key', 'Your 2FA code'], answer: 0,
        explain: 'GitHub no longer accepts account passwords for Git. Use a token (ideally fine-grained) with a credential manager, SSH keys, or gh auth login.' },
      { type: 'choice', line: 'github', tier: 1, q: 'You are setting up SSH for GitHub. Which key do you add to your GitHub account?',
        choices: ['The private key, id_ed25519', 'The public key, id_ed25519.pub', 'Both keys', 'Neither, because GitHub generates the keys for you'], answer: 1,
        explain: 'Only the public key is shared; the private key never leaves your machine. Test the setup with ssh -T git@github.com.' },
      { type: 'choice', line: 'github', tier: 2, q: 'In a typical fork setup on your computer, what do origin and upstream point to?',
        choices: ['origin is the original project and upstream is your fork', 'Both point to your fork', 'origin is your fork and upstream is the original project', 'origin is GitHub and upstream is your computer'], answer: 2,
        explain: 'You push to origin (your fork) and fetch updates from upstream (the original). gh repo fork --clone sets this up for you.' },
      { type: 'type', line: 'github', tier: 1, q: 'Type the gh command that opens a pull request from the current branch, filling the title and body from your commits.',
        accept: ['gh pr create --fill', 'gh pr create -f'],
        explain: 'gh pr create --fill skips the prompts by using your commit messages. Add --draft to open it as a draft.' },
      { type: 'type', line: 'github', tier: 2, q: 'Type the gh command that checks out pull request 42 locally.',
        accept: ['gh pr checkout 42', 'gh pr co 42'],
        explain: 'gh pr checkout fetches the branch of the PR, even from a fork, and switches to it so you can run and test it.' },
      { type: 'choice', line: 'github', tier: 2, q: 'On a branch that requires approving reviews, which review outcome blocks the merge until it is addressed?',
        choices: ['Comment', 'Approve', 'Resolve conversation', 'Request changes'], answer: 3,
        explain: 'Request changes signals blocking feedback. The PR cannot merge until that reviewer approves or the review is dismissed.' },
      { type: 'type', line: 'github', tier: 2, q: 'Type the gh command that approves pull request 42.',
        accept: ['gh pr review 42 --approve', 'gh pr review --approve 42', 'gh pr review 42 -a', 'gh pr review -a 42'],
        explain: 'gh pr review also takes --request-changes or --comment, with -b for the text of the review.' },
      { type: 'choice', line: 'github', tier: 2, q: 'Your team wants exactly one commit on main per pull request. Which merge method fits?',
        choices: ['Squash and merge', 'Create a merge commit', 'Rebase and merge', 'Fast-forward only'], answer: 0,
        explain: 'Squash and merge combines all the changes of the PR into one new commit on the base branch. gh pr merge --squash does the same.' },
      { type: 'type', line: 'github', tier: 1, q: 'In a pull request description, type the line that closes issue 12 automatically when the PR is merged. Use the keyword Fixes.',
        accept: ['Fixes #12'],
        explain: 'Linking keywords such as fixes, closes and resolves close the issue when the PR is merged into the default branch.' },
      { type: 'choice', line: 'github', tier: 1, q: 'In GitHub Flow, what must always be true of main?',
        choices: ['It contains no merge commits', 'It is always deployable', 'Only admins can read it', 'It is rebased every day'], answer: 1,
        explain: 'GitHub Flow keeps main deployable: work happens on short-lived branches and reaches main only through reviewed pull requests.' },
      { type: 'choice', line: 'github', tier: 1, q: 'Where do GitHub Actions workflow files live?',
        choices: ['.git/hooks/', 'actions/ at the root', '.github/workflows/', 'A single actions.yml at the root'], answer: 2,
        explain: 'Every YAML file in .github/workflows/ is a workflow, and GitHub reads it from the repository for each triggering event.' },
      { type: 'choice', line: 'github', tier: 2, q: 'A workflow needs an API key. What is the right approach?',
        choices: ['Write it in the YAML file', 'Commit it in a .env file', 'Put it in the README so the team can find it', 'Store it as an Actions secret and read it with ${{ secrets.API_KEY }}'], answer: 3,
        explain: 'Secrets are encrypted, masked in logs and kept out of your history. Anything committed to the repository can be read by everyone with access.' },
      { type: 'choice', line: 'github', tier: 3, q: 'Which trigger lets you start a workflow by hand from the Actions tab or with <code>gh workflow run</code>?',
        choices: ['on: workflow_dispatch', 'on: push', 'on: schedule', 'on: pull_request'], answer: 0,
        explain: 'workflow_dispatch adds a "Run workflow" button and can take inputs. gh workflow run starts it from the terminal.' },
      { type: 'choice', line: 'github', tier: 2, q: 'What does a branch rule with "Require status checks to pass" do?',
        choices: ['Runs your tests on every developer\'s laptop', 'Blocks merging a pull request until the selected checks succeed', 'Deletes branches whose checks fail', 'Re-runs failed checks automatically'], answer: 1,
        explain: 'Together with required reviews, it ensures nothing reaches main without green CI and an approval.' },
      { type: 'choice', line: 'github', tier: 3, q: 'Your CODEOWNERS file has <code>/docs/ @docs-team</code> on line 2 and <code>* @core-team</code> on line 10. Who is asked to review a change to docs/intro.md?',
        choices: ['@docs-team, because its rule is more specific', 'Both teams equally', '@core-team, because the last matching pattern wins', 'Nobody, because conflicting rules cancel out'], answer: 2,
        explain: 'In CODEOWNERS the last matching line takes precedence, so put broad rules like * at the top and specific ones below them.' },
      { type: 'choice', line: 'github', tier: 3, q: 'You pushed a commit containing a cloud API key to a public repository. What should you do first?',
        choices: ['Revert the commit', 'Make the repository private', 'Force push to remove the commit', 'Revoke or rotate the key'], answer: 3,
        explain: 'Assume the key is already compromised: bots scan public pushes within minutes. Rotate it first, then clean up history. Secret scanning with push protection can stop this next time.' },
      { type: 'choice', line: 'github', tier: 2, q: 'What do Dependabot security updates do?',
        choices: ['Open pull requests that upgrade vulnerable dependencies to a patched version', 'Scan your own code for bugs', 'Block every push that changes dependencies', 'Remove unused packages'], answer: 0,
        explain: 'Dependabot alerts tell you about a vulnerable dependency; security updates open the PR that fixes it. Version updates, configured in .github/dependabot.yml, keep everything else current.' },
      { type: 'choice', line: 'github', tier: 3, q: 'Your PR was squash-merged on GitHub, and now <code>git branch -d feature</code> refuses to delete your local branch. Why?',
        choices: ['Squash merges lock the branch for 24 hours', 'The squash commit on main is a new commit, so Git does not see the commits of feature as merged', 'You must delete it on GitHub first', 'The branch is still checked out on GitHub'], answer: 1,
        explain: 'Squashing copies the changes, not the commits. Once you have confirmed the PR is merged, delete the branch with git branch -D.' },

      // ------------------------------------------------------------------- pro
      { type: 'choice', line: 'pro', tier: 1, q: 'Which command finds the commit that introduced a bug by binary search through history?',
        choices: ['git blame', 'git log --grep', 'git bisect', 'git reflog'], answer: 2,
        explain: 'git bisect checks out commits halfway between a known good and a known bad one until it pinpoints the first bad commit.' },
      { type: 'type', line: 'pro', tier: 2, q: 'Type the command that starts a bisect session.',
        accept: ['git bisect start'],
        explain: 'After git bisect start, mark the current commit with git bisect bad and a known good one with git bisect good, then test each commit Git checks out.' },
      { type: 'choice', line: 'pro', tier: 3, q: 'Roughly how many test steps does <code>git bisect</code> need to search 1,000 commits?',
        choices: ['1,000', 'About 500', 'About 100', 'About 10'], answer: 3,
        explain: 'Each step halves the range, so it takes about log2(1000), roughly 10 steps. git bisect run can do them all automatically.' },
      { type: 'type', line: 'pro', tier: 1, q: 'Type the command that shows who last changed each line of app.js.',
        accept: ['git blame app.js', 'git blame -- app.js'],
        explain: 'git blame lists the commit, author and date of every line. git show on that commit tells you why it changed.' },
      { type: 'choice', line: 'pro', tier: 3, q: 'A huge reformatting commit makes <code>git blame</code> point at it on almost every line. What helps?',
        choices: ['git blame -L 1,10', 'Rebasing the reformat commit away', 'Listing that commit in .git-blame-ignore-revs, or passing --ignore-rev', 'Only using blame on GitHub'], answer: 2,
        explain: 'Ignored revisions are skipped, so blame shows the commit before the reformat. Point blame.ignoreRevsFile at the file locally; GitHub reads it automatically.' },
      { type: 'choice', line: 'pro', tier: 2, q: 'You are mid-feature and need to run a colleague\'s branch without stashing or committing your work. What fits best?',
        choices: ['git worktree add ../review their-branch', 'git checkout --force their-branch', 'git reset --hard, then switch', 'git clean -fd, then switch'], answer: 0,
        explain: 'A worktree gives you a second folder with the other branch checked out, sharing the same repository. Remove it afterwards with git worktree remove.' },
      { type: 'choice', line: 'pro', tier: 3, q: 'What does a parent repository record about a submodule?',
        choices: ['The latest commit of the submodule\'s default branch, updated automatically', 'A specific commit of the submodule, plus its URL in .gitmodules', 'A full copy of the submodule\'s files in its own history', 'Only the URL of the submodule'], answer: 1,
        explain: 'The parent pins an exact commit. To update it, check out a newer commit inside the submodule and commit the changed pointer in the parent.' },
      { type: 'type', line: 'pro', tier: 3, q: 'You cloned a repository that uses submodules, but their folders are empty. Type the command that initializes and checks out all submodules, including nested ones.',
        accept: ['git submodule update --init --recursive', 'git submodule update --recursive --init'],
        explain: 'Next time, clone with --recurse-submodules to do it in one step.' },
      { type: 'choice', line: 'pro', tier: 1, q: 'Why use Git LFS?',
        choices: ['To speed up git status in large text repositories', 'To encrypt sensitive files', 'To store large binary files outside normal history, leaving small pointer files in Git', 'To compress source code'], answer: 2,
        explain: 'Run git lfs install once, then git lfs track "*.psd" and commit the .gitattributes file. Track the pattern before adding the big files.' },
      { type: 'choice', line: 'pro', tier: 2, q: 'Why are the hooks in your <code>.git/hooks</code> folder not shared with your teammates?',
        choices: ['GitHub strips them on push', 'They only run on CI servers', 'They are encrypted', 'The .git folder is not part of the committed history, so hooks are never pushed or cloned'], answer: 3,
        explain: 'Keep shared hooks in a tracked folder and run git config core.hooksPath .githooks, or use a tool such as pre-commit or Husky. Enforce the important rules in CI too.' },
      { type: 'choice', line: 'pro', tier: 3, q: 'Which hook can reject a commit because its message does not follow your team\'s convention?',
        choices: ['commit-msg', 'pre-push', 'post-merge', 'post-checkout'], answer: 0,
        explain: 'commit-msg receives the path of the message file and aborts the commit if it exits with a non-zero code.' },
      { type: 'choice', line: 'pro', tier: 1, q: 'A commit shows a Verified badge on GitHub. What does that mean?',
        choices: ['Its tests passed', 'A reviewer approved it', 'It was signed with a key that GitHub links to the committer\'s account', 'It was pushed over SSH'], answer: 2,
        explain: 'A signature (GPG, SSH or S/MIME) proves who made the commit, while the author field alone can say anything. Sign with git commit -S or set commit.gpgsign to true.' },
      { type: 'choice', line: 'pro', tier: 3, q: 'Which <code>.gitattributes</code> line makes Git store text files with LF line endings in the repository, for everyone on the team?',
        choices: ['*.txt binary', '* text=auto', '* -text', '*.sh eol=crlf'], answer: 1,
        explain: 'text=auto lets Git detect text files and normalize them to LF in the repository, whatever each person\'s core.autocrlf says. Run git add --renormalize . after adding it.' },
      { type: 'type', line: 'pro', tier: 1, q: 'Type the command that creates a global alias so that git st runs git status.',
        accept: ['git config --global alias.st status', 'git config set --global alias.st status'],
        explain: 'Aliases live in the [alias] section of ~/.gitconfig. Start a value with ! to run a shell command instead.' },
      { type: 'choice', line: 'pro', tier: 3, q: 'You set <code>alias.status</code> to "status -s". What happens when you run <code>git status</code>?',
        choices: ['It runs status -s', 'Git ignores the alias and runs the normal git status', 'Git exits with an error', 'It runs both versions'], answer: 1,
        explain: 'Git never lets an alias hide a built-in command. Pick a new name, such as alias.s, instead.' }
    ],

    commands: [
      // ----------------------------------------------------------------- Setup
      { cmd: 'git config', group: 'Setup', desc: 'Read and write settings at the system, global or local level.', example: 'git config --global user.name "Ada Lovelace"',
        flags: [['--global', 'your user account (~/.gitconfig)'], ['--local', 'this repository only (.git/config), the default inside a repo'], ['--system', 'every user on this machine'], ['--list --show-origin', 'show every setting and the file it comes from'], ['--unset <key>', 'remove a setting']] },
      { cmd: 'git init', group: 'Setup', desc: 'Create a new, empty repository in the current folder.', example: 'git init -b main',
        flags: [['-b <name>', 'name of the first branch'], ['--bare', 'create a repository without a working tree, for servers']] },
      { cmd: 'git clone', group: 'Setup', desc: 'Copy a remote repository with its full history and check out the default branch.', example: 'git clone https://github.com/octo/app.git',
        flags: [['<url> <folder>', 'clone into a folder with another name'], ['--depth 1', 'shallow clone with only the latest commit'], ['--branch <name>', 'check out this branch instead of the default'], ['--recurse-submodules', 'also clone submodules'], ['--filter=blob:none', 'partial clone: download file contents on demand']] },
      { cmd: 'git help', group: 'Setup', desc: 'Open the manual page of any command.', example: 'git help rebase',
        flags: [['-a', 'list all available commands'], ['-g', 'list concept guides such as gitworkflows']] },
      { cmd: 'ssh-keygen', group: 'Setup', desc: 'Generate an SSH key pair for authenticating with GitHub (part of OpenSSH, not Git).', example: 'ssh-keygen -t ed25519 -C "ada@example.com"',
        flags: [['-t ed25519', 'the modern, recommended key type'], ['-C <comment>', 'a label stored in the key, usually your email']] },

      // ------------------------------------------------------------- Snapshots
      { cmd: 'git status', group: 'Snapshots', desc: 'Show the current branch and which files are staged, modified or untracked.', example: 'git status -sb',
        flags: [['-s', 'short, two-column format'], ['-b', 'include the branch line in short format'], ['--ignored', 'also list ignored files']] },
      { cmd: 'git add', group: 'Snapshots', desc: 'Stage changes so they go into the next commit.', example: 'git add -p src/app.js',
        flags: [['<path>', 'stage a file or folder'], ['.', 'everything in the current folder and below'], ['-A', 'every change in the whole working tree'], ['-p', 'choose hunks interactively'], ['-u', 'only files Git already tracks']] },
      { cmd: 'git commit', group: 'Snapshots', desc: 'Record the staged snapshot as a new commit.', example: 'git commit -m "Add password reset"',
        flags: [['-m <msg>', 'give the message on the command line'], ['-a', 'stage modified tracked files first'], ['--amend', 'replace the last commit'], ['--no-edit', 'keep the existing message'], ['-S', 'sign the commit'], ['--fixup=<commit>', 'make a fixup commit for --autosquash']] },
      { cmd: 'git rm', group: 'Snapshots', desc: 'Delete files and stage the deletion.', example: 'git rm --cached .env',
        flags: [['--cached', 'stop tracking but keep the file on disk'], ['-r', 'remove a folder recursively'], ['-f', 'force removal of a modified file']] },
      { cmd: 'git mv', group: 'Snapshots', desc: 'Rename or move a file and stage the change.', example: 'git mv draft.md post.md',
        flags: [['-f', 'overwrite the destination if it exists']] },

      // --------------------------------------------------------------- Inspect
      { cmd: 'git log', group: 'Inspect', desc: 'List commits, newest first, with many ways to filter and format them.', example: 'git log --oneline --graph --all',
        flags: [['--oneline', 'one line per commit'], ['--graph', 'draw the branch lines'], ['--all', 'include every branch'], ['-p', 'show the patch of each commit'], ['-n <number>', 'limit the number of commits'], ['--author=<name>', 'filter by author'], ['--grep=<text>', 'filter by message'], ['-S <text>', 'commits that add or remove that text'], ['--follow <file>', 'follow a file across renames']] },
      { cmd: 'git diff', group: 'Inspect', desc: 'Show line-by-line differences between the working tree, the staging area and commits.', example: 'git diff --staged',
        flags: [['--staged', 'staged changes vs the last commit (same as --cached)'], ['HEAD', 'all uncommitted changes'], ['<a> <b>', 'compare two commits or branches'], ['<a>...<b>', 'changes on b since it split from a'], ['--stat', 'summary per file'], ['--word-diff', 'show changed words instead of lines']] },
      { cmd: 'git show', group: 'Inspect', desc: 'Show a commit (or tag) with its message and diff.', example: 'git show HEAD~1',
        flags: [['--stat', 'list changed files only'], ['<commit>:<path>', 'print a file as it was in that commit']] },
      { cmd: 'git blame', group: 'Inspect', desc: 'Show which commit and author last changed each line of a file.', example: 'git blame -L 40,60 src/app.js',
        flags: [['-L <start>,<end>', 'only these lines'], ['-w', 'ignore whitespace changes'], ['-C', 'detect lines moved or copied from other files'], ['--ignore-rev <commit>', 'skip a commit such as a mass reformat']] },
      { cmd: 'git shortlog', group: 'Inspect', desc: 'Summarize commits grouped by author.', example: 'git shortlog -sn',
        flags: [['-s', 'show counts only'], ['-n', 'sort by number of commits'], ['-e', 'show email addresses']] },
      { cmd: 'git describe', group: 'Inspect', desc: 'Name a commit relative to the nearest tag, such as v1.2-3-gabc1234.', example: 'git describe --tags',
        flags: [['--tags', 'consider lightweight tags too'], ['--abbrev=0', 'print only the tag name']] },
      { cmd: 'git grep', group: 'Inspect', desc: 'Search tracked files for text, fast.', example: 'git grep -n "TODO"',
        flags: [['-n', 'show line numbers'], ['-i', 'ignore case'], ['<pattern> <commit>', 'search an older version']] },
      { cmd: 'git rev-parse', group: 'Inspect', desc: 'Turn a name such as HEAD~2 into a commit hash, and answer questions about the repository.', example: 'git rev-parse --short HEAD',
        flags: [['--short', 'abbreviated hash'], ['--show-toplevel', 'path of the repository root'], ['--abbrev-ref HEAD', 'name of the current branch']] },
      { cmd: 'git check-ignore', group: 'Inspect', desc: 'Explain why a path is ignored.', example: 'git check-ignore -v debug.log',
        flags: [['-v', 'show the file and line of the matching rule']] },
      { cmd: 'git ls-files', group: 'Inspect', desc: 'List the files Git is tracking.', example: 'git ls-files',
        flags: [['-o', 'list untracked files instead'], ['--exclude-standard', 'respect .gitignore when listing untracked files']] },

      // ------------------------------------------------------------- Branching
      { cmd: 'git branch', group: 'Branching', desc: 'List, create, rename and delete branches.', example: 'git branch -vv',
        flags: [['<name>', 'create a branch at HEAD without switching'], ['-d <name>', 'delete a merged branch'], ['-D <name>', 'force delete'], ['-m <new-name>', 'rename the current branch'], ['-a', 'list local and remote-tracking branches'], ['-vv', 'show upstreams and ahead/behind counts'], ['-f <name> <commit>', 'move a branch to another commit'], ['--merged', 'branches already merged into HEAD']] },
      { cmd: 'git switch', group: 'Branching', desc: 'Move HEAD to another branch and update your files.', example: 'git switch -c feature/login',
        flags: [['-c <name>', 'create the branch and switch to it'], ['-', 'go back to the previous branch'], ['--detach <commit>', 'visit a commit without a branch'], ['-C <name>', 'create or reset the branch, then switch']] },
      { cmd: 'git checkout', group: 'Branching', desc: 'The older all-in-one command to switch branches or restore files.', example: 'git checkout -b feature/login',
        flags: [['-b <name>', 'create the branch and switch to it'], ['<commit>', 'detached HEAD at that commit'], ['-- <file>', 'restore a file from the staging area']] },
      { cmd: 'git tag', group: 'Branching', desc: 'Create, list and delete tags that mark fixed points such as releases.', example: 'git tag -a v1.2.0 -m "Release 1.2.0"',
        flags: [['-a <name> -m <msg>', 'annotated tag'], ['-s <name>', 'signed annotated tag'], ['-d <name>', 'delete a local tag'], ['-l "v1.*"', 'list tags matching a pattern']] },

      // ---------------------------------------------------- Merging & rebasing
      { cmd: 'git merge', group: 'Merging & rebasing', desc: 'Join another branch into the current one.', example: 'git merge --no-ff feature',
        flags: [['--no-ff', 'always create a merge commit'], ['--ff-only', 'only allow a fast-forward'], ['--squash', 'stage all changes as one, without committing'], ['--abort', 'cancel a merge in progress'], ['--continue', 'finish after resolving conflicts']] },
      { cmd: 'git rebase', group: 'Merging & rebasing', desc: 'Replay the commits of the current branch on top of another base.', example: 'git rebase -i HEAD~3',
        flags: [['-i', 'interactive: edit the to-do list first'], ['--continue', 'carry on after resolving a conflict'], ['--abort', 'return to where you started'], ['--skip', 'drop the current commit'], ['--onto <newbase>', 'transplant onto another base'], ['--autosquash', 'move fixup! commits into place']] },
      { cmd: 'git cherry-pick', group: 'Merging & rebasing', desc: 'Apply the change from existing commits onto the current branch as new commits.', example: 'git cherry-pick -x a1b2c3d',
        flags: [['-x', 'record the source commit in the message'], ['-n', 'apply the change without committing'], ['--continue', 'carry on after resolving a conflict'], ['--abort', 'cancel and go back']] },
      { cmd: 'git merge-base', group: 'Merging & rebasing', desc: 'Print the best common ancestor of two commits.', example: 'git merge-base main feature',
        flags: [['--is-ancestor <a> <b>', 'exit with 0 if a is an ancestor of b']] },
      { cmd: 'git mergetool', group: 'Merging & rebasing', desc: 'Open a visual tool to resolve merge conflicts.', example: 'git mergetool',
        flags: [['--tool=<name>', 'choose the tool to use']] },

      // ------------------------------------------------------------------ Undo
      { cmd: 'git restore', group: 'Undo', desc: 'Restore files in the working tree or the staging area from another version.', example: 'git restore --staged app.js',
        flags: [['--staged', 'unstage: restore the staging area'], ['--worktree', 'restore the working tree (the default)'], ['--source=<commit>', 'restore from a specific commit'], ['--ours / --theirs', 'pick a side for a conflicted file']] },
      { cmd: 'git reset', group: 'Undo', desc: 'Move the current branch to another commit, optionally resetting the staging area and files.', example: 'git reset --soft HEAD~1',
        flags: [['--soft', 'move the branch, keep changes staged'], ['--mixed', 'move the branch, keep changes unstaged (default)'], ['--hard', 'move the branch and discard all changes'], ['<file>', 'unstage a file (like git restore --staged)']] },
      { cmd: 'git revert', group: 'Undo', desc: 'Create a new commit that undoes an earlier commit.', example: 'git revert --no-edit HEAD',
        flags: [['--no-edit', 'use the default message'], ['-m 1', 'revert a merge, keeping parent 1'], ['--no-commit', 'apply the inverse without committing'], ['--abort', 'cancel a revert in progress']] },
      { cmd: 'git commit --amend', group: 'Undo', desc: 'Replace the last commit with a new one that includes staged changes or a new message.', example: 'git commit --amend --no-edit',
        flags: [['--no-edit', 'keep the message'], ['-m <msg>', 'set a new message'], ['--reset-author', 'update the author to your current identity']] },
      { cmd: 'git stash', group: 'Undo', desc: 'Shelve uncommitted changes and clean the working tree.', example: 'git stash push -u -m "half-done search"',
        flags: [['push -m <msg>', 'stash with a label'], ['-u', 'include untracked files'], ['list', 'show the entries'], ['pop', 'apply the newest entry and remove it'], ['apply', 'apply and keep the entry'], ['drop', 'delete an entry'], ['branch <name>', 'create a branch from a stash']] },
      { cmd: 'git reflog', group: 'Undo', desc: 'Show where HEAD and your branches have been, to recover lost commits.', example: 'git reflog',
        flags: [['show <branch>', 'history of one branch'], ['--date=relative', 'show times such as "2 hours ago"']] },
      { cmd: 'git clean', group: 'Undo', desc: 'Delete untracked files from the working tree.', example: 'git clean -n',
        flags: [['-n', 'dry run: only list what would go'], ['-f', 'actually delete'], ['-d', 'include untracked directories'], ['-x', 'also delete ignored files'], ['-X', 'delete only ignored files'], ['-i', 'choose interactively']] },

      // --------------------------------------------------------------- Remotes
      { cmd: 'git remote', group: 'Remotes', desc: 'Manage the named URLs of other copies of the repository.', example: 'git remote add upstream https://github.com/octo/app.git',
        flags: [['-v', 'list remotes with their URLs'], ['add <name> <url>', 'add a remote'], ['set-url <name> <url>', 'change the URL of a remote'], ['rename <old> <new>', 'rename a remote'], ['remove <name>', 'remove a remote']] },
      { cmd: 'git fetch', group: 'Remotes', desc: 'Download new commits and update remote-tracking branches, without touching your branches or files.', example: 'git fetch --prune',
        flags: [['--prune', 'drop remote-tracking branches deleted on the server'], ['--all', 'fetch from every remote'], ['--tags', 'fetch all tags']] },
      { cmd: 'git pull', group: 'Remotes', desc: 'Fetch, then integrate the upstream branch into the current branch.', example: 'git pull --rebase',
        flags: [['--rebase', 'replay local commits on top'], ['--no-rebase', 'merge'], ['--ff-only', 'only fast-forward'], ['--autostash', 'stash and re-apply local changes around the pull']] },
      { cmd: 'git push', group: 'Remotes', desc: 'Upload local commits to a remote branch.', example: 'git push -u origin feature',
        flags: [['-u <remote> <branch>', 'push and set the upstream'], ['--force-with-lease', 'force only if the remote is where you last saw it'], ['--force-if-includes', 'extra safety check for --force-with-lease'], ['--delete <branch>', 'delete a remote branch'], ['--tags', 'push all tags'], ['--follow-tags', 'push annotated tags that point at pushed commits']] },
      { cmd: 'git branch --set-upstream-to', group: 'Remotes', desc: 'Set or change the upstream of the current branch.', example: 'git branch --set-upstream-to=origin/main',
        flags: [['-u <remote>/<branch>', 'short form'], ['--unset-upstream', 'remove the upstream']] },
      { cmd: 'git ls-remote', group: 'Remotes', desc: 'List the branches and tags on a remote without fetching.', example: 'git ls-remote --heads origin',
        flags: [['--heads', 'only branches'], ['--tags', 'only tags']] },

      // ------------------------------------------------------------ GitHub CLI
      { cmd: 'gh auth login', group: 'GitHub CLI', desc: 'Log in to GitHub and, optionally, set up Git to use the same credentials.', example: 'gh auth login --web',
        flags: [['--web', 'log in through the browser'], ['--with-token', 'read a token from standard input'], ['--git-protocol ssh', 'use SSH for Git operations']] },
      { cmd: 'gh auth status', group: 'GitHub CLI', desc: 'Show which accounts you are logged in to and the scopes of their tokens.', example: 'gh auth status',
        flags: [] },
      { cmd: 'gh repo create', group: 'GitHub CLI', desc: 'Create a new repository on GitHub.', example: 'gh repo create my-app --private --clone',
        flags: [['--public / --private', 'set the visibility'], ['--clone', 'clone it locally afterwards'], ['--source=. --push', 'create it from the current folder and push']] },
      { cmd: 'gh repo clone', group: 'GitHub CLI', desc: 'Clone a GitHub repository by owner and name.', example: 'gh repo clone octo/app',
        flags: [['-- <git flags>', 'pass extra flags to git clone, such as -- --depth 1']] },
      { cmd: 'gh repo fork', group: 'GitHub CLI', desc: 'Fork a repository to your account.', example: 'gh repo fork octo/app --clone',
        flags: [['--clone', 'clone your fork and add an upstream remote'], ['--remote', 'add a remote for the fork to the current clone']] },
      { cmd: 'gh repo view', group: 'GitHub CLI', desc: 'Show the description and README of a repository.', example: 'gh repo view --web',
        flags: [['--web', 'open it in the browser']] },
      { cmd: 'gh repo sync', group: 'GitHub CLI', desc: 'Update a fork from its parent repository, or your local copy from its remote.', example: 'gh repo sync ada/app',
        flags: [['--branch <name>', 'sync a specific branch']] },
      { cmd: 'gh issue create', group: 'GitHub CLI', desc: 'Open a new issue.', example: 'gh issue create --title "Login times out" --label bug',
        flags: [['--title <text>', 'issue title'], ['--body <text>', 'issue text'], ['--label <name>', 'add a label'], ['--assignee @me', 'assign it to yourself']] },
      { cmd: 'gh issue list', group: 'GitHub CLI', desc: 'List the issues of a repository.', example: 'gh issue list --assignee @me',
        flags: [['--state closed', 'show closed issues'], ['--label <name>', 'filter by label'], ['--assignee @me', 'issues assigned to you']] },
      { cmd: 'gh issue view', group: 'GitHub CLI', desc: 'Show an issue in the terminal.', example: 'gh issue view 12 --comments',
        flags: [['--web', 'open it in the browser'], ['--comments', 'include the comments']] },
      { cmd: 'gh issue close', group: 'GitHub CLI', desc: 'Close an issue.', example: 'gh issue close 12 --comment "Fixed in #40"',
        flags: [['--comment <text>', 'leave a closing comment'], ['--reason "not planned"', 'close as not planned instead of completed']] },
      { cmd: 'gh pr create', group: 'GitHub CLI', desc: 'Open a pull request from the current branch.', example: 'gh pr create --fill --draft',
        flags: [['--fill', 'title and body from your commits'], ['--draft', 'open it as a draft'], ['--base <branch>', 'the branch to merge into'], ['--reviewer <user>', 'request a review'], ['--web', 'finish in the browser']] },
      { cmd: 'gh pr list', group: 'GitHub CLI', desc: 'List the pull requests of a repository.', example: 'gh pr list --author @me',
        flags: [['--state merged', 'show merged pull requests'], ['--author @me', 'only yours'], ['--label <name>', 'filter by label']] },
      { cmd: 'gh pr view', group: 'GitHub CLI', desc: 'Show a pull request with its description, status and reviews.', example: 'gh pr view 42 --comments',
        flags: [['--web', 'open it in the browser'], ['--comments', 'include the comments']] },
      { cmd: 'gh pr checkout', group: 'GitHub CLI', desc: 'Check out the branch of a pull request locally, even from a fork.', example: 'gh pr checkout 42',
        flags: [['--branch <name>', 'name of the local branch to use'], ['--force', 'reset the local branch to the PR head']] },
      { cmd: 'gh pr checks', group: 'GitHub CLI', desc: 'Show the status checks of a pull request.', example: 'gh pr checks 42 --watch',
        flags: [['--watch', 'wait until the checks finish'], ['--required', 'only required checks']] },
      { cmd: 'gh pr review', group: 'GitHub CLI', desc: 'Submit a review on a pull request.', example: 'gh pr review 42 --approve',
        flags: [['--approve', 'approve'], ['--request-changes', 'request changes'], ['--comment', 'comment without a verdict'], ['-b <text>', 'text of the review']] },
      { cmd: 'gh pr merge', group: 'GitHub CLI', desc: 'Merge a pull request with the method you choose.', example: 'gh pr merge 42 --squash --delete-branch',
        flags: [['--merge', 'create a merge commit'], ['--squash', 'squash and merge'], ['--rebase', 'rebase and merge'], ['--delete-branch', 'delete the branch afterwards'], ['--auto', 'merge automatically once requirements pass']] },
      { cmd: 'gh pr status', group: 'GitHub CLI', desc: 'Show the pull requests that concern you: yours, review requests and the one for the current branch.', example: 'gh pr status',
        flags: [] },
      { cmd: 'gh pr diff', group: 'GitHub CLI', desc: 'Show the diff of a pull request.', example: 'gh pr diff 42',
        flags: [['--name-only', 'only list the changed files']] },
      { cmd: 'gh release create', group: 'GitHub CLI', desc: 'Create a release from a tag, with notes and optional assets.', example: 'gh release create v1.4.0 --generate-notes ./dist/app.zip',
        flags: [['--generate-notes', 'write notes from merged pull requests'], ['--draft', 'save as a draft'], ['--prerelease', 'mark as a pre-release'], ['--target <branch>', 'where to create the tag if it does not exist'], ['<files>', 'upload these files as assets']] },
      { cmd: 'gh run list', group: 'GitHub CLI', desc: 'List recent GitHub Actions workflow runs.', example: 'gh run list --branch main',
        flags: [['--workflow <file>', 'filter by workflow'], ['--branch <name>', 'filter by branch']] },
      { cmd: 'gh run watch', group: 'GitHub CLI', desc: 'Follow a workflow run live until it finishes; with no ID it asks which run to watch.', example: 'gh run watch --exit-status',
        flags: [['<run-id>', 'watch a specific run'], ['--exit-status', 'exit with a non-zero code if the run fails']] },
      { cmd: 'gh run view', group: 'GitHub CLI', desc: 'Show the jobs, steps and logs of a workflow run.', example: 'gh run view --log-failed',
        flags: [['--log-failed', 'print the logs of failed steps'], ['--web', 'open it in the browser']] },
      { cmd: 'gh workflow run', group: 'GitHub CLI', desc: 'Start a workflow that has a workflow_dispatch trigger.', example: 'gh workflow run deploy.yml --ref main',
        flags: [['--ref <branch>', 'branch or tag to run on'], ['-f <key>=<value>', 'pass an input to the workflow']] },
      { cmd: 'gh browse', group: 'GitHub CLI', desc: 'Open the current repository, an issue, a PR or a file in your browser.', example: 'gh browse 42',
        flags: [['<number>', 'open that issue or pull request'], ['<path>', 'open a file'], ['--settings', 'open the repository settings']] },
      { cmd: 'gh api', group: 'GitHub CLI', desc: 'Call the GitHub REST or GraphQL API with your login already applied.', example: 'gh api repos/octo/app/releases --jq ".[0].tag_name"',
        flags: [['--method POST', 'choose the HTTP method'], ['-f <key>=<value>', 'add a string field'], ['--paginate', 'fetch every page'], ['--jq <expr>', 'filter the JSON output']] },

      // -------------------------------------------------------------- Advanced
      { cmd: 'git bisect', group: 'Advanced', desc: 'Binary-search history for the commit that introduced a bug.', example: 'git bisect run npm test',
        flags: [['start', 'begin a session'], ['bad [<commit>]', 'mark a commit as broken'], ['good <commit>', 'mark a commit as working'], ['skip', 'skip a commit that cannot be tested'], ['run <command>', 'test automatically with a script'], ['reset', 'finish and go back']] },
      { cmd: 'git worktree', group: 'Advanced', desc: 'Check out several branches at once, each in its own folder.', example: 'git worktree add ../hotfix hotfix',
        flags: [['add <path> <branch>', 'new folder with that branch'], ['add -b <new-branch> <path>', 'new folder with a new branch'], ['list', 'show all worktrees'], ['remove <path>', 'delete a worktree'], ['prune', 'clean up entries for deleted folders']] },
      { cmd: 'git submodule', group: 'Advanced', desc: 'Embed another repository in a folder, pinned to a specific commit.', example: 'git submodule update --init --recursive',
        flags: [['add <url> <path>', 'add a submodule'], ['update --init --recursive', 'fetch and check out all submodules'], ['update --remote', 'move to the latest commit of the tracked branch'], ['status', 'show the pinned commits']] },
      { cmd: 'git lfs', group: 'Advanced', desc: 'Store large files outside normal history with Git LFS (a separate extension).', example: 'git lfs track "*.psd"',
        flags: [['install', 'set up LFS once per user account'], ['track "<pattern>"', 'store matching files in LFS'], ['ls-files', 'list files stored in LFS'], ['migrate import', 'move existing files into LFS, rewriting history']] },
      { cmd: 'git config alias.<name>', group: 'Advanced', desc: 'Define your own short name for a Git command.', example: 'git config --global alias.lg "log --oneline --graph --all"',
        flags: [['!<shell command>', 'run a shell command instead of a Git subcommand']] },
      { cmd: 'git config core.hooksPath', group: 'Advanced', desc: 'Run hooks from a tracked folder so the whole team shares them.', example: 'git config core.hooksPath .githooks',
        flags: [] },
      { cmd: 'git commit -S', group: 'Advanced', desc: 'Create a signed commit with a GPG, SSH or S/MIME key.', example: 'git commit -S -m "Add login"',
        flags: [['commit.gpgsign true', 'config: sign every commit'], ['gpg.format ssh', 'config: sign with an SSH key'], ['user.signingkey <key>', 'config: which key to use'], ['git log --show-signature', 'check signatures']] },
      { cmd: 'git sparse-checkout', group: 'Advanced', desc: 'Check out only some folders of a very large repository.', example: 'git sparse-checkout set docs src/app',
        flags: [['set <folders>', 'check out only these folders'], ['add <folder>', 'add another folder'], ['disable', 'check out everything again']] },
      { cmd: 'git rerere', group: 'Advanced', desc: 'Reuse recorded resolutions: remember how you resolved a conflict and repeat it automatically next time.', example: 'git config --global rerere.enabled true',
        flags: [['rerere.enabled true', 'config: turn the feature on']] },
      { cmd: 'git archive', group: 'Advanced', desc: 'Export a commit as a zip or tar file, without the .git folder.', example: 'git archive --format=zip -o app.zip v1.0',
        flags: [['--format=zip', 'zip instead of tar'], ['-o <file>', 'output file'], ['--prefix=<folder>/', 'put the files inside a folder']] },
      { cmd: 'git gc', group: 'Advanced', desc: 'Compress the repository and clean up unreachable objects. Git also runs it automatically.', example: 'git gc',
        flags: [['--aggressive', 'optimize harder, much more slowly']] },
      { cmd: 'git filter-repo', group: 'Advanced', desc: 'Rewrite the whole history, for example to remove a file from every commit. A separate tool, recommended over git filter-branch.', example: 'git filter-repo --path secrets.env --invert-paths',
        flags: [['--path <path>', 'select a path'], ['--invert-paths', 'remove the selected paths instead of keeping only them']] }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
