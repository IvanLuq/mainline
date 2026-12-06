/* Mainline: the theory before each station (DOM-free, loaded by the game and the tests).
   ML.CHAPTERS: one per line, shown the first time you board the line's first station: what this part of Git is for
   (idea), the metro picture of it (analogy), three things you will be able to do (youWill) and a 3D picture (art, a key
   of ML.ART in coach.js).
   ML.LESSONS: one per station, shown the first time you board it and again from its Theory button: the idea (at most
   90 words), an analogy, the station's commands with what each does, what to watch on the play screen, and a
   two-question warm-up ({ q, choices: three, answer: index, explain }).
   Text fields may hold only <p>, <b> and <code>; the UI escapes everything else. tests/lessons.test.js checks it all. */
(function (G) {
'use strict';
const ML = G.ML;
const parts = [
/* Snapshots, Branches */
({
  chapters: {
    basics: {
      idea: `<p>Git saves your project as a series of snapshots called <b>commits</b>: each one is a copy of every file Git follows, at one moment. You pick what goes into each snapshot, so later you can see what changed, who changed it and why. This line teaches the everyday loop: edit, stage, commit, look back.</p>`,
      analogy: `Each commit is a station, and the line of stations is your project’s history: you can travel back to any stop and find the files exactly as they were then.`,
      youWill: [
        `You can start a repository and tell Git who you are.`,
        `You can stage and commit exactly the changes you choose.`,
        `You can review changes, throw away mistakes and search the history.`
      ],
      art: 'three-areas'
    },
    branches: {
      idea: `<p>A <b>branch</b> is a named line of work: a label that points at a commit and moves forward each time you commit on it. Branches let you build a feature without touching <code>main</code>, the project’s main line. When the work is ready, you <b>merge</b> it: you join the two lines’ work into one.</p>`,
      analogy: `A branch is a new coloured line that leaves the main line at a station: new commits extend only that line, and a merge builds a junction where the lines meet again.`,
      youWill: [
        `You can open a new line and switch between lines.`,
        `You can merge lines and settle a conflict by hand.`,
        `You can tidy labels, visit old commits and count back stations.`
      ],
      art: 'branch'
    }
  },

  lessons: {
    /* ---------------------------------------------------------- Snapshots */
    init: {
      idea: `<p>A <b>repository</b> is a project folder that Git tracks. <code>git init</code> creates a hidden <code>.git</code> folder inside it, where Git will keep the whole history of your project.</p><p>Your files stay exactly where they are, and nothing is saved yet. Git can see them, but they are <b>untracked</b>: Git has never stored a copy of them. <code>git status</code> reports what Git sees at any moment.</p>`,
      analogy: `Running git init lays the track for a new metro line: the rails are down, but there are no stations on it yet.`,
      commands: [
        [`git init`, `turns the current folder into a repository`],
        [`git status`, `shows the branch and each file’s state`]
      ],
      watch: `Watch the Files panel: after git init the plain folder gets its three columns, and both files show as untracked (?) because nothing is saved yet.`,
      warmup: [
        { q: `Where does Git keep the history of a repository?`,
          choices: [`In a hidden <code>.git</code> folder inside the project`, `In a hidden copy next to each file`, `Only on GitHub, never on your computer`],
          answer: 0,
          explain: `<code>git init</code> creates the <code>.git</code> folder, and every snapshot lives there. Delete it and the folder is no longer a repository.` },
        { q: `You run <code>git init</code> in a folder with three files, then <code>git status</code>. How does Git list the three files?`,
          choices: [`As committed, because <code>git init</code> saves them`, `As staged, ready for the next commit`, `As untracked, because Git has not stored them yet`],
          answer: 2,
          explain: `<code>git init</code> only creates an empty repository. Git starts tracking a file when you <code>git add</code> it, and saves it when you commit.` }
      ]
    },

    identity: {
      idea: `<p>Every commit records an <b>author</b>: a name and an email. Set yours once, before your first commit.</p><p><code>--global</code> saves a setting for every repository on your computer, in your user’s config file. Without it, the setting applies only to the repository you are in, and that <b>local</b> value wins over the global one.</p><p><code>git config --list</code> prints every setting Git can see.</p>`,
      analogy: `Setting your name is like signing the driver’s log: every station you open from now on carries your name.`,
      commands: [
        [`git config --global user.name "<name>"`, `sets your name for every repository`],
        [`git config --global user.email "<email>"`, `sets your email for every repository`],
        [`git config --list`, `prints every setting Git currently sees`]
      ],
      watch: `Watch the terminal: git config --list prints your user.name and user.email among the other settings.`,
      warmup: [
        { q: `What does every commit record about the person who made it?`,
          choices: [`The name of their computer`, `A name and an email`, `Their GitHub password`],
          answer: 1,
          explain: `The author comes from <code>user.name</code> and <code>user.email</code>. Passwords never go into commits.` },
        { q: `Your global <code>user.email</code> is your personal address. Inside one work repository you set <code>user.email</code> again, without <code>--global</code>, to your work address. Which email do commits in that repository use?`,
          choices: [`The personal one, because <code>--global</code> always wins`, `Both, because a commit stores two emails`, `The work one, because the repository’s own setting wins`],
          answer: 2,
          explain: `A setting made inside a repository without <code>--global</code> belongs to that repository, and local beats global. Everywhere else, your global email still applies.` }
      ]
    },

    stage: {
      idea: `<p>A commit does not take every change in your folder. It takes what waits in the <b>staging area</b>, the draft of your next commit, also called the index.</p><p><code>git add &lt;file&gt;</code> copies the file as it is right now into the staging area. Files you do not add stay behind, untouched. If you edit a file after adding it, add it again to include the new edit.</p><p>Staged the wrong file? <code>git restore --staged &lt;file&gt;</code> takes it back out and keeps your edits.</p>`,
      analogy: `The staging area is the platform: only the passengers waiting there board the next train, and you decide who steps onto it.`,
      commands: [
        [`git add <file>`, `copies a file into the staging area`],
        [`git rm --cached <file>`, `takes a file back out before your first commit, keeping it in your folder (after it, git restore --staged)`],
        [`git status`, `lists staged, modified and untracked files`]
      ],
      watch: `Watch the Files panel: a file you stage gets an A in the Staging area column, while a file you leave alone keeps its ? in the Working folder.`,
      warmup: [
        { q: `What goes into your next commit?`,
          choices: [`Every file in the folder`, `Only what is in the staging area`, `Only the files you edited today`],
          answer: 1,
          explain: `A commit records the staging area and nothing else. <code>git add</code> is how you put a file there.` },
        { q: `Your folder holds <code>app.js</code>, <code>style.css</code> and <code>todo.txt</code>. You want the next commit to contain only <code>app.js</code>. What do you run first?`,
          choices: [`<code>git add app.js</code>`, `<code>git add .</code>`, `<code>git restore app.js</code>`],
          answer: 0,
          explain: `<code>git add</code> with a file name stages just that file. <code>git add .</code> would stage all three, and <code>git restore</code> discards edits instead of staging them.` }
      ]
    },

    'first-commit': {
      idea: `<p>A <b>commit</b> saves a snapshot of exactly what is staged, with your name, the time and a message. Git names it with a <b>hash</b>, a unique ID computed from everything in the commit; you usually see its first seven characters, like <code>3f2a9c1</code>.</p><p>Each commit points back to the one before it, its <b>parent</b>, so your commits form a line you can travel along. Write the message as a short instruction: “Add homepage”, not “added stuff”.</p>`,
      analogy: `A commit is a new station on the line: it holds a sealed snapshot of the staged files, and the red pin moves onto it.`,
      commands: [
        [`git commit -m "<message>"`, `saves the staged files as a new commit`],
        [`git log`, `lists the commits, newest first`]
      ],
      watch: `Watch the map: your first station appears with the main label and the red pin, and the committed files get a check in the Last commit column.`,
      warmup: [
        { q: `What does <code>git commit</code> save?`,
          choices: [`Every file in your folder, staged or not`, `Only the lines you typed since your last save`, `A snapshot of everything in the staging area`],
          answer: 2,
          explain: `A commit is a full snapshot of the staging area, plus your name, the time and a message. Unstaged edits and untracked files stay out of it.` },
        { q: `You staged <code>index.html</code> and <code>style.css</code> but not <code>notes.txt</code>. You commit. Where is <code>notes.txt</code> afterwards?`,
          choices: [`In the commit, because it is in the folder`, `Still in your folder, untracked and not in the commit`, `Deleted, because a commit tidies the folder`],
          answer: 1,
          explain: `A commit takes only what is staged. <code>notes.txt</code> stays in your folder exactly as it was, still untracked.` }
      ]
    },

    diff: {
      idea: `<p>Before you commit, check what you actually changed. <code>git diff</code> compares your files with the staging area, so it shows the changes you have <b>not</b> staged yet. Lines starting with <code>+</code> were added; lines starting with <code>-</code> were removed.</p><p><code>git diff --staged</code> compares the staging area with the last commit: exactly what the next commit will record. Staging one file at a time lets you commit one change and keep another for later.</p>`,
      analogy: `Plain git diff shows the changes still waiting off the platform; git diff --staged shows the ones already on it, ready to board the next train.`,
      commands: [
        [`git diff`, `shows changes you have not staged yet`],
        [`git diff --staged`, `shows what the next commit will record`],
        [`git add <file>`, `stages one file and leaves the others alone`]
      ],
      watch: `Watch the Files panel as you stage: the file changes from modified to staged, and from then on it shows in git diff --staged, not in git diff.`,
      warmup: [
        { q: `What does plain <code>git diff</code> show?`,
          choices: [`Changes in your files that are not staged yet`, `Every commit in the history`, `Only the changes that are already staged`],
          answer: 0,
          explain: `Plain <code>git diff</code> compares your files with the staging area. For what is already staged, use <code>git diff --staged</code>.` },
        { q: `You changed <code>index.html</code> and <code>style.css</code>, then ran <code>git add index.html</code>. What does <code>git diff --staged</code> list?`,
          choices: [`Both files`, `Only <code>style.css</code>`, `Only <code>index.html</code>`],
          answer: 2,
          explain: `<code>--staged</code> shows what the next commit will record, and only <code>index.html</code> is staged. Plain <code>git diff</code> would now show just <code>style.css</code>.` }
      ]
    },

    restore: {
      idea: `<p><code>git restore</code> undoes changes that are not committed yet. It can work on the staging area or on your files, so pick the right one.</p><p><code>git restore --staged &lt;file&gt;</code> takes a file off the staging area. Your edits stay in the file; they just will not go into the next commit.</p><p><code>git restore &lt;file&gt;</code> throws your edits away: the file goes back to its version in the staging area, which is the last commit’s if you never staged it. Git never stored them, so they cannot come back.</p>`,
      analogy: `Unstaging walks a passenger back off the platform into the waiting room; plain git restore sends them home for good.`,
      commands: [
        [`git restore --staged <file>`, `unstages a file and keeps your edits`],
        [`git restore <file>`, `discards the unstaged edits to a file`],
        [`git status`, `shows each file’s state and how to undo it`]
      ],
      watch: `Watch the Files panel: after unstaging, the file still shows modified in the Working folder; after discarding, its row shows a check in every column.`,
      warmup: [
        { q: `What does <code>git restore --staged notes.txt</code> do?`,
          choices: [`Deletes <code>notes.txt</code> from your folder`, `Takes <code>notes.txt</code> out of the staging area and keeps your edits`, `Commits <code>notes.txt</code> on its own`],
          answer: 1,
          explain: `<code>--staged</code> only touches the staging area. The file on disk keeps every edit you made.` },
        { q: `You spent ten minutes on experiments in <code>style.css</code> and never staged or committed them. You run <code>git restore style.css</code>. What happens to the experiments?`,
          choices: [`They move to the staging area`, `Git keeps a backup you can bring back later`, `They are gone for good`],
          answer: 2,
          explain: `Plain <code>git restore</code> overwrites the file with the saved version. The experiments were never staged or committed, so Git has no copy of them.` }
      ]
    },

    ignore: {
      idea: `<p>Some files must never be committed: logs, passwords, and folders of downloaded packages that can be fetched again. A <code>.gitignore</code> file lists <b>patterns</b>, one per line: rules that match the names of files Git should leave alone.</p><p><code>*.log</code> matches every file ending in .log, and a trailing slash such as <code>build/</code> matches a folder. Commit the <code>.gitignore</code> itself so the whole team shares it. It only affects untracked files: a file that is already committed stays tracked.</p>`,
      analogy: `A .gitignore is the “No ticket, no ride” sign at the gate: files that match it are turned away when you run git add.`,
      commands: [
        [`echo "<pattern>" >> .gitignore`, `adds one rule to the end of .gitignore`],
        [`git status --ignored`, `also lists the files Git is ignoring`],
        [`git add .`, `stages every change here, skipping ignored files`]
      ],
      watch: `Watch the Files panel: each time a pattern lands in .gitignore, the files it matches dim and turn ignored.`,
      warmup: [
        { q: `What is a <code>.gitignore</code> file for?`,
          choices: [`Listing files Git should leave untracked`, `Deleting files from your folder`, `Hiding old commits from the history`],
          answer: 0,
          explain: `Files that match its patterns are skipped by <code>git add .</code> and left out of <code>git status</code>. They stay on your disk.` },
        { q: `Your editor leaves files such as <code>draft.tmp</code> all over the project. Which line in <code>.gitignore</code> keeps all of them out?`,
          choices: [`<code>tmp</code>`, `<code>*.tmp</code>`, `<code>/tmp/</code>`],
          answer: 1,
          explain: `The star matches any name, so <code>*.tmp</code> catches every file ending in .tmp, in any folder. <code>/tmp/</code> only matches a folder called tmp at the top of the project.` }
      ]
    },

    history: {
      idea: `<p><code>git log</code> lists the commits that lead to where you are, newest first. <code>--oneline</code> fits each on one line, and <code>--author=&lt;name&gt;</code> keeps only one person’s commits. <code>git show &lt;commit&gt;</code> prints one commit in full: who, when, the message and what changed. You can name a commit by its hash, or by just its first seven characters.</p><p>A <b>tag</b> is a fixed name for one commit, often a release such as <code>v1.0</code>. It never moves, even when new commits arrive.</p>`,
      analogy: `git log is the timetable of every stop behind you, and a tag is a plaque fixed to one station: the trains move on, the plaque stays.`,
      commands: [
        [`git log --oneline`, `lists commits one per line, newest first`],
        [`git show <commit>`, `shows one commit’s details and changes`],
        [`git tag <name> <commit>`, `puts a fixed name on any commit`]
      ],
      watch: `Watch the map: click a station to copy its hash into the terminal, and see the new tag appear as an outlined label on its station.`,
      warmup: [
        { q: `What does a tag do?`,
          choices: [`Moves forward with every new commit`, `Gives one commit a name that never moves`, `Copies a commit to GitHub`],
          answer: 1,
          explain: `A tag marks one commit for good, usually a release. New commits do not move it.` },
        { q: `You need the commit where Priya added the navigation, weeks ago. Which command finds it fastest?`,
          choices: [`<code>git status</code>`, `<code>git diff</code>`, `<code>git log --author=Priya</code>`],
          answer: 2,
          explain: `<code>git log</code> walks back through history, and <code>--author</code> keeps only that person’s commits. <code>git status</code> and plain <code>git diff</code> only look at changes that are not committed yet.` }
      ]
    },

    'mv-rm': {
      idea: `<p>Renaming or deleting a file is a change like any other: the next commit has to record it. <code>git mv &lt;old&gt; &lt;new&gt;</code> renames the file and stages the rename in one step. <code>git rm &lt;file&gt;</code> deletes the file and stages the deletion.</p><p>Git does not store renames as such. It stores snapshots, and spots a rename later because the content is the same or very similar. So <code>git mv</code> is a shortcut for moving the file yourself and staging both sides.</p>`,
      analogy: `git mv repaints the sign on a stop and git rm closes one; the next commit prints both changes on the map.`,
      commands: [
        [`git mv <old> <new>`, `renames a file and stages the rename`],
        [`git rm <file>`, `deletes a file and stages the deletion`]
      ],
      watch: `Watch the Files panel: the old name shows as deleted and staged, the new name as new and staged, and git status calls the pair a rename.`,
      warmup: [
        { q: `What does <code>git rm old.css</code> do?`,
          choices: [`Deletes <code>old.css</code> and stages the deletion`, `Hides <code>old.css</code> from <code>git status</code> but keeps it tracked`, `Removes <code>old.css</code> from every past commit`],
          answer: 0,
          explain: `It deletes the file from your folder and stages that change, so the next commit records it. Older commits still contain the file.` },
        { q: `You renamed <code>about.html</code> to <code>team.html</code> in your file browser, not with Git. Before you stage anything, what does <code>git status</code> show?`,
          choices: [`A staged rename, ready to commit`, `<code>about.html</code> deleted and <code>team.html</code> untracked`, `Nothing, because the content did not change`],
          answer: 1,
          explain: `Git only sees a missing file and a new one. Stage both sides, or use <code>git mv</code> next time, and Git recognises the rename.` }
      ]
    },

    /* ----------------------------------------------------------- Branches */
    branch: {
      idea: `<p>A <b>branch</b> is a movable label that points at one commit. Creating one copies no files, so it is instant. When you commit on a branch, its label moves forward to the new commit.</p><p><b>HEAD</b> is Git’s “you are here” marker: it points at the branch you are on. <code>git switch -c &lt;name&gt;</code> creates a branch and moves HEAD onto it, so your next commits extend that branch and leave <code>main</code> where it is.</p>`,
      analogy: `Opening a branch puts a new line name on the station where you stand; you have not moved yet, but your next stop will be on the new line.`,
      commands: [
        [`git switch -c <name>`, `creates a branch and switches onto it`],
        [`git branch <name>`, `creates a branch but leaves you where you are`],
        [`git branch`, `lists branches and stars the one you are on`]
      ],
      watch: `Watch the map: a new label appears on the same station as main, and the red HEAD tag jumps onto it; no station is added.`,
      warmup: [
        { q: `What does Git copy when you create a branch?`,
          choices: [`Every file in the project`, `The whole history`, `Nothing: it only writes a label that points at a commit`],
          answer: 2,
          explain: `A branch is just a name for one commit, so it costs almost nothing. Your files only change when you switch to a branch that points somewhere else.` },
        { q: `You are on main. You run <code>git branch feature/search</code> and then make a commit. Which branch does the new commit land on?`,
          choices: [`main, because <code>git branch</code> does not switch`, `feature/search, because it is the newest branch`, `Both branches at once`],
          answer: 0,
          explain: `<code>git branch &lt;name&gt;</code> only creates the label. To move onto it as well, use <code>git switch -c &lt;name&gt;</code>.` }
      ]
    },

    'branch-commit': {
      idea: `<p>Each commit extends only the branch HEAD points at. The other branches stay where they were, so two lines can grow apart from the same station.</p><p><code>git switch &lt;branch&gt;</code> moves HEAD to another branch and updates your files to match its latest commit. A file committed only on one branch vanishes when you switch away and returns when you come back.</p><p><code>git commit -am</code> stages every changed file Git already tracks, then commits. New files still need <code>git add</code>.</p>`,
      analogy: `Two lines can leave the same station and run side by side; switching lines takes you to the other line’s last station, and your files change to match what was built there.`,
      commands: [
        [`git switch <branch>`, `moves HEAD to a branch and updates your files`],
        [`git commit -am "<message>"`, `stages tracked changes and commits them together`]
      ],
      watch: `Watch the map as you commit: only the feature/menu label moves forward; then switch and see menu.html leave the Files panel.`,
      warmup: [
        { q: `You are on feature/menu and make a commit. Which label moves forward?`,
          choices: [`main`, `feature/menu`, `Both`],
          answer: 1,
          explain: `Only the branch HEAD points at moves. main keeps pointing at the commit it pointed at before.` },
        { q: `You committed <code>menu.html</code> on feature/menu, then ran <code>git switch main</code>. The file is gone from your folder. What happened?`,
          choices: [`It moved into the staging area`, `Git deleted it for good`, `It is safe on feature/menu; main never had it`],
          answer: 2,
          explain: `Switching makes your folder match the branch you land on. Switch back to feature/menu and the file returns.` }
      ]
    },

    'ff-merge': {
      idea: `<p>A <b>merge</b> brings another branch’s work into the branch you are on, so check where HEAD is first.</p><p>If your branch has gained no commits since the other one split off, there is nothing to combine. Git simply slides your label forward to the other branch’s latest commit. This is a <b>fast-forward</b>: no new commit, and the history stays a straight line.</p>`,
      analogy: `When main has not moved, merging just extends the main line along track that is already built: the main sign slides forward to the last station.`,
      commands: [
        [`git merge <branch>`, `brings another branch’s work into yours`],
        [`git merge --ff-only <branch>`, `merges only if a fast-forward is possible`]
      ],
      watch: `Watch the map: the main label slides forward onto feature/menu’s station, and no new station appears.`,
      warmup: [
        { q: `When is a merge a fast-forward?`,
          choices: [`When your branch has no new commits since the other branch started`, `When both branches changed the same file`, `Whenever the other branch has more than one commit`],
          answer: 0,
          explain: `With nothing new on your side, Git only has to move your label forward. No merge commit is needed.` },
        { q: `You are on main and run <code>git merge fix</code>. main has not moved since fix branched off. How many new commits does the merge create?`,
          choices: [`One merge commit`, `None`, `One for each commit on fix`],
          answer: 1,
          explain: `A fast-forward just moves main to fix’s latest commit. Those commits already exist, so nothing new is made.` }
      ]
    },

    'three-way': {
      idea: `<p>When both branches have new commits, a fast-forward is impossible: the lines have <b>diverged</b>, meaning each has work the other lacks.</p><p>Git then compares three snapshots: the latest commit on each branch and their <b>merge base</b>, the last commit they share. A change made on only one side is kept. Git records the result as a <b>merge commit</b> with two parents, so both histories stay visible. If both sides changed the same lines, Git cannot choose and stops with a conflict instead.</p>`,
      analogy: `When two lines have both grown, a merge builds a junction station where they meet, and both lines’ journeys lead into it.`,
      commands: [
        [`git merge <branch>`, `joins diverged branches with a merge commit`],
        [`git log --oneline --graph`, `draws the branches and the junction as text`]
      ],
      watch: `Watch the map: a new junction station appears with two lines running into it, and main and the red pin move onto it.`,
      warmup: [
        { q: `What is special about a merge commit?`,
          choices: [`It has no parent`, `It has two parents`, `It deletes the merged branch`],
          answer: 1,
          explain: `Its first parent is the branch you were on and its second is the branch you merged in, so both lines lead into it.` },
        { q: `Since <code>feature/login</code> left main, you made two commits on it and a teammate made one on main, in a different file. You merge feature/login into main. What happens?`,
          choices: [`main slides forward with no new commit`, `Git refuses, because main has moved`, `Git creates a merge commit that joins both lines`],
          answer: 2,
          explain: `Both branches moved, so a fast-forward is impossible. Git combines them from their shared starting point and records a merge commit.` }
      ]
    },

    conflict: {
      idea: `<p>A <b>conflict</b> happens when both branches changed the same lines in different ways. Git cannot guess which to keep, so it pauses the merge and writes both versions into the file between markers: <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code>, <code>=======</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code>. The top part is your branch, the bottom part the one you are merging.</p><p>Edit the file into the version you want and delete the marker lines. Then <code>git add</code> the file to mark it resolved and <code>git commit</code> to finish. <code>git merge --abort</code> cancels the whole merge.</p>`,
      analogy: `A conflict is a signal failure at the junction: two trains claim the same track, and the network waits until you decide what runs on it.`,
      commands: [
        [`git add <file>`, `marks a conflicted file as resolved`],
        [`git commit`, `finishes the merge once every file is resolved`],
        [`git merge --abort`, `cancels the merge and puts everything back`]
      ],
      watch: `Watch the Files panel: the conflicted file gets a red mark and a banner says a merge is in progress, until you add the fixed file and commit.`,
      warmup: [
        { q: `When does a merge stop with a conflict?`,
          choices: [`When both branches changed the same lines differently`, `Whenever both branches have new commits`, `When a branch has more than ten commits`],
          answer: 0,
          explain: `Changes to different lines merge on their own. Only overlapping edits need you to decide.` },
        { q: `You edited the conflicted file into the version you want and removed every marker line. What tells Git the file is resolved?`,
          choices: [`Saving the file is enough`, `<code>git merge --abort</code>`, `<code>git add</code> on the file`],
          answer: 2,
          explain: `Staging the file marks it resolved. Then <code>git commit</code> finishes the merge; <code>--abort</code> would throw the merge away.` }
      ]
    },

    'branch-cleanup': {
      idea: `<p>Once a branch is <b>merged</b>, meaning its commits are already part of your current branch, its label has done its job. Deleting it loses nothing: the branch that merged it still reaches those commits.</p><p><code>git branch -d</code> deletes a branch only if it is merged, and refuses otherwise, so you cannot lose work by accident. <code>-D</code> forces it, so use that with care. <code>git branch --merged</code> lists the safe ones, and <code>git branch -m</code> renames a label.</p>`,
      analogy: `Once a line has been joined into the main line, you can take down its name sign; the stations stay, because the main line still runs through them.`,
      commands: [
        [`git branch --merged`, `lists branches already merged into this one`],
        [`git branch -d <name>`, `deletes a branch, but only if it is merged`],
        [`git branch -m <old> <new>`, `renames a branch`]
      ],
      watch: `Watch the map: deleted labels vanish but their stations stay, because main still reaches them, and a renamed label stays on the same station.`,
      warmup: [
        { q: `You delete a merged branch with <code>git branch -d</code>. What happens to its commits?`,
          choices: [`They stay, because another branch still reaches them`, `They are deleted along with the label`, `They move into the staging area`],
          answer: 0,
          explain: `A branch is only a label. Deleting a merged one removes the name, and the commits stay in the history of the branch that merged them.` },
        { q: `You run <code>git branch -d experiment</code> and Git refuses: the branch is not fully merged. What does that tell you?`,
          choices: [`The branch name is misspelled`, `You must push it before you can delete it`, `It holds commits that your current branch does not contain`],
          answer: 2,
          explain: `<code>-d</code> protects unmerged work. Merge it first, or use <code>-D</code> only if you really want to throw those commits away.` }
      ]
    },

    detached: {
      idea: `<p>Normally HEAD points at a branch. If you check out a commit or a tag directly, HEAD points at that commit with no branch in between: Git calls this <b>detached HEAD</b>.</p><p>It is safe for looking around, and you can even commit. But new commits there belong to no branch: switch away and nothing points at them, so they are easy to lose. To keep them, put a branch on them with <code>git switch -c &lt;name&gt;</code> before you leave.</p>`,
      analogy: `In detached HEAD you stand on a station with no line name; you can build onward, but the new track belongs to no line until you give it a name.`,
      commands: [
        [`git checkout <tag>`, `visits a tagged commit in detached HEAD`],
        [`git switch --detach <commit>`, `the newer way to visit a commit`],
        [`git switch -c <name>`, `puts a new branch where you stand`]
      ],
      watch: `Watch the map: the red HEAD tag leaves the branch label and sits on a station by itself, until you create a branch there.`,
      warmup: [
        { q: `What does detached HEAD mean?`,
          choices: [`Your repository is broken and lost its history`, `HEAD points straight at a commit, not at a branch`, `You are on a branch that someone deleted`],
          answer: 1,
          explain: `Nothing is broken. You are standing on one commit without a branch, which is fine for looking around.` },
        { q: `In detached HEAD you made a commit you want to keep. What should you do before you switch to main?`,
          choices: [`Delete the tag you checked out`, `Nothing: Git moves it onto main for you`, `Create a branch there with <code>git switch -c &lt;name&gt;</code>`],
          answer: 2,
          explain: `A branch keeps pointing at the commit, so it stays on the map. Without one, nothing points at it once you leave, and only <code>git reflog</code>, Git’s diary of where HEAD has been, can find it again.` }
      ]
    },

    relative: {
      idea: `<p>You can name a commit by counting from a branch instead of copying its hash. <code>main~1</code> is the parent of main’s latest commit, and <code>main~2</code> goes two commits back, always along the <b>first parent</b>, the line you were on when you merged.</p><p>If main’s latest commit is a merge, <code>main^2</code> is its second parent: the last commit of the branch that was merged in. <code>git branch &lt;name&gt; &lt;commit&gt;</code> puts a new label on any commit, and <code>-f</code> moves a label that already exists.</p>`,
      analogy: `main~2 means “two stations back down the main line”, while main^2 means “one station back along the line that joins at this junction”.`,
      commands: [
        [`git branch <name> <commit>`, `creates a branch at any commit`],
        [`git branch -f <name> <commit>`, `moves an existing branch to another commit`],
        [`git log --oneline --graph`, `shows the lines, their parents and the merges`]
      ],
      watch: `Watch the map: each label jumps to the station you named, and main~2 and main^2 land on different stations.`,
      warmup: [
        { q: `What does <code>HEAD~2</code> mean?`,
          choices: [`The second parent of a merge`, `Two commits back along the first parent`, `The commit two branches away`],
          answer: 1,
          explain: `<code>~</code> counts back through parents, always taking the first one. <code>^2</code> is the form that picks a merge’s second parent.` },
        { q: `main’s latest commit merged in <code>feature/login</code>. Which name points at the last commit made on feature/login?`,
          choices: [`<code>main^2</code>`, `<code>main~2</code>`, `<code>main~1</code>`],
          answer: 0,
          explain: `The second parent of a merge is the latest commit of the branch that was merged in. <code>main~1</code> and <code>main~2</code> follow main’s own line instead.` }
      ]
    }
  }
}),
/* Rewriting history, Undo & rescue, Pro toolkit */
({
  chapters: {
    rewrite: {
      idea: `<p>Your commits are a draft until you share them. Git lets you fix the last one, replay a branch on top of the latest main, combine or drop commits, and copy one to another line. Each of these makes new commits with new hashes, the ids Git gives commits, so only rewrite what nobody else has.</p>`,
      analogy: `Rewriting history is redrawing the timetable before it goes to print: you can move, join or remove stops freely, but once passengers carry the printed copy, a changed one no longer matches theirs.`,
      youWill: [
        `You can fix your last commit without adding another one.`,
        `You can replay your branch on top of the latest main.`,
        `You can combine, drop or copy single commits.`
      ],
      art: 'rebase'
    },
    undo: {
      idea: `<p>Almost every mistake in Git can be undone. The right tool depends on one question: does anyone else have the commit yet? You step back over private commits, cancel shared ones with a new commit, and park or rescue work along the way.</p>`,
      analogy: `On a line only you ride, you can cut the last stations off; on a line everyone rides, you add a new station that reverses the bad one, so nobody’s map goes out of date.`,
      youWill: [
        `You can step a branch back and keep or discard changes.`,
        `You can undo a shared commit safely with a new commit.`,
        `You can park unfinished work and rescue lost commits.`
      ],
      art: 'reset'
    },
    pro: {
      idea: `<p>Once you know the basics, a few tools turn history into answers. Bisect finds the commit that broke something by halving the suspects each time. Blame shows who last changed each line, and aliases and tags give short names to long commands and to the commits that matter.</p>`,
      analogy: `These are the network’s inspection tools: a crew that checks the middle station of a suspect stretch, a logbook of who last worked on each piece of track, and plaques on the stations that matter.`,
      youWill: [
        `You can find the commit that introduced a bug.`,
        `You can see who last changed each line of a file.`,
        `You can make command shortcuts and mark releases with tags.`
      ],
      art: 'bisect'
    }
  },

  lessons: {
    /* ------------------------------------------------ Rewriting history */
    amend: {
      idea: `<p>You just committed, then spot a typo in the message or a file you forgot. A second commit only to fix that clutters the history.</p><p><code>git commit --amend</code> builds a new commit from the last one plus whatever you have staged with <code>git add</code>, and lets you change the message. The branch moves to it, and it gets a new hash, the id Git gives every commit.</p><p>The old commit is not edited: it drops off the line. Only amend commits you have not pushed.</p>`,
      analogy: `Amending swaps the last station for a corrected copy; the old one is left standing off the line.`,
      commands: [
        [`git commit --amend`, `replaces the last commit with a fixed one`],
        [`git commit --amend -m "<message>"`, `the same, with a new message`],
        [`git commit --amend --no-edit`, `adds staged changes and keeps the old message`]
      ],
      watch: `Watch the last station on the map: a new one with a new hash takes its place, and the old one fades into a ghost with a dashed outline.`,
      warmup: [
        { q: `You amend your last commit. What happens to its hash?`,
          choices: [`It stays the same, because Git edits the commit in place`, `It changes only if you change the message`, `It changes, because amend makes a new commit`],
          answer: 2,
          explain: `Git never edits a commit. Amend builds a new one with a new hash, even when you only add a file, and moves the branch onto it.` },
        { q: `You committed “Add login page” but forgot <code>login.css</code>. Nobody has pulled it yet. What fits best?`,
          choices: [`Run <code>git commit -m "Add login.css"</code>`, `Stage it with <code>git add</code>, then run <code>git commit --amend</code>`, `Run <code>git commit --amend</code>, then stage it`],
          answer: 1,
          explain: `Amend takes whatever is staged at that moment, so stage the file first. A separate commit also works, but leaves an extra stop in the history.` }
      ]
    },

    rebase: {
      idea: `<p>You started a branch from an old main, and main has moved on since. A merge would join the two lines with an extra junction commit.</p><p><code>git rebase main</code>, run on your branch, sets your commits aside, moves the branch to the tip of main (its newest commit), and replays your commits there one by one. The result is a straight line, as if you had started today.</p><p>The replayed commits are new: same changes, new parent, new hash. Rebase only branches nobody else uses.</p>`,
      analogy: `Rebasing re-routes your line so it leaves from the newest station on main, rebuilding each of your stations along the new route.`,
      commands: [
        [`git rebase main`, `replays your branch’s commits on top of main`],
        [`git log --oneline --graph --all`, `draws every branch as text, to check the shape`]
      ],
      watch: `Watch your branch line: its stations reappear after main’s newest station with new hashes, and the old ones stay behind as dashed ghosts.`,
      warmup: [
        { q: `What does rebasing your branch onto main give you that merging main into it does not?`,
          choices: [`A straight history with no junction commit`, `A backup copy of your branch`, `Your commits pushed to GitHub`],
          answer: 0,
          explain: `Rebase replays your commits after main’s newest commit, so the history reads as one line. A merge keeps both lines and joins them with a merge commit.` },
        { q: `Before a rebase, your commit “Add form” had the hash <code>a1b2c3d</code>. After <code>git rebase main</code>, what is true?`,
          choices: [`“Add form” still has the hash <code>a1b2c3d</code>`, `“Add form” was merged into main`, `“Add form” is a new commit with a new hash, after main’s tip`],
          answer: 2,
          explain: `A commit’s hash covers its parent too. The replayed commit sits on a new parent, so it is a new commit, and <code>a1b2c3d</code> is no longer on your branch.` }
      ]
    },

    'rebase-conflict': {
      idea: `<p>A rebase replays your commits one at a time. If one of them changed the same lines as main did, Git cannot choose, so it stops on that commit and marks the file as a conflict.</p><p>Git writes both versions into the file between marker lines. The <code>HEAD</code> side is what you are building on, main; the other side is your commit. Write the version you want, delete the markers, <code>git add</code> the file, then <code>git rebase --continue</code>.</p><p>Lost? <code>git rebase --abort</code> puts everything back as it was.</p>`,
      analogy: `A conflict is a red signal: the replay waits at your commit until you fix the file and give the all-clear with git rebase --continue.`,
      commands: [
        [`git add <file>`, `marks a conflicted file as resolved`],
        [`git rebase --continue`, `commits the fixed step and replays the rest`],
        [`git rebase --abort`, `cancels the rebase and restores your branch`]
      ],
      watch: `Watch the Files panel: the conflicted file gets a red mark, and a Rebasing banner above it shows which step Git stopped on.`,
      warmup: [
        { q: `A rebase stops with a conflict. What does Git need from you before you continue?`,
          choices: [`A new branch for the commit that conflicts`, `The file fixed, its markers removed, and staged with <code>git add</code>`, `A push to GitHub`],
          answer: 1,
          explain: `Git cannot pick between two edits of the same lines. Once you have written the version you want and staged it, <code>git rebase --continue</code> carries on.` },
        { q: `Halfway through a conflicted rebase, you feel lost and want to start over. What do you run?`,
          choices: [`<code>git rebase --abort</code>`, `<code>git rebase --skip</code>`, `<code>git commit -m "fix"</code>`],
          answer: 0,
          explain: `<code>--abort</code> puts your branch and files back as they were before the rebase. <code>--skip</code> would leave out the commit that stopped, and its changes with it.` }
      ]
    },

    squash: {
      idea: `<p>Small commits like “wip” and “fix typo” help while you work, but a reviewer wants one clear story.</p><p><code>git rebase -i main</code> starts an interactive rebase: it opens a to-do list of your branch’s commits, oldest at the top. You choose a word for each line. <b>pick</b> keeps it, <b>reword</b> keeps it with a new message, <b>squash</b> melts it into the line above and combines the messages, and <b>fixup</b> melts it in and drops its message.</p><p>Git then replays the list top to bottom as new commits.</p>`,
      analogy: `Squashing turns several short stops into one station, so the timetable shows the journey and not every pause along the way.`,
      commands: [
        [`git rebase -i main`, `lists your branch’s commits so you can rewrite them`],
        [`git rebase -i HEAD~3`, `the same, for the last three commits`]
      ],
      watch: `Watch the to-do list, oldest commit on top, and then the map: your branch shrinks to fewer new stations, and the old ones turn into ghosts.`,
      warmup: [
        { q: `In the to-do list of an interactive rebase, what does <b>squash</b> do to a commit?`,
          choices: [`Deletes it together with its changes`, `Keeps it as it is, but asks for a new message`, `Melts it into the commit above and combines both messages`],
          answer: 2,
          explain: `<b>squash</b> keeps the changes and joins them to the previous commit. <b>fixup</b> does the same but keeps only the earlier message.` },
        { q: `Your list reads “Add menu”, “typo”, “wip”, oldest first. You want one commit with the message “Add menu”. What do you set?`,
          choices: [`pick, fixup, fixup`, `fixup, fixup, pick`, `drop, drop, pick`],
          answer: 0,
          explain: `The first line stays a commit of its own, and fixup melts each later line into it and keeps the first message. A fixup on the first line fails: there is no commit above it to melt into.` }
      ]
    },

    drop: {
      idea: `<p>Sometimes one commit in the middle of your branch should never have happened, for example one that leaks private data.</p><p>In the to-do list of <code>git rebase -i</code>, mark it <b>drop</b>. Git replays the other commits without it, and every commit after it gets a new hash, because its parent changed.</p><p><code>git revert</code> is different: it adds a commit that undoes the change, but the old commit stays in history. Dropping takes it out of the branch, which is only safe on a branch nobody else has pulled.</p>`,
      analogy: `Dropping closes one station and rebuilds the line straight past it, so the stations after it are rebuilt too.`,
      commands: [
        [`git rebase -i main`, `opens the to-do list for your branch’s commits`],
        [`drop <commit>`, `to-do line: replay everything except this commit`]
      ],
      watch: `Watch the map after you save the list: your branch now runs through new stations without the dropped commit, and the old stations fade into ghosts.`,
      warmup: [
        { q: `What does <b>drop</b> do in an interactive rebase?`,
          choices: [`Adds a new commit that undoes the change`, `Leaves that commit out when Git replays the branch`, `Deletes the whole branch`],
          answer: 1,
          explain: `Git replays every other line of the list, so the commit is no longer part of the branch. Adding an undo commit is what <code>git revert</code> does.` },
        { q: `A commit you want gone is already on <code>main</code>, and your team has pulled it. What is the safe fix?`,
          choices: [`Drop it with <code>git rebase -i</code>, then force push`, `Fix the file by hand and amend the latest commit`, `Undo it with <code>git revert</code>, which adds a new commit`],
          answer: 2,
          explain: `Dropping or amending rewrites history, and everyone’s copy still holds the old commits. On a shared branch, add an undo commit instead.` }
      ]
    },

    'cherry-pick': {
      idea: `<p>Sometimes one commit on another branch is exactly what you need, but the rest of that branch is not ready.</p><p><code>git cherry-pick</code> followed by a commit’s hash takes the change that commit made and applies it on top of HEAD, where you are now, as a new commit. The copy has the same change and message but a new hash, because its parent is different.</p><p>The original stays on its own branch. <code>git log</code> on that branch shows the hashes.</p>`,
      analogy: `Cherry-picking borrows one carriage from another line: a copy joins your train, and the original stays coupled where it was.`,
      commands: [
        [`git log --oneline <branch>`, `lists a branch’s commits with their short hashes`],
        [`git cherry-pick <commit>`, `copies that commit’s change onto your current branch`]
      ],
      watch: `Watch the line you are on: one new station with a new hash appears at its end, while the station you copied stays on its own line.`,
      warmup: [
        { q: `You cherry-pick a commit from <code>experiment</code> onto main. What happens to the original commit?`,
          choices: [`It stays on experiment, unchanged`, `It moves to main and leaves experiment`, `It is deleted after the copy`],
          answer: 0,
          explain: `Cherry-pick copies a change. The original stays where it was, and main gets a new commit with its own hash.` },
        { q: `A bug fix sits on <code>develop</code>, next to unfinished features. The release branch needs only the fix. What fits?`,
          choices: [`Merge develop into the release branch`, `Cherry-pick the fix onto the release branch`, `Rebase the release branch onto develop`],
          answer: 1,
          explain: `Merging or rebasing would bring the unfinished features along. Cherry-pick copies just the one change you name.` }
      ]
    },

    /* ------------------------------------------------ Undo & rescue */
    'reset-soft': {
      idea: `<p><code>git reset</code> moves the branch you are on back to an earlier commit. The commits after it drop off the line.</p><p>The mode decides what happens to their changes. <code>--soft</code> keeps them staged. <code>--mixed</code>, the default, keeps them in your files but unstaged. <code>--hard</code> throws them away.</p><p>A soft reset turns several commits into one: step back, and their combined changes wait in the staging area for a single new commit. Like any rewrite, use it only on commits you have not shared.</p>`,
      analogy: `A soft reset moves the end of the line back a few stations but leaves their cargo waiting on the platform, ready to seal into one new station.`,
      commands: [
        [`git reset --soft HEAD~<n>`, `moves back n commits; their changes stay staged`],
        [`git reset HEAD~<n>`, `the same, but the changes stay unstaged`]
      ],
      watch: `Watch the Files panel as the branch steps back: the changes from the removed stations show up in the Staging area column, and the old stations turn into ghosts on the map.`,
      warmup: [
        { q: `After <code>git reset --soft HEAD~1</code>, where are the changes from the commit you stepped back over?`,
          choices: [`Gone for good`, `In your files, unstaged`, `In the staging area, ready to commit`],
          answer: 2,
          explain: `<code>--soft</code> moves only the branch. The staging area and your files stay as they were, so one <code>git commit</code> saves the changes again.` },
        { q: `You want to undo your last commit but keep its edits in your files, unstaged, so you can look them over. Which command fits?`,
          choices: [`<code>git reset HEAD~1</code>`, `<code>git reset --soft HEAD~1</code>`, `<code>git reset --hard HEAD~1</code>`],
          answer: 0,
          explain: `With no mode, reset uses <code>--mixed</code>: the branch steps back and the changes stay in your files, unstaged. <code>--soft</code> would leave them staged, and <code>--hard</code> would delete them.` }
      ]
    },

    'reset-hard': {
      idea: `<p><code>git reset --hard</code> moves the branch back like the other modes, then makes the staging area and your tracked files, the ones Git follows, match that commit exactly.</p><p>That suits a failed experiment you never pushed: its commits leave the line, and uncommitted edits to those files are wiped.</p><p>It is the one reset that destroys work. Lost commits stay in the reflog, Git’s local record of where HEAD has been, for a while. Uncommitted edits are gone for good, so run <code>git status</code> first.</p>`,
      analogy: `A hard reset cuts the line back to an earlier station and sweeps the platform and the workbench clean.`,
      commands: [
        [`git reset --hard HEAD~<n>`, `moves back n commits and discards all their changes`],
        [`git status`, `checks for uncommitted work before you throw it away`]
      ],
      watch: `Watch both panels: the stations you stepped over turn into ghosts on the map, and the files in the Files panel match the last commit again.`,
      warmup: [
        { q: `What does <code>git reset --hard</code> do that <code>--soft</code> does not?`,
          choices: [`It pushes the change to GitHub`, `It also overwrites the staging area and your files`, `It keeps a backup of your uncommitted edits`],
          answer: 1,
          explain: `<code>--hard</code> makes the staging area and your tracked files match the target commit. Uncommitted edits to them are lost, and Git keeps no copy.` },
        { q: `You changed <code>notes.md</code>, a file already in your last commit, and without committing ran <code>git reset --hard</code>. Can <code>git reflog</code> bring the edit back?`,
          choices: [`Yes, the reflog lists it`, `Yes, Git stashed it first`, `No, it was never committed, so Git has no copy`],
          answer: 2,
          explain: `The reflog records commits HEAD has been on. Edits you never committed or stashed leave no trace, so stash or commit before a hard reset.` }
      ]
    },

    revert: {
      idea: `<p>Once a commit is on a shared branch and your team has pulled it, rewriting it would break everyone’s copy.</p><p><code>git revert</code> followed by the commit’s hash works forwards instead. It adds a new commit that applies the exact opposite change, and writes the message “Revert …” for you. The bad commit stays in history, followed by its undo.</p><p>History only grows, so a normal <code>git push</code> shares the fix. Nobody has to repair their copy.</p>`,
      analogy: `Reverting adds a new station that runs the bad one in reverse, so the line keeps every stop and everyone’s map still matches.`,
      commands: [
        [`git revert <commit>`, `adds a new commit that undoes that commit`],
        [`git revert --no-edit <commit>`, `the same, keeping Git’s own “Revert” message`],
        [`git push`, `shares the undo, with no force needed`]
      ],
      watch: `Watch the map: the bad station stays where it is, and a new station appears at the end of main that cancels its change.`,
      warmup: [
        { q: `How does <code>git revert</code> undo a commit?`,
          choices: [`It deletes the commit from history`, `It moves the branch back to before the commit`, `It adds a new commit with the opposite change`],
          answer: 2,
          explain: `Revert works forwards. The old commit stays, and the new one cancels it, so nobody’s history changes.` },
        { q: `Two weeks ago a commit on <code>main</code> turned the logo red. Ten commits came after it. Can <code>git revert</code> still undo it?`,
          choices: [`No, only the latest commit can be reverted`, `Yes, it undoes that one change and keeps the ten later commits`, `Yes, but it also removes the ten later commits`],
          answer: 1,
          explain: `You can revert any commit, not only the last one. If later commits changed the same lines, Git asks you to resolve a conflict first.` }
      ]
    },

    stash: {
      idea: `<p>You are halfway through something when an urgent fix comes in on another branch. Your work is not ready to commit, and switching would carry it along or be refused.</p><p><code>git stash</code> puts your uncommitted changes to tracked files, the files Git already follows, on a shelf, and leaves your files matching the last commit. Make the fix, come back, and <code>git stash pop</code> puts the changes back and removes them from the shelf.</p><p>New files Git does not track yet stay behind unless you add <code>-u</code>.</p>`,
      analogy: `Stashing parks your half-loaded train on a siding so the track is clear, and pulls it back out when you return.`,
      commands: [
        [`git stash`, `shelves your uncommitted changes and cleans your files`],
        [`git stash list`, `shows what is on the shelf`],
        [`git stash pop`, `puts the newest entry back and removes it`]
      ],
      watch: `Watch the Files panel: your edited files turn clean and a Stash shelf appears below them, then empties again when you pop.`,
      warmup: [
        { q: `What does <code>git stash</code> do with your uncommitted edits?`,
          choices: [`Saves them on a shelf and cleans your working folder`, `Sends them to GitHub`, `Throws them away`],
          answer: 0,
          explain: `The stash keeps your changes safe outside the branch, so you can switch freely. <code>git stash pop</code> brings them back.` },
        { q: `You stashed your work on <code>feature/menu</code>, then fixed a bug on main. Where should you be when you run <code>git stash pop</code>?`,
          choices: [`Still on main, where you made the fix`, `Back on feature/menu, where the work belongs`, `Anywhere, because pop also switches back for you`],
          answer: 1,
          explain: `<code>git stash pop</code> applies the changes to whatever branch you are on. Switch back to the branch the work belongs to first.` }
      ]
    },

    reflog: {
      idea: `<p>Deleting a branch does not delete its commits. It only removes the label, so no branch leads to them anymore.</p><p>Git keeps a local diary of every place HEAD, your “you are here” marker, has been: the <b>reflog</b>. <code>git reflog</code> lists it newest first, as <code>HEAD@{0}</code>, <code>HEAD@{1}</code> and so on, each with a hash and what happened there.</p><p>Find the lost commit and put a new branch on it. The reflog is never pushed, and old entries expire, so rescue work early.</p>`,
      analogy: `The reflog is the driver’s logbook: every station HEAD stopped at is written down, so a station that lost its line can still be found and reconnected.`,
      commands: [
        [`git reflog`, `lists every place HEAD has been, newest first`],
        [`git branch <name> <commit>`, `puts a new branch label on that commit`]
      ],
      watch: `Watch the ghost stations on the map: they are the lost commits, and once a branch points at them again their line turns solid.`,
      warmup: [
        { q: `You deleted a branch by mistake. What happened to its commits?`,
          choices: [`They were erased at once`, `They moved onto main`, `They still exist, but no branch leads to them`],
          answer: 2,
          explain: `A branch is only a label. Deleting it removes the label; the commits stay, and the reflog still lists them for a while.` },
        { q: `Yesterday you deleted <code>feature/maps</code> with <code>git branch -D</code>. Today you need it back. What does <code>git reflog</code> give you?`,
          choices: [`The hash of the last commit you made on it`, `Nothing, because deleted branches leave no trace`, `A copy of the branch from GitHub`],
          answer: 0,
          explain: `Each commit you made moved HEAD, so the reflog lists it with its hash. Put a branch on that hash and the line is back.` }
      ]
    },

    /* ------------------------------------------------ Pro toolkit */
    bisect: {
      idea: `<p>A bug appeared somewhere between a version that worked and today. Checking every commit one by one is slow.</p><p><code>git bisect</code> runs a binary search: you name one bad commit and one good one, and Git checks out the commit halfway between. You test it and answer <code>git bisect good</code> or <code>git bisect bad</code>. Each answer halves the suspects, until Git names the first bad commit.</p><p>If a command can tell good from bad, <code>git bisect run</code> does every step. <code>git bisect reset</code> takes you back.</p>`,
      analogy: `Bisect is a fault-finding crew: it inspects the station halfway along the suspect stretch, and each verdict rules out half of the track.`,
      commands: [
        [`git bisect start`, `begins the search; then mark one bad and one good`],
        [`git bisect run <command>`, `tests each step for you with that command`],
        [`git bisect reset`, `ends the search and returns you to your branch`]
      ],
      watch: `Watch the red HEAD pin jump between stations as Git halves the range, with a Bisecting banner in the Files panel, until the terminal names the first bad commit.`,
      warmup: [
        { q: `You marked one good commit and one bad one. What does Git do next?`,
          choices: [`Reverts every commit between them`, `Checks out the commit halfway between them`, `Shows who wrote each line`],
          answer: 1,
          explain: `Bisect tests the middle first. Your answer rules out half of the range, and Git jumps to the middle of what is left.` },
        { q: `Bisect checks out a commit, and <code>npm test</code> fails there. What do you answer?`,
          choices: [`<code>git bisect good</code>`, `<code>git bisect reset</code>`, `<code>git bisect bad</code>`],
          answer: 2,
          explain: `A failing test means the bug is already here, so this commit is bad. Git then searches only the older half.` }
      ]
    },

    blame: {
      idea: `<p>Before you change a line that looks odd, it helps to know why it is there and whom to ask.</p><p><code>git blame</code> followed by a file name prints every line of the file next to the short hash, author and date of the last commit that changed it. <code>git show</code> with that hash shows the whole change and its message.</p><p>“Last” is the key word: blame names whoever touched the line most recently, not always the person who first wrote it.</p>`,
      analogy: `Blame is the maintenance log for each piece of track: it names the last crew that worked on it, not the crew that first laid it.`,
      commands: [
        [`git blame <file>`, `shows the last commit and author of every line`],
        [`git show <commit>`, `shows that commit’s full change and message`]
      ],
      watch: `Nothing moves on the map, because blame only reads: look at the terminal, where each line of the file starts with a hash and an author’s name in brackets.`,
      warmup: [
        { q: `What does <code>git blame</code> show for each line of a file?`,
          choices: [`The last commit that changed it, with its author and date`, `Every commit that ever changed it`, `Whether the line contains a bug`],
          answer: 0,
          explain: `Blame shows one commit per line: the most recent one that touched it. <code>git log</code> on the file shows the longer story.` },
        { q: `Ana wrote <code>const LIMIT = 5;</code>. A month later Ben changed it to <code>10</code>. Whose name does <code>git blame</code> show on that line?`,
          choices: [`Ana’s`, `Ben’s`, `Both, side by side`],
          answer: 1,
          explain: `Blame shows only the last change to each line, so Ben’s edit hides Ana’s. Her version is still in the history, one commit further back.` }
      ]
    },

    'alias-tag': {
      idea: `<p>An <b>alias</b> is your own short name for a Git command. <code>git config --global alias.st status</code> saves one in your personal settings, and from then on <code>git st</code> runs <code>git status</code>. Put a value with spaces in quotes.</p><p>A <b>tag</b> is a name for one commit that never moves, unlike a branch. A lightweight tag is only that name. An annotated tag, made with <code>-a</code>, also stores a message, the tagger and a date, so releases use it.</p>`,
      analogy: `An alias is a speed-dial for a route you take every day, and a tag is a plaque bolted to one station, saying when and why it mattered.`,
      commands: [
        [`git config --global alias.<name> "<command>"`, `saves a short name for a Git command`],
        [`git tag -a <name> -m "<message>"`, `marks HEAD with an annotated tag`],
        [`git show <tag>`, `shows the tag’s message, tagger and date`]
      ],
      watch: `Watch the station HEAD is on: a tag label appears beside it, and it stays there when new commits move the branch on.`,
      warmup: [
        { q: `What does an annotated tag store that a lightweight tag does not?`,
          choices: [`A copy of every file`, `A message, the tagger and a date`, `A list of all branches`],
          answer: 1,
          explain: `A lightweight tag is only a name for a commit. An annotated tag is a full object with a message, the tagger and a date, which is what you want for a release.` },
        { q: `You ran <code>git config --global alias.co switch</code>. What does <code>git co main</code> run?`,
          choices: [`<code>git switch main</code>`, `<code>git commit main</code>`, `Nothing until you restart the terminal`],
          answer: 0,
          explain: `Git swaps the alias for its value and keeps the rest of the line. A global alias works at once, in every repository on your computer.` }
      ]
    }
  }
}),
/* Remotes, GitHub collaboration */
({
  chapters: {
    remote: {
      idea: `<p>Git keeps the whole history on your laptop, but a team needs one shared copy. A <b>remote</b> is another copy of the same repository, usually on GitHub. You push your commits up to it and fetch your teammates’ commits down, so everyone builds on the same history.</p>`,
      analogy: `Every clone is a full copy of the network, and GitHub is the central depot where the team drops off new stations and picks up everyone else’s.`,
      youWill: [
        `You can clone a repository and see where origin points.`,
        `You can push, fetch and pull without losing anyone’s commits.`,
        `You can fix a rejected push and force-push safely.`
      ],
      art: 'remote'
    },
    github: {
      idea: `<p>GitHub adds teamwork on top of Git. An <b>issue</b> tracks a problem, and a <b>pull request</b> proposes merging your branch into main, while reviews and automated checks decide when it is ready. A <b>fork</b>, your own copy of someone else’s repository, lets you contribute where you cannot push, and a <b>release</b> marks a finished version.</p>`,
      analogy: `A pull request is your request to join a new line to main: teammates inspect the track, automated checks show a red or green signal, and then someone opens the junction.`,
      youWill: [
        `You can track work with issues and open pull requests.`,
        `You can handle reviews, failing checks and the three merge methods.`,
        `You can contribute through a fork and publish a release.`
      ],
      art: 'pull-request'
    }
  },
  lessons: {
    /* ---------------- Remotes ---------------- */
    clone: {
      idea: `<p>Your team’s repository already lives on GitHub. <code>git clone</code> copies it to your computer, every commit, branch and tag, into a new folder named after the repository.</p><p>Clone also adds a <b>remote</b>, a short name for the address you cloned from, called <code>origin</code>. It creates <code>origin/main</code>, Git’s record of where main was on GitHub, and a local <code>main</code> for you to work on.</p><p><code>git remote -v</code> shows each remote with its fetch and push address.</p>`,
      analogy: `Cloning builds an exact copy of the whole network on your laptop, with a signpost called origin pointing back to the depot it came from.`,
      commands: [
        [`git clone <url>`, `copies a repository and its whole history`],
        [`git remote -v`, `lists remotes with their fetch and push addresses`]
      ],
      watch: `Once you are inside the new folder, the map shows the copied stations with main and origin/main on the same last station, and the Local / Remote switch lets you flip to GitHub’s copy.`,
      warmup: [
        { q: `What does <code>git clone</code> give you?`,
          choices: [`Only the latest version of the files, without history`, `A full copy of the repository and a remote called <code>origin</code>`, `A link to GitHub that downloads each file when you open it`],
          answer: 1,
          explain: `Clone copies every commit and saves the source address under the name <code>origin</code>, so you can push and fetch later.` },
        { q: `From your home folder you clone <code>https://github.com/acme/shop.git</code>. Where are the files now?`,
          choices: [`Directly in your home folder, mixed with your other files`, `Nowhere yet: clone only links to GitHub until you pull`, `In a new folder called <code>shop</code>`],
          answer: 2,
          explain: `Clone makes a new folder named after the repository. Step into it with <code>cd shop</code> before you run Git commands there.` }
      ]
    },

    push: {
      idea: `<p>New commits stay on your laptop until you send them. <code>origin/main</code> is a <b>remote-tracking branch</b>: your own record of where main was on GitHub the last time you talked to it.</p><p><code>git status</code> compares your main with that record and says “ahead of origin/main” when you have commits to send.</p><p><code>git push</code> uploads them, moves main on GitHub, and moves <code>origin/main</code> to match. After a clone, main already has an <b>upstream</b>, the remote branch it is linked to, so plain <code>git push</code> needs no arguments.</p>`,
      analogy: `A new station on your laptop is invisible to the team until you push it to the depot, where everyone’s next fetch will find it.`,
      commands: [
        [`git status`, `shows how far ahead or behind origin/main you are`],
        [`git push`, `sends your commits to the branch’s upstream on the remote`]
      ],
      watch: `Before the push, the origin/main label sits one station behind main; after it, the label jumps forward onto main’s station and the GitHub panel’s small map gains your station too.`,
      warmup: [
        { q: `What is <code>origin/main</code>?`,
          choices: [`Your local record of where main was on GitHub when you last fetched, pulled or pushed`, `A live view of main on GitHub that updates by itself`, `A backup copy of your local main`],
          answer: 0,
          explain: `It is a reference in your own repository. It moves only when you talk to the remote, so it can be out of date.` },
        { q: `<code>git status</code> says your branch is ahead of origin/main by 2 commits. What does that mean?`,
          choices: [`GitHub has 2 commits you need to pull`, `Your files have 2 unsaved changes`, `You have 2 commits that origin/main does not have yet`],
          answer: 2,
          explain: `Ahead means you have commits that origin/main lacks. <code>git push</code> sends them and brings the two back in line.` }
      ]
    },

    'fetch-pull': {
      idea: `<p>Teammates push while you work, and your laptop only learns about it when you ask. <code>git fetch</code> downloads their commits and moves <code>origin/main</code>, your record of main on GitHub. Your own branches and files do not change, so fetching is always safe.</p><p>Look before you take: <code>git log main..origin/main</code> lists the commits that origin/main has and main lacks.</p><p><code>git pull</code> is fetch plus integrate. With no local commits of your own, that is a <b>fast-forward</b>: main just slides forward to the newest commit.</p>`,
      analogy: `Fetching updates your arrivals board with the stations teammates added; pulling also extends your own line to reach them.`,
      commands: [
        [`git fetch`, `downloads new commits and moves origin/main only`],
        [`git log main..origin/main`, `lists commits on origin/main that main lacks`],
        [`git pull`, `fetches, then merges or rebases into your branch`]
      ],
      watch: `After the fetch, origin/main jumps ahead onto dotted stations that your main does not include yet; after the pull, main and the red pin slide forward onto them.`,
      warmup: [
        { q: `Right after <code>git fetch</code>, which of these has moved?`,
          choices: [`origin/main`, `Your local main`, `The files in your working folder`],
          answer: 0,
          explain: `Fetch only updates remote-tracking branches such as origin/main. Your branches and files wait until you merge, rebase or pull.` },
        { q: `You fetched, and <code>git log main..origin/main</code> lists two commits. You have no new commits of your own. What will <code>git pull</code> do?`,
          choices: [`Create a merge commit joining the two lines`, `Fast-forward main onto the two new commits`, `Refuse, because the branches have diverged`],
          answer: 1,
          explain: `Main has nothing that origin/main lacks, so Git just slides main forward. A merge commit is only needed when both sides have new commits.` }
      ]
    },

    rejected: {
      idea: `<p>You try to push, but a teammate pushed to the same branch first. GitHub <b>rejects</b> your push, because accepting it would drop their commits from the branch. The message says “fetch first”: the remote has work you have not fetched.</p><p>Integrate, then push again. <code>git pull --rebase</code> fetches their commits and replays yours on top, with new hashes (commit IDs), so history stays one straight line. A pull that merges instead adds a merge commit, a commit that joins two lines.</p><p>Forcing the push would delete their work.</p>`,
      analogy: `The platform at the end of main is already taken by a teammate’s new station, so you add yours after it instead of knocking theirs off the line.`,
      commands: [
        [`git push`, `refused when the remote has commits you lack`],
        [`git pull --rebase`, `fetches, then replays your commits on top of theirs`]
      ],
      watch: `The terminal shows the push rejected with “fetch first”; after the rebase, your station reappears after the teammate’s with a new hash, and the old one fades to a dashed ghost.`,
      warmup: [
        { q: `Why does GitHub reject a push with “fetch first”?`,
          choices: [`Your internet connection dropped`, `The branch on GitHub has commits you do not have, and your push would drop them`, `You forgot to stage your files`],
          answer: 1,
          explain: `A push is accepted only if it adds to the branch on GitHub. If someone pushed first, you must bring their commits in before yours can follow.` },
        { q: `Your push to main was rejected, and the team wants history without merge commits. What do you run before pushing again?`,
          choices: [`git pull --rebase`, `git push --force`, `git pull --no-rebase`],
          answer: 0,
          explain: `<code>--rebase</code> replays your commits after the teammate’s, keeping a straight line. <code>--no-rebase</code> adds a merge commit, and <code>--force</code> would delete their commit from GitHub.` }
      ]
    },

    upstream: {
      idea: `<p>A branch you create exists only on your laptop until you push it. Its <b>upstream</b> is the remote branch it is linked to, and a new branch has none, so plain <code>git push</code> stops with “has no upstream branch”.</p><p><code>git push -u origin</code> plus the branch name creates the branch on GitHub and records the link. From then on, plain <code>git push</code> and <code>git pull</code> know where to go, and <code>git status</code> reports ahead and behind.</p><p><code>git branch -vv</code> shows each branch’s upstream in square brackets.</p>`,
      analogy: `The first push with -u opens your new line on the shared network and links your copy to it, so later pushes and pulls need no directions.`,
      commands: [
        [`git push -u origin <branch>`, `creates the branch on the remote and sets its upstream`],
        [`git branch -vv`, `shows each branch’s upstream and how far ahead it is`]
      ],
      watch: `After the push, a new origin/feature/newsletter label appears on the same station as your branch, and the GitHub panel lists the branch on GitHub.`,
      warmup: [
        { q: `What is a branch’s upstream?`,
          choices: [`The commit the branch started from`, `The remote branch it is linked to for push and pull`, `The newest commit on main`],
          answer: 1,
          explain: `The upstream tells plain <code>git push</code> and <code>git pull</code> where to go, and lets <code>git status</code> count ahead and behind.` },
        { q: `You made the branch <code>fix-menu</code>, and plain <code>git push</code> fails with “has no upstream branch”. What do you run?`,
          choices: [`git remote add origin fix-menu`, `git pull`, `git push -u origin fix-menu`],
          answer: 2,
          explain: `<code>-u</code> creates fix-menu on origin and remembers it as the upstream. Pulling cannot help, because the branch does not exist on GitHub yet.` }
      ]
    },

    'remote-add': {
      idea: `<p>Not every project starts on GitHub. A repository that began on your laptop has no <b>remote</b>, a named address of another copy, so there is nowhere to push.</p><p><code>git remote add origin</code> followed by a URL gives that address a short name. Nothing is uploaded yet: it only saves the link. Calling it <code>origin</code> is a convention, not a rule.</p><p>Then push main with <code>-u</code>, so it appears on GitHub and becomes main’s upstream, the remote branch it tracks. Your commits arrive with their whole history.</p>`,
      analogy: `Your network was built in isolation; adding a remote lays the track to the depot, and the first push sends every station along it.`,
      commands: [
        [`git remote add origin <url>`, `names a remote address; uploads nothing yet`],
        [`git push -u origin main`, `uploads main and makes origin/main its upstream`]
      ],
      watch: `The GitHub panel starts with an empty repository; after the push, it lists main, and an origin/main label appears on main’s last station on your map.`,
      warmup: [
        { q: `What does <code>git remote add origin</code> with a URL do?`,
          choices: [`Uploads your commits to that address`, `Clones the repository at that address`, `Saves the address under the name origin`],
          answer: 2,
          explain: `It only records a name for the address. Nothing travels until you push or fetch.` },
        { q: `Your project has two commits, and you just created an empty GitHub repository for it and added it as origin. What comes next?`,
          choices: [`Push main with <code>-u</code>`, `Clone the empty repository`, `Pull main from origin`],
          answer: 0,
          explain: `Pushing with <code>-u</code> uploads main and links it to origin/main. Cloning or pulling an empty repository brings you nothing.` }
      ]
    },

    'force-lease': {
      idea: `<p>Rebasing a pushed branch gives its commits new IDs. Your branch and the copy on GitHub have now <b>diverged</b>: each has commits the other lacks, so a normal push is refused.</p><p>Overwriting a remote branch is fine only when nobody else works on it. <code>--force</code> overwrites blindly, even a teammate’s new commits. <code>--force-with-lease</code> first checks that the branch on GitHub is still where your record of it, such as origin/feature, says. If someone pushed since, it refuses and nothing is lost.</p><p>Never force-push main or any shared branch.</p>`,
      analogy: `--force-with-lease replaces your old track at the depot only after checking that nobody has added a station to it since you last looked.`,
      commands: [
        [`git status`, `says your branch and its remote copy have diverged`],
        [`git push --force-with-lease`, `replaces the remote branch if unchanged since you last fetched`]
      ],
      watch: `Before the push, your old station hangs on a dotted line held only by the origin/feature/search label; after it, that label joins your rebased station and the old one fades to a dashed ghost.`,
      warmup: [
        { q: `Why is <code>--force-with-lease</code> safer than <code>--force</code>?`,
          choices: [`It refuses if the remote branch changed since you last fetched it`, `It merges the remote commits in first`, `It asks a teammate to approve the push`],
          answer: 0,
          explain: `<code>--force</code> overwrites whatever is there. The lease compares the branch on GitHub with your remote-tracking branch first, so commits you have not seen are not thrown away.` },
        { q: `You rebased your own pushed branch, and <code>git push</code> is refused because the branches have diverged. Nobody else uses it. What now?`,
          choices: [`Pull, then push`, `Push with <code>--force-with-lease</code>`, `Delete the branch on GitHub and start again`],
          answer: 1,
          explain: `This is the one case for a force push: the branch is yours alone. Pulling would mix the old, pre-rebase commits back into your branch.` }
      ]
    },

    /* ---------------- GitHub collaboration ---------------- */
    issue: {
      idea: `<p>An <b>issue</b> is a numbered conversation on GitHub about one bug, idea or task. It gives the team one place to agree on the problem before anyone writes a fix.</p><p><code>gh</code>, GitHub’s command-line tool, creates one from the terminal. Give it a clear title and a body that says what goes wrong and where.</p><p>Each issue gets a number, such as #2. Later, a pull request, a proposed change, that says <code>Fixes #2</code> closes the issue when it is merged into main.</p>`,
      analogy: `An issue is a fault report pinned to the station noticeboard: numbered, discussed, and taken down when the repair that names it is merged.`,
      commands: [
        [`gh issue create --title "<title>" --body "<text>"`, `opens a new issue on GitHub`],
        [`gh issue list`, `lists the open issues with their numbers`]
      ],
      watch: `The GitHub panel lists your new issue with its number, next to the issue a teammate opened earlier.`,
      warmup: [
        { q: `What is a GitHub issue for?`,
          choices: [`Tracking a bug, idea or task as a numbered conversation`, `Storing a copy of your code`, `Running your tests on every push`],
          answer: 0,
          explain: `Issues hold the discussion about work to be done. The code itself lives in commits, and tests run in automated checks.` },
        { q: `You report a broken login page. Which title helps the team most?`,
          choices: [`Bug`, `Please fix ASAP`, `Login button does nothing in Safari`],
          answer: 2,
          explain: `A good title names the problem and where it happens, so people can find it and spot duplicates. Details go in the body.` }
      ]
    },

    'pull-request': {
      idea: `<p>Teams keep main working by never committing to it directly. In <b>GitHub Flow</b> you branch from main, commit, push the branch, and open a <b>pull request</b>: a request to merge your branch into main, showing its changes, discussion and checks on one page.</p><p>Write <code>Fixes #1</code> in its description, and merging it closes issue 1.</p><p>Here every pull request runs <b>CI</b> (continuous integration): an automated workflow that runs the tests and reports a green or red check.</p>`,
      analogy: `Instead of laying track straight onto the main line, you build a branch line beside it and ask for a junction: that request is the pull request.`,
      commands: [
        [`git push -u origin <branch>`, `publishes your branch so a pull request can use it`],
        [`gh pr create --title "<title>" --body "<text>"`, `opens a pull request from your current branch`],
        [`gh pr checks`, `shows whether the automated checks pass`]
      ],
      watch: `In the GitHub panel your pull request appears with CI running, then CI passed, next to issue #1 that it will close once merged.`,
      warmup: [
        { q: `What is a pull request?`,
          choices: [`A command that downloads commits, like <code>git pull</code>`, `A request to merge your branch into another, with review and checks`, `A copy of someone else’s repository`],
          answer: 1,
          explain: `Despite the name, it is not <code>git pull</code>. It proposes merging your branch into a target branch such as main, and collects the discussion and checks.` },
        { q: `Your pull request fixes issue 5. What should its description say so that merging closes the issue?`,
          choices: [`Related to #5`, `See issue 5`, `Fixes #5`],
          answer: 2,
          explain: `Only linking keywords such as fixes, closes or resolves close the issue, and only when the pull request is merged into the default branch.` }
      ]
    },

    review: {
      idea: `<p>On a <b>protected branch</b>, GitHub blocks merging until its rules are met, for example one approving review. A reviewer can comment, approve, or <b>request changes</b>, which blocks the merge until they approve.</p><p>You do not open a new pull request to answer. A pull request follows its branch: commit the fix on the same branch, push, and the pull request updates itself.</p><p>Once approved, merge it. <code>--squash</code> turns all its commits into one on main, and <code>--delete-branch</code> removes the finished branch.</p>`,
      analogy: `A review is the inspection before new track opens: if the inspector asks for changes, you repair that same track and call them back rather than building another.`,
      commands: [
        [`gh pr view <number>`, `shows the pull request with its reviews`],
        [`git push`, `adds your fix to the open pull request`],
        [`gh pr merge <number> --squash --delete-branch`, `merges as one commit, then deletes the branch`]
      ],
      watch: `In the GitHub panel, the review tag goes from changes requested to approved a moment after your push, and only then will the merge go through.`,
      warmup: [
        { q: `On a branch that needs an approving review, a reviewer picks <b>Request changes</b>. What happens to the pull request?`,
          choices: [`It is closed, and you must open a new one`, `It merges anyway once the checks are green`, `It stays open, but merging is blocked until the reviewer approves`],
          answer: 2,
          explain: `Request changes is a blocking verdict. You push fixes to the same branch, and the reviewer looks again.` },
        { q: `A reviewer asks you to rename a variable in your open pull request. What do you do?`,
          choices: [`Close it and open a new pull request with the change`, `Commit the change on the same branch and push`, `Ask the reviewer to edit main directly`],
          answer: 1,
          explain: `A pull request follows its branch, so new commits you push appear in the same pull request, next to the earlier discussion.` }
      ]
    },

    strategies: {
      idea: `<p>GitHub can merge a pull request in three ways, and each leaves a different shape on main.</p><p><b>Merge commit</b> keeps every commit of the branch and adds a junction commit with two parents. <b>Squash</b> turns the whole pull request into one new commit. <b>Rebase</b> replays each commit on top of main, one by one, with new hashes (commit IDs) and no junction.</p><p>The merge happens on GitHub, so your laptop does not see it until you pull.</p>`,
      analogy: `A merge commit builds a junction where the branch line joins, squash replaces the whole branch with one new station, and rebase rebuilds copies of each station at the end of main.`,
      commands: [
        [`gh pr merge <number> --merge`, `keeps all commits and adds a merge commit`],
        [`gh pr merge <number> --squash`, `combines the pull request into one new commit`],
        [`gh pr merge <number> --rebase`, `replays each commit onto main, no merge commit`]
      ],
      watch: `Each merge shows in the GitHub panel as merged with its method; after you pull, compare the shapes on your map: a junction, a single squashed station, and rebased copies in a straight row.`,
      warmup: [
        { q: `Which method keeps every commit of the branch and adds a commit with two parents?`,
          choices: [`Squash`, `Rebase`, `Merge commit`],
          answer: 2,
          explain: `A merge commit joins the two lines like a junction. Squash and rebase both leave main as a straight line.` },
        { q: `A pull request has three commits: “Add reviews”, “wip” and “Fix typo”. The team wants one tidy commit on main. Which method fits?`,
          choices: [`Squash and merge`, `Rebase and merge`, `Create a merge commit`],
          answer: 0,
          explain: `Squash combines all three into one new commit, so “wip” never reaches main. Rebase and a merge commit both keep all three.` }
      ]
    },

    'ci-fail': {
      idea: `<p><b>CI</b> (continuous integration) runs the tests automatically on each push to a pull request and reports a <b>check</b>: green for pass, red for fail. When main is <b>protected</b> by a rule that checks must pass, a red check blocks the merge, and you cannot push to main directly.</p><p>Don’t guess. Read the failing check first: it names the test that failed and why.</p><p>Fix the code on the same branch and push. The push starts a new run, and once it turns green, the pull request can merge.</p>`,
      analogy: `CI is the signal at the junction: red keeps your train out of main until you repair the fault on your own line and the signal turns green.`,
      commands: [
        [`gh pr checks`, `shows each check’s result for the pull request`],
        [`gh run view`, `shows a workflow run and what failed`],
        [`gh pr merge <number> --merge`, `merges once the required checks pass`]
      ],
      watch: `In the GitHub panel the pull request shows CI failed, then CI running after your push, then CI passed; only then does the merge go through.`,
      warmup: [
        { q: `What does a red check on a pull request mean?`,
          choices: [`A reviewer rejected it`, `An automated check, such as the tests, failed on its latest commit`, `The branch was deleted`],
          answer: 1,
          explain: `Checks come from automated workflows such as CI. Reviews are separate: a pull request can be approved and still red.` },
        { q: `Main requires passing checks, and your pull request’s tests fail. What gets it merged?`,
          choices: [`Push your commit straight to main instead`, `Close the pull request and open it again`, `Fix the code on the same branch, push, and wait for green`],
          answer: 2,
          explain: `A new push starts a new CI run on the same pull request. Protected main refuses direct pushes, and reopening does not change the code.` }
      ]
    },

    fork: {
      idea: `<p>You cannot push to most open source projects, and that is normal. A <b>fork</b> is your own copy of their repository on GitHub, under your account, where you can push freely.</p><p>The usual setup has two remotes: <code>origin</code> is your fork, where you push, and <code>upstream</code> is the original project, where you fetch the latest changes. <code>gh repo fork</code> with <code>--clone</code> forks, clones your fork and sets up both.</p><p>You push a branch to your fork, then open a pull request asking the original project to take it.</p>`,
      analogy: `You cannot lay track on another city’s network, so you copy it into your own yard, make the change there, and send them a request to connect it.`,
      commands: [
        [`gh repo fork <owner>/<repo> --clone`, `forks to your account, clones it and adds upstream`],
        [`git push -u origin <branch>`, `pushes your branch to your fork`],
        [`gh pr create`, `opens a pull request back to the original project`]
      ],
      watch: `The GitHub panel shows the original project as read-only for you, then your fork beside it, and finally your pull request listed under the original project.`,
      warmup: [
        { q: `What is a fork?`,
          choices: [`A branch inside the original repository`, `Your own copy of someone else’s repository, on GitHub under your account`, `A clone on your laptop without history`],
          answer: 1,
          explain: `A fork lives on GitHub under your account, so you can push there. A clone is the copy on your laptop.` },
        { q: `You cloned your fork and fixed a typo on a branch. Where do you push it?`,
          choices: [`To origin, your fork`, `To upstream, the original project`, `Nowhere: open the pull request first`],
          answer: 0,
          explain: `You can only push to your fork. The pull request then asks the original project to take the branch from there.` }
      ]
    },

    'sync-fork': {
      idea: `<p>A fork does not follow the original project by itself. When <code>upstream</code>, the remote for the original project, moves on, your fork on GitHub and your local clone both fall behind.</p><p>Syncing is fetch, integrate, push. <code>git fetch upstream</code> downloads the new commits and moves <code>upstream/main</code>. Merging that into your main is a <b>fast-forward</b> if you never commit on main: it just slides forward. Then push main to <code>origin</code> so your fork matches too.</p><p>That is why new work belongs on branches.</p>`,
      analogy: `Your fork is a copy of another city’s map that never updates itself, so you collect their new stations from upstream and then post them to your own copy on GitHub.`,
      commands: [
        [`git fetch upstream`, `downloads the original project’s new commits`],
        [`git merge upstream/main`, `fast-forwards your main to the original’s main`],
        [`git push origin <branch>`, `sends a local branch to your fork`]
      ],
      watch: `After the fetch, upstream/main jumps ahead onto dotted stations; after the merge, main slides onto them, and the GitHub panel shows your fork catching up once you push.`,
      warmup: [
        { q: `You want the newest commits of the original project. Which remote do you fetch from?`,
          choices: [`origin, your fork`, `upstream, the original project`, `Either: they always hold the same commits`],
          answer: 1,
          explain: `origin is your fork, which changes only when you push to it. upstream is the project everyone contributes to, so the news is there.` },
        { q: `You fetched upstream and merged upstream/main into your main. Is your fork on GitHub up to date now?`,
          choices: [`Yes, merging updates the fork automatically`, `Yes, because fetch also pushes`, `No, not until you push main to origin`],
          answer: 2,
          explain: `Fetch and merge only change your laptop. Your fork is a separate repository on GitHub, so it needs a push.` }
      ]
    },

    release: {
      idea: `<p>A <b>tag</b> is a fixed name for one commit, such as <code>v1.0.0</code>. Unlike a branch, it never moves. An <b>annotated</b> tag, made with <code>-a</code> and a message, also stores who tagged it and when, so use it for releases.</p><p>Tags do not travel with a normal <code>git push</code>: push each one by name, or all of them with <code>--tags</code>.</p><p>A GitHub <b>release</b> is built on a tag that is on GitHub, and adds a title, release notes and downloadable files.</p>`,
      analogy: `A tag is the plaque unveiled on opening day: fixed to one station for good, while the line keeps growing past it.`,
      commands: [
        [`git tag -a <version> -m "<message>"`, `creates an annotated tag on the current commit`],
        [`git push origin <tag>`, `sends one tag to GitHub`],
        [`gh release create <tag>`, `publishes a GitHub release for that tag`]
      ],
      watch: `A tag label pins itself to main’s last station on the map, and once you publish, the GitHub panel lists the release under Releases.`,
      warmup: [
        { q: `How is a tag different from a branch?`,
          choices: [`A tag stays on one commit; a branch moves forward as you commit`, `A tag can hold uncommitted files`, `A tag is stored only on GitHub`],
          answer: 0,
          explain: `A branch follows your new commits. A tag marks one commit for good, which is what a release needs.` },
        { q: `You created the tag v2.1.0 and ran <code>git push</code>, but the tag is not on GitHub. Why?`,
          choices: [`Tags must be created on GitHub first`, `A normal push sends branches, not tags`, `A tag needs a release before it can be pushed`],
          answer: 1,
          explain: `Push it by name with <code>git push origin v2.1.0</code>, or every tag with <code>git push --tags</code>.` }
      ]
    },

    'rush-hour': {
      idea: `<p>Real work gets interrupted. When an urgent bug lands mid-feature, park your unfinished edits with <code>git stash</code>, which shelves them and cleans your working folder.</p><p>A <b>hotfix</b>, a small urgent fix, follows the usual flow: branch from the latest main, commit, push, open a pull request that closes the issue, and merge it when the checks are green.</p><p>Back on your feature, <code>git rebase main</code> replays its commits on top of the fixed main, and <code>git stash pop</code> brings your edits back.</p>`,
      analogy: `At rush hour you move your half-loaded train into a siding, repair the main line first, then run your line again from the repaired track.`,
      commands: [
        [`git stash`, `shelves uncommitted edits and cleans the working folder`],
        [`git stash pop`, `brings back the newest shelved edits`],
        [`git rebase main`, `replays your branch on top of main`]
      ],
      watch: `Follow the red pin as it leaves feature/search for the hotfix line and comes back; at the end, feature/search should start from the newest station on main, the one your merged pull request added.`,
      warmup: [
        { q: `What does <code>git stash</code> do with your uncommitted changes?`,
          choices: [`Commits them to a new branch`, `Deletes them so you can start over`, `Shelves them and leaves a clean working folder`],
          answer: 2,
          explain: `The stash is a temporary shelf. <code>git stash pop</code> puts the changes back and removes them from the shelf.` },
        { q: `Your hotfix is merged, and your local main is up to date. Your feature branch still starts from the old main. What puts it on top of the fix?`,
          choices: [`<code>git rebase main</code>, run on the feature branch`, `<code>git stash pop</code>`, `<code>git push --force</code> on main`],
          answer: 0,
          explain: `Rebase replays the feature’s commits after the newest commit on main. Stash pop only restores edits, and force-pushing main would rewrite shared history.` }
      ]
    }
  }
})
];
ML.CHAPTERS = Object.assign({}, ...parts.map(p => p.chapters));
ML.LESSONS = Object.assign({}, ...parts.map(p => p.lessons));
})(typeof window !== 'undefined' ? window : globalThis);
