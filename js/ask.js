/* Mainline: Ask Hedley, a small question answerer (DOM-free, loaded by the game and the tests).
   Retrieval and templates, no language model, so it works offline from file:// with no server and no keys.
   The corpus is the game's own text, built once on the first question: the Field guide's concept cards and command
   reference (BL_CONTENT in content.js), the lessons and chapter intros (ML.LESSONS, ML.CHAPTERS in lessons.js), the
   rapid-fire explanations (each folded into the card it explains) and the short FAQ about the game below. Level
   briefs, hints and solutions are never read: an answer must not give an exercise away.
   ML.ask(question, { levelId, prev }) ranks the documents with BM25 over weighted fields (title > commands > summary >
   body), after a light stemmer, stop words, Git-aware tokens (cherry-pick, --force-with-lease, HEAD~2, rebase -i,
   .gitignore; "git foo" is the command foo), a table of the ways people ask (take back → reset, revert, restore…), other
   words for each card (ALSO: "for later" is stashing) and for everyday words (SYN_WORDS: "online" is GitHub and pushing).
   A question made mostly of words that are not about Git, GitHub or the game gets "I don't know"; ctx.prev, the first
   source of my last answer, lets a follow-up ("how do I get it back?") stay on that topic.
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
  'hey hi hello thanks thank ok okay like know go goes going gonna kind sort actually exactly possible again still now vs versus dont doesnt cant wont isnt arent didnt wasnt wouldnt couldnt shouldnt hasnt havent mess messed screwed oops pls plz thx ty u ur lol').split(' '));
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
/* on a station, asking for "the command to type" is asking for its solution too */
const VAGUE_HERE = new Set([...VAGUE, ...['give', 'type', 'command', 'commands', 'run', 'enter', 'right', 'correct', 'exact'].map(stem)]);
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
    { id: 'progress', title: 'Saving your progress', keys: 'save saving saved progress autosave keep lose lost browser localstorage device account private window clear data reset wipe erase start over scratch send data privacy server',
      say: ['You never need to press save: I keep your stars, stations, xp and badges as you play, in this browser on this device.',
        'The station you were on waits for you, just as you left it.',
        'There is no account, and nothing is sent anywhere.',
        'To play on another device or browser, or to keep a backup, copy your save code from the home page, under Your progress.',
        'Private windows forget everything when you close them, and clearing this browser’s data starts you over.',
        'To start again from nothing, choose Start over under Your progress on the home page. It can’t be undone, so copy your save code first if you might want your progress back.',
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
        'A locked station shows a padlock, and boarding it tells you which station opens it.',
        'You can’t skip ahead on a line, but the first station of every line is always open, so you can start another line at any time.'] },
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
    { id: 'sandbox', title: 'The Sandbox', keys: 'sandbox free play playground experiment try anything break teammate practice practise freely safe',
      say: ['The Sandbox is free play: a repository called sandbox, already connected to GitHub (you/sandbox, with CI), with no goals and no score.',
        'Buttons in the mission panel make a teammate push to main or open a pull request for you to review.',
        'Try a merge conflict on purpose, or rebase a branch and find the ghosts with git reflog.'],
      action: { act: 'sandbox', label: 'Open the Sandbox' } },
    { id: 'finale', title: 'The finale', keys: 'finale finish end ending complete completed all stations every station graduation graduate ticket certificate diploma',
      say: ['Clear every station and I open Mainline City for you: your totals, what you can now do on each line, and where to go next with real Git.',
        'You also get a graduation ticket with your name on it, which you can save as a picture.',
        'After that, the home page offers the finale again.'] },
    { id: 'town', title: 'Mainline City, the town', keys: 'town city building buildings crane landmark landmarks district lot lots home screen grow hall story chapter chapters',
      say: ['The home screen is Mainline City, and it grows as you play.',
        'Every station you clear raises its building beside its line, and a whole line cleared raises its district’s landmark.',
        'A crane with the red pin marks the next stop. Click any lot to board its station.',
        'Click the Town Hall in the middle and I’ll tell you the story of the city: a chapter for each landmark, opened when you finish its line.'] },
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
    { id: 'files', title: 'The Files panel', keys: 'files panel column columns three places working folder marker markers chip chips question mark colour same content shelf edit editor open view see where my files',
      say: ['The Files panel shows each file in three places: your working folder, the staging area and the last commit.',
        'A ? means untracked, A added, M modified, and ✓ the same as the next column; the same colour means the same content.',
        'git add copies a file into the middle column, and git commit saves the middle column as a new station. Click a file to edit it.'] },
    { id: 'github-panel', title: 'The GitHub tab', keys: 'github tab panel simulated hosted teammates ci runs dot see where pull requests issues in the game',
      say: ['Mainline simulates GitHub: hosted repositories with issues and pull requests, CI runs that take a few seconds, and teammates who review, approve and push.',
        'The GitHub tab beside the Files panel shows them, and a dot on it means something happened there.'] },
    { id: 'field-guide', title: 'The Field guide', keys: 'field guide cards concepts concept command reference search look up documentation docs',
      say: [`The Field guide has ${C} concept cards and a reference of ${R} commands, each with the mistake people make most.`,
        'Open it from the top bar and search it, or type a command followed by --help in the terminal to open its entry.'],
      action: { act: 'guide', label: 'Open the Field guide' } },
    { id: 'hedley', title: 'Mayor Hedley', keys: 'hedley mayor who are you your name guide coach',
      say: ['I’m Hedley, mayor of Mainline City. I read you each brief, explain each step, think through the hints with you and cheer every station you clear.',
        'Ask me about Git, GitHub or the game, here or by typing ask and your question in the terminal.'] },
    { id: 'primer', title: 'How Git works, and the tour', keys: 'how git works primer tour show me around welcome how mainline works pictures beginner new start video videos',
      say: ['How Git works, in the top bar, opens a one-minute primer with five pictures.',
        'How Mainline works, on the home page, opens my guide to the game again.',
        'My welcome video plays again from the first page of that guide. Each line’s one-minute video plays the first time you board its first station, and again from the line’s name in the Field guide.',
        'On a station, type help and choose Show me around this screen for the four-stop tour.'],
      action: { act: 'primer', label: 'How Git works' } },
    { id: 'simulation', title: 'Is this real Git?', keys: 'real git simulation simulated simulate fake actual pipes install hashes limits break safe harm risk',
      say: ['Mainline simulates Git and GitHub in your browser: there is nothing to install and nothing you can break.',
        'Pipes (|), git submodule, git worktree, git lfs and some rare flags are not simulated; the terminal says so, and the Field guide still explains them.',
        'Hashes look real, but the game computes them, not Git.'] },
    { id: 'about', title: 'What is Mainline?', keys: 'mainline game play how to play what is this about begin how many stations how long take',
      say: ['Mainline teaches Git and GitHub through real commands on a metro map: every commit is a station, every branch a coloured line, and the red marker is HEAD.',
        `There are ${lv} stations on ${ln} lines, from your first commit to running a project on GitHub. Board the first station and clear its goals.`] },
    { id: 'git-github', git: true, cards: ['github-repository'], title: 'Git and GitHub', keys: 'git github difference website hosting host version control tool online',
      say: ['Git is the version control tool on your computer: it records snapshots of your project as commits, keeps branches and lets you go back in history, all offline.',
        'GitHub is a website that hosts Git repositories online so people can share them, and adds pull requests, code review, issues, Actions and Pages on top.',
        'You can use Git without GitHub. git push and git pull move commits between your computer and a repository on GitHub, a remote usually called origin.',
        'In Mainline the terminal runs Git, and the GitHub tab shows the simulated GitHub.'],
      commands: [['git push', 'send your commits to GitHub'], ['git pull', 'bring new commits down from GitHub'], ['gh repo create', 'make a repository on GitHub from the terminal']] },
    { id: 'main-master', git: true, cards: ['branches'], title: 'main and master', keys: 'main master default branch name first',
      say: ['main and master are two names for the same thing: the first, default branch of a repository. To Git it is a branch like any other.',
        'Older Git versions and older projects call it master; GitHub, most new projects and Mainline call it main.',
        'git branch -m master main renames it, and git config --global init.defaultBranch main makes new repositories start with main.'],
      commands: [['git branch', 'list branches: the star marks yours'], ['git branch -m master main', 'rename master to main'], ['git config --global init.defaultBranch main', 'start new repositories on main']] },
    { id: 'wrong-branch', git: true, cards: ['branches', 'reset', 'cherry-pick'], title: 'Committed on the wrong branch', keys: 'wrong branch committed commit mistake move commit another branch',
      say: ['If the commit should start a new branch: git branch <new-branch> keeps it there, then git reset --hard HEAD~1 takes it off the branch you are on.',
        'If it belongs on a branch that already exists: git switch to that branch and git cherry-pick <commit> copies it there, then switch back and git reset --hard HEAD~1 removes the original.',
        'Only reset commits you have not pushed. If the wrong branch is already on GitHub, git revert <commit> undoes it with a new commit instead.'],
      commands: [['git branch <new-branch>', 'keep the commit on a new branch'], ['git reset --hard HEAD~1', 'take the last commit off this branch'], ['git cherry-pick <commit>', 'copy one commit onto the branch you are on']] },
    { id: 'lost-changes', git: true, cards: ['git-status', 'stash', 'reflog'], title: 'Where did my changes go?', keys: 'where changes disappeared gone missing vanished lost work edits find',
      say: ['Look first: git status shows your uncommitted edits and the branch you are on. Edits travel with you when you switch branches, so you may simply be on another one.',
        'git stash list shows work you put aside; git stash pop brings the newest entry back.',
        'Committed work is almost never lost: git reflog lists every commit HEAD has visited, so you can find the hash and git branch rescue <hash> puts a branch on it.',
        'Edits you never committed and then threw away with git reset --hard or git restore are gone: Git never stored them.'],
      commands: [['git status', 'what changed, and which branch you are on'], ['git stash list', 'work put aside on the stash'], ['git reflog', 'every commit HEAD has visited']] },
    { id: 'push-fails', git: true, cards: ['non-fast-forward', 'push-upstream', 'authentication'], title: 'When git push fails', keys: 'push fails failed failing error refused cannot work problem',
      say: ['The first error line names the cause.',
        '! [rejected] with fetch first or non-fast-forward: GitHub has commits you do not have. git pull (or git pull --rebase), then push again.',
        'has no upstream branch: the branch is not on GitHub yet. git push -u origin <branch> creates it there and links the two.',
        'Permission denied or error 403: GitHub does not know you, or you may not push to that repository. gh auth login signs you in; for someone else’s project, fork it and push to your fork.'],
      commands: [['git pull --rebase', 'bring their commits down, yours on top'], ['git push -u origin <branch>', 'put a new branch on GitHub'], ['gh auth status', 'check who GitHub thinks you are']] },
    { id: 'ask', title: 'Asking me questions', keys: 'ask asking question questions answers panel chat',
      say: ['Ask me in plain words: how do I undo my last commit, merge vs rebase, or what does the dotted line mean.',
        'Press Ask in the top bar, or type ask and your question in the terminal. I answer from the Field guide, the lessons and my own notes about the game, and I say where each answer comes from.',
        'In the Ask panel you can follow up on my last answer, like how do I get it back? or is it safe?',
        'On a station I point you at the idea behind it, never at its solution: that is what hints are for. On a night run I keep quiet about the station.'] }
  ];
};

