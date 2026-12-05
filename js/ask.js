/* Mainline: Ask Hedley, a small question answerer (DOM-free, loaded by the game and the tests).
   Retrieval and templates, no language model, so it works offline from file:// with no server and no keys.
   The corpus is the game's own text, built once on the first question: the Field guide's concept cards and command
   reference (BL_CONTENT in content.js), the lessons and chapter intros (ML.LESSONS, ML.CHAPTERS in lessons.js), the
   rapid-fire explanations (each folded into the card it explains) and the short FAQ about the game below. Level
   briefs, hints and solutions are never read: an answer must not give an exercise away.
   ML.ask(question, { levelId }) ranks the documents with BM25 over weighted fields (title > commands > summary >
   body), after a light stemmer, stop words, Git-aware tokens (cherry-pick, --force-with-lease, HEAD~2, rebase -i,
   .gitignore; "git foo" is the command foo) and a table of the ways people ask (take back → reset, revert, restore…).
   It answers with the best document's most relevant sentences, its commands and its common mistake, in plain text:
     { q, kind: 'answer' | 'compare' | 'game' | 'unknown', title, paragraphs: [text], commands: [[cmd, what]],
       pitfall, sources: [{ type, id, title }], related: [{ type, id, title }], score, action? }
   type is 'card', 'command', 'lesson', 'chapter' or 'faq'; action ({ act, label }) is a game screen a FAQ answer can
   open. The same question always gets the same answer: no clock, no randomness. */
