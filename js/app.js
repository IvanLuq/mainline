/* Mainline: the game. Play screen, terminal, panels, modals, progress. */
{
const ML = window.ML, UI = ML.UI = ML.UI || {};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
UI.esc = esc; UI.$ = $; UI.$$ = $$;
const LINE = id => ML.LINES.find(l => l.id === id) || { id, name: id === 'yard' ? 'Freight yard' : 'Sandbox', color: id === 'yard' ? '#5b6670' : '#14161a', code: id === 'yard' ? 'Y' : '∞' };
UI.LINE = LINE;
const CARD = id => window.BL_CONTENT.cards.find(c => c.id === id);
/* commands that only look around do not cost a move: explore freely */
const LOOKS = [
  /^(ls|cat|pwd|history|tree|whoami|date|clear|help|hint|npm test|npm t)\b/,
  /^git (status|log|diff|show|reflog|help|shortlog|blame|ls-files|rev-parse|describe|version)\b(?! (delete|expire))/,
  / (--help|-h)$/,
  /^git branch( (-a|-r|-v|-vv|-av|-avv|-l|--all|--list|--show-current|--merged( \S+)?|--no-merged( \S+)?))*$/,
  /^git tag( (-l|--list)( \S+)?)?$/,
  /^git remote( -v| show( \S+)?| get-url \S+)?$/,
  /^git stash (list|show)\b/,
  /^git config( --global| --local)?( --get \S+| -l| --list| [\w.-]+)$/,
  /^git bisect (log|visualize)$/,
  /^gh (auth status|browse\b|(pr|issue|run|release|repo|workflow) (list|view|status|checks|diff)\b)/
];
const isMove = st => {
  if (typeof st !== 'string') return !!(st && (st.write || st.plan || st.sb));
  const t = st.trim().replace(/\s+/g, ' ');
  if (/^(edit|nano|vim?|code|open)\b/.test(t) || /^git rebase (-i|--interactive)\b/.test(t)) return false;
  return !t.split(/ ?(?:&&|\|\||;) ?/).every(part => LOOKS.some(re => re.test(part)));
};
UI.isMove = isMove;
/* par: replay the official solution once, off screen, and count its moves */
UI.parOf = function (d) {
  if (d._par == null) {
    let n = 0;
    try {
      const w = ML.boot(d, { instant: true }), ctx = { level: d };
      for (let st of d.solution || []) { if (typeof st === 'function') st = st(ML.goalCtx(w, d)); const o = ML.step(w, st, ctx); if (isMove(st) && !(o && o.ok === false)) n++; }
    } catch (e) { n = (d.solution || []).filter(st => typeof st === 'function' || isMove(st)).length; }
    d._par = Math.max(1, n || d.par || 1);
  }
  return d._par;
};
/* the shortest route, as the moves the official solution makes (replayed off screen, like par), for the clear ticket */
const stepText = st => typeof st === 'string' ? st : st.write ? `edit ${st.write}` : st.plan ? `git rebase -i (todo: ${st.plan.map(p => p[0]).join(', ')})` : null;
UI.routeOf = function (d) {
  if (d._route == null) {
    const out = [];
    try {
      const w = ML.boot(d, { instant: true }), ctx = { level: d };
      for (let st of d.solution || []) { if (typeof st === 'function') st = st(ML.goalCtx(w, d)); const o = ML.step(w, st, ctx); if (isMove(st) && !(o && o.ok === false) && stepText(st)) out.push(stepText(st)); }
    } catch (e) { out.length = 0; }
    d._route = out;
  }
  return d._route;
};
/* what a station is worth: a save code that is merged in recounts the xp with it */
UI.stationXP = (d, stars) => (d.boss ? 300 : 100) + 40 * stars;
UI.moves = () => S.history.filter((h, i) => isMove(h) && !S.fails[i]).length;
const RANKS = [[0, 'Passenger'], [400, 'Ticket inspector'], [1200, 'Conductor'], [2400, 'Driver'], [4000, 'Signaller'], [6000, 'Dispatcher'], [8500, 'Network controller']];
UI.rank = xp => { let r = RANKS[0], n = null; for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i][0]) { r = RANKS[i]; n = RANKS[i + 1] || null; } return { name: r[1], at: r[0], next: n }; };

