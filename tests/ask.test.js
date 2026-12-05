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
  ['how do I turn off the explanations', 'faq:explain'],
  ['what does the undo button do', 'faq:undo'],
  ['what is the theory button for', 'faq:theory'],
  ['what are the columns in the files panel', 'faq:files'],
  ['who are you?', 'faq:hedley'],
  ['is this real git', 'faq:simulation'],
  /* nonsense */
  ['asdkjh qwpoeiru zxmcnv', 'unknown'],
  ['what is the capital of France?', 'unknown'],
  ['purple elephants dancing on the moon', 'unknown'],
  ['how do I do this?', 'unknown'],
  /* on a station: its idea, never its solution */
  ['how do I do this?', 'lesson:stash', 'stash'],
  ['what is the solution?', 'lesson:rebase', 'rebase'],
  ['I am stuck', 'lesson:three-way', 'three-way'],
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
  else ok = want.split('|').includes(key(a.sources[0])) && (want.startsWith('faq:') ? a.kind === 'game' : a.kind !== 'unknown');
  if (ok) right++; else bad(where, `expected ${want}, got ${a.kind} ${a.sources.map(key).join(', ') || '(no source)'}`);
}
/* side by side means both sides */
const mr = ML.ask('difference between merge and rebase');
if (!mr.sources.some(s => /merge/.test(s.id)) || !mr.sources.some(s => s.id === 'rebase')) bad('merge vs rebase', `sources ${mr.sources.map(key).join(', ')}`);
if (key(ML.ask('reset vs revert').sources[0]) !== 'card:reset-vs-revert') bad('reset vs revert', 'the card about exactly these two should lead');
/* the game's own answers can open a screen */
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
for (const l of ML.LEVELS) {
  const a = ML.ask('how do I do this?', { levelId: l.id }), where = `station ${l.id}`;
  shape(where, a);
  if (key(a.sources[0]) !== 'lesson:' + l.id) bad(where, `first source ${key(a.sources[0])}`);
  /* a hint's sentences stay in the hints; the commands are the ones the lesson already shows in Theory */
  const said = texts(a).join(' \n ');
  for (const h of l.hints || []) for (const t of plain(h).split(/(?<=[.!?])\s+/)) if (t.split(' ').length >= 6 && said.includes(t)) bad(where, `quotes a hint: ${t.slice(0, 60)}`);
  const taught = new Set((ML.LESSONS[l.id].commands || []).map(c => plain(c[0])));
  for (const c of a.commands) if (!taught.has(c[0])) bad(where, `a command the lesson does not show: ${c[0]}`);
  /* and no solution step the lesson itself does not already show */
  for (const st of l.solution || []) if (typeof st === 'string' && !taught.has(st) && st.split(' ').length > 2 && said.includes(st)) bad(where, `gives a solution step: ${st}`);
}

const avg = total / n;
if (avg > 20) bad('speed', `${avg.toFixed(1)} ms a question on average (keep it under 20)`);
console.log(fails ? `\n${fails} problem(s) in Ask Hedley` : `ask: ${right}/${CASES.length} questions to the right source, ${globalThis.BL_CONTENT.cards.length} card titles, ${ML.LEVELS.length} stations without spoilers; corpus ${corpus.length} documents built in ${build.toFixed(0)} ms, ${avg.toFixed(1)} ms a question (worst ${worst.toFixed(1)})`);
process.exit(fails ? 1 : 0);