(function (G) {
'use strict';
const ML = G.ML;

/* ================= text ================= */
const ENT = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&', '&nbsp;': ' ' };
/* only real tags go: a placeholder such as <file> in a command is text */
const TAG = /<\/?(?:p|b|i|em|strong|code|ul|ol|li|br|a|span|div|kbd|pre|small|h\d)\b[^>]*>/gi;
const plain = h => String(h == null ? '' : h).replace(TAG, '').replace(/&(?:lt|gt|quot|#39|amp|nbsp);/g, m => ENT[m]).replace(/\s+/g, ' ').trim();
const cap = s => !s || /^(?:git|gh)\b|^[-.<"'(]|^\S*[/~^@]/.test(s) ? s : s[0].toUpperCase() + s.slice(1);
const stop = s => /[.!?:)”"]$/.test(s) ? s : s + '.';
/* a block of HTML as sentences; list items stay apart, so a sentence ending in ":" can take its list along */
function segments(html) {
  const out = [];
  const s = String(html || '').replace(/<li\b[^>]*>/gi, '\n\u0001').replace(/<\/(?:p|li|ul|ol|div)>|<br\s*\/?>|<(?:p|ul|ol)\b[^>]*>/gi, '\n');
  let blk = 0;
  for (const block of s.split('\n')) {
    const li = block.startsWith('\u0001'), text = plain(block.replace('\u0001', ''));
    if (!text) continue;
    blk++;
    for (const t of text.split(/(?<=[.!?])\s+(?=[A-Z0-9“"(<`])/)) if (t.trim()) out.push({ text: t.trim(), li, blk });
  }
  return out;
}

/* ================= tokens ================= */
const STOP = new Set(('a an the and or but if then than so of to in on at by for with from into onto about as is are was were be been being am ' +
  'do does did doing done have has had having i im ive me my mine myself you your yours we our us it its itself this that these those there ' +
  'here what whats which who whom whose when where why how can could should would will shall may might must not no yes please just also very ' +
  'really any some each every get got gets getting want wanted wanna need needs make makes made way ways thing things something anything ' +
  'use uses using used tell explain show mean means meaning work works someone somebody let lets s t d ll re ve don doesn isn aren didn wasn ' +
  'hey hi hello thanks thank ok okay like know go goes going gonna kind sort actually exactly possible again still now vs versus').split(' '));
/* words that only point at the station you are on: "how do I do this?" */
const VAGUE_WORDS = ['station', 'level', 'exercise', 'goal', 'task', 'stuck', 'solve', 'solution', 'answer', 'step', 'next', 'pass', 'clear', 'finish', 'beat', 'complete', 'mission', 'one', 'help'];
const stem = w => {
  if (w.length <= 3) return w;
  let s = w;
  if (/ies$/.test(s) && s.length > 4) s = s.slice(0, -3) + 'y';
  else if (/ied$/.test(s) && s.length > 4) s = s.slice(0, -3) + 'y';
  else if (/sses$/.test(s)) s = s.slice(0, -2);
  else if (/(ch|sh|x|zz)es$/.test(s)) s = s.slice(0, -2);
  else if (/s$/.test(s) && !/(ss|us|is)$/.test(s)) s = s.slice(0, -1);
  if (/ing$/.test(s) && s.length > 5) s = s.slice(0, -3);
  else if (/ed$/.test(s) && s.length > 4) s = s.slice(0, -2);
  else if (/ly$/.test(s) && s.length > 4) s = s.slice(0, -2);
  if (/([b-df-hj-np-tv-z])\1$/.test(s) && !/(ll|ss|zz|ff)$/.test(s)) s = s.slice(0, -1);
  if (/e$/.test(s) && s.length > 4) s = s.slice(0, -1);
  return s;
};
const VAGUE = new Set(VAGUE_WORDS.map(stem));
let SUBS = null; /* git subcommands: "git stash" is the command stash */
const subs = () => SUBS || (SUBS = new Set([...(ML.GIT_CMDS || []), ...((G.BL_CONTENT && G.BL_CONTENT.commands) || []).map(c => (/^git ([a-z][a-z-]*)/.exec(c.cmd) || [])[1]).filter(Boolean), 'worktree', 'submodule', 'lfs', 'grep', 'archive', 'gc', 'rerere', 'mergetool']));
const GH = new Set(['auth', 'repo', 'issue', 'pr', 'release', 'run', 'workflow', 'browse', 'api', 'project', 'ruleset']);
function tokens(text) {
  const out = [];
  let t = ' ' + String(text == null ? '' : text).toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/…/g, ' ') + ' ';
  /* the commands themselves: git stash, gh pr */
  t = t.replace(/\bgit\s+([a-z][a-z-]*)/g, (m, sub) => { if (subs().has(sub)) out.push('git:' + sub); return ' ' + sub + ' '; });
  t = t.replace(/\bgh\s+([a-z]+)/g, (m, sub) => { if (GH.has(sub)) out.push('gh:' + sub); return ' gh ' + sub + ' '; });
  /* interactive rebase is one idea */
  t = t.replace(/\brebase\s+(?:-i|--interactive)\b/g, () => { out.push('rebase-i'); return ' rebase interactive '; });
  /* relative refs: HEAD~2, main^2, HEAD@{1}, @{u} */
  t = t.replace(/\b([a-z][a-z0-9_/-]*)(~\d*|\^\d*|@\{[^}\s]*\})/g, (m, base, op) => { out.push(base + op, op[0] === '@' ? '@{}' : op[0]); return ' ' + base + ' '; });
  t = t.replace(/(^|\s)@\{[^}\s]*\}/g, (m, pre) => { out.push('@{}'); return pre + ' '; });
  /* flags: --force-with-lease stays whole, and its words count too */
  t = t.replace(/(^|[\s("'])(--?[a-z][a-z0-9-]*)(=[^\s"')]*)?/g, (m, pre, f) => {
    out.push(f);
    if (f.startsWith('--')) for (const p of f.slice(2).split('-')) if (p && !STOP.has(p)) out.push(stem(p));
    return pre + ' ';
  });
  /* dotfiles: .gitignore, .gitattributes, .git */
  t = t.replace(/(^|[\s("'/])\.(git[a-z]*|github)\b/g, (m, pre, f) => { out.push('.' + f); return pre + ' ' + f + ' '; });
  for (const m of t.matchAll(/[a-z0-9]+(?:['-][a-z0-9]+)*/g)) {
    let w = m[0];
    if (w.includes("'")) w = w.split("'")[0];
    if (w.includes('-')) {
      out.push(w);
      for (const p of w.split('-')) if (p && !STOP.has(p)) out.push(stem(p));
      continue;
    }
    if (!w || STOP.has(w)) continue;
    out.push(stem(w));
  }
  return out;
}

/* ================= the game, in my words ================= */
const faqs = BL => {
  const N = (BL.quiz || []).length, C = (BL.cards || []).length, R = (BL.commands || []).length;
  const lv = (ML.LEVELS || []).length, ln = (ML.LINES || []).length, last = (ML.LEVELS || []).find(l => l.boss);
  return [
    { id: 'progress', title: 'Saving your progress', keys: 'save saving saved progress autosave keep lose lost browser localstorage device account private window clear data',
      say: ['You never need to press save: I keep your stars, stations, xp and badges as you play, in this browser on this device.',
        'The station you were on waits for you, just as you left it.',
        'There is no account, and nothing is sent anywhere.',
        'To play on another device or browser, or to keep a backup, copy your save code from the home page, under Your progress.',
        'Private windows forget everything when you close them, and clearing this browser’s data starts you over.',
        'Progress is kept per address, so the single-file version and a local web server each keep their own.'],
      action: { act: 'save-copy', label: 'Copy my save code' } },
    { id: 'save-code', title: 'The save code', keys: 'save code copy load paste another device browser computer phone laptop backup transfer move carry merge',
      say: ['A save code carries your progress to another device or browser, or keeps a backup.',
        'On the home page, under Your progress, choose Copy save code; on the other device, open Mainline and choose Load a save code.',
        'Loading merges: for every station it keeps the better of the two results, so a code never takes progress away.',
        'It holds your stations, stars, xp and badges, and the name and email you gave Git in the game.',
        'It does not hold the station you are on right now.'],
      action: { act: 'save-copy', label: 'Copy my save code' } },
    { id: 'stars', title: 'Stars, par and moves', keys: 'star stars par move moves count counted counts score three stars free looking around fewer',
      say: ['Each station has a par: the number of moves its official solution takes.',
        'Clear every goal in par plus one moves or fewer for three stars, or in twice par plus two for two stars; any other clear earns one.',
        'Looking around is free: git status, git log, git diff, git show, ls, cat and the other commands that only look do not count as moves, and neither do commands that fail.',
        'Showing the full solution caps the station at one star. Hints are free.',
        'You can play a cleared station again to earn more stars; only the improvement adds xp.'] },
    { id: 'xp', title: 'Xp, ranks and badges', keys: 'xp experience points rank ranks level up badge badges passenger conductor driver signaller dispatcher controller earn',
      say: [`A station is worth 100 xp plus 40 for each star${last ? ` (${last.title}, the last one, starts at 300)` : ''}, and clearing it again only adds the improvement.`,
        'The ranks go Passenger, Ticket inspector (400 xp), Conductor (1,200), Driver (2,400), Signaller (4,000), Dispatcher (6,000) and Network controller (8,500).',
        'A right first answer in a warm-up earns 10 xp and a night star 60, and Freight yard puzzles and Rapid fire rounds earn xp too.',
        'The badges are on the home page, below the map: clear a line, earn three stars on ten stations or five night stars, answer ten in a row in Rapid fire, and more.'] },
    { id: 'hints', title: 'Hints and the solution', keys: 'hint hints stuck clue nudge solution give up reveal cheat',
      say: ['Hints are free: press Hint, or type hint in the terminal.',
        'Each hint goes a step further, from a nudge up to the exact command, and a command in a hint is a button that puts it in the terminal.',
        'After the last hint the button offers the full solution (or type solution); showing it limits the station to one star.',
        'I never give a station’s solution away in here: ask me about the idea behind it, and use the hints for the rest.'],
      commands: [['hint', 'shows the next hint'], ['solution', 'reveals the full solution: one star at most']] },
    { id: 'theory', title: 'Theory, lessons and warm-ups', keys: 'theory lesson lessons warm-up warmup quiz questions chapter chapters learn idea before exercise',
      say: ['Every station starts with a short lesson: the idea, a metro picture of it, its commands and what to watch on screen.',
        'Then comes a two-question warm-up with instant feedback; a right first answer earns 10 xp.',
        'The first station of each line opens with its chapter: what that part of Git is for, and the stations ahead.',
        'The Theory button, next to Hint, opens the lesson again at any time.'] },
    { id: 'night', title: 'The night run', keys: 'night run night star bonus star memory dark replay',
      say: ['A cleared station can be replayed from memory for a bonus night star: choose Replay from memory on its clear ticket.',
        'The map and the Files panel go dark and there are no hints: you look around with git status and git log, as on a real terminal.',
        'Clear it within par for the night star and extra xp.',
        'The run you finished is kept: Leave the night run brings it back.'] },
    { id: 'order', title: 'Stations open in order', keys: 'locked lock padlock unlock unlocked open opens order next station board cannot',
      say: ['Stations open one at a time along their line.',
        'The first station of every line is open, and each next one opens when you clear the one before it.',
        'A locked station shows a padlock, and boarding it tells you which station opens it.'] },
    { id: 'yard', title: 'The Freight yard', keys: 'freight yard puzzle puzzles shunting target drawing layout endless express',
      say: ['The Freight yard is endless shunting puzzles: your lines start in one layout, and a target drawing shows how they must end up.',
        'Get there with merge, rebase, cherry-pick, reset and branch, in as few moves as you can.',
        'There are four sizes, from Shunting (one change) to Night freight (four changes).'],
      action: { act: 'yard', label: 'Open the Freight yard' } },
    { id: 'quiz', title: 'Rapid fire', keys: 'rapid fire quiz sixty seconds timer clock multiplier streak practice score',
      say: [`Rapid fire is a 60-second quiz from a pool of ${N} questions.`,
        'Answer right three, six and ten times in a row to raise the multiplier to ×2, ×3 and ×4; typed commands score more than picks.',
        'Pick a topic and a level, or the practice mode: 12 questions and no clock.'],
      action: { act: 'quiz', label: 'Open Rapid fire' } },
    { id: 'sandbox', title: 'The Sandbox', keys: 'sandbox free play playground experiment try anything break teammate',
      say: ['The Sandbox is free play: a repository called sandbox, already connected to GitHub (you/sandbox, with CI), with no goals and no score.',
        'Buttons in the mission panel make a teammate push to main or open a pull request for you to review.',
        'Try a merge conflict on purpose, or rebase a branch and find the ghosts with git reflog.'],
      action: { act: 'sandbox', label: 'Open the Sandbox' } },
    { id: 'finale', title: 'The finale', keys: 'finale finish end ending complete completed all stations every station graduation graduate ticket certificate diploma',
      say: ['Clear every station and I open Mainline City for you: your totals, what you can now do on each line, and where to go next with real Git.',
        'You also get a graduation ticket with your name on it, which you can save as a picture.',
        'After that, the home page offers the finale again.'] },
    { id: 'town', title: 'Mainline City, the town', keys: 'town city building buildings crane landmark landmarks district lot lots home screen grow hall',
      say: ['The home screen is Mainline City, and it grows as you play.',
        'Every station you clear raises its building beside its line, and a whole line cleared raises its district’s landmark.',
        'A crane with the red pin marks the next stop. Click any lot to board its station.'] },
    { id: 'map', title: 'Reading the map', keys: 'map symbol symbols legend dotted dashed dot dash dots dashes pin red marker ghost ghosts grey gray faded junction label luggage colour color',
      say: ['On the play screen’s map, every commit is a station, every branch a coloured line, and the red pin is HEAD: where you are.',
        'A dotted line is only on the remote: GitHub has those commits and your computer does not have them yet.',
        'A dashed grey station is unreachable: no branch or tag reaches it any more, but git reflog still knows it.',
        'A junction has two parents: it is a merge commit. A label with a dashed outline is a remote-tracking branch such as origin/main, and a luggage label is a tag.',
        'Click a station to look inside it.'] },
    { id: 'explain', title: 'The explanations after each step', keys: 'explain explanation explanations purple coach on off hide turn plain words changed',
      say: ['After each command, a purple line in the terminal says in plain words what changed, and why a refused command was refused.',
        'Type explain off to hide them and explain on to bring them back, or use the explain button above the input.'],
      commands: [['explain off', 'hides the explanations'], ['explain on', 'brings them back']] },
    { id: 'undo', title: 'Undo and Restart', keys: 'undo button restart start over again rewind step game buttons',
      say: ['The Undo button, or typing undo, rewinds your last step exactly: the game rebuilds the station and replays every step but the last.',
        'Restart wipes the station back to its starting state.',
        'These are buttons of the game, not Git. In real Git, git reset, git revert and git reflog do the undoing.'],
      commands: [['undo', 'rewinds your last step'], ['restart', 'starts the station again']] },
    { id: 'terminal', title: 'The terminal', keys: 'terminal type typing what can i type keys keyboard tab completion arrow shell taller shorter resize drag height',
      say: ['Type real commands in the terminal and press Enter: git, gh, and shell commands such as ls, cat, echo, cd and edit.',
        'Type help for everything you can type. Tab completes names, the up arrow repeats a command, Ctrl+L clears the screen and / jumps to the terminal.',
        'Drag the terminal’s top edge to make it taller or shorter; a double-click resets it.'],
      commands: [['help', 'lists everything you can type']] },
    { id: 'files', title: 'The Files panel', keys: 'files panel column columns three places working folder marker markers chip chips question mark colour same content shelf',
      say: ['The Files panel shows each file in three places: your working folder, the staging area and the last commit.',
        'A ? means untracked, A added, M modified, and ✓ the same as the next column; the same colour means the same content.',
        'git add copies a file into the middle column, and git commit saves the middle column as a new station. Click a file to edit it.'] },
    { id: 'github-panel', title: 'The GitHub tab', keys: 'github tab panel simulated hosted teammates ci runs dot',
      say: ['Mainline simulates GitHub: hosted repositories with issues and pull requests, CI runs that take a few seconds, and teammates who review, approve and push.',
        'The GitHub tab beside the Files panel shows them, and a dot on it means something happened there.'] },
    { id: 'field-guide', title: 'The Field guide', keys: 'field guide cards concepts concept command reference search look up documentation docs',
      say: [`The Field guide has ${C} concept cards and a reference of ${R} commands, each with the mistake people make most.`,
        'Open it from the top bar and search it, or type a command followed by --help in the terminal to open its entry.'],
      action: { act: 'guide', label: 'Open the Field guide' } },
    { id: 'hedley', title: 'Mayor Hedley', keys: 'hedley mayor who are you your name guide coach',
      say: ['I’m Hedley, mayor of Mainline City. I read you each brief, explain each step, think through the hints with you and cheer every station you clear.',
        'Ask me about Git, GitHub or the game, here or by typing ask and your question in the terminal.'] },
    { id: 'primer', title: 'How Git works, and the tour', keys: 'how git works primer tour show me around welcome how mainline works pictures beginner new start',
      say: ['How Git works, in the top bar, opens a one-minute primer with five pictures.',
        'How Mainline works, on the home page, opens my guide to the game again.',
        'On a station, type help and choose Show me around this screen for the four-stop tour.'],
      action: { act: 'primer', label: 'How Git works' } },
    { id: 'simulation', title: 'Is this real Git?', keys: 'real git simulation simulated simulate fake actual pipes install hashes limits',
      say: ['Mainline simulates Git and GitHub in your browser: there is nothing to install and nothing you can break.',
        'Pipes (|), git submodule, git worktree, git lfs and some rare flags are not simulated; the terminal says so, and the Field guide still explains them.',
        'Hashes look real, but the game computes them, not Git.'] },
    { id: 'about', title: 'What is Mainline?', keys: 'mainline game play how to play what is this about begin',
      say: ['Mainline teaches Git and GitHub through real commands on a metro map: every commit is a station, every branch a coloured line, and the red marker is HEAD.',
        `There are ${lv} stations on ${ln} lines, from your first commit to running a project on GitHub. Board the first station and clear its goals.`] },
    { id: 'ask', title: 'Asking me questions', keys: 'ask asking question questions answers panel chat',
      say: ['Ask me in plain words: how do I undo my last commit, merge vs rebase, or what does the dotted line mean.',
        'Press Ask in the top bar, or type ask and your question in the terminal. I answer from the Field guide, the lessons and my own notes about the game, and I say where each answer comes from.',
        'On a station I point you at the idea behind it, never at its solution: that is what hints are for. On a night run I keep quiet about the station.'] }
  ];
};

/* ================= how people ask =================
   Each row: the words people use, the Git words they mean (added to the query, weighted lower) and the documents that
   answer it best (boosted). `not` keeps a row from firing on a question another row owns. */
const I = (re, add, boost, opt) => Object.assign({ re, add, boost }, opt);
const INTENTS = [
  /* undo */
  I(/\b(undo|take back|revert|remove|delete|cancel|get rid of|go back|roll ?back|uncommit|drop|reverse)\b.*\b(last|latest|previous|recent|most recent)\b.*\bcommit|\buncommit\b|\bundo (a|my|the|that|this) commit/, 'reset revert --soft head~1', { 'card:reset': 1.3, 'card:reset-vs-revert': 1, 'card:revert': .5, 'command:git reset': .4 }),
  I(/\b(undo|take back|revert|reverse|cancel)\b.*\bcommit\b.*\b(pushed|shared|public|remote|github|origin|others|team)\b|\b(pushed|shared)\b.*\b(undo|take back|revert)\b/, 'revert new commit shared', { 'card:revert': 1.6, 'card:reset-vs-revert': 1.1 }),
  I(/\b(undo|take (it )?back|go back|roll ?back|reverse|oops|mistake|messed up|screwed up|went wrong)\b/, 'reset revert restore reflog', { 'card:reset-vs-revert': 1.2, 'card:reflog': .3 }, { not: /\bundo (button|a move|my move|a step|the step|my step)\b|\bfiles?\b|\bchanges?\b|\bedits?\b|\bcommit|\bstag|\badd\b|\bmerge|\brebase|\bbranch/ }),
  I(/\bunstage|\bun-stage|\b(remove|take|get)\b.*\b(out of|off|from) (the )?(staging|index|stage)|\bundo (git )?add\b/, 'restore --staged unstage', { 'card:git-restore': 1.2, 'card:staging-area': .6 }),
  I(/\b(discard|throw away|throw out|get rid of|revert|reset|undo|lose|drop)\b.*\b(changes?|edits?|modifications?|uncommitted)\b/, 'restore discard', { 'card:git-restore': .9, 'card:reset': .2 }, { not: /\bcommit|\bstash/ }),
  I(/\b(restore|recover|get back|bring back|undelete)\b.*\b(deleted |old |previous |lost )?files?\b/, 'restore file', { 'card:git-restore': 1 }),
  I(/\b(lost|recover|rescue|get back|bring back|undelete|find)\b.*\b(commits?|work|branch|deleted|lost|reset)\b|\bafter (a )?(bad )?(reset|rebase)\b|\breflog\b/, 'reflog lost recover', { 'card:reflog': 1.1 }, { not: /\bfiles?\b|\bbug\b/ }),
  /* branches */
  I(/\b(delete|remove|drop|get rid of|clean ?up|destroy|tidy)\b.*\bbranch(es)?\b|\bbranch -d\b/, 'branch -d -D delete', { 'command:git branch': 1, 'card:branches': .8, 'lesson:branch-cleanup': .5 }),
  I(/\b(delete|remove)\b.*\b(remote|origin|github)\b.*\bbranch|\bbranch\b.*\b(on|from) (the )?(remote|origin|github)\b.*\b(delete|remove)/, 'push --delete origin', { 'card:push-upstream': 1 }),
  I(/\brename\b.*\bbranch|\bbranch\b.*\brename|\bbranch -m\b/, 'branch -m rename', { 'command:git branch': 1.1, 'card:branches': .6, 'lesson:branch-cleanup': .4 }),
  I(/\b(create|make|new|start|open)\b.*\bbranch/, 'switch -c branch create', { 'card:branches': .8, 'card:switch-checkout': .5, 'command:git switch': .3 }, { not: /\bdelete|\bremove|\brename/ }),
  I(/\b(switch|change|move|go|jump|hop|get)\b.*\b(to )?(another|other|a different|different|the main|main|a|the|previous|last) branch|\bcheck ?out\b|\bcheckout\b/, 'switch checkout', { 'card:switch-checkout': 1, 'card:head': .3 }, { not: /\bcommits?\b.*\bto another branch|\bpull request/ }),
  I(/\bdetached\b/, 'detached head', { 'card:detached-head': 1.2 }),
  I(/\bwhere am i\b|\bwhat('s| is) head\b|\bhead\b(?!~|\^)/, 'head', { 'card:head': .6 }),
  I(/~\d|\^\d?|@\{|\b(parent|grandparent|ancestor|commits? (back|ago)|steps back)\b/, 'relative head~ ^', { 'card:relative-refs': 1 }),
  /* files */
  I(/\b(rename|move)\b.*\b(file|folder|directory)s?\b|\bgit mv\b/, 'mv rename file', { 'card:rm-mv': 1.2, 'command:git mv': .5 }),
  I(/\b(delete|remove)\b.*\bfiles?\b/, 'rm remove file', { 'card:rm-mv': 1 }, { not: /\bstag|\bindex|\buntracked\b|\bfrom (git|the repo|tracking|history)\b/ }),
  I(/\bstop tracking\b|\buntrack(?:ing)?\b|\b(remove|delete)\b.*\bfrom (git|the repo|tracking)\b|\bkeep\b.*\bout of (git|the repo)|\bignore|\bdon'?t (want to )?(track|commit)\b/, 'gitignore ignore .gitignore rm --cached', { 'card:gitignore': 1.1, 'card:rm-mv': .4 }),
  I(/\b(delete|remove|clean)\b.*\buntracked\b|\bgit clean\b/, 'clean untracked', { 'card:clean': 1.2 }),
  /* saving and staging */
  I(/\b(save|keep|put|set|park|shelve|stash|store|hide)\b.*\b(for later|aside|away|temporar\w*|without commit\w*|on hold|for a (moment|bit|while))|\bwork in progress\b|\bwip\b|\bswitch branch(es)? without commit|\bhalf[- ]done\b|\bunfinished\b/, 'stash shelf', { 'card:stash': 1.3 }),
  I(/\bsave (my |the )?(work|changes|files|code|edits)\b/, 'commit snapshot stash', { 'card:commits-snapshots': .6, 'card:stash': .3 }, { not: /\bprogress\b/ }),
  I(/\bstag(e|ing)\b|\bindex\b|\bgit add\b/, 'staging area', { 'card:staging-area': .5 }),
  I(/\bwhat('s| is) a commit\b|\bsnapshot/, 'commit snapshot', { 'card:commits-snapshots': .8 }),
  I(/\bcommit message|\bgood message|\bwrite (a )?(good )?message/, 'commit message', { 'card:commit-messages': .8 }, { not: /\b(typo|wrong|fix|change|edit|reword)\b/ }),
  I(/\b(name|email|identity)\b.*\b(set|change|configure|config|tell)\b|\b(set|change|configure|tell git)\b.*\b(name|email|who i am)\b|\bconfig/, 'config user.name user.email', { 'card:git-config': 1 }),
  /* history */
  I(/\b(squash|combine|fold|meld|collapse|smoosh)\b.*\bcommits?\b|\b(merge|join)\b.*\bcommits? (into one|together)\b|\b(edit|reorder|rewrite|clean ?up|tidy)\b.*\b(history|commits)\b|\binteractive rebase\b|\brebase -i\b/, 'rebase-i interactive squash fixup', { 'card:interactive-rebase': 1.4, 'lesson:squash': .4 }, { not: /\bsquash (and )?merge|\bmerge method/ }),
  I(/\b(drop|delete|remove|skip)\b.*\bcommits?\b.*\b(history|middle|older|old|earlier)\b/, 'rebase-i drop', { 'card:interactive-rebase': 1.2, 'lesson:drop': .4 }),
  I(/\b(old|older|earlier)\b.*\bcommit messages?\b|\breword\b/, 'rebase-i reword', { 'card:interactive-rebase': 1 }),
  I(/\b(typo|mistake|wrong|fix|change|edit|correct|forgot|forget|forgotten|missing|add)\b.*\b(last|latest|recent|my|the) commit\b|\bcommit message\b.*\b(typo|wrong|fix|change|edit)\b|\b(change|edit|fix|reword)\b.*\bcommit message\b|\bforgot (to add|a file|to stage)\b|\bamend/, 'commit --amend amend', { 'card:commit-amend': 1.4, 'command:git commit --amend': .5 }, { not: /\b(old|older|earlier)\b/ }),
  I(/\b(copy|take|grab|apply|bring|port|borrow|pick|steal)\b.*\b(one|single|a|specific|particular|that|this|1|just one)\s+commit|\b(copy|move|apply|bring)\b.*\bcommits?\b.*\b(another|other|a different|different)\b.*\bbranch|\bcherry[- ]?pick/, 'cherry-pick copy commit', { 'card:cherry-pick': 1.4 }),
  I(/\b(see|view|show|list|look at|browse|read|check)\b.*\b(history|commits|log)\b|\bcommit history\b/, 'log history', { 'card:git-log': 1 }),
  I(/\b(see|view|show|what|which)\b.*\b(changed|changes|difference|differences)\b|\bcompare\b/, 'diff changes', { 'card:git-diff': .8 }, { not: /\bwho\b|\bdifference between\b|\bvs\.?\b|\bversus\b/ }),
  I(/\bwho\b.*\b(changed|wrote|write|made|edited|added|broke|touched|last)\b|\bauthor of\b|\bwhich commit (changed|added|wrote)\b.*\bline/, 'blame who line', { 'card:blame': 1.4 }),
  I(/\b(find|track down|hunt|locate|search)\b.*\b(bug|regression|breakage|commit that broke)|\bwhich commit\b.*\b(broke|introduced|caused|bug)|\bwhen did\b.*\b(break|broke|bug)|\bbinary search\b/, 'bisect bug', { 'card:bisect': 1.4 }),
  /* merging */
  I(/\bconflicts?\b|<<<<<<<|\bconflict markers?\b/, 'conflict markers', { 'card:merge-conflicts': 1 }),
  I(/\b(abort|cancel|stop|back out|escape|get out of|quit)\b.*\b(merge|rebase|cherry-pick|cherry pick)\b/, 'merge --abort abort', { 'card:merge-abort': 1.3 }),
  I(/\bsquash (and )?merge|\bmerge (methods?|strateg\w*|button)|\brebase and merge\b|\bmerge commit or squash\b/, 'merge strategies squash', { 'card:merge-strategies': 1.2 }),
  I(/\bfast[- ]forward\b|\bff-only\b/, 'fast-forward', { 'card:fast-forward': .8 }),
  I(/\bmerg(e|es|ing)\b/, '', { 'card:three-way-merge': .5 }, { not: /conflict|abort|squash|fast|pull request|strateg|method|commits? (into one|together)/ }),
  I(/\bgolden rule\b|\brebase\b.*\b(shared|public|pushed)\b/, 'golden rule', { 'card:golden-rule': 1 }),
  /* remotes and GitHub */
  I(/\b(get|download|bring|grab|update|sync|refresh|receive|catch up|pull)\b.*\b(changes|commits|work|latest|updates?|new stuff|down)\b.*\b(github|remote|origin|server|teammates?|team|colleagues?|others|upstream)\b|\b(update|sync|refresh)\b.*\b(my )?(local|copy|repo|branch)\b|\bup to date\b|\bpull down\b/, 'fetch pull download', { 'card:pull': 1, 'card:fetch': .8 }, { not: /\bfork\b/ }),
  I(/\b(sync|update|refresh)\b.*\bfork\b|\bfork\b.*\b(behind|out of date|sync|update)/, 'fork sync upstream', { 'card:forks': 1.3, 'command:gh repo sync': .5 }),
  I(/\b(send|upload|publish|share|put|push|get)\b.*\b(to|on|onto|up to)\b.*\b(github|remote|origin|server|online)\b|\bupload\b/, 'push upload', { 'card:push-upstream': 1.2 }, { not: /\bpages\b|\bwebsite\b/ }),
  I(/\b(rejected|non-fast-forward|fetch first|failed to push)\b|\bpush\b.*\b(refused|rejected|failed|fails|denied|error)\b/, 'rejected non-fast-forward', { 'card:non-fast-forward': 1.4 }),
  I(/\bforce\b|\boverwrite\b.*\b(remote|github|origin)\b/, 'force push --force-with-lease', { 'card:force-push': 1.2 }),
  I(/\bupstream\b|set-upstream|\bpush -u\b|\btracking branch\b/, 'upstream -u', { 'card:push-upstream': .6 }),
  I(/\borigin\/|\bremote[- ]tracking\b/, 'remote-tracking origin', { 'card:remote-tracking': .9 }),
  I(/\b(clone|copy|download)\b.*\b(repo|repository|project)\b/, 'clone', { 'card:clone': 1.2 }, { not: /\bfork\b/ }),
  I(/\b(start|create|make|new|initiali[sz]e|init|set ?up)\b.*\b(repo|repository|project)\b/, 'init repository', { 'card:repository': 1, 'command:git init': .5 }, { not: /\bgithub\b|\bclone\b/ }),
  I(/\b(new|create|make)\b.*\b(repo|repository)\b.*\bgithub\b|\bgithub\b.*\b(new|create)\b.*\b(repo|repository)\b/, 'gh repo create github repository', { 'card:github-repository': 1, 'command:gh repo create': .6 }),
  I(/\b(existing|local) (project|repo|repository|folder)\b.*\bgithub\b|\bconnect\b.*\b(github|remote)\b|\bremote add\b/, 'remote add origin', { 'card:remotes': .9, 'card:github-repository': .6, 'lesson:remote-add': .5 }),
  I(/\bpull requests?\b|\bprs?\b|\bmerge requests?\b/, 'pull request', { 'card:pull-requests': 1 }),
  I(/\breview/, 'review approve', { 'card:code-review': .8 }),
  I(/\bfork/, 'fork', { 'card:forks': 1 }),
  I(/\b(ci|github actions|actions|workflows?|checks?|pipeline)\b|\b(build|tests?) (fail|failed|failing|is red)\b/, 'github actions ci workflow', { 'card:github-actions': .8, 'card:branch-protection': .3 }),
  I(/\bissues?\b|\bbug reports?\b|\bfixes #/, 'issue', { 'card:issues': .8 }),
  I(/\b(login|log in|sign in|password|token|ssh keys?|authenticat\w*|credentials?)\b/, 'authentication auth', { 'card:authentication': 1.1 }),
  I(/\bgithub pages\b|\bhost\b.*\b(site|website)\b|\bpublish\b.*\b(site|website)\b/, 'github pages', { 'card:github-pages': 1.3 }),
  I(/\b(tag|tags|version|versions|v\d)\b/, 'tag version', { 'card:tags': .6, 'card:releases': .3 }),
  I(/\breleases?\b/, 'release', { 'card:releases': .8 }),
  I(/\b(alias|aliases|shortcut for|abbreviat\w*)\b/, 'alias', { 'card:aliases': 1.2 }),
  /* the game: my notes */
  I(/\bprogress\b|\bsave (my )?game\b|\b(lose|lost|keep|kept)\b.*\b(my )?(stars|stations|xp|progress)\b|\blocalstorage\b|\bprivate (window|mode|browsing)\b/, 'progress saving', { 'faq:progress': 1.6, 'faq:save-code': .6 }),
  I(/\bsave code\b|\b(another|other|new|second|different) (device|browser|computer|phone|laptop)\b|\bbackup\b|\btransfer\b.*\bprogress\b/, 'save code device', { 'faq:save-code': 2 }),
  I(/\bstars?\b|\bpar\b|\bhow many moves\b|\bmoves? (count|counted)\b|\bcount(ed)? as (a )?moves?\b|\blooking (around )?is free\b|\bfree commands?\b/, 'stars par moves', { 'faq:stars': 1.6 }, { not: /\bnight\b/ }),
  I(/\b(xp|ranks?|badges?|level up|experience points)\b/, 'xp rank badge', { 'faq:xp': 1.6 }),
  I(/\bhints?\b|\bstuck\b|\bsolution\b|\bgive up\b/, 'hint solution', { 'faq:hints': 1.6 }),
  I(/\b(theory|lessons?|warm-?ups?|chapters?)\b/, 'theory lesson warm-up', { 'faq:theory': 1.6 }),
  I(/\bnight\b|\bfrom memory\b/, 'night run', { 'faq:night': 2 }),
  I(/\b(locked|padlock|unlock\w*)\b|\b(stations?|levels?) (open|unlock)\b|\bcan'?t board\b|\bnext station\b/, 'locked order', { 'faq:order': 1.8 }),
  I(/\bfreight\b|\byard\b|\bpuzzles?\b|\bshunting\b/, 'freight yard', { 'faq:yard': 2 }),
  I(/\brapid[- ]fire\b|\bquiz\b|\bmultiplier\b/, 'rapid fire quiz', { 'faq:quiz': 2 }),
  I(/\bsandbox\b|\bfree play\b|\bplayground\b/, 'sandbox', { 'faq:sandbox': 2 }),
  I(/\bfinale\b|\bgraduat\w*|\bcertificate\b|\bdiploma\b|\b(finish|complete|clear)\w* (the game|every station|all (the )?stations|everything)\b|\bend of the game\b|\bafter (the )?last station\b/, 'finale', { 'faq:finale': 2 }),
  I(/\btown\b|\bcity\b|\bbuildings?\b|\bcrane\b|\blandmarks?\b|\blots?\b/, 'town city', { 'faq:town': 2 }),
  I(/\b(dotted|dashed|dots|dashes|dot|dash|symbols?|legend|faded|ghost|ghosts|grey|gray|luggage)\b|\bred (pin|marker|dot)\b|\bthe pin\b|\bon the map\b|\bmap mean\b|\bthe map\b/, 'map symbols', { 'faq:map': 1.8 }),
  I(/\bexplain (on|off)\b|\bpurple\b|\bexplanations?\b|\bplain[- ]words?\b/, 'explain', { 'faq:explain': 1.8 }),
  I(/\bundo (button|a move|my move|a step|the step|my step|my last step)\b|\brestart\b|\bstart (the station |this station )?(again|over)\b/, 'undo restart button', { 'faq:undo': 1.8 }),
  I(/\bterminal\b|\bwhat can i type\b|\bkeyboard\b|\bkeys\b|\btab (key|completion)\b/, 'terminal', { 'faq:terminal': 1 }),
  I(/\bfiles panel\b|\bfiles tab\b|\bcolumns?\b|\bchips?\b|\bmarkers? in the files\b/, 'files panel', { 'faq:files': 1.6 }),
  I(/\bgithub (panel|tab)\b|\bsimulated github\b/, 'github panel', { 'faq:github-panel': 1.6 }),
  I(/\bfield guide\b|\bconcept cards?\b|\bcommand reference\b/, 'field guide', { 'faq:field-guide': 1.6 }),
  I(/\b(hedley|mayor)\b|\bwho are you\b|\byour name\b/, 'hedley mayor', { 'faq:hedley': 2 }),
  I(/\bhow git works\b|\bprimer\b|\btour\b|\bshow me around\b|\bhow mainline works\b/, 'primer tour', { 'faq:primer': 1.8 }),
  I(/\breal git\b|\bsimulat\w*|\bfake\b|\bis (this|it) real\b/, 'simulation real', { 'faq:simulation': 1.6 }),
  I(/\bmainline\b|\bthis game\b|\bthe game\b|\bhow (do i|to) play\b|\bwhat is this\b/, 'mainline game', { 'faq:about': 1 }),
  I(/\bask (hedley|me|you|questions?)\b|\bthis (panel|chat)\b/, 'ask questions', { 'faq:ask': 1.6 })
];
/* a bare command word is that command too: "stash" means git stash */
const BARE = /\b(stash|rebase|merge|cherry-pick|reset|revert|restore|reflog|bisect|blame|fetch|pull|push|clone|commit|branch|switch|checkout|tag|diff|log|status|init|config|remote|clean|amend|worktree|submodule)\b/g;
const MAIN = { commit: 'commits-snapshots', snapshot: 'commits-snapshots', branch: 'branches', merg: 'three-way-merge', rebas: 'rebase', stash: 'stash', reset: 'reset', revert: 'revert',
  fetch: 'fetch', pull: 'pull', push: 'push-upstream', clone: 'clone', tag: 'tags', remot: 'remotes', origin: 'remotes', head: 'head', stag: 'staging-area', index: 'staging-area',
  amend: 'commit-amend', 'cherry-pick': 'cherry-pick', squash: 'interactive-rebase', blame: 'blame', bisect: 'bisect', reflog: 'reflog', restor: 'git-restore',
  switch: 'switch-checkout', checkout: 'switch-checkout', diff: 'git-diff', log: 'git-log', history: 'git-log', status: 'git-status', conflict: 'merge-conflicts', fork: 'forks',
  issu: 'issues', releas: 'releases', alias: 'aliases', ignor: 'gitignore', repository: 'repository', repo: 'repository', config: 'git-config', clean: 'clean', upstream: 'push-upstream' };
const TYPE_PRIOR = { card: 1, command: .9, lesson: .82, chapter: .65, faq: 1 };
const FIELDS = ['title', 'cmd', 'sum', 'body', 'extra'];
const W = { title: 4, cmd: 3, sum: 2, body: 1, extra: .6 };
const B = { title: .3, cmd: .5, sum: .5, body: .75, extra: .75 };
const K1 = 1.2;

/* ================= the corpus, built once ================= */
let C = null;
function build() {
  if (C) return C;
  const BL = G.BL_CONTENT || { cards: [], commands: [], quiz: [] };
  const docs = [];
  const add = (type, id, title, f, src) => docs.push({ type, id, key: type + ':' + id, title, raw: f, src, i: docs.length });
  for (const c of BL.cards || []) add('card', c.id, c.title, { title: c.title, cmd: (c.commands || []).join(' \n '), sum: c.summary, body: plain(c.body) + ' ' + plain(c.pitfall), extra: '' }, c);
  for (const c of BL.commands || []) add('command', c.cmd, c.cmd, { title: c.cmd, cmd: c.cmd + ' \n ' + (c.flags || []).map(f => c.cmd + ' ' + f[0]).join(' \n ') + ' \n ' + c.example, sum: c.desc, body: (c.flags || []).map(f => f[1]).join('. '), extra: '' }, c);
  const lines = ML.LINES || [];
  for (const l of ML.LEVELS || []) {
    const s = ML.LESSONS && ML.LESSONS[l.id]; if (!s) continue;
    /* the lesson only: never the level's brief, hints or solution */
    add('lesson', l.id, l.title, { title: l.title, cmd: (s.commands || []).map(c => plain(c[0])).join(' \n '), sum: plain(s.analogy), body: plain(s.idea) + ' ' + (s.commands || []).map(c => plain(c[1])).join('. '), extra: '' }, { level: l, lesson: s });
  }
  for (const L of lines) {
    const ch = ML.CHAPTERS && ML.CHAPTERS[L.id]; if (!ch) continue;
    add('chapter', L.id, L.name, { title: L.name, cmd: '', sum: plain(ch.analogy), body: plain(ch.idea) + ' ' + (ch.youWill || []).map(plain).join(' '), extra: '' }, { line: L, chapter: ch });
  }
  for (const f of faqs(BL)) add('faq', f.id, f.title, { title: f.title, cmd: f.keys + ' ' + (f.commands || []).map(c => c[0]).join(' '), sum: f.say[0], body: f.say.slice(1).join(' '), extra: '' }, f);
  C = { docs, byKey: new Map(docs.map(d => [d.key, d])), BL };
  index(C);
  /* the rapid-fire explanations: each one joins the card it explains, so its sentences can answer too */
  const cards = docs.filter(d => d.type === 'card');
  for (const q of BL.quiz || []) {
    const text = plain(q.q) + ' ' + plain(q.explain) + ' ' + (q.type === 'choice' ? plain(q.choices[q.answer]) : (q.accept || [])[0] || '');
    const s = score(C, weigh(tokens(text)), cards);
    let best = null; for (const d of cards) if (s[d.i] > 0 && (!best || s[d.i] > s[best.i])) best = d;
    if (best) (best.quiz = best.quiz || []).push(plain(q.explain));
  }
  for (const d of cards) if (d.quiz) d.raw.extra = d.quiz.join(' ');
  index(C);
  return C;
}
function index(C) {
  const { docs } = C, df = new Map(), post = new Map(), tot = {};
  for (const f of FIELDS) tot[f] = 0;
  for (const d of docs) {
    d.tf = {}; d.len = {}; const seen = new Set();
    for (const f of FIELDS) {
      const toks = tokens(d.raw[f]), m = new Map();
      for (const t of toks) m.set(t, (m.get(t) || 0) + 1);
      d.tf[f] = m; d.len[f] = toks.length; tot[f] += toks.length;
      for (const t of m.keys()) if (!seen.has(t)) { seen.add(t); df.set(t, (df.get(t) || 0) + 1); (post.get(t) || post.set(t, []).get(t)).push(d.i); }
    }
    d.titleToks = new Set(d.tf.title.keys());
  }
  const N = docs.length, idf = new Map();
  for (const [t, n] of df) idf.set(t, Math.log(1 + (N - n + .5) / (n + .5)));
  C.N = N; C.df = df; C.post = post; C.idf = idf; C.avg = {};
  for (const f of FIELDS) C.avg[f] = tot[f] / N || 1;
  C.maxIdf = Math.log(1 + (N - .5) / 1.5);
  C.vocab = [...df.keys()].filter(t => /^[a-z]{4,}$/.test(t));
  C.titles = new Map();
  for (const d of docs) if ((d.type === 'card' || d.type === 'faq') && !C.titles.has(titleKey(d.title))) C.titles.set(titleKey(d.title), d);
}
const norm = s => String(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/[^a-z0-9~^@{}.'"/#<>?!=:_ -]+/g, ' ').replace(/\s+/g, ' ').trim();
const titleKey = s => norm(s).replace(/^(?:a|an|the)\s+/, '').replace(/[?!.:]+$/, '').trim();
const weigh = (toks, w = 1, into = new Map()) => { for (const t of toks) into.set(t, Math.max(into.get(t) || 0, w)); return into; };
/* BM25 over the weighted fields */
function score(C, qt, only) {
  const s = new Float64Array(C.N), ok = only ? new Set(only.map(d => d.i)) : null;
  for (const [t, qw] of qt) {
    const P = C.post.get(t); if (!P) continue;
    const idf = C.idf.get(t);
    for (const i of P) {
      if (ok && !ok.has(i)) continue;
      const d = C.docs[i]; let tf = 0;
      for (const f of FIELDS) { const n = d.tf[f].get(t); if (n) tf += W[f] * n / (1 - B[f] + B[f] * d.len[f] / C.avg[f]); }
      s[i] += qw * idf * tf * (K1 + 1) / (K1 + tf);
    }
  }
  return s;
}
/* a word I have never seen may be a typo: the nearest known word, one edit away (two for long words; a short word
   keeps its first letter) */
function near(C, raw) {
  const w = stem(raw), max = raw.length >= 8 ? 2 : 1;
  let best = null, bd = max + 1;
  for (const v of C.vocab) {
    if (Math.abs(v.length - w.length) > max + 1 || (raw.length <= 5 && v[0] !== raw[0])) continue;
    /* the whole word first ("stahs" is stash); its stem only if that is closer, and a little dearer */
    const a = osa(raw, v, max), b = osa(w, v, max); if (Math.min(a, b) > max) continue;
    const d = Math.min(a, b + .5);
    if (d < bd || (d === bd && best && C.df.get(v) > C.df.get(best))) { bd = d; best = v; }
  }
  return best;
}
function osa(a, b, max) {
  const m = a.length, n = b.length; let p2 = null, p = Array.from({ length: n + 1 }, (x, j) => j);
  for (let i = 1; i <= m; i++) {
    const c = [i]; let low = i;
    for (let j = 1; j <= n; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c.push(v); if (v < low) low = v;
    }
    if (low > max) return max + 1;
    p2 = p; p = c;
  }
  return p[n];
}

/* ================= ranking ================= */
function query(C, q, level) {
  const core = tokens(q), qt = weigh(core), boosts = new Map(), fixed = new Map();
  let intents = 0;
  for (const it of INTENTS) {
    if (!it.re.test(q) || (it.not && it.not.test(q))) continue;
    intents++;
    weigh(tokens(it.add), .6, qt);
    for (const [k, b] of Object.entries(it.boost)) boosts.set(k, (boosts.get(k) || 0) + b);
  }
  for (const m of q.matchAll(BARE)) if (!new RegExp('\\bgit ' + m[1] + '\\b').test(q)) weigh(['git:' + m[1]], .5, qt);
  for (const m of q.matchAll(/[a-z]{4,}/g)) { const t = stem(m[0]); if (STOP.has(m[0]) || C.df.has(t) || fixed.has(t) || !core.includes(t)) continue; const v = near(C, m[0]); if (v) { weigh([v], .8, qt); fixed.set(t, v); } }
  /* a question that is one Git word asks for that word's main card */
  const words = core.filter(t => !/^git:|^gh:|^-/.test(t));
  if (words.length === 1 && MAIN[words[0]]) { const k = 'card:' + MAIN[words[0]]; boosts.set(k, (boosts.get(k) || 0) + 1); intents++; }
  if (level) {
    for (const id of level.learn || []) boosts.set('card:' + id, (boosts.get('card:' + id) || 0) + .25);
    boosts.set('lesson:' + level.id, (boosts.get('lesson:' + level.id) || 0) + .25);
  }
  return { core: [...new Set(core)], qt, boosts, intents, fixed };
}
function rank(C, q, level) {
  const Q = query(C, q, level), s = score(C, Q.qt);
  let top = 0; for (const v of s) if (v > top) top = v;
  const list = C.docs.map(d => {
    let v = s[d.i] * TYPE_PRIOR[d.type];
    const b = Q.boosts.get(d.key);
    if (b) v = v * (1 + b) + b * .25 * top;
    return { d, s: v };
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s || a.d.i - b.d.i);
  return { Q, list, conf: list.length ? confidence(C, Q, list[0].d) : 0 };
}
/* how much of the question the best document covers: rare words count more, and a word nobody knows counts most */
function confidence(C, Q, d) {
  const words = Q.core.filter(t => !/^git:|^gh:/.test(t));
  if (!words.length) return Q.intents ? .8 : (Q.core.length ? .6 : 0);
  let all = 0, got = 0, lost = 0;
  for (const t of words) {
    const known = C.idf.get(t);
    /* a word I read as a typo counts half: it may have been something else */
    if (known == null && Q.fixed.has(t)) { const v = Q.fixed.get(t), i = C.idf.get(v); all += i; lost += i / 2; if (has(d, v)) got += i / 2; continue; }
    const i = known == null ? C.maxIdf : known; all += i;
    if (known == null) lost += i; else if (has(d, t)) got += i;
  }
  let c = all ? got / all : 0;
  /* the way it was asked points at this document: trust that, unless much of the question is words I have never seen */
  if (Q.intents && Q.boosts.has(d.key)) c = Math.max(c, .8 * (1 - lost / all));
  return c;
}
const has = (d, t) => FIELDS.some(f => d.tf[f].has(t));

/* ================= sentences ================= */
function segs(d) {
  if (d.segs) return d.segs;
  const o = d.src, out = [];
  /* blk: sentences of one paragraph share it, so neighbours can be said together */
  const push = (list, kind, blk) => { for (const s of list) out.push(Object.assign({ kind, pos: out.length, li: false }, s, { blk: blk || kind + (s.blk || out.length) })); };
  if (d.type === 'card') { push([{ text: plain(o.summary) }], 'sum'); push(segments(o.body), 'body'); push((d.quiz || []).map(t => ({ text: t })), 'extra'); }
  else if (d.type === 'command') { push([{ text: `${o.cmd}: ${o.desc.replace(/^./, c => c.toLowerCase())}` }], 'sum'); push([{ text: `For example: ${o.example}` }], 'extra'); }
  else if (d.type === 'lesson') { push(segments(o.lesson.idea), 'body'); if (o.lesson.analogy) push([{ text: plain(o.lesson.analogy) }], 'extra'); }
  else if (d.type === 'chapter') { push(segments(o.chapter.idea), 'body'); push([{ text: plain(o.chapter.analogy) }], 'extra'); }
  else push(o.say.map(text => ({ text })), 'body', 'say');
  for (const s of out) s.toks = new Set(tokens(s.text));
  return (d.segs = out);
}
const sentScore = (C, s, qt) => { let v = 0; for (const [t, w] of qt) if (s.toks.has(t)) v += w * (C.idf.get(t) || 0); return v / (1 + s.text.length / 420) / (1 + .06 * s.pos) * (s.kind === 'extra' ? .7 : 1) * (s.li ? .8 : 1) * (/\?$/.test(s.text) ? .5 : 1); };
const overlap = (a, b) => { let n = 0; for (const t of a.toks) if (b.toks.has(t)) n++; return n / Math.max(1, Math.min(a.toks.size, b.toks.size)); };
/* a sentence that ends in ":" brings its list */
function withList(list, s) {
  if (!/:$/.test(s.text)) return s.text;
  const items = []; for (let k = s.pos + 1; k < list.length && list[k].li && items.length < 4; k++) items.push(list[k].text.replace(/\.$/, ''));
  return items.length ? stop(s.text + ' ' + items.join('; ')) : s.text;
}
/* the summary (or the first sentence) and the one or two sentences that answer the question best */
function pick(C, d, qt, n = 3) {
  const list = segs(d), scored = list.map(s => ({ s, v: sentScore(C, s, qt) }));
  const best = d.type === 'lesson' ? scored.filter(x => x.s.kind === 'body').sort((a, b) => b.v - a.v || a.s.pos - b.s.pos)[0] : null;
  const lead = list.find(s => s.kind === 'sum') || (best && best.v > 0 ? best.s : list[0]);
  const chosen = new Set([lead.pos]);
  /* a sentence comes with what it needs: a short one, or one that starts "This…", with the sentence before it; a
     question with its answer */
  const take = s => {
    chosen.add(s.pos);
    const prev = list[s.pos - 1], next = list[s.pos + 1];
    if ((s.text.length < 64 || /^(this|that|it|these|then|so|there)\b/i.test(s.text)) && !s.li && prev && prev.blk === s.blk && !prev.li) chosen.add(prev.pos);
    if (/\?$/.test(s.text) && next && next.blk === s.blk) chosen.add(next.pos);
  };
  const rest = scored.filter(x => x.s !== lead && x.v > 0 && !(x.s.kind === 'extra' && d.type !== 'card') && overlap(x.s, lead) < .7)
    .sort((a, b) => b.v - a.v || a.s.pos - b.s.pos);
  let added = 0;
  for (const x of rest) {
    if (added >= n - 1) break;
    if (chosen.has(x.s.pos) || [...chosen].some(p => overlap(list[p], x.s) >= .7)) continue;
    take(x.s); added++;
  }
  if (!added && n > 1 && d.type !== 'command') { const nx = list.find(s => s !== lead && s.kind !== 'extra'); if (nx) take(nx); }
  /* neighbours in one paragraph are said together; a sentence ending in ":" brings its list, said once */
  const out = [], used = new Set(); let cur = null;
  for (const p of [...chosen].sort((a, b) => a - b)) {
    if (used.has(p)) continue;
    const s = list[p]; let text = s.text;
    if (/:$/.test(text)) { const items = []; for (let k = p + 1; k < list.length && list[k].li && items.length < 4; k++) { items.push(list[k].text.replace(/[.,;:]+$/, '')); used.add(k); } if (items.length) text = text + ' ' + items.join('; ') + '.'; }
    if (cur && cur.blk === s.blk && cur.last === p - 1 && !s.li && !cur.li) { cur.text += ' ' + text; cur.last = p; }
    else { cur = { text, blk: s.blk, last: p, li: s.li }; out.push(cur); }
  }
  const paras = out.map(o => cap(stop(o.text)));
  while (paras.length > 1 && paras.join(' ').length > 720) paras.pop();
  return paras;
}

/* ================= commands ================= */
function describe(C, cmd) {
  const refs = (C.BL.commands || []).filter(r => cmd === r.cmd || cmd.startsWith(r.cmd + ' ')).sort((a, b) => b.cmd.length - a.cmd.length);
  const r = refs[0]; if (!r) return '';
  const rest = cmd.slice(r.cmd.length).trim(), w0 = rest.split(/\s+/)[0];
  if (rest) { const f = (r.flags || []).find(f => f[0].split(/\s+/)[0] === w0 && !/^</.test(w0)); if (f) return f[1]; }
  return r.desc.replace(/^./, c => c.toLowerCase()).replace(/\.$/, '');
}
function commandsOf(C, d, qt, n = 3) {
  let list = [];
  if (d.type === 'card') list = (d.src.commands || []).map(c => [c, describe(C, c)]);
  else if (d.type === 'lesson') list = (d.src.lesson.commands || []).map(([c, w]) => [plain(c), plain(w)]);
  else if (d.type === 'faq') list = (d.src.commands || []).slice();
  else if (d.type === 'command') {
    const r = d.src, flags = (r.flags || []).map(f => [/^git /.test(f[0]) ? f[0] : `${r.cmd} ${f[0]}`, f[1]]);
    const hit = flags.map((f, k) => ({ f, k, v: tokens(f[0]).filter(t => qt.has(t) && !/^git:|^gh:/.test(t) && t !== stem(r.cmd.split(' ').pop())).reduce((a, t) => a + qt.get(t) * (C.idf.get(t) || 0), 0) }))
      .filter(x => x.v > 0).sort((a, b) => b.v - a.v || a.k - b.k).map(x => x.f);
    list = [[r.cmd, r.desc.replace(/^./, c => c.toLowerCase()).replace(/\.$/, '')], ...hit];
    return list.slice(0, n);
  }
  const scored = list.map((c, k) => ({ c, k, v: [...new Set(tokens(c[0]))].reduce((a, t) => a + (qt.get(t) || 0) * (C.idf.get(t) || 0), 0) }));
  return scored.sort((a, b) => b.v - a.v || a.k - b.k).slice(0, n).map(x => x.c);
}
const pitfallOf = d => d.type === 'card' && d.src.pitfall ? plain(d.src.pitfall) : null;

/* ================= answers ================= */
const src = d => ({ type: d.type, id: d.id, title: d.title });
const relatedOf = (r, skip, n = 3) => {
  const out = [], seen = new Set(skip.map(d => d.key)), titles = new Set(skip.map(d => d.title.toLowerCase()));
  const top = r.list.length ? r.list[0].s : 0;
  for (const x of r.list) {
    if (out.length >= n || x.s < top * .12) break;
    if (seen.has(x.d.key) || titles.has(x.d.title.toLowerCase()) || x.d.type === 'chapter') continue;
    seen.add(x.d.key); titles.add(x.d.title.toLowerCase()); out.push(src(x.d));
  }
  return out;
};
/* the card that explains a command best, for its common mistake */
const cardFor = (C, r, d) => {
  if (d.type === 'card') return d;
  if (d.type !== 'command' && d.type !== 'lesson') return null;
  const cmd = d.type === 'command' ? d.src.cmd : null;
  for (const x of r.list.slice(0, 6)) if (x.d.type === 'card' && (!cmd || (x.d.src.commands || []).some(c => c === cmd || c.startsWith(cmd + ' ')))) return x.d;
  if (d.type === 'lesson') { const id = (d.src.level.learn || [])[0]; return id ? C.byKey.get('card:' + id) || null : null; }
  return null;
};
function answer(C, q, r) {
  const d = r.list[0].d, qt = r.Q.qt, card = cardFor(C, r, d);
  const paragraphs = pick(C, d, qt);
  if (d.type === 'command' && card) for (const p of pick(C, card, qt, 2)) if (paragraphs.length < 3 && !paragraphs.includes(p)) paragraphs.push(p);
  const sources = [d]; if (card && card !== d && (d.type === 'command' || d.type === 'lesson')) sources.push(card);
  const a = {
    q, kind: d.type === 'faq' ? 'game' : 'answer', title: d.title, paragraphs,
    commands: commandsOf(C, d, qt), pitfall: pitfallOf(card || d), sources: sources.map(src),
    related: relatedOf(r, sources), score: round(r.list[0].s)
  };
  if (d.type === 'faq' && d.src.action) a.action = Object.assign({}, d.src.action);
  return a;
}
const round = v => Math.round(v * 1000) / 1000;
/* "how do I do this?" on a station: the idea and its key commands, never its solution */
function stationAnswer(C, q, level) {
  const ls = C.byKey.get('lesson:' + level.id), cards = (level.learn || []).map(id => C.byKey.get('card:' + id)).filter(Boolean);
  const paragraphs = ['I won’t hand you the answer, but I can tell you what this station is about.'];
  /* the lesson's sentences about its own commands and ideas, not the scene it sets */
  const qt = weigh(tokens((ls ? ls.src.lesson.commands.map(c => plain(c[0])).join(' ') : '') + ' ' + cards.map(c => c.title).join(' ')));
  if (ls) paragraphs.push(...pick(C, ls, qt, 2));
  else if (cards[0]) paragraphs.push(cap(stop(segs(cards[0])[0].text)));
  paragraphs.push('Stuck? Hints are free, from a nudge up to the exact command: press Hint or type hint. Only showing the full solution limits your stars.');
  const sources = [ls, ...cards].filter(Boolean);
  return { q, kind: 'answer', title: `This station: ${level.title}`, paragraphs,
    commands: ls ? commandsOf(C, ls, new Map()) : [], pitfall: cards[0] ? pitfallOf(cards[0]) : null,
    sources: sources.map(src), related: [C.byKey.get('faq:hints')].filter(Boolean).map(src), score: 1 };
}
const DEFAULTS = ['card:staging-area', 'card:branches', 'card:reset-vs-revert'];
function unknown(C, q, r) {
  const related = r && r.list.length ? relatedOf(r, [], 3) : [];
  for (const k of DEFAULTS) if (related.length < 3 && !related.find(x => x.type + ':' + x.id === k) && C.byKey.get(k)) related.push(src(C.byKey.get(k)));
  return { q, kind: 'unknown', title: 'I don’t know that one yet',
    paragraphs: ['I don’t know that one yet. I can answer questions about Git, GitHub and how Mainline works, from the Field guide, the lessons and my own notes.', 'These are the closest topics I have. Or ask it another way, with the Git command or the word the game uses.'],
    commands: [], pitfall: null, sources: [], related, score: r && r.list.length ? round(r.list[0].s) : 0 };
}

/* ================= X vs Y ================= */
const LEAD = /^(?:(?:what(?:'s| is| are)|whats|tell me|explain|please|so|and|but|hedley|mayor)\b[\s,]*)+/;
const tidy = s => s.replace(/[?!.]+$/, '').replace(/^(?:(?:the|a|an|git|using|use|doing|to|between|of)\s+)+/, '').replace(/\s+(?:commands?|in git|on github|exactly|really)$/, '').trim();
function sides(q) {
  const s = q.replace(/[?!]+$/, '').trim();
  const pats = [
    /\bdifferen(?:ce|ces|t)\b.*?\bbetween\s+(.+?)\s+(?:and|&|vs\.?|versus)\s+(.+)$/,
    /^(?:what(?:'s| is| are) )?(?:the )?differen(?:ce|ces)\s+(?:of\s+)?(.+?)\s+(?:and|vs\.?|versus|or)\s+(.+)$/,
    /\bhow (?:is|are|does|do)\s+(.+?)\s+differ(?:ent)?\s+(?:from|than|to)\s+(.+)$/,
    /^(.+?)\s+(?:vs\.?|versus|compared (?:to|with)|against)\s+(.+)$/,
    /^(.+?)\s+(?:and|&)\s+(.+?)\s+(?:difference|differences|compared)$/,
    /^(?:should i (?:use |do |run )?|when (?:should i|do i|to) (?:use |do )?|which (?:one )?(?:should i use|is better|do i need|to use)[,:]?\s*)(.+?)\s+or\s+(.+)$/
  ];
  for (const re of pats) { const m = re.exec(s); if (m) return [tidy(m[1].replace(LEAD, '')), tidy(m[2])]; }
  const m = /^(.+?)\s+or\s+(.+)$/.exec(s.replace(LEAD, ''));
  if (m && m[1].split(' ').length <= 3 && m[2].split(' ').length <= 3) return [tidy(m[1]), tidy(m[2])];
  return null;
}
const mainTok = (C, s) => { const t = tokens(s).filter(t => C.idf.has(t) && !/^git:|^gh:/.test(t)).sort((a, b) => C.idf.get(b) - C.idf.get(a)); return t[0] || null; };
function compare(C, q, pair, level) {
  const [x, y] = pair; if (!x || !y || x === y) return null;
  const side = s => {
    const r = rank(C, s, level); if (!r.list.length || r.conf < .5) return null;
    const top = r.list[0].s, card = r.list.slice(0, 3).find(e => e.d.type === 'card' && e.s >= top * .6);
    return { r, d: (card || r.list[0]).d, tok: mainTok(C, s) };
  };
  const A = side(x), Bs = side(y); if (!A || !Bs) return null;
  /* both sides are one card ("reset --hard vs reset --soft"): that card answers, as an ordinary question */
  if (A.d === Bs.d) return null;
  /* a card that is about exactly these two ("Reset or revert?") leads */
  const bridge = A.tok && Bs.tok ? C.docs.find(d => d.type === 'card' && d.titleToks.has(A.tok) && d.titleToks.has(Bs.tok) && [...d.titleToks].filter(t => !/^git:|^gh:/.test(t) && t !== A.tok && t !== Bs.tok).length <= 1) : null;
  const all = new Map([...A.r.Q.qt, ...Bs.r.Q.qt]);
  const first = (d, r) => pick(C, d, r.Q.qt, 1)[0];
  const paragraphs = [];
  if (bridge) paragraphs.push(first(bridge, A.r));
  for (const [d, r] of [[A.d, A.r], [Bs.d, Bs.r]]) { const p = first(d, r); if (d !== bridge && !paragraphs.includes(p)) paragraphs.push(p); }
  /* the sentence that sets them side by side */
  const CONTRAST = /;|\b(while|unlike|whereas|instead|but|both|rather than|opposite|differ\w*|compared?)\b/i;
  const both = [bridge, A.d, Bs.d].filter(Boolean).flatMap(d => segs(d).map(s => ({ d, s })))
    .filter(e => A.tok && Bs.tok && e.s.toks.has(A.tok) && e.s.toks.has(Bs.tok) && (e.d === bridge || CONTRAST.test(e.s.text)))
    .map(e => ({ e, v: sentScore(C, e.s, all) * (CONTRAST.test(e.s.text) ? 1.5 : 1) })).sort((a, b) => b.v - a.v || a.e.d.i - b.e.d.i || a.e.s.pos - b.e.s.pos);
  for (const b of both) { const t = cap(stop(withList(segs(b.e.d), b.e.s))); if (!paragraphs.includes(t) && paragraphs.length < 4) { paragraphs.push(t); break; } }
  const commands = []; for (const [d, r] of [[A.d, A.r], [Bs.d, Bs.r]]) { const c = commandsOf(C, d, r.Q.qt, 2).find(c => !commands.find(k => k[0] === c[0])); if (c) commands.push(c); }
  const pits = [bridge, A.d, Bs.d].filter(Boolean).map(d => ({ d, p: pitfallOf(d) })).filter(e => e.p);
  const pit = pits.find(e => e.d === bridge) || pits.find(e => (e.d === A.d && Bs.tok && tokens(e.p).includes(Bs.tok)) || (e.d === Bs.d && A.tok && tokens(e.p).includes(A.tok))) || pits[0];
  const sources = [bridge, A.d, Bs.d].filter((d, k, a) => d && a.indexOf(d) === k);
  const r = rank(C, q, level);
  return { q, kind: 'compare', title: `${cap(x)} vs ${y}`, paragraphs, commands, pitfall: pit ? pit.p : null,
    sources: sources.map(src), related: relatedOf(r, sources), score: round(Math.min(A.r.list[0].s, Bs.r.list[0].s)) };
}

/* ================= ML.ask ================= */
function ask(question, ctx) {
  const C = build();
  const q = norm(String(question == null ? '' : question).slice(0, 300));
  const level = ctx && ctx.levelId ? (ML.LEVELS || []).find(l => l.id === ctx.levelId) || null : null;
  const out = a => { a.q = String(question == null ? '' : question).trim(); return a; };
  /* a topic picked from a list ({ topic: 'card:stash' }, a related link): that document, asked by its title */
  const pin = ctx && ctx.topic ? C.docs.find(d => d.key === ctx.topic) : null;
  if (pin) { const r = rank(C, norm(pin.title), level); r.list = [{ d: pin, s: r.list.length ? r.list[0].s : 1 }, ...r.list.filter(x => x.d !== pin)]; const a = answer(C, norm(pin.title), r); a.q = pin.title; return a; }
  if (!q) return out(unknown(C, q, null));
  /* "how do I do this?": on a station, its idea; anywhere else, a question I can't place */
  const words = tokens(q).filter(t => !VAGUE.has(t) && !/^git:|^gh:/.test(t));
  if (!words.length && (level || /\b(this|that|it|station|level|exercise)\b/.test(q))) return out(level ? stationAnswer(C, q, level) : unknown(C, q, rank(C, q, null)));
  /* a card asked by its own name */
  const named = C.titles.get(titleKey(q.replace(LEAD, '')));
  const pair = sides(q);
  if (named && !pair) { const r = rank(C, q, level); r.list = [{ d: named, s: r.list.length ? r.list[0].s : 1 }, ...r.list.filter(x => x.d !== named)]; return out(answer(C, q, r)); }
  if (pair) { const a = compare(C, q, pair, level); if (a) return out(a); }
  const r = rank(C, q, level);
  if (named) { r.list = [{ d: named, s: r.list.length ? r.list[0].s : 1 }, ...r.list.filter(x => x.d !== named)]; return out(answer(C, q, r)); }
  if (!r.list.length || r.conf < .45) return out(unknown(C, q, r));
  return out(answer(C, q, r));
}
ML.ask = ask;
/* for tuning: how a question was read and the four best documents */
ML.ask._debug = q => { const C = build(), r = rank(C, norm(q), null); return { conf: r.conf, core: r.Q.core, fixed: [...r.Q.fixed], intents: r.Q.intents, top: r.list.slice(0, 4).map(x => x.d.key + ' ' + x.s.toFixed(2)) }; };
/* for the tests: what the corpus holds */
ML.ask.corpus = () => build().docs.map(d => ({ type: d.type, id: d.id, title: d.title }));
})(typeof window !== 'undefined' ? window : globalThis);