/* ---------- state & persistence ---------- */
const S = UI.S = {
  profile: { done: {}, xp: 0, name: '', email: '', quiz: { rounds: 0, best: 0, right: 0, answered: 0, streakBest: 0 }, yard: { solved: 0, ops: 2 }, sandbox: 0 },
  screen: 'map', kind: null, level: null, w: null, history: [], times: [], fails: [], hints: 0, sol: false, keep: [], goals: [], completed: false,
  ui: { view: 'local', side: 'files', sel: null, rebase: null, ghSig: '', ghDot: false }
};
const store = (() => { try { const k = '__t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch (e) { return null; } })();
UI.snapshot = () => ({ profile: S.profile, screen: S.screen, sess: S.kind && S.w ? { kind: S.kind, id: S.level.id, seed: S.level.seed, ops: S.level.ops, history: S.history, times: S.times, now: S.w.fakeNow, hints: S.hints, sol: S.sol, completed: S.completed, night: !!S.night } : null });
let wiping = false;
UI.save = function () {
  const data = UI.snapshot();
  if (!wiping) try { if (store) store.setItem('mainline.v1', JSON.stringify(data)); } catch (e) { /* full or blocked */ }
  return data;
};
/* Start over (under Your progress on the home page): everything saved in this browser goes but the device's own settings,
   and the game opens again as on a first visit. Nothing is saved after this, so the old progress can't come back. */
UI.startOver = function () {
  const keep = {};
  for (const k of ['termH', 'explain']) if (S.profile[k] !== undefined) keep[k] = S.profile[k];
  wiping = true;
  try { if (store) { if (Object.keys(keep).length) store.setItem('mainline.v1', JSON.stringify({ profile: keep })); else store.removeItem('mainline.v1'); } } catch (e) { /* blocked: nothing was kept anyway */ }
  location.reload();
};
UI.addXP = function (n) { if (!n) return; S.profile.xp += n; UI.renderMe(true); };
UI.renderMe = function (bump) {
  const p = S.profile, r = UI.rank(p.xp), stars = Object.values(p.done).reduce((a, d) => a + (d.stars || 0) + (d.night ? 1 : 0), 0);
  const pct = r.next ? Math.round((p.xp - r.at) / (r.next[0] - r.at) * 100) : 100;
  $('#me').innerHTML = `<span title="Stars earned, night stars included">★ <b>${stars}</b></span><span><b>${esc(r.name)}</b> · ${p.xp} xp</span><span class="xpbar" title="${r.next ? (r.next[0] - p.xp) + ' xp to ' + r.next[1] : 'Top rank'}"><i style="width:${pct}%"></i></span>`;
};

/* ---------- screens ---------- */
UI.show = function (name) {
  if (name === 'play' && !S.w) name = 'map';
  S.screen = name;
  for (const s of ['map', 'play', 'quiz', 'guide', 'yard']) $('#s-' + s).hidden = s !== name;
  $$('#modes button').forEach(b => b.classList.toggle('on', b.dataset.go === name || (name === 'play' && b.dataset.go === (S.kind === 'yard' ? 'yard' : S.kind === 'sandbox' ? 'sandbox' : 'map'))));
  /* home is the network map: the Mainline name in the top bar leads there */
  if (name === 'map') $('#home').setAttribute('aria-current', 'page'); else $('#home').removeAttribute('aria-current');
  if (name === 'map') UI.renderMap();
  if (name === 'quiz') UI.renderQuiz();
  if (name === 'guide') UI.renderGuide();
  if (name === 'yard') UI.renderYard();
  const h = UI.hashFor && UI.hashFor(name);
  if (h && location.hash.slice(1) !== h) { try { location.hash = h; } catch (e) { /* frame refused */ } }
  if (name === 'play') setTimeout(() => { UI.renderGraph(true); if (matchMedia('(min-width: 861px)').matches) $('#tinput').focus(); }, 30);
  UI.save();
};

/* ---------- play ---------- */
const sandboxDef = {
  id: 'sandbox', line: 'sandbox', title: 'Sandbox depot', cwd: '~/sandbox', goals: [], hints: ['Anything goes here. Try a merge conflict on purpose, or rebase a branch and find the ghosts with <code>git reflog</code>.', 'The buttons below make GitHub move under your feet: a teammate push, a pull request to review.'], solution: [], learn: ['github-flow', 'branches', 'remote-tracking'],
  brief: `<p>A private yard with a repository called <code>sandbox</code> already connected to GitHub (<code>you/sandbox</code>, with CI). No goals, no score: break things and watch the map.</p>`,
  setup(w) { ML.LH.me(w); w.gh.create('you/sandbox', { ci: { name: 'CI', test: t => ({ ok: !Object.values(t).some(ML.hasMarkers), log: ['✓ no conflict markers committed'] }) } }, t => { t.config['user.name'] = w.me().name; t.config['user.email'] = w.me().email; t.qc('Initial commit', { 'README.md': '# Sandbox\n\nPlay here.\n', 'index.html': ML.LH.F.index }); t.qc('Add stylesheet', { 'style.css': ML.LH.F.style }); }); w.sh('~', 'git clone https://github.com/you/sandbox.git'); w.out = new ML.Out(); }
};
UI.sandboxDef = sandboxDef;
UI.sandboxEvent = function (st) {
  const w = S.w, gh = w.gh, e = gh.repos['you/sandbox'], R = e.repo, n = st.n;
  const who = ['sam', 'priya', 'leo', 'maya'][n % 4], A = ML.AUTHORS[who];
  if (st.sb === 'push') { gh.teammate('you/sandbox', 'main', `Add note ${n}`, { [`notes/note-${n}.md`]: `Note ${n} from ${A.name}\n` }, who); return; }
  const b = `${A.login}/idea-${n}`;
  R.branches[b] = R.branches.main; R.created[b] = ++w.bseq;
  const tip = gh.teammate('you/sandbox', b, `Add idea ${n}`, { [`ideas/idea-${n}.md`]: `Idea ${n} by ${A.name}\n`, 'README.md': ML.nl((R.tree(R.branches.main)['README.md'] || '') + `- idea ${n} by ${A.name}`) }, who);
  const pr = { n: e.num++, title: `Add idea ${n}`, body: 'Ready for review.', head: b, headKey: e.key, base: 'main', state: 'open', draft: false, by: A.login, reviews: [], comments: [], time: w.clock, auto: null, requested: [] };
  e.prs.push(pr); gh.startRun(e, 'pull_request', b, tip, pr.n);
  w.toast(`${A.name} opened PR #${pr.n}. Try gh pr checkout ${pr.n}, gh pr review ${pr.n} --approve, gh pr merge ${pr.n} --squash`, 'remote');
};
UI.levelById = id => ML.LEVELS.find(l => l.id === id);
UI.boot = def => ML.boot(def, { virt: true, player: { name: S.profile.name, email: S.profile.email } });
UI.start = function (def, kind, restore) {
  if (kind === 'level' && !restore && UI.locked && UI.locked(def)) { UI.lockedNote(def); return false; }
  $('#s-play').classList.toggle('yard', kind === 'yard'); // the yard has no Files panel: its target gets the room
  S.kind = kind; S.level = def; S.history = []; S.times = []; S.fails = []; S.hints = 0; S.sol = false; S.completed = false; S.goals = []; S.ui.sel = null; S.ui.view = 'local'; S.ui.ghSig = ''; S.ui.fstate = null; S.ui.failRun = 0; S.ui.fix = null;
  S.w = UI.boot(def);
  S.keep = def.goals.length ? ML.check(S.w, def).map((v, i) => v ? i : -1).filter(i => i >= 0) : [];
  if (restore) { S.hints = restore.hints || 0; S.sol = !!restore.sol; S.completed = !!restore.completed; UI.replay(restore.history || [], restore.times || [], restore.now); }
  $('#graph')._pos = {}; hist.list = S.history.filter(h => typeof h === 'string'); hist.i = hist.list.length;
  $('#tout').innerHTML = '';
  const L = LINE(def.line);
  UI.print([[['c-head', `${L.name} · ${def.title}`]]]);
  /* the night run has no hints and no map to click: it says so in the sky, not here */
  if (!S.night) UI.print([[['c-dim', restore && S.history.length ? `Restored ${S.history.length} step${S.history.length > 1 ? 's' : ''}. Type “hint” if you are stuck, “help” for everything you can type.` : 'Type “hint” if you are stuck, “help” for everything you can type. Click a station to inspect it.']]]);
  S.w.events = [];
  UI.renderMission(); UI.afterChange(true);
  if (!(restore && restore.stay)) UI.show('play');
};
/* every step is replayable: a command line, a file save, a rebase todo plan, or a sandbox event.
   The world runs on a virtual clock, so CI timing replays exactly. */
UI.apply = function (st) {
  const w = S.w;
  if (st && st.sb) return UI.sandboxEvent(st);
  if (st && st.plan) return w.shell.plan(st.info, st.plan);
  return ML.step(w, st, { level: S.level });
};
UI.record = function (st) { S.history.push(st); S.times.push(S.w.fakeNow); S.fails.length = S.history.length; };
UI.failed = function () { S.fails[S.history.length - 1] = 1; };
UI.replay = function (steps, times, now) {
  const w = S.w;
  S.fails = [];
  steps.forEach((st, i) => { if (times[i] != null && times[i] > w.fakeNow) w.fakeNow = times[i]; w.pump(); try { const o = UI.apply(st); if (o && o.ok === false) S.fails[i] = 1; } catch (e) { console.warn('replay step failed', st, e); } });
  if (now != null && now > w.fakeNow) w.fakeNow = now;
  w.pump(); w.events = []; S.history = steps.slice(); S.times = times.slice(0, steps.length);
};
UI.restart = function () { UI.start(S.level, S.kind); };
/* the terminal keeps the height you drag it to (never so tall that the map disappears); null goes back to the default */
UI.termHeight = function (h) {
  const play = $('#s-play'), g = $('#tgrip');
  if (h == null) { play.style.removeProperty('--termh'); delete S.profile.termH; }
  else { h = Math.round(Math.max(120, Math.min(h, (play.clientHeight || 2000) - 140))); play.style.setProperty('--termh', `min(${h}px, calc(100% - 140px))`); S.profile.termH = h; }
  g.setAttribute('aria-valuemin', 120); g.setAttribute('aria-valuemax', Math.max(120, (play.clientHeight || 600) - 140)); g.setAttribute('aria-valuenow', Math.round($('#term').getBoundingClientRect().height) || h || 0);
};
/* a station that is not open yet: say which one opens it, and offer the line's next open station */
UI.lockedNote = function (def) {
  const lv = ML.LEVELS.filter(l => l.line === def.line), before = lv[lv.indexOf(def) - 1], open = UI.lineNext(def) || lv[0];
  const code = l => esc(UI.levelCode ? UI.levelCode(l) : ''), name = l => `<b>${esc(l.title)}</b> (${code(l)})`;
  const words = `<p>${name(def)} is still locked. Stations open one at a time along their line, so ${open === before ? `clear ${name(before)} first and it opens.` : `clear the stations before it first, starting with ${name(open)}.`}</p>`;
  UI.modal(`<h3>Station locked</h3>${UI.hedSay ? UI.hedSay(words, 'think') : words}
    <div class="row"><button class="btn" data-act="close">Not now</button><button class="btn red" data-act="go-level" data-id="${open.id}">Board ${code(open)}: ${esc(open.title)}</button></div>`);
};
UI.undo = function () {
  if (!S.history.length) { UI.print([[['c-dim', 'Nothing to undo yet.']]]); return; }
  const last = S.history[S.history.length - 1];
  const steps = S.history.slice(0, -1), times = S.times.slice(0, -1);
  S.w = UI.boot(S.level); S.ui.ghSig = ''; S.goals = [];
  UI.replay(steps, times, times.length ? times[times.length - 1] : 0);
  UI.print([[['c-tip', `↶ Rewound: ${typeof last === 'string' ? last : last.write ? 'edit ' + last.write : last.plan ? 'rebase todo list' : 'teammate event'}`]]]);
  UI.afterChange(true);
};

/* ---------- terminal ---------- */
UI.print = function (lines, cls) {
  const box = $('#tout'), frag = document.createDocumentFragment();
  for (const l of lines) {
    const d = document.createElement('div'); d.className = 'l' + (cls ? ' ' + cls : '');
    for (const [c, t] of l) { const s = document.createElement('span'); if (c) s.className = c.startsWith('c-') || c === 'pp' || c === 'pb' ? c : 'c-' + c; s.textContent = t; d.appendChild(s); }
    frag.appendChild(d);
  }
  box.appendChild(frag);
  while (box.childNodes.length > 700) box.removeChild(box.firstChild);
  box.scrollTop = box.scrollHeight;
};
UI.promptHtml = function () { const p = S.w.shell.prompt(); return `${esc(p.path)}${p.git ? ` <b>(${esc(p.git)})</b>` : ''} $`; };
const hist = { list: [], i: 0 };
UI.exec = function (line, opt = {}) {
  line = line.trim(); if (!line) return;
  if (!opt.silentEcho) { const p = S.w.shell.prompt(); UI.print([[['pp', p.path], ['pb', p.git ? ` (${p.git})` : ''], ['c-head', ' $ '], ['', line]]], 'cmd'); }
  hist.list.push(line); hist.i = hist.list.length;
  const low = line.toLowerCase();
  if (low === 'clear' || low === 'cls') { $('#tout').innerHTML = ''; return; }
  if (low === 'hint' || low === 'hints') return UI.nextHint();
  if (low === 'help' || low === '?') return UI.helpModal();
  if (low === 'solution') return UI.showSolution();
  if (low === 'undo') return UI.undo();
  if (low === 'restart' || low === 'reset level') return UI.restart();
  if (/^(ask|hedley)(\s|$)/.test(low) && UI.askTerm) return UI.askTerm(line.replace(/^\S+\s*/, ''));
  if (low === 'explain on' || low === 'explain off') { S.profile.explain = low === 'explain on'; UI.print([[['c-say', S.profile.explain ? '(Mainline: After each step, a line like this one says what changed. Type “explain off” to hide them.)' : '(Mainline: Explanations off. Type “explain on” to bring them back.)']]]); UI.chips(); UI.save(); return; }
  UI.record(line);
  let before = null; try { before = UI.snap ? UI.snap(S.w) : null; } catch (e) { /* no snapshot, no explanation */ }
  const out = S.w.shell.run(line);
  if (!out.ok) UI.failed();
  UI.print(out.lines);
  if (UI.narrate) UI.narrate(before, line, out);
  S.ui.fix = out.ok ? null : UI.fixFor(line, out); // a typo Git recognised: its fix waits in the chips, one click away
  const ui = out.ui || {};
  if (ui.edit) UI.editor(ui.edit);
  if (ui.ask) UI.askMessage(ui.ask, line);
  if (ui.rebase) UI.todoModal(ui.rebase);
  if (ui.help) { const key = typeof ui.help === 'string' ? ui.help : null; key ? UI.openGuide(key) : UI.helpModal(); }
  if (ui.hint) UI.nextHint();
  if (ui.clear) $('#tout').innerHTML = '';
  if (ui.panel === 'github') UI.side('github');
  UI.afterChange();
};
/* the corrected command when the output names one: Git's "The most similar command is" or the game's "did you mean" */
UI.fixFor = function (line, out) {
  const text = (out.lines || []).map(l => l.map(x => x[1]).join('')).join('\n');
  const first = line.split(/\s+/)[0], rest = line.slice(first.length).trim();
  let m = /did you mean "([^"]+)"\?/.exec(text);
  if (m) return rest && !m[1].endsWith(rest) ? `${m[1]} ${rest}` : m[1];
  m = /The most similar command is\n\t(\S+)/.exec(text);
  if (m && /^git\s+\S+/.test(line)) return line.replace(/^(git\s+)(\S+)/, (x, g) => g + m[1]);
  return null;
};
UI.complete = function (input) {
  const v = input.value, pos = input.selectionStart, before = v.slice(0, pos), toks = before.split(/\s+/), cur = toks[toks.length - 1];
  const r = S.w.shell.repo; let cands = [];
  if (toks.length === 1) cands = ML.SHELL_CMDS;
  else if (toks[0] === 'git' && toks.length === 2) cands = ML.GIT_CMDS;
  else if (toks[0] === 'gh' && toks.length === 2) cands = ['auth', 'browse', 'issue', 'pr', 'release', 'repo', 'run', 'workflow'];
  else if (toks[0] === 'gh' && toks.length === 3) cands = ({ pr: ['create', 'list', 'view', 'checks', 'checkout', 'merge', 'review', 'status', 'close', 'diff', 'ready'], issue: ['create', 'list', 'view', 'close', 'reopen', 'comment'], repo: ['create', 'clone', 'fork', 'view', 'sync', 'list'], release: ['create', 'list', 'view'], run: ['list', 'view', 'watch', 'rerun'] })[toks[1]] || [];
  else if (r && r.initialized) cands = [...Object.keys(r.branches), ...Object.keys(r.rrefs), ...Object.keys(r.tags), ...Object.keys(r.remotes), ...Object.keys(r.work), 'HEAD'];
  else cands = Object.keys(S.w.fs).filter(k => k.startsWith(S.w.shell.cwd + '/')).map(k => k.slice(S.w.shell.cwd.length + 1)).concat(r ? Object.keys(r.work) : []);
  const hits = [...new Set(cands)].filter(c => c.startsWith(cur));
  if (!hits.length) return;
  let pre = hits[0]; for (const h of hits) while (!h.startsWith(pre)) pre = pre.slice(0, -1);
  if (hits.length === 1) pre += ' ';
  if (pre.length > cur.length || hits.length === 1) { input.value = before.slice(0, before.length - cur.length) + pre + v.slice(pos); const np = before.length - cur.length + pre.length; input.setSelectionRange(np, np); }
  else UI.print([[['c-dim', hits.slice(0, 30).join('   ')]]]);
};
UI.chips = function () {
  const w = S.w, r = w.shell.repo, list = [];
  if (!r || !r.initialized) { list.push('ls', 'git init'); for (const k of Object.keys(w.fs)) if (k.startsWith(w.shell.cwd + '/') && w.fs[k].initialized) list.push('cd ' + k.slice(w.shell.cwd.length + 1)); if (Object.keys(w.gh.repos).length) list.push('git clone ' + w.gh.url(Object.keys(w.gh.repos)[0])); }
  else {
    const c = Object.keys(r.conflicts);
    if (c.length) { list.push('git status', 'edit ' + c[0], 'git add ' + c[0], 'git diff'); if (r.op && r.op.type === 'rebase') list.push('git rebase --continue', 'git rebase --abort'); else if (r.op && r.op.type === 'merge') list.push('git commit', 'git merge --abort'); else if (r.op) list.push(`git ${r.op.type === 'cherry' ? 'cherry-pick' : 'revert'} --continue`); }
    else if (r.op && r.op.type === 'rebase') list.push('git status', 'git rebase --continue', 'git rebase --abort');
    else if (r.bisect) list.push('npm test', 'git bisect good', 'git bisect bad', 'git bisect reset');
    else { list.push('git status', 'git log --oneline --graph --all', 'git diff', 'git branch -vv'); if (Object.keys(r.remotes).length) list.push('git fetch', 'git pull', 'git push', 'gh pr list'); }
  }
  if (!S.night) list.push('hint'); // the night run has no hints
  /* commands from the hints you opened come first, marked, one click from the input */
  const fromHints = (UI.hintCmds ? UI.hintCmds() : []).slice(-2);
  const rest = list.filter(c => !fromHints.includes(c));
  const fix = S.ui.fix && !S.night ? `<button type="button" class="hc fx" data-c="${esc(S.ui.fix)}" title="Git's suggestion: click to put it in the terminal">${esc(S.ui.fix)}</button>` : '';
  $('#chips').innerHTML = fix + fromHints.map(c => `<button type="button" class="hc" data-c="${esc(c)}" title="From your hint: click to put it in the terminal">${esc(c)}</button>`).join('') + rest.map(c => `<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join('')
    + (S.night ? '' : `<button type="button" class="tog" data-explain aria-pressed="${UI.explainOn ? UI.explainOn() : true}" title="Plain-words explanation after each step">explain: ${!UI.explainOn || UI.explainOn() ? 'on' : 'off'}</button>`);
  const first = fromHints[0] || list.find(c => c !== 'hint');
  const narrow = $('#tinput').clientWidth < 360;
  $('#tinput').placeholder = S.history.length > 2 ? (narrow ? 'Type a command' : 'Type a command (Tab completes, ↑ repeats)') : `Type a command${first && !S.night ? ` (try: ${first})` : ''}`;
};

/* ---------- after every change ---------- */
UI.afterChange = function (quiet) {
  const w = S.w; w.pump();
  $('#prompt').innerHTML = UI.promptHtml();
  UI.renderGraph(); UI.renderFiles(); UI.renderGithub(); UI.chips(); UI.drainToasts();
  UI.checkGoals(quiet);
  UI.save();
};
UI.drainToasts = function () {
  const ev = S.w.events.splice(0);
  for (const e of ev) {
    const t = document.createElement('div'); t.className = 'toast ' + (e.kind || ''); t.innerHTML = `<i></i><span>${esc(e.text)}</span>`;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), 5200);
    if (S.ui.side !== 'github') { S.ui.ghDot = true; UI.ghDot(); }
  }
  const all = $$('#toasts .toast'); all.slice(0, Math.max(0, all.length - 2)).forEach(t => t.remove());
};
UI.worldSig = function () { const w = S.w; return w.seq + ':' + w.timers.length + ':' + Object.values(w.gh.repos).map(e => e.runs.map(r => r.status).join() + e.prs.map(p => p.state + p.reviews.length).join()).join('|'); };
UI.ghDot = function () { $('#ghtab').innerHTML = 'GitHub' + (S.ui.ghDot ? '<span class="dot"></span>' : ''); };

/* ---------- mission rail ---------- */
UI.renderMission = function () {
  const d = S.level, L = LINE(d.line);
  const code = d.line === 'yard' ? 'Y' : d.line === 'sandbox' ? '∞' : L.code + (ML.LEVELS.filter(x => x.line === d.line).indexOf(d) + 1);
  $('#lcode').textContent = code; $('#lcode').style.background = L.color; $('#lcode').style.color = ML.graph.onFill(L.color);
  $('#ltitle').innerHTML = `${esc(d.title)}${UI.TOPIC && UI.TOPIC[d.id] ? `<small class="ltopic">${esc(UI.TOPIC[d.id])}</small>` : ''}`;
  $('#lbrief').innerHTML = (UI.hedHead ? UI.hedHead('smile', 'bhd') : '') + d.brief; $('#lbrief').classList.remove('open');
  if (UI.linkTerms) UI.linkTerms($('#lbrief')); // Git's words open their Field guide card
  $('#bmore').textContent = 'Read the whole brief';
  $('#llearn').innerHTML = (d.learn || []).filter(CARD).map(id => `<button data-card="${id}">${esc(CARD(id).title)}</button>`).join('');
  $('#b-undo').hidden = false;
  UI.renderHints();
  if (S.kind === 'sandbox') $('#lhints').insertAdjacentHTML('beforeend', `<div class="mbtns"><button id="sb-push">Teammate pushes to main</button><button id="sb-pr">Teammate opens a PR</button></div>`);
};
UI.renderHints = function () {
  const d = S.level, h = d.hints || [];
  /* a command in a hint is a button: one click puts it in the terminal */
  const runnable = t => String(t).replace(/<code>([^<]+)<\/code>/g, (m, c) => { const cmd = c.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim(); return /^(git|gh|cd|ls|cat|echo|edit|npm|touch|mkdir)\b/.test(cmd) && !/[<>…]/.test(cmd) ? `<button class="hcmd" data-cmd="${esc(cmd)}" title="Put it in the terminal"><code>${c}</code></button>` : m; });
  let s = h.slice(0, S.hints).map((t, i) => `<div class="hint">${i === S.hints - 1 && UI.hedHead ? UI.hedHead('think', 'hhd') : ''}<b>Hint ${i + 1}.</b> ${runnable(t)}</div>`).join('');
  if (S.sol && d.solution && d.solution.length) {
    const g = ML.goalCtx(S.w, d);
    s += `<div class="sol"><b>Solution</b> (click a line to put it in the terminal)` + d.solution.map(st => { const t = typeof st === 'function' ? st(g) : st; if (typeof t === 'string') return `<button data-cmd="${esc(t)}">${esc(t)}</button>`; if (t.write) return `<button data-edit="${esc(t.write)}">edit ${esc(t.write)} (see hints for the content)</button>`; if (t.plan) return `<button disabled>todo list: ${esc(t.plan.map(p => p[0]).join(', '))}</button>`; return `<button disabled>wait for GitHub</button>`; }).join('') + '</div>';
  }
  $('#lhints').innerHTML = s;
  $('#b-hint').textContent = S.hints < h.length ? `Hint${h.length ? ` (${S.hints}/${h.length})` : ''}` : (d.solution && d.solution.length && !S.sol ? 'Show solution' : 'Hint');
  $('#b-hint').disabled = !h.length && !(d.solution && d.solution.length);
};
UI.nextHint = function () {
  const d = S.level, h = d.hints || [];
  if (S.hints < h.length) { S.hints++; UI.print([[['c-hint', 'Hint: ' + h[S.hints - 1].replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')]]]); }
  else return UI.showSolution();
  UI.renderHints(); UI.save();
};
UI.showSolution = function () {
  const d = S.level; if (!d.solution || !d.solution.length) { UI.print([[['c-dim', 'No solution for this one: it is free play.']]]); return; }
  if (!S.sol && !S.completed) UI.print([[['c-tip', 'Solution revealed: this station now gives at most one star. Click any line in the mission panel to copy it here.']]]);
  S.sol = true; UI.renderHints(); UI.save();
};
UI.checkGoals = function (quiet) {
  const d = S.level, res = ML.check(S.w, d), prev = S.goals || [];
  S.goals = res;
  /* the goal to work on now wears the red “you are here” ring */
  const now = S.completed ? -1 : res.findIndex(v => !v);
  $('#lgoals').innerHTML = d.goals.map(([t], i) => `<li class="${res[i] ? 'done' : ''}${S.keep.includes(i) ? ' keep' : ''}${i === now ? ' now' : ''}${res[i] && prev.length && !prev[i] && !quiet ? ' flash' : ''}"><i></i><span>${esc(t)}${S.keep.includes(i) ? ' <small style="color:var(--muted)">(keep it that way)</small>' : ''}${i === now ? ' <em class="nowtag">now</em>' : ''}</span></li>`).join('') || '<li style="display:block;color:var(--muted)">No goals here. Explore.</li>';
  const n = UI.moves();
  $('#lstat').innerHTML = d.goals.length ? `<b>${n}</b> move${n === 1 ? '' : 's'} · par ${UI.parOf(d)} <span title="Looking around (status, log, diff, show, ls, cat…) is free">· looking is free</span>` : `${n} move${n === 1 ? '' : 's'}`;
  if (d.goals.length && res.every(Boolean) && S.history.length && !S.completed) UI.win();
};
UI.win = function () {
  S.completed = true; const badgesBefore = UI.badges();
  const d = S.level, n = UI.moves(), par = UI.parOf(d);
  const stars = S.sol ? 1 : n <= par + 1 ? 3 : n <= par * 2 + 2 ? 2 : 1;
  let xp = 0;
  /* what the mayor says: a whole line finished opens its landmark */
  const lineLv = ML.LEVELS.filter(l => l.line === d.line), lineWas = S.kind === 'level' && lineLv.every(l => S.profile.done[l.id]), again = S.kind === 'level' && !!S.profile.done[d.id];
  if (S.kind === 'level') {
    const old = S.profile.done[d.id];
    const val = UI.stationXP(d, stars), oldVal = old ? UI.stationXP(d, old.stars) : 0;
    xp = Math.max(0, val - oldVal);
    if (!old || stars > old.stars) S.profile.done[d.id] = Object.assign({}, old, { stars, cmds: n, t: Date.now() }); else if (n < old.cmds) old.cmds = n;
    if (d.id === 'identity') { const n = S.w.cfg('user.name'), em = S.w.cfg('user.email'); if (n) S.profile.name = n; if (em) S.profile.email = em; }
  } else if (S.kind === 'yard') { xp = 30 * (d.ops || 1) + 15 * stars; S.profile.yard.solved++; }
  UI.addXP(xp); UI.save(); UI.checkBadges(badgesBefore);
  const next = S.kind === 'level' ? ML.LEVELS[d.index + 1] : null;
  const learned = (d.learn || []).filter(CARD).map(id => `<li>${esc(CARD(id).title)}: ${esc(CARD(id).summary)}</li>`).join('');
  const lineNow = S.kind === 'level' && !lineWas && lineLv.every(l => S.profile.done[l.id]);
  const allNow = lineNow && ML.LEVELS.every(l => S.profile.done[l.id]), LN = ML.LINES.find(x => x.id === d.line);
  if (allNow && !S.profile.complete) { S.profile.complete = Date.now(); UI.save(); }
  const say = S.kind === 'yard' ? 'Neatly done. There is always another train in the yard.'
    : allNow ? 'Every station is cleared and Mainline City is complete. You can run a whole Git network now.'
    : lineNow ? `That’s the whole ${LN ? LN.name : ''} line! I’m cutting the ribbon on its landmark in town.`
    : again ? 'Cleared again. Its building already stands in town.'
    : 'Station cleared! Its building is going up in town: come and see it on the network map.';
  const hed = UI.hedley ? UI.hedley(lineNow ? 'ribbon' : 'cheer', 'ched') : '';
  /* over par: the shortest route beside the player's own, so par teaches something (the station is cleared, so no secret) */
  const best = S.kind === 'level' && n > par && !S.sol && !S.night ? UI.routeOf(d) : [];
  const mine = S.history.filter((h, i) => typeof h === 'string' && isMove(h) && !S.fails[i]);
  const route = best.length && best.length < n ? `<div class="route"><div><b>The shortest route: ${best.length} move${best.length === 1 ? '' : 's'}</b><ol>${best.map(t => `<li><code>${esc(t)}</code></li>`).join('')}</ol></div>
    <details><summary>Your route: ${n} moves</summary><ol>${mine.map(t => `<li><code>${esc(t)}</code></li>`).join('')}</ol></details><p class="note">Looking around (status, log, diff, show) is always free: only moves count.</p></div>` : '';
  const star = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : 'off'}"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" stroke-width="1.2"/></svg>`;
  setTimeout(() => UI.modal(`<div class="clear">${hed}<div class="cbody">${UI.hedSay ? UI.hedSay(`<p>${esc(say)}</p>`, 'cheer', 'cfig') : ''}<div class="ticket"><div class="stamp">${S.kind === 'yard' ? 'YARD CLEAR' : d.boss ? 'NETWORK CLEAR' : 'STATION CLEAR'}</div><h3>${esc(d.title)}</h3><div class="stars">${[1, 2, 3].map(i => star(i <= stars)).join('')}</div><div><span class="xp">+${xp} xp</span> · ${n} move${n === 1 ? '' : 's'}, par ${par}${S.sol ? ' · solution shown' : ''}</div>${learned ? `<div><b>What you can now explain</b><ul>${learned}</ul></div>` : ''}${route}</div></div></div>${S.kind === 'level' && UI.nightOffer ? UI.nightOffer(d) : ''}
    <div class="row">${S.kind === 'yard' ? `<button class="btn red" data-act="yard-next">Next puzzle</button>` : allNow && UI.finale ? '<button class="btn red" data-act="finale">See the finale</button>' : next ? `<button class="btn red" data-act="next" data-id="${next.id}">Next: ${esc(next.title)}</button>` : ''}<button class="btn" data-act="stay">Keep exploring here</button><button class="btn" data-act="map">Network map</button></div>`), 450);
};

/* ---------- graph ---------- */
UI.views = function () {
  const w = S.w, r = w.shell.repo, v = [{ id: 'local', label: r && r.initialized ? `Local: ${r.name}` : `Local: ${w.shell.cwd}` }];
  const keys = new Set();
  if (r && r.initialized) for (const n of Object.keys(r.remotes)) { const k = w.gh.keyOf(r.remotes[n].url); if (k && w.gh.repos[k] && !keys.has(k)) { keys.add(k); v.push({ id: 'gh:' + k, label: `${n} · ${k}` }); } }
  if (!keys.size) for (const k of Object.keys(w.gh.repos)) v.push({ id: 'gh:' + k, label: `GitHub · ${k}` });
  return v;
};
UI.renderGraph = function (resize) {
  if (!S.w) return;
  const views = UI.views(); if (!views.find(v => v.id === S.ui.view)) S.ui.view = 'local';
  $('#gtabs').innerHTML = views.length > 1 ? views.map(v => `<button data-view="${esc(v.id)}" class="${v.id === S.ui.view ? 'on' : ''}">${esc(v.label)}</button>`).join('') : `<button class="on" disabled>${esc(views[0].label)}</button>`;
  const svg = $('#graph'); const w = S.w;
  const repo = S.ui.view === 'local' ? w.shell.repo : w.gh.repos[S.ui.view.slice(3)].repo;
  if (svg._repo !== repo) { svg._pos = {}; svg._repo = repo; }
  const live = repo && repo.initialized ? repo : null;
  const res = ML.graph.draw(svg, live, { sel: S.ui.sel, noHead: S.ui.view !== 'local', empty: live ? (S.ui.view === 'local' ? 'No commits yet. Stage a file and commit it to build the first station.' : 'Empty repository: nothing pushed yet.') : 'Not inside a Git repository. Try git init, or git clone a URL.' });
  if (res.headPos) { const box = $('#gbox'); const want = res.headPos[0] - box.clientWidth * 0.62; if (resize || want > box.scrollLeft || res.headPos[0] < box.scrollLeft + 40) box.scrollLeft = Math.max(0, want); }
  const tg = $('#target');
  if (S.level && S.level.targetRepo) { tg.hidden = false; ML.graph.draw($('#tgraph'), S.level.targetRepo, { mini: true, noHead: true, ghosts: false, noAnim: true }); } else tg.hidden = true;
  if (S.ui.sel && !w.obj[S.ui.sel]) S.ui.sel = null;
  UI.renderInspect();
};
UI.renderInspect = function () {
  const box = $('#inspect'), id = S.ui.sel, w = S.w;
  if (!id) { box.hidden = true; return; }
  const repo = S.ui.view === 'local' ? w.shell.repo : w.gh.repos[S.ui.view.slice(3)].repo;
  const c = w.obj[id]; if (!c || !repo) { box.hidden = true; return; }
  const pt = repo.tree(c.parents[0]), files = ML.uni(pt, c.tree).filter(p => pt[p] !== c.tree[p]).map(p => `${!(p in pt) ? 'A' : !(p in c.tree) ? 'D' : 'M'}  ${p}`);
  const refs = repo.decorations(id).map(d => d[1]).join(', ');
  const ghost = !repo.reachable().has(id);
  box.innerHTML = `<div class="h"><div><b>${esc(ML.first(c.msg))}</b><div class="meta mono">${id.slice(0, 7)} · ${esc(c.author)} · ${esc(ML.fdate(c.time).replace(/^\w+ /, '').replace(/ [+-]\d{4}$/, ''))}</div></div><button class="x" data-act="unsel" aria-label="Close">×</button></div>
    ${c.msg.includes('\n') ? `<div class="meta" style="white-space:pre-wrap;margin-top:4px">${esc(c.msg.split('\n').slice(1).join('\n').trim())}</div>` : ''}
    <div class="meta" style="margin-top:4px">${c.parents.length > 1 ? 'Merge of ' + c.parents.map(p => p.slice(0, 7)).join(' and ') : c.parents.length ? 'Parent ' + c.parents[0].slice(0, 7) : 'Root commit: the first station'}${refs ? ' · ' + esc(refs) : ''}</div>
    ${ghost ? '<div class="meta" style="color:var(--red)">No branch or tag reaches this station. It is unreachable; git reflog can still name it.</div>' : ''}
    <div class="files">${files.length ? files.map(esc).join('<br>') : '<span class="meta">no file changes</span>'}</div>
    <div class="row"><button class="btn" data-act="ins" data-id="${id.slice(0, 7)}">Insert hash</button>${S.ui.view === 'local' ? `<button class="btn" data-act="show" data-id="${id.slice(0, 7)}">git show</button>` : ''}</div>`;
  box.hidden = false;
};

/* ---------- files: the three trees ---------- */
const SW = ['#0057b8', '#00a651', '#8e3fa8', '#f39200', '#00a0b0', '#e4007c', '#7a5c3e', '#6d8a00'];
const CHIPS = { '?': 'Untracked: Git does not follow this file yet', M: 'Modified: differs from the next column', A: 'Added: new in the staging area', '✓': 'Same as the next column' };
const chipColor = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return SW[h % SW.length]; };
UI.renderFiles = function () {
  const w = S.w, r = w.shell.repo, box = $('#p-files');
  if (!r) { box.innerHTML = ''; return; }
  if (!r.initialized) {
    const files = Object.keys(r.work).sort(), dirs = Object.keys(w.fs).filter(k => k.startsWith(w.shell.cwd + '/') && !k.slice(w.shell.cwd.length + 1).includes('/'));
    box.innerHTML = `<p class="note" style="margin-top:0">Plain folder <code>${esc(w.shell.cwd)}</code>: Git is not tracking anything here.</p><table class="trees"><tbody>${dirs.map(d => `<tr><td><span class="mono">${esc(d.split('/').pop())}/</span></td><td class="fstate">${w.fs[d].initialized ? 'repository' : 'folder'}</td></tr>`).join('')}${files.map(f => `<tr><td><button class="fn" data-file="${esc(f)}">${esc(f)}</button></td><td class="fstate">file</td></tr>`).join('')}</tbody></table>`;
    return;
  }
  const H = r.headTree(), I = r.index, W = r.work, st = r.statusData(), ign = new Set(st.ignored);
  const paths = ML.uni(H, I, W, r.conflicts);
  const cell = (has, content, label) => has ? `<span class="chip" style="background:${chipColor(content || '')}" title="${esc(CHIPS[label] || label)}">${esc(label)}</span>` : '<span class="chip none">·</span>';
  /* a row whose state a step just changed flashes, so the eye goes from the command to what it did */
  const was = S.ui.fstate, now = {};
  const rows = paths.map(p => {
    const inH = p in H, inI = p in I, inW = p in W, conf = r.conflicts[p];
    let state = conf ? 'conflict' : ign.has(p) ? 'ignored' : !inI && inW ? 'untracked' : inI && !inW ? 'deleted' : W[p] !== I[p] ? 'modified' : I[p] !== H[p] ? (inH ? 'staged' : 'new, staged') : 'committed';
    if (inH && !inI && !conf) state = 'deleted, staged';
    now[p] = state + '|' + (W[p] || '').length + '|' + (I[p] || '').length + '|' + (H[p] || '').length;
    const chg = was && was[p] !== now[p] ? ' class="chg"' : '';
    if (ign.has(p)) return `<tr${chg}><td><button class="fn" data-file="${esc(p)}" style="opacity:.55">${esc(p)}</button></td><td><span class="chip ign" title="Ignored: .gitignore tells Git to leave it alone">ign</span></td><td><span class="chip none">·</span></td><td><span class="chip none">·</span></td><td class="fstate">ignored</td></tr>`;
    return `<tr${chg}><td><button class="fn" data-file="${esc(p)}" title="Open ${esc(p)}">${esc(p)}</button></td><td>${conf ? '<span class="chip" style="background:var(--red)" title="Conflict: open it and choose what to keep">!</span>' : cell(inW, W[p], inW && inI && W[p] !== I[p] ? 'M' : inW && !inI ? '?' : '✓')}</td><td>${cell(inI, I[p], inI && I[p] !== H[p] ? (inH ? 'M' : 'A') : '✓')}</td><td>${cell(inH, H[p], '✓')}</td><td class="fstate${state === 'conflict' ? ' conftxt' : ''}">${state}</td></tr>`;
  }).join('');
  S.ui.fstate = now;
  let banner = '';
  if (r.op) banner = `<div class="opbanner">${{ merge: '<b>Merging.</b> Fix the conflicted files, <code>git add</code> them, then <code>git commit</code>. Or <code>git merge --abort</code>.', squash: '<b>Squash merge staged.</b> Commit to finish it.', rebase: `<b>Rebasing</b> (${r.op.done}/${r.op.total}). HEAD is detached while Git replays commits. ${Object.keys(r.conflicts).length ? 'Fix, <code>git add</code>, then <code>git rebase --continue</code>.' : '<code>git rebase --continue</code>'}`, cherry: '<b>Cherry-picking.</b> Fix, <code>git add</code>, <code>git cherry-pick --continue</code>.', revert: '<b>Reverting.</b> Fix, <code>git add</code>, <code>git revert --continue</code>.' }[r.op.type]}</div>`;
  if (r.bisect) banner += `<div class="opbanner"><b>Bisecting.</b> Test this station (<code>npm test</code>), then <code>git bisect good</code> or <code>bad</code>.</div>`;
  box.innerHTML = `${banner}<table class="trees"><thead><tr><th>File</th><th class="flow" title="Your files as they are on disk">Working<br>folder</th><th class="flow" title="What the next commit will contain">Staging<br>area</th><th title="The station HEAD is on">Last<br>commit</th><th>State</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="fstate">No files yet. Try <code>echo "hello" &gt; notes.txt</code></td></tr>'}</tbody></table>
  <div class="fkey"><span><i>?</i>untracked: Git does not follow it yet</span><span><i>A</i>added: new in the staging area</span><span><i>M</i>modified: differs from the next column</span><span><i>✓</i>same as the next column</span></div>
  <p class="note"><code>git add</code> copies a file from the working folder into the staging area. <code>git commit</code> saves the whole staging area as a new station. The same colour means the same content.</p>
  ${r.stash.length ? `<div class="shelf"><h4>Stash shelf</h4>${r.stash.map((s, i) => `<div>stash@{${i}}: ${esc(s.msg)}</div>`).join('')}</div>` : ''}`;
};

/* ---------- GitHub panel ---------- */
UI.renderGithub = function () {
  const w = S.w, gh = w.gh, r = w.shell.repo, box = $('#p-github');
  let keys = [];
  if (r && r.initialized) for (const n of Object.keys(r.remotes)) { const k = gh.keyOf(r.remotes[n].url); if (k && gh.repos[k] && !keys.includes(k)) keys.push(k); }
  if (!keys.length) keys = Object.keys(gh.repos);
  for (const k of keys.slice()) { const e = gh.repos[k]; if (e && e.forkOf && !keys.includes(e.forkOf) && gh.repos[e.forkOf]) keys.push(e.forkOf); }
  const sig = JSON.stringify(keys.map(k => { const e = gh.repos[k]; return [k, e.repo.branches, e.prs.map(p => [p.state, p.reviews.length, gh.checks(e, p), gh.headTip(p)]), e.issues.map(i => i.state), e.runs.map(x => x.status + x.conclusion), e.releases.length, Object.keys(e.repo.tags)]; }));
  if (sig === S.ui.ghSig) return; S.ui.ghSig = sig;
  $('#ghtab').hidden = !keys.length;
  if (!keys.length && S.ui.side === 'github') UI.side('files'); // a station with no GitHub repo shows its files
  if (!keys.length) { box.innerHTML = '<p class="note">No GitHub repositories in this level.</p>'; return; }
  box.innerHTML = keys.map(k => {
    const e = gh.repos[k], R = e.repo, br = Object.keys(R.branches);
    const ck = p => { const c = gh.checks(e, p); return c === 'none' ? '' : `<span class="tag ${c}">${c === 'pending' ? '<span class="spin"></span>CI running' : c === 'pass' ? '✓ CI passed' : '✗ CI failed'}</span>`; };
    const rv = p => { const v = gh.reviewState(p); return v.changes ? '<span class="tag changes">changes requested</span>' : v.approvals ? `<span class="tag approved">approved</span>` : ''; };
    const prs = e.prs.slice().reverse().map(p => `<div class="pr"><div class="t"><span class="n">#${p.n}</span><b>${esc(p.title)}</b></div><div class="s"><span class="tag ${p.state}">${p.state}${p.method ? ' · ' + p.method : ''}</span>${p.state === 'open' ? ck(p) + rv(p) : ''}<span class="mono" style="color:var(--muted)">${esc(p.headKey === e.key ? p.head : gh.repos[p.headKey].owner + ':' + p.head)} → ${esc(p.base)}</span></div>${p.state === 'open' && p.reviews.length ? `<div class="s" style="color:var(--muted)">${esc(p.reviews[p.reviews.length - 1].by)}: “${esc(p.reviews[p.reviews.length - 1].body || p.reviews[p.reviews.length - 1].state)}”</div>` : ''}</div>`).join('');
    const iss = e.issues.slice().reverse().map(i => `<div class="pr"><div class="t"><span class="n">#${i.n}</span><span>${esc(i.title)}</span></div><div class="s"><span class="tag ${i.state === 'open' ? 'open' : 'closed'}">${i.state}${i.closedBy && typeof i.closedBy === 'number' ? ' by #' + i.closedBy : ''}</span></div></div>`).join('');
    const runs = e.runs.slice(0, 3).map(x => `<div class="pr"><div class="s"><span class="tag ${x.status !== 'completed' ? 'pending' : x.conclusion === 'success' ? 'pass' : 'fail'}">${x.status !== 'completed' ? '<span class="spin"></span>running' : x.conclusion}</span><span>${esc(x.workflow)} · ${esc(x.branch)} · ${esc(x.event)}</span></div></div>`).join('');
    const prot = Object.keys(e.protect).map(b => `${b}: ${[e.protect[b].pr ? 'PR required' : '', e.protect[b].checks ? 'checks must pass' : '', e.protect[b].approvals ? e.protect[b].approvals + ' approval' : ''].filter(Boolean).join(', ')}`).join('; ');
    return `<div class="ghrepo"><h4><span>${esc(k)}</span><small>${e.private ? 'private' : 'public'}${e.forkOf ? ' · fork of ' + esc(e.forkOf) : ''}${!e.canPush ? ' · read-only for you' : ''}</small></h4>
      ${prot ? `<div class="ghsub">Protected: ${esc(prot)}</div>` : ''}
      <div class="ghsub">Branches on GitHub: ${br.length ? br.map(b => `<code>${esc(b)}</code>`).join(' ') : 'none yet (empty repository)'}</div>
      <div class="mini" data-mini="${esc(k)}"><svg></svg></div>
      ${prs ? `<div class="ghsub">Pull requests</div>${prs}` : ''}${iss ? `<div class="ghsub">Issues</div>${iss}` : ''}${runs ? `<div class="ghsub">Actions</div>${runs}` : ''}${e.releases.length ? `<div class="ghsub">Releases</div>${e.releases.map(x => `<div class="pr"><div class="t"><b>${esc(x.title)}</b><span class="tag pass">${esc(x.tag)}${x.latest ? ' · latest' : ''}</span></div></div>`).join('')}` : ''}</div>`;
  }).join('');
  for (const m of box.querySelectorAll('[data-mini]')) { const e = gh.repos[m.dataset.mini]; if (Object.keys(e.repo.branches).length) ML.graph.draw(m.querySelector('svg'), e.repo, { mini: true, noHead: true, ghosts: false, noAnim: true }); else m.remove(); }
};
UI.side = function (tab) { S.ui.side = tab; if (tab === 'github') { S.ui.ghDot = false; UI.ghDot(); } $$('.stabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); $('#p-files').hidden = tab !== 'files'; $('#p-github').hidden = tab !== 'github'; if (tab === 'github') { S.ui.ghSig = ''; UI.renderGithub(); } };

/* ---------- modals ---------- */
/* The game's one dialog. It opens at its top, names itself after its heading, keeps focus inside (the page behind is
   inert) and gives focus back to where it was when it closes. The control it starts on is the first of FIRST that it
   has, in that order of preference, not page order (so a conflict editor starts in its text, not on "Keep HEAD side"). */
/* everything behind the dialog: the top bar, the screen, and Ask Hedley's drawer when it is open */
const behind = on => { for (const el of [$('.top'), $('#app'), $('#askp')]) if (el) el.inert = on; };
const FIRST = ['textarea:not([readonly])', 'input:not([type=hidden])', 'select', '.btn.red', '.btn.pri', 'button'];
UI.focusIn = el => { if (el) el.focus({ preventScroll: true }); }; // the dialog stays at its top: its title and picture first
UI.modal = function (html, onClose) {
  const box = $('#mbox'), m = $('#modal');
  if (m.hidden) UI._ret = document.activeElement;
  box.innerHTML = html; m.hidden = false; UI._onClose = onClose || null; box.scrollTop = 0;
  const h = box.querySelector('h1, h2, h3');
  if (h) { if (!h.id) h.id = 'mtitle'; box.setAttribute('aria-labelledby', h.id); } else box.removeAttribute('aria-labelledby');
  behind(true);
  setTimeout(() => { if (m.hidden || box.contains(document.activeElement)) return; const f = FIRST.map(s => box.querySelector(s)).find(Boolean); if (f) f.focus({ preventScroll: true }); box.scrollTop = 0; }, 30);
};
UI.close = function () {
  if ($('#modal').hidden) return;
  $('#modal').hidden = true; behind(false);
  const f = UI._onClose; UI._onClose = null; if (f) f();
  if (!$('#modal').hidden) return; // what ran on close opened the next page
  const back = UI._ret; UI._ret = null;
  if (S.screen === 'play' && matchMedia('(min-width: 861px)').matches) $('#tinput').focus();
  else if (back && back.isConnected && back !== document.body && !back.closest('[inert]') && back.getClientRects().length) back.focus({ preventScroll: true });
  else if (!$('#askp') || $('#askp').hidden) { const a = $('#askbtn'); if (back && a && back.closest && back.closest('#askp')) a.focus({ preventScroll: true }); } // it came from a drawer that has closed
};
UI.editor = function (path) {
  const r = S.w.shell.repo; if (!r) return;
  const text = r.work[path] != null ? r.work[path] : '';
  const conflict = ML.hasMarkers(text);
  UI.modal(`<h3>Editing <span class="mono">${esc(path)}</span></h3>${r.work[path] == null ? '<p class="note">New file: it will appear in the working folder when you save.</p>' : ''}
    ${conflict ? `<p>This file has conflict markers. Keep one side, both, or write your own blend, and remove every marker line.</p><div class="conf"><button class="btn" data-res="ours">Keep HEAD side</button><button class="btn" data-res="theirs">Keep incoming side</button><button class="btn" data-res="both">Keep both</button></div>` : ''}
    <textarea id="ed" spellcheck="false">${esc(text)}</textarea>
    <div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="save" data-path="${esc(path)}">Save file</button></div>`);
};
UI.resolveMarkers = function (text, how) {
  return text.replace(/^<<<<<<< .*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> .*\n?/gm, (m, a, b) => how === 'ours' ? a : how === 'theirs' ? b : a + b);
};
UI.askMessage = function (ask, line) {
  UI.modal(`<h3>${ask.kind === 'tag' ? 'Tag message' : 'Commit message'}</h3><p class="note">Git opened your editor because the command had no <code>-m</code>. First line: a short summary in the imperative (“Add search box”). Leave a blank line before any longer explanation.</p><textarea id="msg" class="short" spellcheck="true">${esc(ask.prefill || '')}</textarea><div class="row"><button class="btn" data-act="close">Abort</button><button class="btn pri" data-act="msg">Save and close editor</button></div>`, () => { if (!UI._msgSaved) UI.print([[['c-err', ask.kind === 'tag' ? 'fatal: no tag message?' : 'Aborting commit due to empty commit message.']]]); UI._msgSaved = false; });
  UI._msgLine = line;
};
UI.todoModal = function (info) {
  UI._todo = { info, rows: info.items.map(it => ({ id: it.id, msg: it.msg, action: 'pick', newMsg: it.msg, sqMsg: '' })) };
  UI.renderTodo();
};
UI.renderTodo = function () {
  const T = UI._todo, acts = ['pick', 'reword', 'edit', 'squash', 'fixup', 'drop'];
  UI.modal(`<h3>Interactive rebase onto ${esc(T.info.label)}</h3><p class="note">Commits run top to bottom, oldest first. <b>pick</b> keeps, <b>reword</b> keeps with a new message, <b>squash</b> melts into the previous commit and combines messages, <b>fixup</b> melts in and drops its message, <b>drop</b> removes, <b>edit</b> stops so you can amend.</p>
    <div class="todo">${T.rows.map((r, i) => `<div class="it${r.action === 'drop' ? ' drop' : ''}"><select data-i="${i}" aria-label="Action for ${esc(r.msg)}">${acts.map(a => `<option${a === r.action ? ' selected' : ''}>${a}</option>`).join('')}</select><span class="h">${r.id.slice(0, 7)}</span>${r.action === 'reword' ? `<input class="m" data-i="${i}" value="${esc(r.newMsg)}" aria-label="New message for ${esc(r.msg)}">` : r.action === 'squash' ? `<input class="m" data-i="${i}" data-sq="1" value="${esc(r.sqMsg)}" placeholder="Keep both messages, or type a new one" aria-label="Message for the combined commit (empty keeps both messages)">` : `<span class="m">${esc(r.msg)}</span>`}<span class="mv"><button data-up="${i}" aria-label="Move up">↑</button><button data-dn="${i}" aria-label="Move down">↓</button></span></div>`).join('')}</div>
    <div class="row"><button class="btn" data-act="close">Close without saving (no rebase)</button><button class="btn pri" data-act="todo">Save todo and start rebase</button></div>`, () => { if (!UI._todoDone) UI.print([[['c-dim', 'Nothing to do: the todo list was closed, so no rebase happened.']]]); UI._todoDone = false; });
};
UI.helpModal = function () {
  UI.modal(`<h3>What you can type</h3>
    <p><b>Git:</b> init, config, status, add, commit, rm, mv, restore, diff, log, show, branch, switch, checkout, merge, rebase (and -i), cherry-pick, revert, reset, stash, tag, reflog, bisect, blame, shortlog, describe, clean, remote, clone, fetch, pull, push, rev-parse, ls-files. Add <code>--help</code> to open its Field Guide entry.</p>
    <p><b>GitHub CLI:</b> gh auth, repo (create, clone, fork, view, sync), issue (create, list, view, close), pr (create, list, view, checks, checkout, review, merge, status), release (create, list), run (list, view, rerun), workflow, browse.</p>
    <p><b>Shell:</b> ls, cat, echo "text" &gt; file, echo "more" &gt;&gt; file, touch, rm, mv, cp, mkdir, cd, pwd, edit &lt;file&gt; (also nano, vim, code), npm test, history, clear. Chain with <code>&amp;&amp;</code>.</p>
    <p><b>Game:</b> hint, solution, undo, restart, help, explain on, explain off, ask &lt;question&gt; (or hedley &lt;question&gt;) for Mayor Hedley’s answer. Click a station to inspect it, a file to edit it. Keys: ↑ ↓ history, Tab completes, Ctrl+L clears, / jumps to the terminal.</p>
    <div class="row"><button class="btn" data-coach="tour">Show me around this screen</button><button class="btn" data-coach="primer">How Git works</button><button class="btn pri" data-act="close">Got it</button></div>`);
};

/* ---------- events ---------- */
function bind() {
  $('#tform').addEventListener('submit', e => { e.preventDefault(); const i = $('#tinput'); const v = i.value; i.value = ''; UI.exec(v); });
  $('#tinput').addEventListener('keydown', e => {
    const i = e.target;
    if (e.key === 'ArrowUp') { if (hist.i > 0) { hist.i--; i.value = hist.list[hist.i]; } e.preventDefault(); }
    else if (e.key === 'ArrowDown') { if (hist.i < hist.list.length - 1) { hist.i++; i.value = hist.list[hist.i]; } else { hist.i = hist.list.length; i.value = ''; } e.preventDefault(); }
    else if (e.key === 'Tab') { e.preventDefault(); UI.complete(i); }
    else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); $('#tout').innerHTML = ''; }
  });
  $('#chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-explain')) { UI.exec(UI.explainOn && UI.explainOn() ? 'explain off' : 'explain on', { silentEcho: true }); return; } const c = b.dataset.c; if (c === 'hint') return UI.exec('hint'); const i = $('#tinput'); i.value = c; i.focus(); i.setSelectionRange(c.length, c.length); });
  $('#term').addEventListener('click', e => { if (!window.getSelection().toString() && !e.target.closest('button')) $('#tinput').focus(); });
  $('#graph').addEventListener('click', e => { const g = e.target.closest('.st'); S.ui.sel = g ? g.dataset.id : null; UI.renderGraph(); });
  $('#graph').addEventListener('keydown', e => {
    const g = e.target.closest && e.target.closest('.st'); if (!g || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); const id = g.dataset.id; S.ui.sel = S.ui.sel === id ? null : id; UI.renderGraph();
    const again = $('#graph').querySelector(`.st[data-id="${CSS.escape(id)}"]`); if (again) again.focus(); // the redraw made a new one
  });
  $('#gtabs').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (!b) return; S.ui.view = b.dataset.view; S.ui.sel = null; $('#graph')._pos = {}; UI.renderGraph(true); });
  $('#inspect').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'unsel') { S.ui.sel = null; UI.renderGraph(); } if (b.dataset.act === 'ins') { const i = $('#tinput'); const p = i.selectionStart ?? i.value.length; const t = (i.value.slice(0, p) && !i.value.slice(0, p).endsWith(' ') ? ' ' : '') + b.dataset.id + ' '; i.value = i.value.slice(0, p) + t + i.value.slice(p); i.focus(); i.setSelectionRange(p + t.length, p + t.length); } if (b.dataset.act === 'show') UI.exec('git show ' + b.dataset.id); });
  $('#p-files').addEventListener('click', e => { const b = e.target.closest('[data-file]'); if (b) UI.exec('edit ' + (/\s/.test(b.dataset.file) ? JSON.stringify(b.dataset.file) : b.dataset.file)); });
  $$('.stabs button').forEach(b => b.addEventListener('click', () => UI.side(b.dataset.tab)));
  $('#b-hint').addEventListener('click', () => UI.exec('hint'));
  $('#b-undo').addEventListener('click', () => UI.undo());
  $('#b-reset').addEventListener('click', () => UI.modal(`<h3>Restart this station?</h3><p>Everything you did here is wiped and the repository goes back to its starting state.</p><div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn red" data-act="restart">Restart</button></div>`));
  $('#mission').addEventListener('click', e => {
    const c = e.target.closest('[data-cmd]'); if (c) { const i = $('#tinput'); i.value = c.dataset.cmd; i.focus(); return; }
    const ed = e.target.closest('[data-edit]'); if (ed) { UI.exec('edit ' + ed.dataset.edit); return; }
    const k = e.target.closest('[data-card]:not(.gterm)'); if (k) { UI.cardModal(k.dataset.card); return; }
    if (e.target.id === 'bmore') { const o = $('#lbrief').classList.toggle('open'); e.target.textContent = o ? 'Show less' : 'Read the whole brief'; return; }
    if (e.target.id === 'sb-push' || e.target.id === 'sb-pr') { const st = { sb: e.target.id.slice(3), n: S.history.filter(h => h && h.sb).length + 1 }; UI.record(st); UI.sandboxEvent(st); UI.afterChange(); }
  });
  $('#modal').addEventListener('click', e => {
    if (e.target.id === 'modal') return UI.close();
    const lv = e.target.closest('[data-level]'); if (lv) { UI.close(); UI.boardLevel(lv.dataset.level); return; }
    const b = e.target.closest('[data-act],[data-res],[data-up],[data-dn]'); if (!b) return;
    const act = b.dataset.act;
    if (b.dataset.res) { const ta = $('#ed'); ta.value = UI.resolveMarkers(ta.value, b.dataset.res); return; }
    if (b.dataset.up || b.dataset.dn) { const T = UI._todo, i = +(b.dataset.up || b.dataset.dn), j = b.dataset.up ? i - 1 : i + 1; if (j < 0 || j >= T.rows.length) return; [T.rows[i], T.rows[j]] = [T.rows[j], T.rows[i]]; UI.renderTodo(); return; }
    if (act === 'close') return UI.close();
    if (act === 'save') { const p = b.dataset.path; let text = $('#ed').value; if (text && !text.endsWith('\n')) text += '\n'; UI.record({ write: p, text }); let before = null; try { before = UI.snap && UI.snap(S.w); } catch (e) { /* no explanation */ } S.w.shell.write(p, text); UI.print([[['c-dim', `(saved ${p})`]]]); if (before && UI.narrateSave) try { UI.narrateSave(before, p, text); } catch (e) { /* no explanation */ } UI.close(); UI.afterChange(); return; }
    if (act === 'msg') { const m = $('#msg').value.trim(); UI._msgSaved = !!m; const line = UI._msgLine; UI.close(); if (!m) return; const parts = m.split(/\n\s*\n/).map(x => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean); UI.exec(line + ' ' + parts.map(x => '-m "' + x.replace(/(["\\$`])/g, '\\$1') + '"').join(' ')); return; }
    if (act === 'todo') { const T = UI._todo; const plan = T.rows.map(r => ({ action: r.action, id: r.id, msg: r.action === 'reword' ? r.newMsg : r.action === 'squash' && r.sqMsg.trim() ? r.sqMsg.trim() : undefined })); UI._todoDone = true; UI.close(); UI.record({ plan, info: T.info }); let before = null; try { before = UI.snap && UI.snap(S.w); } catch (e) { /* no explanation */ } const out = S.w.shell.plan(T.info, plan); if (!out.ok) UI.failed(); UI.print(out.lines); if (UI.narrate) UI.narrate(before, 'git rebase -i', out); UI.afterChange(); return; }
    if (act === 'restart') { UI.close(); UI.restart(); return; }
    if (act === 'next') { UI.close(); UI.start(UI.levelById(b.dataset.id), 'level'); return; }
    if (act === 'yard-next') { UI.close(); UI.newPuzzle(); return; }
    if (act === 'finale') { UI.finale(0); return; }
    if (act === 'stay') return UI.close();
    if (act === 'map') { UI.close(); UI.show('map'); return; }
    if (act === 'go-level') { UI.close(); UI.start(UI.levelById(b.dataset.id), 'level'); return; }
    if (act === 'card') { UI.cardModal(b.dataset.id); return; }
    if (act === 'guide') { UI.close(); UI.GS.card = b.dataset.id; UI.GS.tab = 'concepts'; UI.GS.q = ''; UI.show('guide'); return; }
  });
  $('#modal').addEventListener('change', e => { const s = e.target.closest('select[data-i]'); if (s) { const T = UI._todo, r = T.rows[+s.dataset.i]; r.action = s.value; UI.renderTodo(); } });
  $('#modal').addEventListener('input', e => { const s = e.target.closest('input.m[data-i]'); if (s) UI._todo.rows[+s.dataset.i][s.dataset.sq ? 'sqMsg' : 'newMsg'] = s.value; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#modal').hidden) { UI.close(); return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !$('#modal').hidden) { const p = $('#mbox').querySelector('.btn.pri'); if (p) p.click(); }
    if (e.key === '/' && S.screen === 'play' && $('#modal').hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('#tinput').focus(); }
  });
  $('#modes').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const g = b.dataset.go; if (g === 'how') { if (UI.primer) UI.primer(0); return; } if (g === 'sandbox') { if (S.kind === 'sandbox' && S.w) UI.show('play'); else UI.start(sandboxDef, 'sandbox'); } else UI.show(g); });
  $('#home').addEventListener('click', () => UI.show('map'));
  /* the terminal's height: drag its top edge, or use the arrow keys on it; a double-click resets it */
  const grip = $('#tgrip'), termH = () => $('#term').getBoundingClientRect().height;
  grip.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault(); grip.setPointerCapture(e.pointerId); grip.classList.add('drag');
    const y0 = e.clientY, h0 = termH();
    const move = ev => UI.termHeight(h0 - (ev.clientY - y0));
    const up = () => { grip.classList.remove('drag'); grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); UI.save(); };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  grip.addEventListener('dblclick', () => { UI.termHeight(null); UI.save(); });
  grip.addEventListener('keydown', e => { const k = { ArrowUp: 32, ArrowDown: -32 }[e.key]; if (k) { e.preventDefault(); UI.termHeight(termH() + k); UI.save(); } });
  const ro = new ResizeObserver(() => { if (S.screen === 'play') UI.renderGraph(); if (S.screen === 'map') UI.renderMap(); });
  ro.observe($('#gbox')); ro.observe($('.netwrap'));
  /* the world clock only moves while you are on the play screen */
  let last = performance.now();
  setInterval(() => {
    const t = performance.now(), dt = Math.min(1500, t - last); last = t;
    if (!S.w || S.screen !== 'play' || document.hidden) return;
    const w = S.w, busy = w.timers.length || Object.values(w.gh.repos).some(e => e.runs.some(r => r.status !== 'completed') || e.prs.some(p => p.auto && p.state === 'open'));
    if (!busy) return;
    w.fakeNow += dt;
    const sig = UI.worldSig();
    w.pump();
    if (UI.worldSig() !== sig || w.events.length) { UI.afterChange(); }
  }, 400);
}

/* ---------- boot ---------- */
function start(data) {
  let saved = data && data.profile ? data : null;
  if (!saved && store) { try { saved = JSON.parse(store.getItem('mainline.v1') || 'null'); } catch (e) { saved = null; } }
  if (saved && saved.profile) S.profile = Object.assign(S.profile, saved.profile, { quiz: Object.assign(S.profile.quiz, saved.profile.quiz || {}), yard: Object.assign(S.profile.yard, saved.profile.yard || {}) });
  bind(); UI.renderMe(); if (S.profile.termH) UI.termHeight(S.profile.termH);
  const fromHash = HASH_TO[location.hash.slice(1)];
  let screen = fromHash || (saved && saved.screen) || 'map';
  const sess = saved && saved.sess;
  UI.restored = sess || null; /* scripts loaded after this one (theory.js) catch up with the station brought back here */
  /* bring back the station you were on, even if you were looking at another screen */
  if (sess) {
    try {
      const stay = Object.assign({}, sess, { stay: true });
      if (sess.kind === 'level' && UI.levelById(sess.id)) UI.start(UI.levelById(sess.id), 'level', stay);
      else if (sess.kind === 'yard' && sess.seed) UI.start(ML.puzzle(sess.seed, sess.ops || 2), 'yard', stay);
      else if (sess.kind === 'sandbox') UI.start(sandboxDef, 'sandbox', stay);
    } catch (e) { console.warn('could not restore session', e); S.w = null; S.kind = null; }
  }
  if (screen === 'sandbox') { if (S.kind === 'sandbox' && S.w) screen = 'play'; else return UI.start(sandboxDef, 'sandbox'); }
  UI.show(['map', 'quiz', 'guide', 'yard', 'play'].includes(screen) ? screen : 'map');
}
/* plain #names, so a screen can be bookmarked or sent */
const TO_HASH = { map: 'network', yard: 'freight-yard', quiz: 'rapid-fire', guide: 'field-guide' };
const HASH_TO = { network: 'map', 'freight-yard': 'yard', 'rapid-fire': 'quiz', 'field-guide': 'guide', sandbox: 'sandbox', play: 'play' };
UI.hashFor = name => name === 'play' ? (S.kind === 'sandbox' ? 'sandbox' : 'play') : TO_HASH[name];
window.addEventListener('hashchange', () => {
  const want = HASH_TO[location.hash.slice(1)]; if (!want) return;
  if (want === 'sandbox') { if (S.kind === 'sandbox' && S.w) { if (S.screen !== 'play') UI.show('play'); } else UI.start(sandboxDef, 'sandbox'); return; }
  if (want !== S.screen) UI.show(want);
});
let booted = false;
const boot = d => { if (booted) return; booted = true; start(d); };
try { window.claude?.hot?.snapshot?.(() => UI.snapshot()); } catch (e) { /* no hot reload here */ }
try { if (typeof window.claude?.hot?.ready === 'function') window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {}); } catch (e) { boot({}); }
setTimeout(() => boot({}), 1500);
}
