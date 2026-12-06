// Checks Ask Hedley (js/ask.js): realistic questions reach the right card, command, lesson or note; "X vs Y" compares;
// questions about the game go to the FAQ; nonsense gets an honest "I don't know"; every concept card answers to its own
// title; answers are plain text, the same every time and fast; and a station's "how do I do this?" never quotes its hints.
// Usage: node tests/ask.test.js        V=1 prints every answer.
const ML = require('./load.js');
let fails = 0;
const bad = (where, why) => { fails++; console.log(`FAIL  ${where}: ${why}`); };
if (typeof ML.ask !== 'function') { console.log('FAIL  js/ask.js did not load'); process.exit(1); }
const key = s => s ? `${s.type}:${s.id}` : '(none)';

/* [question, what the first source may be ('a|b'), or a kind: 'compare', 'unknown'], optionally a station */
const CASES = [
  /* undo and rescue */
  ['how do I undo my last commit', 'card:reset|card:revert|card:reset-vs-revert|command:git reset|command:git revert'],
  ['undo a commit that I already pushed', 'card:revert|card:reset-vs-revert|command:git revert|lesson:revert'],
  ['how do I take back what I just did?', 'card:reset-vs-revert|card:reset|card:revert|card:reflog|card:git-restore'],
  ['unstage a file', 'card:git-restore|command:git restore|card:staging-area'],
  ['discard my changes to a file', 'card:git-restore|command:git restore|lesson:restore'],
  ['I lost a commit after a reset, how do I get it back?', 'card:reflog|command:git reflog|lesson:reflog'],
  ['git stash', 'card:stash|command:git stash'],
  ['how can I put my work aside for later without committing it', 'card:stash|command:git stash|lesson:stash'],
  ['stahs my changes', 'card:stash|command:git stash|lesson:stash'],
  ['delete untracked files', 'card:clean|command:git clean'],
  ['cancel a merge', 'card:merge-abort|command:git merge'],
  /* snapshots */
  ['what is the staging area', 'card:staging-area'],
  ['what is a commit?', 'card:commits-snapshots|lesson:first-commit'],
  ['how do I write a good commit message', 'card:commit-messages'],
  ['how do I start a new repository', 'card:repository|command:git init|lesson:init'],
  ['set my name and email', 'card:git-config|command:git config|lesson:identity'],
  ['how do I see the commit history', 'card:git-log|command:git log|lesson:history'],
  ['show what changed in my files', 'card:git-diff|command:git diff|lesson:diff'],
  ['how do I ignore files', 'card:gitignore|lesson:ignore'],
  ['.gitignore', 'card:gitignore|lesson:ignore'],
  ['rename a file', 'card:rm-mv|command:git mv|lesson:mv-rm'],
  /* branches */
  ['how to rename a branch', 'command:git branch|card:branches|lesson:branch-cleanup'],
  ['how do I delete a branch', 'command:git branch|card:branches|lesson:branch-cleanup'],
  ['create a new branch', 'card:branches|card:switch-checkout|command:git switch|command:git branch|lesson:branch'],
  ['switch to another branch', 'card:switch-checkout|command:git switch'],
  ['what is HEAD', 'card:head'],
  ['what does HEAD~2 mean?', 'card:relative-refs|lesson:relative'],
  ['detached HEAD', 'card:detached-head|lesson:detached'],
  ['what is a fast-forward merge', 'card:fast-forward|lesson:ff-merge'],
  ['how do I resolve a merge conflict', 'card:merge-conflicts|lesson:conflict'],
  ['what are the conflict markers', 'card:merge-conflicts|lesson:conflict'],
  /* rewriting history */
  ['squash my last three commits into one', 'card:interactive-rebase|lesson:squash'],
  ['rebase -i', 'card:interactive-rebase|lesson:squash|lesson:drop'],
  ['copy one commit from another branch', 'card:cherry-pick|command:git cherry-pick|lesson:cherry-pick'],
  ['git cherry-pick', 'card:cherry-pick|command:git cherry-pick'],
  ['I made a typo in my last commit message', 'card:commit-amend|command:git commit --amend|lesson:amend'],
  ['I forgot to add a file to my last commit', 'card:commit-amend|command:git commit --amend|lesson:amend'],
  /* pro toolkit */
  ['who changed this line?', 'card:blame|command:git blame|lesson:blame'],
  ['find which commit introduced a bug', 'card:bisect|command:git bisect|lesson:bisect'],
  ['create a shortcut for a git command', 'card:aliases|lesson:alias-tag'],
  ['how do I tag a release', 'card:tags|card:releases|lesson:release|command:git tag|command:gh release create'],
  /* remotes and GitHub */
  ['how do I get my teammates changes from GitHub', 'card:pull|card:fetch|command:git pull|command:git fetch|lesson:fetch-pull'],
  ['upload my commits to github', 'card:push-upstream|command:git push|lesson:push'],
  ['--force-with-lease', 'card:force-push|lesson:force-lease'],
  ['my push was rejected', 'card:non-fast-forward|lesson:rejected'],
  ['what is origin/main', 'card:remote-tracking'],
  ['how do I clone a repository', 'card:clone|command:git clone|lesson:clone'],
  ['what is a pull request', 'card:pull-requests|lesson:pull-request'],
  ['what is a fork', 'card:forks|lesson:fork'],
  ['how do I update my fork', 'card:forks|lesson:sync-fork|command:gh repo sync'],
  ['CI is failing on my pull request', 'card:github-actions|lesson:ci-fail|card:branch-protection'],
  ['how do I log in to github from the terminal', 'card:authentication|command:gh auth login'],
  /* side by side */
  ['difference between merge and rebase', 'compare'],
  ['should I merge or rebase?', 'compare'],
  ['fetch vs pull', 'compare'],
  ['reset vs revert', 'compare'],
  ['what is the difference between staging and committing', 'compare'],
  /* the game */
  ['how do I save my progress', 'faq:progress'],
  ['how do I reset my progress', 'faq:progress'],
  ['how do I start the whole game over from scratch', 'faq:progress'],
  ['delete everything and start over', 'faq:progress'],
  ['how do I move my progress to another computer', 'faq:save-code'],
  ['what does the dotted line mean', 'faq:map'],
  ['what does the red pin mean', 'faq:map'],
  ['what are the dashed grey stations on the map?', 'faq:map'],
  ['how are stars counted', 'faq:stars'],
  ['does git status count as a move?', 'faq:stars'],
  ['how do I earn xp', 'faq:xp'],
  ['how do I get a hint', 'faq:hints'],
  ['what is the night run', 'faq:night'],
  ['why is this station locked', 'faq:order'],
  ['what is the freight yard', 'faq:yard'],
  ['how does rapid fire work', 'faq:quiz'],
  ['what is the sandbox', 'faq:sandbox'],
  ['what happens when I finish every station', 'faq:finale'],
  ['what are the buildings in the town', 'faq:town'],
  ['what happens when I click the town hall', 'faq:town'],
  ['where is the story of the city', 'faq:town'],
  ['where are the videos', 'faq:primer'],
  ['how do I watch the welcome video again', 'faq:primer'],
  ['how do I turn off the explanations', 'faq:explain'],
  ['what does the undo button do', 'faq:undo'],
  ['what is the theory button for', 'faq:theory'],
  ['what are the columns in the files panel', 'faq:files'],
  ['who are you?', 'faq:hedley'],
  ['is this real git', 'faq:simulation'],
  /* typos are mended before anything reads the question */
  ['whats the diffrence between fetch and pull', 'compare'],
  ['what is the diference between merge and rebase', 'compare'],
  ['how do i fix a merge conflcit', 'card:merge-conflicts'],
  ['git comit', 'card:commits-snapshots|command:git commit'],
  ['how do i undo my last comit', 'card:reset|card:reset-vs-revert|card:commit-amend'],
  ['what is a brnach', 'card:branches'],
  /* the words people use */
  ['master', 'faq:main-master'],
  ['what is master', 'faq:main-master'],
  ['why is my branch called master', 'faq:main-master'],
  ['what is git', 'faq:git-github'],
  ['what is github', 'faq:git-github'],
  ['git vs github', 'faq:git-github'],
  ['difference between git and github', 'faq:git-github'],
  ['how to go back to an old version of a file', 'card:git-restore'],
  ['go back to an old commit', 'card:detached-head|card:relative-refs'],
  ['go back one commit', 'card:relative-refs|card:detached-head'],
  ['i commited to the wrong branch', 'faq:wrong-branch'],
  ['I made a commit on main by mistake, it should be on another branch', 'faq:wrong-branch'],
  ['undo a rebase', 'card:reflog'],
  ['undo git reset --hard', 'card:reflog'],
  ['where are my changes', 'faq:lost-changes'],
  ['my changes disappeared', 'faq:lost-changes'],
  ['how do i see branches', 'command:git branch'],
  ['list all branches', 'command:git branch'],
  ['see remote branches', 'card:remote-tracking'],
  ['git push doesnt work', 'faq:push-fails'],
  ['why cant i push', 'faq:push-fails'],
  ['accept their changes', 'card:merge-conflicts'],
  ['how to merge a pr', 'card:merge-strategies|command:gh pr merge'],
  ['commit only one file', 'card:staging-area'],
  ['changes not staged for commit', 'card:staging-area'],
  ['can i skip a station', 'faq:order'],
  ['how to save my work', 'card:commits-snapshots|command:git commit'],
  ['I messed up my last commit message', 'card:commit-amend'],
  /* Git's own messages: what they mean */
  ['nothing to commit, working tree clean', 'card:git-status'],
  ['fatal: not a git repository (or any of the parent directories): .git', 'card:repository'],
  ['error: Your local changes to the following files would be overwritten by merge', 'card:stash'],
  ['error: Your local changes to the following files would be overwritten by checkout', 'card:stash'],
  ["error: failed to push some refs to 'origin'", 'card:non-fast-forward'],
  ['! [rejected] main -> main (non-fast-forward)', 'card:non-fast-forward'],
  ['CONFLICT (content): Merge conflict in app.js', 'card:merge-conflicts'],
  ['fatal: The current branch feature has no upstream branch.', 'card:push-upstream'],
  ['git@github.com: Permission denied (publickey).', 'card:authentication'],
  ["You are in 'detached HEAD' state", 'card:detached-head'],
  ["Your branch is ahead of 'origin/main' by 2 commits.", 'card:remote-tracking'],
  ["Your branch is behind 'origin/main' by 3 commits, and can be fast-forwarded.", 'card:remote-tracking'],
  ['hint: You have divergent branches and need to specify how to reconcile them.', 'card:pull'],
  ["error: pathspec 'app.js' did not match any file(s) known to git", 'card:git-status'],
  ['fatal: refusing to merge unrelated histories', 'card:remotes'],
  ['merge: feature - not something we can merge', 'card:branches'],
  /* asked before, answered right: keep them so */
  ['it says rejected', 'card:non-fast-forward'],
  ["what's origin", 'card:remotes'],
  ['merge vs rebase', 'compare'],
  ['force push', 'card:force-push'],
  ['detached head', 'card:detached-head'],
  ['-u in git push -u', 'card:push-upstream'],
  ['clone vs fork', 'compare'],
  ['revert vs reset', 'compare'],
  ['change last commit message', 'card:commit-amend'],
  ['delete my last commit', 'card:reset'],
  /* nonsense */
  /* asked the way people ask, found by questions the table had never seen */
  ['save my work temporarily', 'card:stash|command:git stash|lesson:stash'],
  ['set username', 'card:git-config|command:git config|lesson:identity'],
  ['protect the main branch', 'card:branch-protection'],
  ['make a website with github', 'card:github-pages'],
  ['a git repo inside another repo', 'card:submodules|command:git submodule'],
  ['verified commits', 'card:signed-commits|command:git commit -S'],
  ['what is the working directory', 'card:working-tree'],
  ['change the order of commits', 'card:interactive-rebase|command:git rebase'],
  ['delete a file from the repo', 'card:rm-mv|command:git rm|lesson:mv-rm'],
  ['how to make git forget a file', 'card:rm-mv|command:git rm|card:gitignore'],
  ['I deleted a branch by accident', 'card:reflog|faq:lost-changes|command:git reflog'],
  ['update my branch with main', 'card:three-way-merge|card:rebase|card:pull'],
  ['why do I need to add before commit', 'card:staging-area|lesson:stage'],
  ['why did my commit hashes change after rebase', 'card:rebase|card:golden-rule'],
  ['how do I commit my changes', 'card:commits-snapshots|command:git commit|lesson:first-commit'],
  ['how to see who did a commit', 'card:git-log|card:blame|command:git log|card:git-show'],
  ['changes lost after I switched branch', 'card:stash|faq:lost-changes'],
  ['how to put my changes in other branch before commit', 'card:stash|card:switch-checkout|command:git switch'],
  ['pls how push to github first time', 'card:push-upstream|command:git push|lesson:push|lesson:upstream'],
  ['cherrypick', 'card:cherry-pick|command:git cherry-pick'],
  ['pullrequest', 'card:pull-requests'],
  ['is github the same as git', 'faq:git-github'],
  ['I committed on main but meant to commit on my feature branch', 'faq:wrong-branch'],
  ['git merge or git rebase which is better', 'compare'],
  ['revert or reset to undo a pushed commit', 'compare'],
  ['*** Please tell me who you are.', 'card:git-config'],
  ["fatal: a branch named 'feature' already exists", 'card:branches'],
  ['error: cannot pull with rebase: You have unstaged changes.', 'card:stash'],
  ['put my code online', 'card:push-upstream|card:github-repository|command:git push|command:gh repo create'],
  ['do I need to save', 'faq:progress'],
  ['where do I see my files', 'faq:files'],
  ['where do I see the pull requests in the game', 'faq:github-panel'],
  ['does the game send my data anywhere', 'faq:progress'],
  ['where can I practice freely', 'faq:sandbox'],
  ['make the terminal bigger', 'faq:terminal'],
  /* a question that is mostly not about Git is not answered from a lesson's story */
  ['what is the weather today', 'unknown'],
  ['write me a poem about trains', 'unknown'],
  ['how do I center a div', 'unknown'],
  ['asdkjh qwpoeiru zxmcnv', 'unknown'],
  ['what is the capital of France?', 'unknown'],
  ['purple elephants dancing on the moon', 'unknown'],
  ['how do I do this?', 'unknown'],
  /* on a station: its idea, never its solution */
  ['how do I do this?', 'lesson:stash', 'stash'],
  ['what is the solution?', 'lesson:rebase', 'rebase'],
  ['I am stuck', 'lesson:three-way', 'three-way'],
  ['what command do I type', 'lesson:stash', 'stash'],
  ['give me the answer', 'lesson:stash', 'stash'],
  ['what is a branch?', 'card:branches', 'branch']
];

