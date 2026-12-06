// Git's edge cases: commands a player may try beyond a station's solution, each checked against what real Git (or gh)
// prints. Each case plays commands on a fresh station; the last one's output must match, and it must be accepted or
// refused as Git would. Found by fuzzing the engine; a fix gets its case here.
const ML = require('./load.js');
const txt = o => (o.lines || []).map(l => l.map(s => s[1]).join('')).join('\n');

/* [station, commands, the last command's output, refused?, a check of the repository afterwards] */
const CASES = [
  ['push', ['git branch -M main'], /^$/, false, r => r.branches.main && r.HEAD.b === 'main'],
  ['push', ['git switch -'], /invalid reference: @\{-1\}/, true],
  ['push', ['git switch -c topic', 'git switch main', 'git switch -'], /Switched to branch 'topic'/, false],
  ['push', ['git switch -c topic', 'git push -u origin HEAD'], /HEAD -> topic/, false, r => r.upstream.topic === 'origin/topic'],
  ['push', ['git switch --detach', 'git push origin HEAD'], /not a full refname/, true],
  ['push', ['git push origin --delete main'], /refusing to delete the current branch/, true],
  ['push', ['git switch --detach', 'git show @{u}'], /HEAD does not point to a branch/, true],
  ['push', ['git stash drop'], /No stash entries found\./, true],
  /* names that every JavaScript object has are ordinary names */
  ['push', ['git branch constructor', 'git switch constructor'], /Switched to branch 'constructor'/, false],
  ['push', ['git push toString main'], /'toString' does not appear to be a git repository/, true],
  ['push', ['gh repo view toString'], /Could not resolve to a Repository with the name 'toString'/, true],
  /* in the middle of a merge */
  ['conflict', ['git merge tagline', 'git switch tagline'], /cannot switch branch while merging\nConsider "git merge --quit"/, true, r => r.op && r.HEAD.b === 'main'],
  ['conflict', ['git merge tagline', 'git checkout tagline'], /^error: you need to resolve your current index first\nindex\.html: needs merge/, true],
  ['conflict', ['git merge tagline', 'git checkout --theirs index.html'], /Updated 1 path from the index/, false, r => !ML.hasMarkers(r.work['index.html']) && r.conflicts['index.html']],
  ['conflict', ['git merge tagline', 'git restore --ours index.html', 'git add index.html', 'git checkout tagline'], /Switched to branch 'tagline'/, false, r => !r.op],
  ['conflict', ['git merge tagline', 'git merge --quit'], /^$/, false, r => !r.op],
  /* git mv and the shell's mv */
  ['mv-rm', ['mkdir docs', 'git mv about.html docs/', 'git status --short'], /R {2}about\.html -> docs\/about\.html/, false],
  ['mv-rm', ['rm index.html', 'git mv index.html home.html'], /bad source, source=index\.html, destination=home\.html/, true],
  ['mv-rm', ['mv style.css style.css'], /are the same file/, true, r => 'style.css' in r.work],
  ['mv-rm', ['mkdir docs', 'touch docs/x', 'ls docs'], /^x$/, false],
  /* before the first commit */
  ['stage', ['git add notes.txt', 'git status'], /No commits yet\n\nChanges to be committed:\n {2}\(use "git rm --cached <file>\.\.\." to unstage\)/, false],
  ['stage', ['git add notes.txt', 'git restore --staged notes.txt'], /could not resolve 'HEAD'/, true],
  ['stage', ['git add notes.txt', 'git reset notes.txt', 'git status --short'], /\?\? notes\.txt/, false, r => !('notes.txt' in r.index)],
  /* gh */
  ['ci-fail', ['gh workflow run ci.yml --ref nope'], /HTTP 422: No ref found for: nope/, true],
  ['pull-request', ['gh pr create -B nope -t x -b y'], /Base ref must be a branch/, true],
  ['pull-request', ['gh issue view'], /accepts 1 arg\(s\), received 0/, true],
  ['pull-request', ['gh issue HEAD~1'], /unknown command "HEAD~1" for "gh issue"/, true],
];

let fails = 0;
for (const [id, cmds, want, refused, check] of CASES) {
  const level = ML.LEVELS.find(l => l.id === id);
  if (!level) { fails++; console.log(`FAIL  no station ${id}`); continue; }
  const w = ML.boot(level, { instant: true }); w.pump(Infinity);
  let o = null, err = null;
  try { for (const c of cmds) { o = w.shell.run(c); w.pump(Infinity); } } catch (e) { err = e; }
  const out = o ? txt(o).trim() : '', r = w.shell.repo;
  const bad = err ? `threw ${err.message}` : !want.test(out) ? `printed:\n${out.replace(/^/gm, '    ')}` : (o.ok === false) !== refused ? (refused ? 'was accepted' : 'was refused') : check && !check(r) ? 'left the repository in the wrong state' : '';
  if (bad) { fails++; console.log(`FAIL  ${id}: ${cmds.join(' ; ')}\n  ${bad}`); }
}
console.log(fails ? `\nengine: ${fails} of ${CASES.length} edge cases failing` : `engine: ${CASES.length} of Git's edge cases answer as Git does`);
process.exitCode = fails ? 1 : 0;