/* Git's own messages, as the game's engine prints them (and real Git's wording where it differs): what each means and
   the usual way on. A question that contains one gets this answer; the first that matches wins, so the more particular come first. */
const M = (id, re, text, say, commands, cards) => ({ id, re, text, say, commands, cards });
const NONAME = [
  ['Git does not know that name: there is no branch, tag or commit called that here.',
    'git branch -a lists the branches, remote ones too. A teammate’s branch appears as origin/<name> after git fetch, and git log --oneline shows commit hashes.'],
  [['git branch -a', 'every branch, remote ones too'], ['git fetch', 'learn about new branches on GitHub'], ['git log --oneline', 'commit hashes']], ['branches', 'remote-tracking']];
const MESSAGES = [
  M('norepo', /\bnot a git repository\b/, 'fatal: not a git repository',
    ['You ran a Git command in a folder that is not a repository: there is no .git folder here or in any folder above.',
      'cd into your project (pwd and ls show where you are), or run git init to make this folder a repository. git clone <url> copies an existing one.'],
    [['pwd', 'the folder you are in'], ['ls', 'what is in it'], ['git init', 'make this folder a repository']], ['repository']),
  M('overwrite', /\bwould be overwritten by\b|\bplease commit your changes or stash them\b/, 'Your local changes would be overwritten',
    ['Git stopped because you have uncommitted edits to files that this command would replace. Going ahead would destroy them.',
      'Commit them, or put them aside with git stash and bring them back later with git stash pop, then run the command again. git status lists the files.'],
    [['git status', 'which files have edits'], ['git stash', 'put your edits aside'], ['git stash pop', 'bring them back afterwards']], ['stash', 'switch-checkout']),
  M('rejected', /\bfailed to push some refs\b|\bupdates were rejected\b|! ?rejected\b|\brejected\b.*\b(fetch first|non-fast-forward)\b|^(it says |says |got |error |push )?rejected\b|\b(push|pushed|pushing)\b.*\brejected\b|\brejected\b.*\bpush/, '! [rejected] … failed to push some refs',
    ['GitHub refused your push because its branch has commits you do not have: accepting it would throw them away.',
      'Bring them down and combine them first: git pull (or git pull --rebase for a straight line), fix any conflicts, then git push again.',
      'Don’t reach for --force on a shared branch: that is exactly the work it would delete.'],
    [['git pull --rebase', 'bring their commits down, yours on top'], ['git pull', 'bring their commits down and merge'], ['git push', 'try again afterwards']], ['non-fast-forward', 'pull']),
  M('conflict', /\bconflict \(?(content|modify\/delete|add\/add)\b|\bmerge conflict in\b|\bautomatic merge failed\b|\bfix conflicts and then\b|\bcould not apply\b/, 'CONFLICT (content): Merge conflict in …',
    ['Both sides changed the same lines, so Git stopped and wants you to choose. The lines that say Merge conflict in name the files.',
      'Open each one, keep the lines you want and delete the <<<<<<<, ======= and >>>>>>> markers, then git add the file. git commit finishes a merge; git rebase --continue goes on with a rebase.',
      'Or back out: git merge --abort (or git rebase --abort) puts everything back as it was.'],
    [['git status', 'which files have conflicts'], ['git add <file>', 'mark a file resolved'], ['git merge --abort', 'back out of the merge']], ['merge-conflicts', 'merge-abort']),
  M('upstream', /\bhas no upstream branch\b|\bno upstream (branch|configured)\b|\bthere is no tracking information\b/, 'The current branch has no upstream branch',
    ['Your branch exists only on your computer: Git does not know which branch on GitHub it belongs to.',
      'git push -u origin <branch> creates it on GitHub and links the two (-u is short for --set-upstream). After that, plain git push and git pull just work.'],
    [['git push -u origin <branch>', 'create the branch on GitHub and link it'], ['git branch -vv', 'which branch each one tracks']], ['push-upstream']),
  M('auth', /\bpermission denied \(?publickey|\bpermission to \S+ denied\b|\breturned error: 403\b|\bauthentication failed\b|\bpassword authentication\b|\bcould not read from remote repository\b/, 'Permission denied (publickey)',
    ['GitHub did not accept who you are. Permission denied (publickey) means your SSH key is missing or not added to your GitHub account; an error 403 means your account may not push to that repository.',
      'gh auth status shows who you are signed in as, and gh auth login signs you in. For someone else’s project, fork it and push to your fork.'],
    [['gh auth status', 'who GitHub thinks you are'], ['gh auth login', 'sign in to GitHub'], ['gh repo fork', 'your own copy to push to']], ['authentication', 'forks']),
  M('detached', /\byou are in '?detached head'? state\b|\bhead detached (at|from)\b|\bhead is now at\b/, 'You are in ‘detached HEAD’ state',
    ['HEAD points straight at a commit instead of a branch. You can look around safely, but commits you make here belong to no branch.',
      'git switch - takes you back to the branch you came from; git switch -c <name> keeps whatever you made here on a new branch.'],
    [['git switch -', 'back to the branch you were on'], ['git switch -c <new-branch>', 'keep this point on a new branch'], ['git switch <branch>', 'go to any branch']], ['detached-head']),
  M('ahead', /\byour branch is ahead of\b/, 'Your branch is ahead of ‘origin/main’',
    ['You have commits that GitHub does not have yet; the number says how many. Nothing is wrong: it is a reminder.',
      'git push sends them, and then the two match again.'],
    [['git push', 'send your commits to GitHub'], ['git status', 'check again afterwards']], ['remote-tracking', 'push-upstream']),
  M('behind', /\byour branch is behind\b/, 'Your branch is behind ‘origin/main’',
    ['GitHub has commits that your branch does not have yet. Can be fast-forwarded means you have none of your own, so nothing needs merging.',
      'git pull brings them down. git status compares with what you last fetched, so git fetch first if you want the latest news.'],
    [['git pull', 'bring their commits down'], ['git fetch', 'update origin/main without touching your branch']], ['remote-tracking', 'pull']),
  M('diverged', /\bdivergent branches\b|\bhave diverged\b|\bhow to reconcile\b/, 'You have divergent branches',
    ['Your branch and the one on GitHub both have new commits since they last matched, so Git asks how to combine them.',
      'git pull --rebase replays your commits on top of theirs, for a straight line; git config pull.rebase false makes git pull merge them instead. Either way, push afterwards.'],
    [['git pull --rebase', 'your commits on top of theirs'], ['git config pull.rebase true', 'always pull with rebase'], ['git config pull.rebase false', 'always pull with a merge']], ['pull', 'rebase']),
  M('pathspec', /\bpathspec .*did not match\b|\bdid not match any file/, 'pathspec … did not match any file(s)',
    ['Git found no file, or no branch, by that name here. Names are case-sensitive, and a path is relative to the folder you are in.',
      'ls lists the files, git status shows what Git sees, and git branch lists the branches.'],
    [['ls', 'the files in this folder'], ['git status', 'what Git sees'], ['git branch', 'the branches']], ['git-status', 'branches']),
  M('unrelated', /\bunrelated histories\b/, 'refusing to merge unrelated histories',
    ['The two branches share no commit at all. It usually happens when a repository was started twice: once on GitHub with a README, once on your computer with git init.',
      'If you really want them joined, git merge origin/main --allow-unrelated-histories does it once. Otherwise clone the GitHub repository and copy your files into it.'],
    [['git log --oneline --graph --all', 'see the two separate histories'], ['git merge origin/main --allow-unrelated-histories', 'join them, once']], ['remotes', 'three-way-merge']),
  M('identity', /\bplease tell me who you are\b|\bauthor identity unknown\b|\bunable to auto-detect email\b/, 'Author identity unknown',
    ['Git puts a name and an email on every commit, and none is set on this computer yet, so it refused to commit.',
      'Set them once with git config --global user.name and git config --global user.email, then commit again. Without --global they apply to this repository only.'],
    [['git config --global user.name "Your Name"', 'the name on your commits'], ['git config --global user.email "you@example.com"', 'the email on your commits'], ['git config --list', 'what is set now']], ['git-config']),
  M('exists', /\ba branch named .+ already exists\b/, 'a branch named … already exists',
    ['There is already a branch with that name, so Git won’t make a second one.',
      'git switch <name> moves you onto the one that exists. To start a new one, pick another name, or delete the old branch first with git branch -d <name>.'],
    [['git branch', 'the branches you have'], ['git switch <name>', 'go to the branch that exists']], ['branches']),
  M('unstaged', /\bcannot (pull with rebase|rebase)\b.*\bunstaged changes\b|\byou have unstaged changes\b/, 'You have unstaged changes',
    ['Git won’t rebase while you have uncommitted changes: replaying commits under your edits could mix them up.',
      'Commit them first, or put them aside with git stash, run the command again, then git stash pop brings them back.'],
    [['git status', 'what is not committed'], ['git stash', 'put the changes aside'], ['git stash pop', 'bring them back afterwards']], ['stash', 'pull']),
  M('noname', /\bnot something we can merge\b/, 'not something we can merge', ...NONAME),
  M('badref', /\bunknown revision\b|\binvalid reference\b|\bnot a valid object name\b|\bambiguous argument\b/, 'unknown revision or invalid reference', ...NONAME),
  M('clean', /\bnothing to commit\b|\bworking tree clean\b|\bnothing added to commit\b/, 'nothing to commit, working tree clean',
    ['That is good news, not an error: everything in your files is already committed, so there is nothing new to save.',
      'To commit something, change or create a file, git add it, then git commit. If it says nothing added to commit but untracked files present, you have new files that are not staged yet: git add them first.',
      'It has nothing to do with git clean, which deletes untracked files.'],
    [['git status', 'what changed since the last commit'], ['git add <file>', 'stage a file for the next commit'], ['git log --oneline', 'the commits you already have']], ['git-status', 'staging-area'])
];
/* ================= how people ask =================
   Each row: the words people use, the Git words they mean (added to the query, weighted lower) and the documents that
   answer it best (boosted). `not` keeps a row from firing on a question another row owns. */
const I = (re, add, boost, opt) => Object.assign({ re, add, boost }, opt);
const INTENTS = [
  /* what Git and GitHub are (asked directly, never as two sides to compare) */
  I(/^(what|whats|what's)( is| are)? (git|github)( for)?\??$|^(git|github)\??$|\bgit (vs\.?|versus|and|or) github\b|\bgithub (vs\.?|versus|and|or) git\b|\bwhat does (git|github) do\b|\b(is|are) git and github\b/, 'git github', { 'faq:git-github': 3 }, { direct: true }),
  I(/\bmaster\b/, 'main default branch', { 'faq:main-master': 2.2, 'card:branches': .4 }),
  /* recipes */
  I(/\bwrong branch\b|\b(commit\w*|made (a|the|my) commits?)( \w+)? (to|on|in|into) (the |a )?(another|other|different) branch\b/, 'wrong branch', { 'faq:wrong-branch': 3 }),
  I(/\bwhere (are|is|did|have) (my|the|all my) (changes|work|files?|edits|commits?|code)\b|\b(changes|work|files?|edits|code)\b.*\b(disappeared|vanished|gone|missing)\b|\b(my|the) changes (are|were) lost\b|\b(changes|work|edits)\b.*\blost\b|\blost (my )?(changes|work|edits)\b/, 'where changes lost', { 'faq:lost-changes': 3 }),
  I(/\b(push|pushing)\b.*\b(doesn'?t|does not|won'?t|will not|isn'?t|not|fails?|failed|failing|broken|problem|error|issue)\b|\b(can'?t|cannot|unable to|not able to)\b.*\bpush\b/, 'push fails', { 'faq:push-fails': 3 }),
  /* undo */
  I(/\b(undo|reverse|take back|recover from|revert|get back from|go back from|go back before)\b.*\b(rebase|reset|amend|squash)\b|\bundo (a |the |my |that )?(git )?merge\b/, 'reflog reset --hard head@{1}', { 'card:reflog': 2.2 }),
  I(/\b(undo|take back|revert|remove|delete|cancel|get rid of|go back|roll ?back|uncommit|drop|reverse)\b.*\b(last|latest|previous|recent|most recent)\b.*\bcommit|\buncommit\b|\bundo (a|my|the|that|this) commit/, 'reset revert --soft head~1', { 'card:reset': 1.3, 'card:reset-vs-revert': 1, 'card:revert': .5, 'command:git reset': .4 }),
  I(/\b(undo|take back|revert|reverse|cancel)\b.*\bcommit\b.*\b(pushed|shared|public|remote|github|origin|others|team)\b|\b(pushed|shared)\b.*\b(undo|take back|revert)\b/, 'revert new commit shared', { 'card:revert': 1.6, 'card:reset-vs-revert': 1.1 }),
  I(/\b(undo|take (it )?back|go back|roll ?back|reverse|oops|mistake|messed up|screwed up|went wrong)\b/, 'reset revert restore reflog', { 'card:reset-vs-revert': 1.2, 'card:reflog': .3 }, { not: /\bundo (button|a move|my move|a step|the step|my step)\b|\bfiles?\b|\bchanges?\b|\bedits?\b|\bcommit|\bstag|\badd\b|\bmerge|\brebase|\bbranch/ }),
  I(/\bunstage|\bun-stage|\b(remove|take|get)\b.*\b(out of|off|from) (the )?(staging|index|stage)|\bundo (git )?add\b/, 'restore --staged unstage', { 'card:git-restore': 1.2, 'card:staging-area': .6 }),
  I(/\b(discard|throw away|throw out|get rid of|revert|reset|undo|lose|drop)\b.*\b(changes?|edits?|modifications?|uncommitted)\b/, 'restore discard', { 'card:git-restore': .9, 'card:reset': .2 }, { not: /\bcommit|\bstash/ }),
  I(/\b(restore|recover|get back|bring back|undelete)\b.*\b(deleted |old |previous |lost )?files?\b/, 'restore file', { 'card:git-restore': 1 }),
  I(/\b(old|older|previous|earlier|last week'?s?|yesterday'?s?)\b.*\bversion\b.*\bfiles?\b|\bfiles?\b.*\b(old|older|previous|earlier)\b.*\bversion\b|\b(go back|revert|restore|get back|bring back)\b.*\bfiles?\b.*\b(old|older|previous|earlier|last)\b.*\b(version|commit)\b/, 'restore --source source ago file', { 'card:git-restore': 1.8 }),
  I(/\b(go|going|jump|move|step|travel)( way)? back\b.*\b(one|a|1|two|2|three|3|few|couple of|some|\d+) commits?\b/, 'head~1 relative parent detach', { 'card:relative-refs': 1.6, 'card:detached-head': .6 }, { also: ['card:reset-vs-revert'] }),
  I(/\b(go|going|jump|move|travel|return)( way)? back\b.*\b(old|older|previous|earlier|past|specific|certain) commit\b|\b(look at|visit|see|check ?out|open|explore)\b.*\b(old|older|previous|earlier) (commit|version of the project)\b/, 'detached switch --detach old commit', { 'card:detached-head': 1.6, 'card:relative-refs': .4 }, { also: ['card:reset-vs-revert'] }),
  I(/\b(lost|recover|rescue|get back|bring back|undelete|find)\b.*\b(commits?|work|branch|deleted|lost|reset)\b|\bafter (a )?(bad )?(reset|rebase)\b|\breflog\b/, 'reflog lost recover', { 'card:reflog': 1.1 }, { not: /\bfiles?\b|\bbug\b|\bwhere\b/ }),
  /* branches */
  I(/\b(delete|remove|drop|get rid of|clean ?up|destroy|tidy)\b.*\bbranch(es)?\b|\bbranch -d\b/, 'branch -d -D delete', { 'command:git branch': 1, 'card:branches': .8, 'lesson:branch-cleanup': .5 }),
  I(/\b(delete|remove)\b.*\b(remote|origin|github)\b.*\bbranch|\bbranch\b.*\b(on|from) (the )?(remote|origin|github)\b.*\b(delete|remove)/, 'push --delete origin', { 'card:push-upstream': 1 }),
  I(/\brename\b.*\bbranch|\bbranch\b.*\brename|\bbranch -m\b/, 'branch -m rename', { 'command:git branch': 1.1, 'card:branches': .6, 'lesson:branch-cleanup': .4 }),
  I(/\b(create|make|new|start|open)\b.*\bbranch/, 'switch -c branch create', { 'card:branches': .8, 'card:switch-checkout': .5, 'command:git switch': .3 }, { not: /\bdelete|\bremove|\brename/ }),
  I(/\b(switch|change|move|go|jump|hop|get)\b.*\b(to )?(another|other|a different|different|the main|main|a|the|previous|last) branch|\bcheck ?out\b|\bcheckout\b/, 'switch checkout', { 'card:switch-checkout': 1, 'card:head': .3 }, { not: /\bcommits?\b.*\bto another branch|\bpull request/ }),
  I(/\b(see|list|show|view|display|print|all)\b.*\bbranch(es)?\b|\b(which|what) branches\b|\bbranch(es)?\b.*\b(list|exist|are there|do i have)\b/, 'git branch list', { 'command:git branch': 1.6, 'card:branches': .5 }, { not: /\b(create|make|new|start|delete|remove|rename|switch|change|merge|move|protect\w*|default|wrong|remote|github|origin)\b/ }),
  I(/\b(all|every)\b.*\bbranch(es)?\b/, '-a all', { 'command:git branch': .4 }, { not: /\b(create|delete|remove|rename|merge|push)\b/ }),
  I(/\bremote branch(es)?\b|\bbranch(es)?\b.*\b(on|from) (the )?(remote|github|origin)\b/, '-r list remote-tracking', { 'card:remote-tracking': 1.8, 'command:git branch': .4 }, { not: /\b(delete|remove|push|create)\b/ }),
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
  I(/\bsave (my |the |all my )?(work|changes|files|code|edits)\b/, 'commit snapshot', { 'card:commits-snapshots': 1.8 }, { not: /\bprogress\b|\b(for later|aside|without commit\w*|temporar\w*)\b/ }),
  I(/\bcommit\b.*\b(only|just|one|single|some|specific|particular|certain|part of)\b.*\b(files?|changes?|lines?|hunks?)\b|\bnot staged for commit\b|\bchanges to be committed\b|\b(choose|pick|select)\b.*\b(what|which files?)\b.*\bcommit/, 'staging area add', { 'card:staging-area': 1.8 }),
  I(/\bstag(e|ing)\b|\bindex\b|\bgit add\b/, 'staging area', { 'card:staging-area': .5 }),
  I(/\bwhat('s| is) a commit\b|\bsnapshot/, 'commit snapshot', { 'card:commits-snapshots': .8 }),
  I(/\bcommit message|\bgood message|\bwrite (a )?(good )?message/, 'commit message', { 'card:commit-messages': .8 }, { not: /\b(typo|wrong|fix|change|edit|reword)\b/ }),
  I(/\b(name|email|identity)\b.*\b(set|change|configure|config|tell)\b|\b(set|change|configure|tell git)\b.*\b(name|email|who i am)\b|\bconfig/, 'config user.name user.email', { 'card:git-config': 1 }),
  /* history */
  I(/\b(squash|combine|fold|meld|collapse|smoosh)\b.*\bcommits?\b|\b(merge|join)\b.*\bcommits? (into one|together)\b|\b(edit|reorder|rewrite|clean ?up|tidy)\b.*\b(history|commits)\b|\binteractive rebase\b|\brebase -i\b/, 'rebase-i interactive squash fixup', { 'card:interactive-rebase': 1.4, 'lesson:squash': .4 }, { not: /\bsquash (and )?merge|\bmerge method/ }),
  I(/\b(drop|delete|remove|skip)\b.*\bcommits?\b.*\b(history|middle|older|old|earlier)\b/, 'rebase-i drop', { 'card:interactive-rebase': 1.2, 'lesson:drop': .4 }),
  I(/\b(old|older|earlier)\b.*\bcommit messages?\b|\breword\b/, 'rebase-i reword', { 'card:interactive-rebase': 1 }),
  I(/\b(typo|mistake|wrong|fix|change|edit|correct|forgot|forget|forgotten|missing|add|messed up|screwed up)\b.*\b(last|latest|recent|my|the) commit\b|\bcommit message\b.*\b(typo|wrong|fix|change|edit)\b|\b(change|edit|fix|reword)\b.*\bcommit message\b|\bforgot (to add|a file|to stage)\b|\bamend/, 'commit --amend amend', { 'card:commit-amend': 1.4, 'command:git commit --amend': .5 }, { not: /\b(old|older|earlier)\b/ }),
  I(/\b(copy|take|grab|apply|bring|port|borrow|pick|steal)\b.*\b(one|single|a|specific|particular|that|this|1|just one)\s+commit|\b(copy|move|apply|bring)\b.*\bcommits?\b.*\b(another|other|a different|different)\b.*\bbranch|\bcherry[- ]?pick/, 'cherry-pick copy commit', { 'card:cherry-pick': 1.4 }),
  I(/\b(see|view|show|list|look at|browse|read|check)\b.*\b(history|commits|log)\b|\bcommit history\b/, 'log history', { 'card:git-log': 1 }),
  I(/\b(see|view|show|what|which)\b.*\b(changed|changes|difference|differences)\b|\bcompare\b/, 'diff changes', { 'card:git-diff': .8 }, { not: /\bwho\b|\bdifference between\b|\bvs\.?\b|\bversus\b/ }),
  I(/\bwho\b.*\b(changed|wrote|write|made|edited|added|broke|touched|last)\b|\bauthor of\b|\bwhich commit (changed|added|wrote)\b.*\bline/, 'blame who line', { 'card:blame': 1.4 }),
  I(/\b(find|track down|hunt|locate|search)\b.*\b(bug|regression|breakage|commit that broke)|\bwhich commit\b.*\b(broke|introduced|caused|bug)|\bwhen did\b.*\b(break|broke|bug)|\bbinary search\b/, 'bisect bug', { 'card:bisect': 1.4 }),
  /* merging */
  I(/\bconflicts?\b|<<<<<<<|\bconflict markers?\b/, 'conflict markers', { 'card:merge-conflicts': 1 }),
  I(/\b(accept|keep|take|use|choose|pick)\b.*\b(their|theirs|ours|incoming|current|both|one side|other side|my side|their side)\b/, 'conflict one side', { 'card:merge-conflicts': 1.8 }),
  I(/\b(abort|cancel|stop|back out|escape|get out of|quit)\b.*\b(merge|rebase|cherry-pick|cherry pick)\b/, 'merge --abort abort', { 'card:merge-abort': 1.3 }),
  I(/\bsquash (and )?merge|\bmerge (methods?|strateg\w*|button)|\brebase and merge\b|\bmerge commit or squash\b/, 'merge strategies squash', { 'card:merge-strategies': 1.2 }),
  I(/\bmerg\w*\b.*\b(a |the |my |this )?(prs?|pull requests?)\b|\b(prs?|pull requests?)\b.*\bmerg/, 'gh pr merge strategies', { 'card:merge-strategies': 1.8, 'command:gh pr merge': .6 }),
  I(/\bfast[- ]forward\b|\bff-only\b/, 'fast-forward', { 'card:fast-forward': .8 }),
  I(/\bmerg(e|es|ing)\b/, '', { 'card:three-way-merge': .5 }, { not: /conflict|abort|squash|fast|pull request|\bprs?\b|strateg|method|commits? (into one|together)/ }),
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
  I(/\b(tag|tags|version|versions|v\d)\b/, 'tag version', { 'card:tags': .6, 'card:releases': .3 }, { not: /\b(old|older|previous|earlier) version\b|\bversion of (a|the|my|this|that) (file|project)\b/ }),
  I(/\breleases?\b/, 'release', { 'card:releases': .8 }),
  I(/\b(alias|aliases|shortcut for|abbreviat\w*)\b/, 'alias', { 'card:aliases': 1.2 }),
  /* more ways of asking */
  I(/\b(update|sync|refresh|catch up)\b.*\b(my|the|this|feature|a) branch\b.*\b(with|from|to) (the )?(main|master|latest)\b|\bget (the )?(latest )?(changes )?from (main|master) into\b/, 'merge main into branch', { 'card:three-way-merge': 2.5, 'card:rebase': .8 }),
  I(/\bmeant to commit (on|to|in)\b|\bcommitted (on|to|in) (main|master)\b.*\b(instead|meant|should|supposed)\b|\bshould have (committed|been) (on|to|in) (another|a different|my|the other)\b/, 'wrong branch', { 'faq:wrong-branch': 3 }),
  I(/\bgithub (the same( thing)? as|just) git\b|\bgit (the same( thing)? as|just) github\b/, 'git github', { 'faq:git-github': 3 }, { direct: true }),
  I(/\bwhy\b.*\b(add|stage|staging)\b.*\b(before|first)\b|\bwhy (do i|do we|must i|should i|have to) (need to |have to )?(add|stage)\b/, 'staging area why add', { 'card:staging-area': 2 }),
  I(/\b(forget|untrack|stop tracking|no longer track)\b/, 'stop tracking rm cached', { 'card:rm-mv': 1.5, 'card:gitignore': .4 }),
  I(/\b(delete|remove)\b.*\bfiles?\b.*\b(from )?(the )?(repo|repository|git|project)\b/, 'git rm delete file', { 'card:rm-mv': 1.5 }, { not: /\buntracked\b|\bhistory\b|\bsecrets?\b|\bpasswords?\b|\bstag/ }),
  I(/\bwho\b.*\b(made|did|wrote|authored|created)\b.*\bcommits?\b|\bauthor of (a|the|this|that) commit\b/, 'who author log', { 'card:git-log': 1.5, 'card:git-show': .4 }),
  I(/\b(delet\w*|lost|removed)\b.*\bbranch(es)?\b.*\b(accident\w*|mistake|recover|back|undo|restore)\b|\b(recover|restore|undelete|bring back|get back)\b.*\b(deleted|lost) branch/, 'recover deleted branch reflog', { 'card:reflog': 2 }),
  I(/(?=.*\bhash(es)?\b)(?=.*\brebas)/, 'rebase new hashes', { 'card:rebase': 3 }),
  I(/\b(move|put|take|bring|carry|keep)\b.*\b(changes|work|edits)\b.*\b(other|another|different|new|right|correct|separate) branch\b/, 'carry changes switch stash', { 'card:stash': 1.2, 'card:switch-checkout': .8 }, { not: /\bcommitted\b|\bcommits\b/ }),
  I(/\b(put|get|upload|publish|share|move)\b.*\b(code|project|work|repo\w*|files?)\b.*\b(online|on the internet|on the web)\b/, 'push online', { 'card:push-upstream': 1.5, 'card:github-repository': 1 }),
  I(/\bfirst time\b.*\bpush|\bpush\w*\b.*\bfirst time\b|\bfirst push\b/, 'push upstream first', { 'card:push-upstream': 2 }),
  I(/\b(set|change|configure|setup|set up)\b.*\b(user ?name|my name|name and email|email)\b/, 'config identity', { 'card:git-config': 2 }),
  I(/\b(re-?order\w*|order of (the |my |these )?commits|rearrange|reshuffle)\b/, 'reorder interactive rebase', { 'card:interactive-rebase': 2 }),
  I(/\b(website|web ?site|web ?page|homepage|portfolio|blog)\b/, 'github pages website', { 'card:github-pages': 1.5 }, { not: /\b(difference|vs|versus)\b|\bis github\b/ }),
  I(/\bcommit (my|the|these|those|all|some|your)? ?(changes|work|files?|edits|code)\b/, 'commit snapshot', { 'card:commits-snapshots': 1.5, 'command:git commit': 1 }, { not: /\bmessage|\bwrong\b|\bundo\b|\bamend/ }),
  /* the game: my notes */
  I(/\b(where|how) (do|can) i (see|find|view|look at|open)\b.*\bfiles?\b|\bfiles? panel\b/, 'files panel', { 'faq:files': 2 }, { not: /\b(untracked|ignored|staged|changed|modified)\b/ }),
  I(/\b(see|find|view|where)\b.*\b(pull requests?|prs?|issues|ci runs?)\b.*\b(game|here|mainline)\b|\b(game|mainline)\b.*\b(pull requests?|prs?|issues)\b/, 'github tab', { 'faq:github-panel': 2.5 }),
  I(/\b(send|sends|sent|upload\w*|share|shares|collect\w*|track\w*)\b.*\b(my )?(data|information|info|progress)\b|\bprivacy\b/, 'privacy data', { 'faq:progress': 2 }, { not: /\bgit\b|\bremote|\bpush/ }),
  I(/\b(do i|should i) (need|have) to save\b|^(how (do i|to) )?save\??$|\bhow (do i|to) save (the )?(game|progress)\b/, 'save progress', { 'faq:progress': 2 }),
  I(/\b(reset|wipe|erase|delete|clear|start over|restart)\b.*\b(progress|saves?|everything|all|whole game|the game)\b|\bstart (over|again) from (scratch|nothing|the (very )?beginning)\b|\bfrom scratch\b/, 'start over reset progress', { 'faq:progress': 2.4 }),
  I(/\bprogress\b|\bsave (my )?game\b|\b(lose|lost|keep|kept)\b.*\b(my )?(stars|stations|xp|progress)\b|\blocalstorage\b|\bprivate (window|mode|browsing)\b/, 'progress saving', { 'faq:progress': 1.6, 'faq:save-code': .6 }),
  I(/\bsave code\b|\b(another|other|new|second|different) (device|browser|computer|phone|laptop)\b|\bbackup\b|\btransfer\b.*\bprogress\b/, 'save code device', { 'faq:save-code': 2 }),
  I(/\bstars?\b|\bpar\b|\bhow many moves\b|\bmoves? (count|counted)\b|\bcount(ed)? as (a )?moves?\b|\blooking (around )?is free\b|\bfree commands?\b/, 'stars par moves', { 'faq:stars': 1.6 }, { not: /\bnight\b/ }),
  I(/\b(xp|ranks?|badges?|level up|experience points)\b/, 'xp rank badge', { 'faq:xp': 1.6 }),
  I(/\bhints?\b|\bstuck\b|\bsolution\b|\bgive up\b/, 'hint solution', { 'faq:hints': 1.6 }),
  I(/\b(theory|lessons?|warm-?ups?|chapters?)\b/, 'theory lesson warm-up', { 'faq:theory': 1.6 }),
  I(/\bnight\b|\bfrom memory\b/, 'night run', { 'faq:night': 2 }),
  I(/\b(locked|padlock|unlock\w*)\b|\b(stations?|levels?) (open|unlock)\b|\bcan'?t board\b|\bnext station\b|\bskip\b.*\b(stations?|levels?|lines?|ahead)\b|\bjump ahead\b|\bout of order\b/, 'locked order', { 'faq:order': 2.2 }),
  I(/\bfreight\b|\byard\b|\bpuzzles?\b|\bshunting\b/, 'freight yard', { 'faq:yard': 2 }),
  I(/\brapid[- ]fire\b|\bquiz\b|\bmultiplier\b/, 'rapid fire quiz', { 'faq:quiz': 2 }),
  I(/\bsandbox\b|\bfree play\b|\bplayground\b/, 'sandbox', { 'faq:sandbox': 2 }),
  I(/\bfinale\b|\bgraduat\w*|\bcertificate\b|\bdiploma\b|\b(finish|complete|clear)\w* (the game|every station|all (the )?stations|everything)\b|\bend of the game\b|\bafter (the )?last station\b/, 'finale', { 'faq:finale': 2 }),
  I(/\btown\b|\bcity\b|\bbuildings?\b|\bcrane\b|\blandmarks?\b|\blots?\b/, 'town city', { 'faq:town': 2 }),
  I(/\b(dotted|dashed|dots|dashes|dot|dash|symbols?|legend|faded|ghost|ghosts|grey|gray|luggage)\b|\bred (pin|marker|dot)\b|\bthe pin\b|\bon the map\b|\bmap mean\b|\bthe map\b/, 'map symbols', { 'faq:map': 1.8 }),
  I(/\bexplain (on|off)\b|\bpurple\b|\bexplanations?\b|\bplain[- ]words?\b/, 'explain', { 'faq:explain': 1.8 }),
  I(/\bundo (button|a move|my move|a step|the step|my step|my last step)\b|\brestart\b|\bstart (the station |this station )?(again|over)\b/, 'undo restart button', { 'faq:undo': 1.8 }, { not: /\b(progress|everything|whole game|from scratch|all my|saves?)\b/ }),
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
const FIELDS = ['title', 'cmd', 'sum', 'also', 'body', 'extra'];
const W = { title: 4, cmd: 3, sum: 2, also: 2, body: 1, extra: .6 };
const B = { title: .3, cmd: .5, sum: .5, also: .3, body: .75, extra: .75 };
/* the words people use for an idea when its own text uses others ("for later" is stashing, "website" is Pages): indexed
   with the document as a field of its own. They count as Git words (a question made only of everyday words gets "I don't
   know"), and a typo may turn into them. */
const ALSO = {
  'card:repository': 'repo project folder start new make create init',
  'card:git-config': 'username user name email identity setup settings configure author',
  'card:working-tree': 'working directory folder workspace disk project',
  'card:staging-area': 'index stage prepare add before commit why add',
  'card:commits-snapshots': 'commit save snapshot checkpoint hash id',
  'card:commit-messages': 'message describe summary write good',
  'card:git-status': 'state modified untracked changed what changed',
  'card:git-diff': 'changes difference compare lines changed',
  'card:git-log': 'history past list commits author who when',
  'card:git-show': 'details inside one commit what changed in a commit',
  'card:gitignore': 'ignore exclude skip node_modules env secrets build folder',
  'card:rm-mv': 'delete remove rename move forget untrack stop tracking cached',
  'card:branches': 'branch create new delete rename list',
  'card:head': 'current position where am i you are here pointer',
  'card:switch-checkout': 'change branch go to move to another branch',
  'card:detached-head': 'detatched floating no branch old commit look around',
  'card:relative-refs': 'tilde caret parent ancestor previous commits ago',
  'card:fast-forward': 'ff straight line no merge commit',
  'card:three-way-merge': 'merge commit two parents combine join branch into main update branch',
  'card:merge-conflicts': 'conflict markers clash both changed same line keep my version theirs ours',
  'card:merge-abort': 'cancel stop back out abort undo merge',
  'card:tags': 'version label mark number semver semantic versioning',
  'card:rebase': 'replay move commits on top new hashes rewritten copies update branch',
  'card:golden-rule': 'shared public others pushed rewrite safe',
  'card:interactive-rebase': 'reorder order rearrange squash combine fixup reword split drop tidy clean up history',
  'card:cherry-pick': 'cherrypick copy single one commit apply backport port',
  'card:commit-amend': 'fix last commit message forgot typo change add forgotten',
  'card:git-restore': 'discard throw away undo changes unstage file old version',
  'card:reset': 'uncommit undo go back move branch back remove last commit',
  'card:revert': 'undo pushed safe opposite inverse commit',
  'card:stash': 'temporarily aside later shelve park pause wip unfinished interrupt',
  'card:reflog': 'recover lost deleted gone accident rescue safety get back',
  'card:clean': 'untracked junk remove delete leftover',
  'card:remotes': 'origin url server link connect',
  'card:clone': 'download copy get project computer',
  'card:fetch': 'download check new commits without changing',
  'card:pull': 'update latest sync get changes download merge',
  'card:push-upstream': 'upload publish send share online first time set upstream',
  'card:remote-tracking': 'origin/main ahead behind tracking',
  'card:non-fast-forward': 'rejected push fails fetch first behind',
  'card:force-push': 'force overwrite lease',
  'card:github-repository': 'online hosted create new repository on github',
  'card:authentication': 'login log in sign in password token ssh key credentials',
  'card:forks': 'copy someone else repository contribute original open source',
  'card:pull-requests': 'pr pullrequest merge request propose contribute ask',
  'card:code-review': 'review approve request changes comment feedback',
  'card:merge-strategies': 'squash and merge rebase and merge merge button methods',
  'card:issues': 'bug report task ticket feature request close fixes',
  'card:github-flow': 'workflow process team branch per feature',
  'card:github-actions': 'ci continuous integration tests pipeline automation checks build',
  'card:branch-protection': 'protect protected protection lock required reviews rules',
  'card:codeowners': 'owners automatic reviewers responsible',
  'card:releases': 'publish version download notes',
  'card:github-pages': 'website site web page host hosting static portfolio',
  'card:dependabot': 'dependencies vulnerable vulnerability security updates',
  'card:gh-cli': 'gh command line terminal tool',
  'card:bisect': 'find bug broke introduced binary search which commit',
  'card:blame': 'who wrote author line changed responsible edited',
  'card:worktree': 'two branches same time parallel second folder',
  'card:submodules': 'nested repo inside another repository subproject include',
  'card:git-lfs': 'large big huge binary files videos images',
  'card:hooks': 'automatically script run checks pre-commit',
  'card:signed-commits': 'verified verify signature sign gpg trust',
  'card:gitattributes': 'line endings crlf lf windows',
  'card:aliases': 'shortcut abbreviation short name custom command'
};
const K1 = 1.2;

/* everyday words, and the words the Field guide uses for the same idea: a question's word brings these along, a little
   lighter ("online" is GitHub and pushing, "colleague" a teammate) */
const SYN_WORDS = {
  online: 'github push remote', internet: 'github remote', web: 'github', cloud: 'github remote',
  colleague: 'teammate', coworker: 'teammate', team: 'teammate shared', teammate: 'shared', others: 'shared teammate', friend: 'teammate',
  old: 'history previous', older: 'history previous', earlier: 'history previous', past: 'history', yesterday: 'history previous', ago: 'history previous',
  bigger: 'taller resize', larger: 'taller resize', smaller: 'shorter resize', size: 'resize height',
  approve: 'review', approval: 'review', comment: 'review', feedback: 'review',
  appear: 'push', appearing: 'push', showing: 'push', visible: 'push', upload: 'push', publish: 'push', send: 'push', share: 'push shared',
  latest: 'pull update', newest: 'pull update', recent: 'pull update', download: 'clone pull',
  laptop: 'local clone', computer: 'local', machine: 'local', pc: 'local',
  join: 'combine squash', combine: 'squash', together: 'combine squash', squeeze: 'squash',
  huge: 'large', heavy: 'large', slow: 'large',
  propose: 'pull request', suggest: 'pull request', contribute: 'fork pull request',
  mistake: 'undo wrong', accident: 'undo', accidentally: 'undo',
  graph: 'log map', diagram: 'map', tree: 'graph',
  pause: 'stash', later: 'stash', unfinished: 'stash',
  previous: 'history', version: 'snapshot commit', versions: 'snapshot commit history',
  responsible: 'blame owners', password: 'authentication', vulnerability: 'security', library: 'submodule dependency'
};
let SYN = null;
const syn = () => SYN || (SYN = new Map(Object.entries(SYN_WORDS).map(([w, s]) => [stem(w), tokens(s)])));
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
  for (const d of docs) d.raw.also = ALSO[d.key] || '';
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
  /* every word the corpus uses (a word it knows is never a typo), and the words a typo may turn into: Git's and the
     game's own (titles, commands, flags, my notes' keys, a list of the usual ones), so "master" never becomes "matter" */
  const count = (m, text) => { for (const w of String(text || '').toLowerCase().match(/[a-z]{2,}/g) || []) m.set(w, (m.get(w) || 0) + 1); };
  C.words = new Map(); for (const d of docs) for (const f of FIELDS) count(C.words, d.raw[f]);
  const tw = new Map();
  for (const d of docs) if (d.type !== 'lesson' && d.type !== 'chapter') { count(tw, d.raw.title); count(tw, d.raw.cmd); count(tw, d.raw.also); }
  count(tw, GIT_WORDS);
  /* the words that make a question about Git, GitHub or the game: titles, commands, my notes' keys, the other words */
  C.topical = new Set(); for (const w of tw.keys()) C.topical.add(stem(w));
  for (const d of docs) if (d.type !== 'lesson' && d.type !== 'chapter') for (const f of ['title', 'cmd', 'also']) for (const t of d.tf[f].keys()) C.topical.add(t);
  /* words people write as one: cherrypick is cherry-pick */
  C.joined = new Map(); for (const t of C.df.keys()) if (/^[a-z]+-[a-z]+$/.test(t)) C.joined.set(t.replace('-', ''), t);
  /* the corpus's everyday words (typed wrong, they are not Git words: I leave them alone, but don't count them against
     the question) */
  C.common = new Map(); for (const [w, n] of C.words) if (n >= 3 && w.length >= 5) (C.common.get(w.length) || C.common.set(w.length, []).get(w.length)).push(w);
  C.targets = new Map(); for (const w of tw.keys()) if (w.length >= 4) (C.targets.get(w.length) || C.targets.set(w.length, []).get(w.length)).push([w, C.words.get(w) || 1]);
  return C;
}
const GIT_WORDS = 'difference different differences between conflict conflicts commit commits committed committing branch branches merge merged merging ' +
  'rebase rebasing stash stashed remote remotes repository repositories upstream staging staged unstage changes changed version versions previous ' +
  'delete deleted remove removed rename renamed revert reverted reset restore history message messages rejected pushed pull pulled fetch fetched ' +
  'clone cloned fork forked request requests review checkout switch detached cherry squash amend ignore ignored untracked tracked tracking release ' +
  'origin master main resolve resolved abort continue progress station stations stars hint hints solution theory explain terminal github undo ' +
  'recover reflog blame bisect status config command commands working folder directory modified added files file password authentication ' +
  'permission denied publickey unrelated histories divergent diverged overwritten pathspec alias aliases workflow actions issues issue pages ' +
  'website sandbox freight rapid quiz finale town night lesson lessons mayor hedley accidentally mistake wrong disappeared push pushing';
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
/* a word I have never seen may be a typo: the nearest of Git's own words, one edit away (two for long words); a short
   word keeps its first letter */
function near(C, raw) {
  const max = raw.length >= 8 ? 2 : 1;
  let best = null, bd = max + 1, bc = 0;
  for (let len = raw.length - max; len <= raw.length + max; len++) for (const [v, n] of C.targets.get(len) || []) {
    if (raw.length <= 5 && v[0] !== raw[0]) continue;
    const d = osa(raw, v, max);
    if (d < bd || (d === bd && n > bc)) { bd = d; best = v; bc = n; }
  }
  return bd <= max ? best : null;
}
/* the question with its typos mended, before anything reads it: the ways of asking, X vs Y, the search. A Git word typed
   wrong becomes that word (and counts half, in case it was something else); an everyday word typed wrong ("excatly")
   stays as it is and simply doesn't count */
function spell(C, q) {
  const typos = new Set(), noise = new Set();
  const out = q.replace(/[a-z]{4,}/g, (w, i) => {
    const before = q[i - 1] || ' ', after = q[i + w.length] || ' ';
    if (/[-./_~@{]/.test(before) || /[-./_@]/.test(after) || STOP.has(w) || C.words.has(w) || C.df.has(stem(w)) || KNOWN.has(w)) return w;
    if (C.joined.has(w)) return C.joined.get(w);
    const two = split(C, w); if (two) return two;
    const v = near(C, w);
    if (v) { typos.add(stem(v)); return v; }
    if (w.length >= 6 && everyday(C, w)) noise.add(stem(w));
    return w;
  });
  return { q: out, typos, noise };
}
/* two Git words written as one ("pullrequest"): split where both halves are words I know */
const split = (C, w) => {
  if (w.length < 7) return null;
  for (let i = 3; i <= w.length - 3; i++) { const a = w.slice(0, i), b = w.slice(i); if (C.topical.has(stem(a)) && C.topical.has(stem(b)) && C.words.has(a) && C.words.has(b)) return a + ' ' + b; }
  return null;
};
/* how much of the question is about Git, GitHub or the game, by the weight of its words */
function topical(C, Q) {
  let all = 0, on = 0;
  for (const t of Q.core) {
    if (Q.noise.has(t)) continue;
    const git = /^(git|gh):|^-|^\.|[~^@]/.test(t), i = git ? C.maxIdf : (C.idf.get(t) ?? C.maxIdf);
    all += i; if (git || C.topical.has(t) || syn().has(t)) on += i;
  }
  return all ? on / all : 0;
}
const everyday = (C, w) => { for (let len = w.length - 1; len <= w.length + 1; len++) for (const v of C.common.get(len) || []) if (v[0] === w[0] && osa(w, v, 1) <= 1) return true; return false; };
/* words people use that the corpus does not, and that are not typos */
const KNOWN = new Set('master github gitlab bitbucket repo repos vscode'.split(' '));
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
const hits = q => INTENTS.filter(it => it.re.test(q) && !(it.not && it.not.test(q)));
function query(C, q, level, sp, prev) {
  const core = tokens(q), qt = weigh(core), boosts = new Map(), also = [];
  let intents = 0;
  for (const t of core) for (const x of syn().get(t) || []) if (!qt.has(x)) qt.set(x, .5);
  /* a follow-up ("how do I get it back?") is about what I just answered */
  if (prev) { weigh(tokens(prev.d.title), prev.w * .6, qt); boosts.set(prev.d.key, prev.w); intents++; }
  for (const it of hits(q)) {
    intents++;
    weigh(tokens(it.add), .6, qt);
    for (const [k, b] of Object.entries(it.boost)) boosts.set(k, (boosts.get(k) || 0) + b);
    for (const k of it.also || []) if (!also.includes(k)) also.push(k);
  }
  for (const m of q.matchAll(BARE)) if (!new RegExp('\\bgit ' + m[1] + '\\b').test(q)) weigh(['git:' + m[1]], .5, qt);
  /* a question that is one Git word asks for that word's main card */
  const words = core.filter(t => !/^git:|^gh:|^-/.test(t));
  if (words.length === 1 && MAIN[words[0]]) { const k = 'card:' + MAIN[words[0]]; boosts.set(k, (boosts.get(k) || 0) + 1); intents++; }
  if (level) {
    for (const id of level.learn || []) boosts.set('card:' + id, (boosts.get('card:' + id) || 0) + .25);
    boosts.set('lesson:' + level.id, (boosts.get('lesson:' + level.id) || 0) + .25);
  }
  return { core: [...new Set(core)], qt, boosts, intents, typos: sp ? sp.typos : new Set(), noise: sp ? sp.noise : new Set(), also };
}
function rank(C, q, level, sp, prev) {
  const Q = query(C, q, level, sp, prev), s = score(C, Q.qt);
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
  const words = Q.core.filter(t => !/^git:|^gh:/.test(t) && !Q.noise.has(t));
  if (!words.length) return Q.intents ? .8 : (Q.core.length ? .6 : 0);
  let all = 0, got = 0, lost = 0;
  for (const t of words) {
    const known = C.idf.get(t);
    /* a word I mended from a typo counts half: it may have been something else */
    if (known != null && Q.typos.has(t)) { all += known; lost += known / 2; if (has(d, t)) got += known / 2; continue; }
    const i = known == null ? C.maxIdf : known; all += i;
    const via = () => (syn().get(t) || []).some(x => has(d, x)); /* "online" is answered by a document about GitHub */
    if (known == null) { if (via()) got += i; else lost += i; }
    else if (has(d, t) || via()) got += i;
  }
  let c = all ? got / all : 0;
  /* the way it was asked points at this document: trust that, unless much of the question is words I have never seen */
  /* a way of asking that points hard at it (a boost of 2 or more) outweighs a word I don't know ("meant", "pls") */
  const b = Q.intents ? Q.boosts.get(d.key) : 0;
  if (b) c = Math.max(c, .8 * (1 - (b >= 2 ? lost / 2 : lost) / all));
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
/* how much two sentences say the same: shared words, not counting the command they both name */
const wordsOf = s => s.w || (s.w = new Set([...s.toks].filter(t => !/^(git|gh):/.test(t))));
const overlap = (a, b) => { const A = wordsOf(a), B = wordsOf(b); let n = 0; for (const t of A) if (B.has(t)) n++; return n / Math.max(1, Math.min(A.size, B.size)); };
/* a sentence that ends in ":" brings its list */
function withList(list, s) {
  if (!/:$/.test(s.text)) return s.text;
  const items = []; for (let k = s.pos + 1; k < list.length && list[k].li && items.length < 4; k++) items.push(list[k].text.replace(/\.$/, ''));
  return items.length ? stop(s.text + ' ' + items.join('; ')) : s.text;
}
/* the summary (or the first sentence) and the one or two sentences that answer the question best */
function pick(C, d, qt, n = 3) {
  const list = segs(d), scored = list.map(s => ({ s, v: sentScore(C, s, qt) }));
  const lead = list.find(s => s.kind === 'sum') || list[0];
  const chosen = new Set([lead.pos]);
  /* a sentence comes with what it needs: a short one, or one that starts "This…", with the sentence before it; a
     question with its answer */
  const take = s => {
    chosen.add(s.pos);
    const prev = list[s.pos - 1], next = list[s.pos + 1];
    if ((s.text.length < 64 || /^(this|that|it|these|those|then|so|there|both|\S+ (then|also|too)\b)/i.test(s.text)) && !s.li && prev && prev.blk === s.blk && !prev.li) chosen.add(prev.pos);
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
  const d = r.list[0].d, qt = r.Q.qt, card = cardFor(C, r, d), note = d.type === 'faq' ? d.src : null;
  const paragraphs = pick(C, d, qt);
  if (d.type === 'command' && card) for (const p of pick(C, card, qt, 2)) if (paragraphs.length < 3 && !paragraphs.includes(p)) paragraphs.push(p);
  const sources = [d]; if (card && card !== d && (d.type === 'command' || d.type === 'lesson')) sources.push(card);
  /* a note about Git draws on Field guide cards: they are its sources too */
  if (note && note.cards) for (const id of note.cards) { const c = C.byKey.get('card:' + id); if (c && !sources.includes(c)) sources.push(c); }
  /* the way it was asked can bring a second card's first sentence ("go back one commit": and to undo it, reset or revert) */
  for (const k of r.Q.also || []) { const c = C.byKey.get(k); if (!c || sources.includes(c)) continue; const p = pick(C, c, qt, 1)[0]; if (p && !paragraphs.includes(p)) { paragraphs.push(p); sources.push(c); } }
  const a = {
    q, kind: note && !note.git ? 'game' : 'answer', title: d.title, paragraphs,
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
/* a Git message in the question: what it means and the usual way on */
const messageOf = text => { const t = norm(text); return MESSAGES.find(m => m.re.test(t)) || null; };
/* on a station, no command chip may be one of its solution's steps that its lesson does not already show */
const taughtBy = (C, level) => { const ls = level && C.byKey.get('lesson:' + level.id); return new Set(ls ? ls.src.lesson.commands.map(c => plain(c[0])) : []); };
const guard = (C, level, cmds) => { if (!level) return cmds; const taught = taughtBy(C, level), sol = new Set((level.solution || []).filter(x => typeof x === 'string')); return cmds.filter(c => taught.has(c[0]) || SAFE.has(c[0]) || !sol.has(c[0])); };
function messageAnswer(C, q, m, level) {
  const cards = m.cards.map(id => C.byKey.get('card:' + id)).filter(Boolean), r = rank(C, q, level);
  return { q, kind: 'answer', title: `Git says: ${m.text}`, paragraphs: m.say.slice(), commands: guard(C, level, m.commands.map(c => c.slice())),
    pitfall: null, sources: cards.map(src), related: relatedOf(r, cards), score: 1 };
}
/* "I messed up", "what now" on a station: where you are, read from the repository (state, from ML.ask.stateOf), and the
   usual way on. Never the station's solution: the commands offered only look, back out or come from its lesson. */
const SITU = /\b(messed( it| this| that)? up|mess|screwed up|broke|broken|what now|now what|what happened|what went wrong|went wrong|where am i|what('s| is) (wrong|going on|happening)|why did (it|that|this) fail|(it|that|this) failed|didn'?t work|doesn'?t work|not working|it says|error|oops|i'?m lost|am i doing (it )?(right|wrong)|did i break)\b/;
const SITU_ALL = new RegExp(SITU.source, 'g');
const SAFE = new Set(['git status', 'git log --oneline --graph --all', 'git diff', 'git stash list', 'git reflog', 'git merge --abort', 'git rebase --abort', 'git cherry-pick --abort', 'git revert --abort', 'git switch -', 'undo', 'restart', 'hint']);
const list = a => a.length <= 1 ? (a[0] || '') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function situation(C, q, level, st) {
  const ls = C.byKey.get('lesson:' + level.id), cards = [], cmds = [], paras = [];
  const card = id => { const c = C.byKey.get('card:' + id); if (c && !cards.includes(c)) cards.push(c); };
  const cmd = (c, what) => { if (!cmds.find(x => x[0] === c)) cmds.push([c, what]); };
  if (!st) paras.push('I can’t see your repository from here, so here is how to get back on track.');
  else if (!st.repo) paras.push('This folder is not a Git repository yet, so Git commands here say fatal: not a git repository. cd into the project, or git init makes this folder one.');
  else {
    const where = st.detached ? `HEAD is detached at ${st.head}: you are on a commit, not on a branch, so commits made here belong to no branch.` : `You are on the branch ${st.branch}.`;
    paras.push(where);
    const m = st.failed && st.failed.text ? messageOf(st.failed.text) : null;
    if (st.failed && st.failed.text) {
      if (m) { paras.push(`Your last command, ${st.failed.line}, was refused. ${m.say[0]} ${m.say[1] || ''}`.trim()); m.cards.forEach(card); }
      else paras.push(`Your last command, ${st.failed.line}, was refused: the red lines above the prompt say why.`);
    }
    const conf = st.conflicts || [], files = list(conf), it = conf.length > 1 ? 'them' : 'it';
    const op = { merge: ['merge', 'git commit', 'git merge --abort'], squash: ['squash merge', 'git commit', 'git reset --merge'], rebase: ['rebase', 'git rebase --continue', 'git rebase --abort'],
      cherry: ['cherry-pick', 'git cherry-pick --continue', 'git cherry-pick --abort'], revert: ['revert', 'git revert --continue', 'git revert --abort'] }[st.op];
    if (op) {
      paras.push(conf.length
        ? `A ${op[0]} is in progress and stopped at a conflict in ${files}. Edit ${it} to keep the lines you want and remove the conflict markers, git add ${it}, then ${op[1]} to go on; ${op[2]} puts everything back as before.`
        : `A ${op[0]} is in progress with nothing left to resolve: ${op[1]} finishes it, and ${op[2]} puts everything back as before.`);
      card(conf.length ? 'merge-conflicts' : st.op === 'rebase' ? 'rebase' : 'merge-abort'); card('merge-abort'); cmd(op[2], 'back out, as if it never started');
    }
    if (st.bisect) { paras.push('A bisect is running: Git has checked out commits for you to test. git bisect reset ends it and takes you back.'); card('bisect'); }
    if (st.detached && !op && !st.bisect) { paras.push('git switch - takes you back to the branch you came from; git switch -c <name> keeps anything you made here on a new branch.'); card('detached-head'); cmd('git switch -', 'back to the branch you were on'); }
    /* right after a refused push, "ahead" is old news: GitHub has moved on since your last fetch */
    if (st.upstream && (st.ahead || st.behind) && !(m && m.id === 'rejected')) {
      paras.push(st.ahead && st.behind ? `Your branch and ${st.upstream} have diverged: ${plural(st.ahead, 'commit', 'commits')} of yours and ${plural(st.behind, 'commit', 'commits')} of theirs. Combine them with git pull (or git pull --rebase), then push.`
        : st.ahead ? `Your branch is ${plural(st.ahead, 'commit', 'commits')} ahead of ${st.upstream}: git push publishes ${st.ahead === 1 ? 'it' : 'them'}.`
          : `Your branch is ${plural(st.behind, 'commit', 'commits')} behind ${st.upstream}: git pull brings ${st.behind === 1 ? 'it' : 'them'} down.`);
      card('remote-tracking');
    }
    const parts = [];
    if (st.untracked) parts.push(`${plural(st.untracked, 'untracked file', 'untracked files')} (Git does not follow ${st.untracked === 1 ? 'it' : 'them'} yet)`);
    if (st.unstaged) parts.push(`${plural(st.unstaged, 'changed file', 'changed files')} not staged`);
    if (st.staged) parts.push(`${plural(st.staged, 'file', 'files')} staged for the next commit`);
    if (parts.length) { paras.push(`In your files: ${list(parts)}. git status lists them.`); card('git-status'); }
    else if (!conf.length && !op) paras.push('Your working folder is clean: everything is committed.');
    if (st.stash) { paras.push(`${plural(st.stash, 'entry is', 'entries are')} on the stash shelf: git stash list shows ${st.stash === 1 ? 'it' : 'them'}.`); cmd('git stash list', 'what is on the stash shelf'); }
  }
  paras.push('If a step went wrong, Undo rewinds it exactly (or type undo), and Restart puts the station back to its start. Stuck? Hints are free.');
  cmd('git status', 'where you are, and what changed'); cmd('undo', 'rewind your last step');
  /* only commands that look, back out or rewind, or that the lesson already shows */
  const taught = taughtBy(C, level);
  const commands = cmds.filter(c => SAFE.has(c[0]) || taught.has(c[0])).slice(0, 3);
  const sources = [ls, ...cards].filter(Boolean);
  return { q, kind: 'answer', title: 'Where you are now', paragraphs: paras, commands, pitfall: null,
    sources: sources.map(src), related: ['faq:undo', 'faq:hints'].map(k => C.byKey.get(k)).filter(Boolean).map(src), score: 1 };
}
const DEFAULTS = ['card:staging-area', 'card:branches', 'card:reset-vs-revert'];
function unknown(C, q, r) {
  const related = r && r.list.length ? relatedOf(r, [], 3) : [];
  for (const k of DEFAULTS) if (related.length < 3 && !related.find(x => x.type + ':' + x.id === k) && C.byKey.get(k)) related.push(src(C.byKey.get(k)));
  return { q, kind: 'unknown', title: 'I don’t know that one yet',
    paragraphs: ['I can answer questions about Git, GitHub and how Mainline works, from the Field guide, the lessons and my own notes.', 'These are the closest topics I have. Or ask it another way, with the Git command or the word the game uses.'],
    commands: [], pitfall: null, sources: [], related, score: r && r.list.length ? round(r.list[0].s) : 0 };
}

/* ================= X vs Y ================= */
const LEAD = /^(?:(?:what(?:'s| is| are)|whats|tell me|explain|please|so|and|but|hedley|mayor)\b[\s,]*)+/;
const tidy = s => s.replace(/[?!.]+$/, '').replace(/^(?:(?:the|a|an|git|using|use|doing|to|between|of)\s+)+/, '').replace(/\s+(?:commands?|in git|on github|exactly|really)$/, '').trim();
function sides(q) {
  const s = q.replace(/[?!]+$/, '').trim().replace(/[,;]?\s+(?:which|what)(?: one)?(?: is| should i use| to use| do i need| should i choose)?(?: better| best| preferred)?$/, '').trim();
  const pats = [
    /^(?:should i (?:use |do |run )?)?((?:git )?[a-z][\w-]*(?: --?[\w-]+)?)\s+or\s+((?:git )?[a-z][\w-]*(?: --?[\w-]+)?)\s+(?:to|for|when|if)\b/,
    /\bdi+f+e?re?n(?:ce|ces|t|se)\b.*?\bbetween\s+(.+?)\s+(?:and|&|vs\.?|versus)\s+(.+)$/,
    /^(?:what(?:'s| is| are) |whats )?(?:the )?di+f+e?re?n(?:ce|ces|se)\s+(?:of\s+)?(.+?)\s+(?:and|vs\.?|versus|or)\s+(.+)$/,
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
const WARN = { rebase: 'golden-rule', 'interactive-rebase': 'golden-rule', 'force-push': 'golden-rule' };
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
  /* a card that warns about one of the two in particular (merge vs rebase: the golden rule of rebasing) */
  const warn = WARN[A.d.id] || WARN[Bs.d.id], wc = warn ? C.byKey.get('card:' + warn) : null;
  const pits = [wc ? { d: wc, p: plain(wc.src.summary) } : null, ...[bridge, A.d, Bs.d].filter(Boolean).map(d => ({ d, p: pitfallOf(d) }))].filter(e => e && e.p);
  const pit = (wc && pits[0]) || pits.find(e => e.d === bridge) || pits.find(e => (e.d === A.d && Bs.tok && tokens(e.p).includes(Bs.tok)) || (e.d === Bs.d && A.tok && tokens(e.p).includes(A.tok))) || pits[0];
  const sources = [bridge, A.d, Bs.d, pit && pit.d === wc ? wc : null].filter((d, k, a) => d && a.indexOf(d) === k);
  const r = rank(C, q, level);
  return { q, kind: 'compare', title: `${cap(x)} vs ${y}`, paragraphs, commands, pitfall: pit ? pit.p : null,
    sources: sources.map(src), related: relatedOf(r, sources), score: round(Math.min(A.r.list[0].s, Bs.r.list[0].s)) };
}

/* ================= ML.ask ================= */
const OFF = .4;
const REF = /\b(it|that|them|those|its|this one|that one)\b/;
const ON = /^(and|but|also|so|then|ok|okay|what about|how about)\b/;
function ask(question, ctx) {
  const C = build();
  const raw = norm(String(question == null ? '' : question).slice(0, 300)), sp = spell(C, raw), q = sp.q;
  const level = ctx && ctx.levelId ? (ML.LEVELS || []).find(l => l.id === ctx.levelId) || null : null;
  const out = a => { a.q = String(question == null ? '' : question).trim(); return a; };
  /* a topic picked from a list ({ topic: 'card:stash' }, a related link): that document, asked by its title */
  const pin = ctx && ctx.topic ? C.docs.find(d => d.key === ctx.topic) : null;
  if (pin) { const r = rank(C, norm(pin.title), level); r.list = [{ d: pin, s: r.list.length ? r.list[0].s : 1 }, ...r.list.filter(x => x.d !== pin)]; const a = answer(C, norm(pin.title), r); a.q = pin.title; return a; }
  if (!q) return out(unknown(C, q, null));
  /* one of Git's own messages: what it means */
  const msg = messageOf(raw);
  if (msg) return out(messageAnswer(C, q, msg, level));
  /* on a station, "I messed up", "what now": where you are, read from the repository */
  if (level && SITU.test(q) && !tokens(q.replace(SITU_ALL, ' ')).some(t => !VAGUE_HERE.has(t) && !/^(git|gh):/.test(t))) return out(situation(C, q, level, ctx && ctx.state));
  /* a follow-up to my last answer (ctx.prev, its first source): "and how do I undo it?", "what about for a branch?" */
  const words = tokens(q).filter(t => !(level ? VAGUE_HERE : VAGUE).has(t) && !/^git:|^gh:/.test(t));
  const prev = ctx && ctx.prev ? C.byKey.get(ctx.prev) || null : null;
  const own = words.filter(t => C.topical.has(t) || syn().has(t)).length;
  /* it leans on my last answer, less when it names something new ("and for a branch?") */
  const follow = prev && (ON.test(q) || (REF.test(q) && own <= 2)) ? { d: prev, w: own ? .3 : .8 } : null;
  if (follow && !words.length) { const r = rank(C, q, level, sp, follow); r.list = [{ d: prev, s: r.list.length ? r.list[0].s : 1 }, ...r.list.filter(x => x.d !== prev)]; return out(answer(C, q, r)); }
  /* "how do I do this?", "what do I type?": on a station, its idea; anywhere else, a question I can't place */
  if (!words.length && (level || /\b(this|that|it|station|level|exercise)\b/.test(q))) return out(level ? stationAnswer(C, q, level) : unknown(C, q, rank(C, q, null)));
  /* a card asked by its own name */
  const named = C.titles.get(titleKey(q.replace(LEAD, '')));
  const pair = hits(q).some(it => it.direct) ? null : sides(q);
  if (named && !pair) { const r = rank(C, q, level, sp); r.list = [{ d: named, s: r.list.length ? r.list[0].s : 1 }, ...r.list.filter(x => x.d !== named)]; return out(answer(C, q, r)); }
  if (pair) { const a = compare(C, q, pair, level); if (a) return out(a); }
  const r = rank(C, q, level, sp, follow);
  if (named) { r.list = [{ d: named, s: r.list.length ? r.list[0].s : 1 }, ...r.list.filter(x => x.d !== named)]; return out(answer(C, q, r)); }
  /* too little of it is about Git, GitHub or the game ("what is the weather today"): the lessons' stories share everyday
     words with anything, so a match on those alone is no answer */
  if (!r.list.length || r.conf < .45 || (!r.Q.intents && topical(C, r.Q) < OFF)) return out(unknown(C, q, r));
  return out(answer(C, q, r));
}
/* the station's situation for "what now?", read from a world (the game passes its own; DOM-free) */
function stateOf(w) {
  const r = w && w.shell && w.shell.repo;
  if (!r || !r.initialized) return { repo: false };
  const s = r.statusData(), b = r.HEAD.b || null, up = b ? r.upstream[b] || null : null, rr = up ? r.rrefs[up] : null;
  let ahead = 0, behind = 0; if (b && rr && r.branches[b]) [ahead, behind] = r.aheadBehind(r.branches[b], rr);
  return { repo: true, branch: b, detached: !b, head: String(r.head() || '').slice(0, 7), op: r.op ? r.op.type : null, conflicts: Object.keys(r.conflicts || {}),
    staged: s.staged.length, unstaged: s.unstaged.length, untracked: s.untracked.length, upstream: up, ahead, behind, stash: r.stash.length, bisect: !!r.bisect };
}
ML.ask = ask;
ML.ask.stateOf = stateOf;
/* for tuning: how a question was read and the four best documents */
ML.ask._debug = q => { const C = build(), sp = spell(C, norm(q)), r = rank(C, sp.q, null, sp); return { q: sp.q, conf: r.conf, core: r.Q.core, typos: [...sp.typos], noise: [...sp.noise], intents: r.Q.intents, top: r.list.slice(0, 4).map(x => x.d.key + ' ' + x.s.toFixed(2)) }; };
/* for the tests: what the corpus holds */
ML.ask.corpus = () => build().docs.map(d => ({ type: d.type, id: d.id, title: d.title }));
})(typeof window !== 'undefined' ? window : globalThis);