const HTML = /<\/?(?:p|b|i|em|strong|code|ul|ol|li|br|a|span|div|kbd|pre|small|h\d)\b[^>]*>|&(?:lt|gt|amp|quot|#39|nbsp);/i;
const texts = a => [a.title, ...a.paragraphs, ...a.commands.flat(), a.pitfall || '', ...a.sources.map(s => s.title), ...a.related.map(s => s.title), a.action ? a.action.label : ''];
const shape = (where, a) => {
  if (!a || typeof a !== 'object') return bad(where, 'no answer');
  if (!['answer', 'compare', 'game', 'unknown'].includes(a.kind)) bad(where, `kind ${a.kind}`);
  if (typeof a.title !== 'string' || !a.title) bad(where, 'no title');
  if (!Array.isArray(a.paragraphs) || !a.paragraphs.length || a.paragraphs.some(p => typeof p !== 'string' || !p.trim())) bad(where, 'paragraphs');
  if (!Array.isArray(a.commands) || a.commands.some(c => !Array.isArray(c) || c.length !== 2 || typeof c[0] !== 'string')) bad(where, 'commands');
  if (!Array.isArray(a.sources) || !Array.isArray(a.related)) bad(where, 'sources or related');
  if (a.kind !== 'unknown' && !a.sources.length) bad(where, 'an answer without a source');
  if (typeof a.score !== 'number' || !isFinite(a.score)) bad(where, 'score');
  const html = texts(a).find(t => HTML.test(t)); if (html) bad(where, `HTML in the answer: ${html.slice(0, 80)}`);
};

/* my notes about Git itself (not about the game) answer as Git */
const GIT_NOTES = new Set(['git-github', 'main-master', 'wrong-branch', 'lost-changes', 'push-fails']);
/* the first question builds the corpus; time the rest */
let t0 = performance.now(); ML.ask('hello'); const build = performance.now() - t0;
let total = 0, n = 0, worst = 0, right = 0;
for (const [q, want, levelId] of CASES) {
  const where = `"${q}"${levelId ? ` on ${levelId}` : ''}`;
  t0 = performance.now(); const a = ML.ask(q, levelId ? { levelId } : undefined); const ms = performance.now() - t0;
  total += ms; n++; worst = Math.max(worst, ms);
  shape(where, a);
  if (process.env.V) console.log(`\n${where} → ${a.kind}, ${a.sources.map(key).join(', ') || '-'}\n  ${a.title}\n  ${a.paragraphs.join('\n  ')}\n  ${a.commands.map(c => c[0]).join(' · ')}`);
  let ok;
  if (want === 'compare') ok = a.kind === 'compare' && a.sources.length >= 2;
  else if (want === 'unknown') ok = a.kind === 'unknown' && a.related.length === 3;
  else ok = want.split('|').includes(key(a.sources[0])) && (want.startsWith('faq:') && !GIT_NOTES.has(want.slice(4)) ? a.kind === 'game' : /^(answer|compare)$/.test(a.kind));
  if (ok) right++; else bad(where, `expected ${want}, got ${a.kind} ${a.sources.map(key).join(', ') || '(no source)'}`);
}
/* side by side means both sides */
const mr = ML.ask('difference between merge and rebase');
if (!mr.sources.some(s => /merge/.test(s.id)) || !mr.sources.some(s => s.id === 'rebase')) bad('merge vs rebase', `sources ${mr.sources.map(key).join(', ')}`);
if (key(ML.ask('reset vs revert').sources[0]) !== 'card:reset-vs-revert') bad('reset vs revert', 'the card about exactly these two should lead');
/* the two sides are the two asked about, typo or not */
const fp = ML.ask('whats the diffrence between fetch and pull');
if (!['fetch', 'pull'].every(id => fp.sources.some(s => s.id === id))) bad('fetch vs pull', `sources ${fp.sources.map(key).join(', ')}`);
/* merge vs rebase warns with the golden rule */
if (!/never rewrite/i.test(mr.pitfall || '')) bad('merge vs rebase', `pitfall: ${mr.pitfall}`);
/* a typo becomes one of Git's words, never any word: master is not matter */
for (const q of ['master', 'what is master', 'git master branch']) { const a = ML.ask(q); if (texts(a).join(' ').includes('matter') || key(a.sources[0]) !== 'faq:main-master') bad(`"${q}"`, `first source ${key(a.sources[0])}`); }
/* "nothing to commit" is not git clean */
if (ML.ask('nothing to commit, working tree clean').sources.some(s => s.id === 'clean')) bad('nothing to commit', 'answered from git clean');
/* "I don't know" says so once */
const idk = ML.ask('purple elephants dancing on the moon');
if (/don.t know/i.test(idk.paragraphs[0])) bad('unknown', 'the first paragraph repeats the title');
/* a lesson's answer opens with its first sentence, not mid-thought */
for (const l of ML.LEVELS) { const a = ML.ask('', { topic: 'lesson:' + l.id }); if (/^(then|so|this|that|it|these|those)\b|^\S+ then\b/i.test(a.paragraphs[0])) bad(`lesson ${l.id}`, `opens mid-thought: ${a.paragraphs[0].slice(0, 60)}`); }

/* Git's messages as the game's own Git prints them reach the same answers */
const say = o => o.lines.map(l => l.map(x => x[1]).join('')).join('\n');
const RUNS = [
  ['rejected', ['git commit -m again'], 'card:git-status'],
  ['rejected', ['cd ..', 'git status'], 'card:repository'],
  ['stash', ['git switch main'], 'card:stash'],
  ['rejected', ['git push'], 'card:non-fast-forward'],
  ['conflict', ['git merge tagline'], 'card:merge-conflicts'],
  ['rejected', ['git switch -c topic', 'git push'], 'card:push-upstream'],
  ['detached', ['git checkout v1.0'], 'card:detached-head'],
  ['rejected', ['git status'], 'card:remote-tracking'],
  ['rejected', ['git fetch', 'git pull'], 'card:pull'],
  ['rejected', ['git add nothing.txt'], 'card:git-status'],
  ['rejected', ['git switch nowhere'], 'card:branches'],
  ['rejected', ['git merge nowhere'], 'card:branches']
];
for (const [id, cmds, want] of RUNS) {
  const w = ML.boot(ML.LEVELS.find(l => l.id === id), { instant: true });
  let o; for (const c of cmds) o = w.shell.run(c);
  const a = ML.ask(say(o)), where = `Git's output of ${cmds.join('; ')}`;
  shape(where, a);
  if (!/^Git says/.test(a.title) || key(a.sources[0]) !== want) bad(where, `expected ${want}, got "${a.title}" ${a.sources.map(key).join(', ')}`);
}

const pr = ML.ask('how do I save my progress');
if (!pr.action || pr.action.act !== 'save-copy') bad('save my progress', 'no action to copy the save code');

/* every concept card answers to its own title */
for (const c of globalThis.BL_CONTENT.cards) {
  const a = ML.ask(c.title); shape(`card title "${c.title}"`, a);
  if (key(a.sources[0]) !== 'card:' + c.id) bad(`card title "${c.title}"`, `first source ${key(a.sources[0])}`);
}

/* the same question twice gives the same answer */
for (const [q, , levelId] of CASES.slice(0, 20)) {
  const ctx = levelId ? { levelId } : undefined;
  if (JSON.stringify(ML.ask(q, ctx)) !== JSON.stringify(ML.ask(q, ctx))) bad(`"${q}"`, 'two different answers to the same question');
}

/* the corpus: cards, commands, lessons, chapters and notes, never a level's brief, hints or solution */
const corpus = ML.ask.corpus(), kinds = new Set(corpus.map(d => d.type));
for (const k of kinds) if (!['card', 'command', 'lesson', 'chapter', 'faq'].includes(k)) bad('corpus', `unexpected kind ${k}`);
if (corpus.filter(d => d.type === 'lesson').length !== ML.LEVELS.length) bad('corpus', 'one lesson per station expected');
/* a related link asks for its document by key, and gets it */
for (const d of corpus) { const a = ML.ask('', { topic: `${d.type}:${d.id}` }); if (key(a.sources[0]) !== `${d.type}:${d.id}`) bad(`topic ${d.type}:${d.id}`, `first source ${key(a.sources[0])}`); }
const plain = h => String(h).replace(/<\/?(p|b|code)>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/* on a station, nothing gives its solution away: no hint's sentences, only commands the lesson already shows (or ones
   that only look or back out, for "what now?"), and no solution step the lesson does not show */
const LOOK = new Set(['git status', 'git log --oneline --graph --all', 'git diff', 'git stash list', 'git reflog', 'git merge --abort', 'git rebase --abort', 'git cherry-pick --abort', 'git revert --abort', 'git switch -', 'undo', 'restart', 'hint']);
const spoils = (l, a, where, also) => {
  shape(where, a);
  const said = texts(a).join(' \n ');
  for (const h of l.hints || []) for (const t of plain(h).split(/(?<=[.!?])\s+/)) if (t.split(' ').length >= 6 && said.includes(t)) bad(where, `quotes a hint: ${t.slice(0, 60)}`);
  const taught = new Set((ML.LESSONS[l.id].commands || []).map(c => plain(c[0])));
  for (const c of a.commands) if (!taught.has(c[0]) && !(also && also.has(c[0]))) bad(where, `a command the lesson does not show: ${c[0]}`);
  for (const st of l.solution || []) if (typeof st === 'string' && !taught.has(st) && st.split(' ').length > 2 && said.includes(st)) bad(where, `gives a solution step: ${st}`);
};
let situations = 0;
for (const l of ML.LEVELS) {
  for (const q of ['how do I do this?', 'what command do I type?', 'give me the answer']) {
    const a = ML.ask(q, { levelId: l.id }), where = `"${q}" on ${l.id}`;
    if (key(a.sources[0]) !== 'lesson:' + l.id) bad(where, `first source ${key(a.sources[0])}`);
    spoils(l, a, where);
  }
  /* "what now?" at every step of the way, read from the station's own repository */
  const w = ML.boot(l, { instant: true }), ctx = { level: l }, steps = l.solution || [];
  for (let i = 0; i <= steps.length; i++) {
    const state = ML.ask.stateOf(w);
    for (const q of ['what now?', 'I messed up']) {
      const a = ML.ask(q, { levelId: l.id, state }), where = `"${q}" on ${l.id} after ${i} step(s)`;
      if (a.title !== 'Where you are now' || key(a.sources[0]) !== 'lesson:' + l.id) bad(where, `got "${a.title}" ${a.sources.map(key).join(', ')}`);
      spoils(l, a, where, LOOK); situations++;
    }
    if (i < steps.length) { ML.step(w, steps[i], ctx); w.pump(Infinity); }
  }
}
/* the situation is read from the repository, and the last refused command is explained */
{
  const l = ML.LEVELS.find(x => x.id === 'conflict'), w = ML.boot(l, { instant: true });
  w.shell.run('git merge tagline');
  const a = ML.ask('what now', { levelId: 'conflict', state: ML.ask.stateOf(w) }), all = a.paragraphs.join(' ');
  if (!/merge is in progress/.test(all) || !/index\.html/.test(all) || !a.commands.some(c => c[0] === 'git merge --abort')) bad('what now, mid-merge', all.slice(0, 120));
  const r = ML.LEVELS.find(x => x.id === 'rejected'), v = ML.boot(r, { instant: true }), o = v.shell.run('git push');
  const st = Object.assign(ML.ask.stateOf(v), { failed: { line: 'git push', text: say(o) } });
  const b = ML.ask('I messed up', { levelId: 'rejected', state: st });
  if (!/git push, was refused/.test(b.paragraphs.join(' ')) || !b.sources.some(s => s.id === 'non-fast-forward')) bad('I messed up, after a refused push', b.paragraphs.join(' ').slice(0, 160));
  const d = ML.LEVELS.find(x => x.id === 'detached'), u = ML.boot(d, { instant: true }); u.shell.run('git checkout v1.0');
  if (!/detached/.test(ML.ask('where am i', { levelId: 'detached', state: ML.ask.stateOf(u) }).paragraphs[0])) bad('where am i, detached', 'no word of the detached HEAD');
}

/* a follow-up stays on my last answer's topic (ctx.prev), unless it names something new; without one it is read alone */
const FOLLOW = [
  ['how do I get it back', 'card:stash', 'card:stash'],
  ['how do I use it', 'card:bisect', 'card:bisect'],
  ['is it safe', 'card:force-push', 'card:force-push'],
  ['what does it do', 'command:git fetch', 'command:git fetch'],
  ['and for a branch?', 'card:tags', 'card:branches'],
  ['what about merge', 'card:rebase', 'card:three-way-merge'],
  ['what is the staging area', 'card:stash', 'card:staging-area'],
  ['undo a commit that I already pushed', 'card:stash', 'card:revert|card:reset-vs-revert|command:git revert']
];
for (const [q, prev, want] of FOLLOW) {
  const a = ML.ask(q, { prev });
  if (!want.split('|').includes(key(a.sources[0]))) bad(`"${q}" after ${prev}`, `expected ${want}, got ${a.kind} ${key(a.sources[0])}`);
}
if (key(ML.ask('how do I get it back').sources[0]) === 'card:stash') bad('"how do I get it back" alone', 'still about the stash with no previous answer');

const avg = total / n;
if (avg > 20) bad('speed', `${avg.toFixed(1)} ms a question on average (keep it under 20)`);
console.log(fails ? `\n${fails} problem(s) in Ask Hedley` : `ask: ${right}/${CASES.length} questions to the right source, ${RUNS.length} of Git's messages, ${globalThis.BL_CONTENT.cards.length} card titles, ${ML.LEVELS.length} stations and ${situations} situations without spoilers; corpus ${corpus.length} documents built in ${build.toFixed(0)} ms, ${avg.toFixed(1)} ms a question (worst ${worst.toFixed(1)})`);
process.exit(fails ? 1 : 0);
