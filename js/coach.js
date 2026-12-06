/* Mainline: the coach, Mayor Hedley. Says in plain words what each step changed, shows a new player around the play
   screen, and explains how Git works with the 3D pictures. UI only: it reads the world, it never changes it. */
{
const ML = window.ML, UI = ML.UI, S = UI.S;
const $ = UI.$, esc = UI.esc;
const short = id => id ? String(id).slice(0, 7) : '';
const firstLine = m => String(m || '').split('\n')[0];
const list = a => a.length <= 1 ? (a[0] || '') : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const names = a => a.length > 3 ? `${list(a.slice(0, 2))} and ${a.length - 2} more files` : list(a);
const seen = () => (S.profile.seen = S.profile.seen || {});
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/* The 3D pictures (art/3d, rendered in Blender). The single-file build inlines every 'assets/…' path it finds here. */
const ART = ML.ART = {
  network: 'assets/3d/06-network.webp',
  'three-areas': 'assets/3d/01-three-areas.webp',
  commits: 'assets/3d/02-commits.webp',
  branch: 'assets/3d/03-branch.webp',
  merge: 'assets/3d/04-merge.webp',
  remote: 'assets/3d/05-remote.webp',
  rebase: 'assets/3d/07-rebase.webp',
  conflict: 'assets/3d/08-conflict.webp',
  stash: 'assets/3d/09-stash.webp',
  reset: 'assets/3d/10-reset.webp',
  'cherry-pick': 'assets/3d/11-cherry-pick.webp',
  bisect: 'assets/3d/12-bisect.webp',
  tags: 'assets/3d/13-tags.webp',
  'pull-request': 'assets/3d/14-pull-request.webp',
  fork: 'assets/3d/15-fork.webp',
  ci: 'assets/3d/16-ci.webp'
};
/* the Field guide cards (and the lessons that teach them) that have a picture of their own, and what it shows */
ML.CARD_ART = {
  'working-tree': ['three-areas', 'The working folder, the staging area and the history as a workbench, a platform and a line'],
  'staging-area': ['three-areas', 'The working folder, the staging area and the history as a workbench, a platform and a line'],
  'commits-snapshots': ['commits', 'A line of stations, each holding a sealed crate: one snapshot per commit'],
  branches: ['branch', 'A green line branching off the blue main line, the red pin on its end'],
  'three-way-merge': ['merge', 'A green line joining the blue main line at an interchange'],
  'merge-conflicts': ['conflict', 'Two lines meeting at a junction held by a signal and a barrier, two crates waiting'],
  rebase: ['rebase', 'A green branch lifted off its old place and set down again on the end of the moved-on main line'],
  'interactive-rebase': ['rebase', 'A green branch lifted off its old place and set down again on the end of the main line'],
  'cherry-pick': ['cherry-pick', 'A crane copying one crate from the green line to the end of the blue line'],
  stash: ['stash', 'Unfinished work parked in a wagon on a short siding beside the line'],
  reset: ['reset', 'A line of five stations with the red pin on the third; the last two have faded to ghosts'],
  'reset-vs-revert': ['reset', 'A line of five stations with the red pin on the third; the last two have faded to ghosts'],
  bisect: ['bisect', 'Lamps along a line, green up to one station and amber after it, a magnifying glass on the boundary'],
  tags: ['tags', 'The last station of a line marked by a pole with a gold star, a gift box on the platform'],
  releases: ['tags', 'The last station of a line marked by a pole with a gold star, a gift box on the platform'],
  remotes: ['remote', 'A wagon carrying a crate up a ramp to a central station'],
  'pull-requests': ['pull-request', 'A green branch waiting at an inspector’s booth, a green tick lit, before it joins main'],
  'code-review': ['pull-request', 'A green branch waiting at an inspector’s booth, a green tick lit, before it joins main'],
  forks: ['fork', 'Two copies of a project side by side, a wagon carrying a crate across the bridge between them'],
  'github-actions': ['ci', 'Crates passing under a gantry of green lamps that checks each one']
};
const pic = (key, alt, cls = '') => `<div class="pimg ${cls}"><img src="${ART[key]}" alt="${esc(alt)}" decoding="async"></div>`;
/* a picture that is not there (not rendered yet, or blocked) leaves the words alone */
const guardPics = box => { box.querySelectorAll('.pimg img').forEach(img => { const off = () => img.parentNode.classList.add('none'); if (img.complete && !img.naturalWidth) off(); else img.addEventListener('error', off); }); UI.loopPics(box); };
/* the six first pictures move: each has a seamless loop (assets/3d/NN-name-loop.webp, made by tools/art3d.py) whose first
   frame is the still. The still shows first; the loop takes its place once it has loaded, unless the player asks for less
   motion. The path is built here, not written out, so the single-file build leaves the loops out and keeps the stills. */
/* Git's words in a station's brief open their Field guide card: the first mention of each, never inside code. Not on the
   night run, which has no help. */
const TERMS = [
  [/\bdetached HEAD\b/, 'detached-head'], [/\bstaging area\b/i, 'staging-area'], [/\bworking folder\b/i, 'working-tree'],
  [/\bfast-forward\b/i, 'fast-forward'], [/\b(merge commit|three-way merge)\b/i, 'three-way-merge'], [/\bremote-tracking\b/i, 'remote-tracking'],
  [/\bupstream\b/i, 'push-upstream'], [/\breflog\b/i, 'reflog'], [/\bpull requests?\b/i, 'pull-requests'], [/\bHEAD\b/, 'head'],
  [/\bcherry-pick\b/i, 'cherry-pick'], [/\brebase\b/i, 'rebase'], [/\bstash\b/i, 'stash'], [/\bforks?\b/i, 'forks'], [/\btags?\b/i, 'tags']
];
UI.linkTerms = function (el) {
  if (!el || S.night || !window.BL_CONTENT) return;
  const cards = new Set(window.BL_CONTENT.cards.map(c => c.id)), used = new Set();
  const walk = node => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 1) { if (!/^(CODE|BUTTON|A|KBD|IMG)$/.test(n.tagName) && !n.classList.contains('hhead')) walk(n); continue; }
      if (n.nodeType !== 3) continue;
      let best = null;
      for (const [re, id] of TERMS) { if (used.has(id) || !cards.has(id)) continue; const m = re.exec(n.data); if (m && (!best || m.index < best.m.index)) best = { m, id }; }
      if (!best) continue;
      used.add(best.id);
      const after = n.splitText(best.m.index); after.data = after.data.slice(best.m[0].length);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gterm'; b.dataset.card = best.id; b.textContent = best.m[0];
      b.title = 'What is this?'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
      n.parentNode.insertBefore(b, after);
      walk({ childNodes: [after] }); // the rest of the text may hold other terms
    }
  };
  walk(el);
};
/* a linked word opens a small note beside it, the card's summary with a button for the whole card, so the station stays
   in view. The browser's popover closes it on Escape or a click elsewhere; without popovers the card opens as a dialog. */
let tipFrom = null;
const tipEl = () => {
  let el = $('#gtip'); if (el) return el;
  el = document.createElement('div'); el.id = 'gtip'; el.className = 'gtip'; el.setAttribute('popover', 'auto'); el.setAttribute('role', 'dialog');
  let inside = false; /* focus was in the note as it closed (Escape): give it back to the word, not to what had it before */
  el.addEventListener('beforetoggle', e => { if (e.newState === 'closed') inside = el.contains(document.activeElement); });
  el.addEventListener('toggle', e => { if (e.newState !== 'closed' || !tipFrom) return; const w = tipFrom; tipFrom = null; w.setAttribute('aria-expanded', 'false'); if (inside && w.isConnected) w.focus({ preventScroll: true }); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-tip]'); if (!b) return; const id = b.dataset.tip; tipFrom = null; el.hidePopover(); if (UI.cardModal) UI.cardModal(id); });
  document.body.appendChild(el); return el;
};
UI.wordTip = function (t) {
  const c = window.BL_CONTENT && window.BL_CONTENT.cards.find(x => x.id === t.dataset.card);
  if (!c) return;
  if (!HTMLElement.prototype.showPopover) { if (UI.cardModal) UI.cardModal(c.id); return; }
  const el = tipEl(); if (el.matches(':popover-open')) el.hidePopover();
  el.setAttribute('aria-label', c.title);
  el.innerHTML = `<b>${esc(c.title)}</b><p>${esc(c.summary || '')}</p><button type="button" class="btn" data-tip="${esc(c.id)}">Open the card</button>`;
  el.showPopover(); tipFrom = t; t.setAttribute('aria-expanded', 'true');
  const r = t.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  const below = r.bottom + 8 + h <= innerHeight - 8;
  el.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  el.style.top = (below ? r.bottom + 8 : Math.max(8, r.top - 8 - h)) + 'px';
  el.querySelector('button').focus({ preventScroll: true });
};
document.addEventListener('click', e => { const t = e.target.closest('button.gterm[data-card]'); if (t) UI.wordTip(t); });
if (S.level && $('#lbrief')) UI.linkTerms($('#lbrief')); // a station brought back while app.js loaded drew its brief before this
const LOOPED = ['three-areas', 'commits', 'branch', 'merge', 'remote', 'network']; // the pictures with a -loop.webp beside them in assets/3d (tests/lessons.test.js checks)
UI.loopPics = box => {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  box.querySelectorAll('.pimg img').forEach(img => {
    const key = LOOPED.find(k => img.getAttribute('src') === ART[k]); if (!key || /^data:/.test(ART[key])) return;
    const loop = new Image(); loop.decoding = 'async';
    loop.onload = () => { if (img.isConnected && img.getAttribute('src') === ART[key]) img.src = loop.src; };
    loop.src = ART[key].replace(/\.webp$/, '-loop.webp');
  });
};

/* ================= 0. Mayor Hedley, the guide =================
   The mayor of Mainline City is the voice of the coach: a full figure where there is room (welcome, town, a cleared
   station), a round portrait beside the coach's lines, the tour and the hints. Renders from art/mayor (tools/mayor.py).
   Every picture is optional: a full figure that fails to load hides itself, and the portraits only show once one has
   loaded, so the words always stand alone. */
const HED = {
  wave: 'assets/mayor/full-wave.webp', point: 'assets/mayor/full-point.webp', explain: 'assets/mayor/full-explain.webp',
  think: 'assets/mayor/full-think.webp', cheer: 'assets/mayor/full-cheer.webp', ribbon: 'assets/mayor/full-ribbon.webp',
  oops: 'assets/mayor/full-oops.webp'
};
const HEAD = { smile: 'assets/mayor/head-smile.webp', think: 'assets/mayor/head-think.webp', oops: 'assets/mayor/head-oops.webp', cheer: 'assets/mayor/head-cheer.webp' };
/* he moves: each pose and portrait also has a looping animated picture. A player who asks for less motion, or a loop
   that fails to load, gets the still. The portraits in the terminal always stay still. */
const LOOP = {
  wave: 'assets/mayor/full-wave-loop.webp', point: 'assets/mayor/full-point-loop.webp', explain: 'assets/mayor/full-explain-loop.webp',
  think: 'assets/mayor/full-think-loop.webp', cheer: 'assets/mayor/full-cheer-loop.webp', ribbon: 'assets/mayor/full-ribbon-loop.webp',
  oops: 'assets/mayor/full-oops-loop.webp'
};
const HEADLOOP = { smile: 'assets/mayor/head-smile-loop.webp', think: 'assets/mayor/head-think-loop.webp', oops: 'assets/mayor/head-oops-loop.webp', cheer: 'assets/mayor/head-cheer-loop.webp' };
const moving = () => !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
UI.hedley = (pose, cls = '') => !HED[pose] ? '' : moving() && LOOP[pose]
  ? `<img class="hed loop ${cls}" src="${LOOP[pose]}" data-still="${HED[pose]}" alt="" decoding="async" draggable="false">`
  : `<img class="hed ${cls}" src="${HED[pose]}" alt="" decoding="async" draggable="false">`;
UI.hedHead = (expr = 'smile', cls = '') => { const k = HEAD[expr] ? expr : 'smile'; return `<span class="hhead ${cls}" style="--h:var(--hedm-${k},var(--hed-${k}))" aria-hidden="true"></span>`; };
/* the name with the red HEAD dot on its first i, for big type only; screen readers get the plain word */
UI.wordmark = () => '<span class="wm"><span aria-hidden="true">Ma<span class="wm-i">ı</span>nline</span><span class="sr">Mainline</span></span>';
/* a line said by the mayor: portrait, name, words (html) */
UI.hedSay = (html, expr = 'smile', cls = '') => `<div class="hsay ${cls}">${UI.hedHead(expr)}<div class="hbub"><b class="hname">Mayor Hedley</b>${html}</div></div>`;
{
  const root = document.documentElement;
  /* a url() in a variable resolves against the stylesheet that uses it (css/), so give it the full address */
  for (const [k, src] of Object.entries(HEAD)) root.style.setProperty('--hed-' + k, `url("${new URL(src, document.baseURI).href}")`);
  const probe = new Image(); probe.onload = () => root.classList.add('has-hed'); probe.src = HEAD.smile;
  /* a moving portrait replaces the still only once its loop has loaded */
  if (moving()) for (const [k, src] of Object.entries(HEADLOOP)) { const im = new Image(); im.onload = () => root.style.setProperty('--hedm-' + k, `url("${im.src}")`); im.src = src; }
  /* a loop that fails falls back to its still; a still that fails hides the figure */
  document.addEventListener('error', e => {
    const t = e.target; if (!t || !t.classList || !t.classList.contains('hed')) return;
    if (t.dataset.still) { const st = t.dataset.still; delete t.dataset.still; t.classList.remove('loop'); t.src = st; } else t.classList.add('gone');
  }, true);
}

/* ================= 1. what changed, in plain words ================= */
UI.explainOn = () => S.profile.explain !== false;
UI.snap = function (w) {
  const r = w.shell.repo, on = !!(r && r.initialized);
  const s = { cwd: w.shell.cwd, path: r ? r.path : null, init: on, objs: new Set(Object.keys(w.obj)), dirs: Object.keys(w.fs).filter(k => w.fs[k] && w.fs[k].initialized),
    who: [on ? r.cfg('user.name') : w.cfg('user.name'), on ? r.cfg('user.email') : w.cfg('user.email')], cfg: { ...w.gconfig, ...(on ? r.config : {}) }, gh: {} };
  for (const [k, e] of Object.entries(w.gh.repos)) s.gh[k] = { br: { ...e.repo.branches }, tags: Object.keys(e.repo.tags || {}), prs: Object.fromEntries(e.prs.map(p => [p.n, p.state])), base: Object.fromEntries(e.prs.map(p => [p.n, p.base])), iss: Object.fromEntries(e.issues.map(i => [i.n, i.state])), rel: e.releases.length };
  if (!on) return s;
  const tags = {}; for (const [t, v] of Object.entries(r.tags)) tags[t] = v && (v.target || v);
  return Object.assign(s, { hb: r.HEAD.b || null, head: r.head(), br: { ...r.branches }, tags, rr: { ...r.rrefs }, idx: { ...r.index }, work: { ...r.work }, ht: { ...r.headTree() },
    stash: r.stash.length, op: r.op ? r.op.type : null, conf: Object.keys(r.conflicts), remotes: Object.keys(r.remotes), bisect: !!r.bisect, ign: (r.statusData().ignored || []).slice() });
};
/* what a look-only command is for, said once per player */
const LOOK = {
  status: 'git status is your dashboard: the line you are on, and which files are untracked, changed or staged. It never changes anything, so run it as often as you like.',
  log: 'git log lists the stations behind you, newest first. The code next to each one is its hash, its unique name: the first 7 characters are enough to use it.',
  diff: 'git diff shows edits you have not staged yet: lines starting with - were removed, + were added. git diff --staged shows what the next commit will contain.',
  show: 'git show opens one station: who made it, when, its message and exactly what it changed.',
  branch: 'git branch lists your lines. The star marks the one you are on: HEAD.',
  reflog: 'git reflog is Git’s diary of where HEAD has been, ghost stations included. It is how you find work you thought was lost.',
  remote: 'git remote -v lists the addresses this repository knows, by their short names (usually origin).',
  blame: 'git blame shows, line by line, which station last changed each line, and who made it.'
};
const cont = op => op === 'rebase' ? 'git rebase --continue' : op === 'merge' ? 'git commit' : op === 'cherry' ? 'git cherry-pick --continue' : op === 'revert' ? 'git revert --continue' : 'git commit';
/* world: whose world the snapshots came from (the player's by default; Watch it passes its own clip's world) */
UI.explainStep = function (a, b, line, ok, world) {
  const w = world || S.w, mine = w === S.w, r = w.shell.repo, out = [], cmd = String(line || '').trim().replace(/\s+/g, ' ');
  const sub = (/^git (?:-C \S+ )?(\S+)/.exec(cmd) || [])[1] || '';
  /* identity */
  if ((a.who[0] !== b.who[0] || a.who[1] !== b.who[1]) && b.who[0]) out.push(`Git will sign your commits as ${b.who[0]}${b.who[1] ? ' <' + b.who[1] + '>' : ''}.`);
  for (const k of Object.keys(b.cfg)) if (a.cfg[k] !== b.cfg[k] && !/^user\.(name|email)$/.test(k)) out.push(k.startsWith('alias.') ? `Shortcut saved: git ${k.slice(6)} now runs git ${b.cfg[k]}.` : `Setting ${k} is now ${b.cfg[k]}.`);
  /* GitHub, wherever you stand */
  for (const k of Object.keys(b.gh)) {
    const A = a.gh[k], B = b.gh[k];
    if (!A) { out.push(`New repository ${k} on GitHub.`); continue; }
    const up = Object.keys(B.br).filter(x => A.br[x] !== B.br[x]);
    if (up.length && (sub === 'push' || /^gh repo (create|sync)\b/.test(cmd))) {
      const fresh = up.filter(x => !(x in A.br)), moved = up.filter(x => x in A.br);
      if (fresh.length) out.push(`GitHub now has your ${fresh.length > 1 ? 'lines' : 'line'} ${list(fresh)}. Teammates can see ${fresh.length > 1 ? 'them' : 'it'} and fetch ${fresh.length > 1 ? 'them' : 'it'}.`);
      if (moved.length) out.push(`Pushed: GitHub’s ${list(moved)} now ${moved.length > 1 ? 'match' : 'matches'} yours.`);
    }
    const tg = B.tags.filter(t => !A.tags.includes(t));
    if (tg.length) out.push(`GitHub now has the tag ${list(tg)}.`);
    for (const n of Object.keys(B.prs)) {
      const base = B.base[n], here = b.init && b.br && base && b.br[base] && b.br[base] === B.br[base];
      if (!(n in A.prs)) out.push(`Pull request #${n} opened. CI starts testing it right away: watch the GitHub tab.`);
      else if (A.prs[n] !== B.prs[n]) out.push(B.prs[n] === 'merged' ? (here ? `Pull request #${n} merged on GitHub, and gh brought ${base} down to your computer too.` : `Pull request #${n} merged on GitHub. Your computer does not have that yet: git pull brings it down.`) : `Pull request #${n} is ${B.prs[n]} now.`);
    }
    for (const n of Object.keys(B.iss)) {
      if (!(n in A.iss)) out.push(`Issue #${n} opened: a to-do the whole team can see.`);
      else if (A.iss[n] !== B.iss[n]) out.push(`Issue #${n} ${B.iss[n] === 'closed' ? 'closed' : 'reopened'}.`);
    }
    if (B.rel > A.rel) out.push('Release published: a named version people can download.');
  }
  /* folders and repositories */
  const newRepos = b.dirs.filter(d => !a.dirs.includes(d));
  if (sub === 'clone' && newRepos.length) { const d = newRepos[0].split('/').pop(); out.push(`You downloaded a full copy of the repository, every station included, into ${d}/. Its GitHub address is saved as origin. Next: cd ${d}`); }
  if (!a.init && b.init && a.path === b.path) { out.push('This folder is now a repository: Git made a hidden .git folder to keep its history. Your files show as untracked (?) in the Files panel until you add them.'); return out; }
  if (a.path !== b.path || a.cwd !== b.cwd) {
    if (b.init) out.push(`You are now in ${b.path.split('/').pop()}, a repository: the map shows its lines.`);
    else if (a.cwd !== b.cwd) out.push(`You are now in ${b.cwd}, a plain folder: Git is not tracking anything here.`);
    return out;
  }
  if (!b.init || !a.init) return out;
  /* a conflict comes first: nothing else matters until it is fixed */
  if (b.conf.length && (!a.conf.length || a.op !== b.op)) {
    out.push(`Conflict: both sides changed the same lines of ${names(b.conf)}. Click it in the Files panel, keep the text you want, then git add it and ${cont(b.op)}.`);
    return out;
  }
  if (a.conf.length && !b.conf.length && b.op) out.push(`Conflict resolved and staged. Finish with ${cont(b.op)}.`);
  const anc = id => r.anc(id), reach = r.reachable();
  const fresh = [...b.objs].filter(id => !a.objs.has(id) && reach.has(id) && w.obj[id] && w.obj[id].parents).map(id => w.obj[id]).sort((x, y) => x.seq - y.seq);
  const on = b.hb || 'a detached HEAD', abort = /--abort\b/.test(cmd), finished = a.op && !b.op;
  /* new stations */
  if (fresh.length === 1) {
    const c = fresh[0], id = short(c.id);
    const msg = `“${firstLine(c.msg)}”`, rebased = sub === 'rebase' || (sub === 'pull' && /--rebase\b/.test(cmd)) || a.op === 'rebase' || b.op === 'rebase' || /^git rebase -i\b/.test(cmd);
    if (sub === 'commit' && !a.head && b.head === c.id) out.push(`Your first station, ${id} ${msg}: a saved snapshot of everything that was staged. The ${on} line starts here, with the red marker on it.`);
    else if (c.parents.length > 1) out.push(`New junction station ${id}: it has two parents, so both lines’ work is now on ${on}.`);
    else if (/--amend\b/.test(cmd)) out.push(`Station ${short(a.head)} was replaced by ${id}. The old one is a ghost now: no line reaches it, but git reflog still knows it.`);
    else if (sub === 'revert') out.push(`New station ${id} undoes an older one. Nothing was rewritten: the mistake and its fix both stay in history.`);
    else if (sub === 'cherry-pick') out.push(`Copied one station onto ${on}: the same change, with a new hash, ${id}.`);
    else if (rebased) out.push(`Git rebuilt your work as station ${id} on top of the other line. What it replaced is a ghost now (dashed).${finished && a.op === 'rebase' ? ' Rebase finished.' : ''}`);
    else if (sub === 'commit' && b.head === c.id) out.push(`New station ${id} ${msg} on ${on}: a saved snapshot of everything that was staged. The red marker moved onto it.`);
    else if (/^gh pr merge\b/.test(cmd)) out.push(`Station ${id} ${msg} came down from GitHub: your ${on} is up to date.`);
    else out.push(`New station ${id} ${msg} on ${on}.`);
  } else if (fresh.length > 1) {
    if (sub === 'rebase' || /^git rebase -i\b/.test(cmd) || (finished && a.op === 'rebase') || b.op === 'rebase') out.push(`Git replayed ${fresh.length} stations on top of the other line. They got new hashes; the old ones are ghosts now (dashed).${finished ? ' Rebase finished.' : ''}`);
    else if (fresh.some(c => c.parents.length > 1)) out.push(`${fresh.length} new stations, including a junction where two lines meet.`);
    else out.push(`${fresh.length} new stations on ${on}.`);
  }
  /* lines made, removed, renamed or moved */
  const made = Object.keys(b.br).filter(x => !(x in a.br)), gone = Object.keys(a.br).filter(x => !(x in b.br));
  if (made.length === 1 && gone.length === 1 && b.br[made[0]] === a.br[gone[0]]) out.push(`Line ${gone[0]} renamed to ${made[0]}.`);
  else {
    for (const x of made.filter(x => !(x === a.hb && x === b.hb))) out.push(`New line ${x} starts at station ${short(b.br[x])}${b.hb === x ? ', and you are on it now: new commits will extend it' : ''}.`);
    for (const x of gone) out.push(`Line ${x} removed. Its stations stay on the map only if another line still reaches them.`);
  }
  if (!fresh.length && b.hb && a.hb === b.hb && a.br[b.hb] && b.br[b.hb] && a.br[b.hb] !== b.br[b.hb]) {
    const from = a.br[b.hb], to = b.br[b.hb];
    if (anc(to).has(from)) out.push(`${b.hb} slid forward to ${short(to)}: a fast-forward. No new station was needed, the line just got longer.`);
    else if (anc(from).has(to)) {
      const how = /--hard\b/.test(cmd) ? 'Your files were reset too, so uncommitted work is gone. The stations you stepped over are ghosts; git reflog still lists them.' : /--soft\b/.test(cmd) ? 'The changes of the stations you stepped back over are still in the staging area, ready to commit again.' : 'Their changes are back in your working folder, not staged.';
      out.push(`${b.hb} moved back to ${short(to)}. ${how}`);
    } else out.push(`${b.hb} now points at ${short(to)}.`);
  }
  for (const x of Object.keys(b.br)) if (x in a.br && x !== b.hb && a.br[x] !== b.br[x] && !gone.length) out.push(`${x} now points at ${short(b.br[x])}.`);
  /* where you stand */
  if (sub === 'bisect') {
    if (b.bisect && a.head !== b.head) out.push(/\brun\b/.test(cmd) ? 'Bisect ran the test at each step for you: the output above names the first bad station.' : `Bisect jumped to station ${short(b.head)}, halfway between good and bad. Test it (npm test), then say git bisect good or git bisect bad.`);
    else if (a.bisect && !b.bisect) out.push(`Bisect over: you are back on ${b.hb || 'the station you started from'}.`);
    else if (!a.bisect && b.bisect) out.push('Bisect started: tell Git one bad station and one good one, and it will halve the distance between them.');
    return out;
  }
  if (b.hb && a.hb && a.hb !== b.hb && !made.includes(b.hb)) out.push(`You switched to ${b.hb}: the red marker jumped to its last station, and your files now match it.`);
  else if (!b.hb && a.hb && b.op !== 'rebase' && !b.bisect) out.push(`Detached HEAD: you are standing on station ${short(b.head)} itself, not on a line. Look around freely; to keep new work here, make a branch with git switch -c and a name.`);
  else if (b.hb && !a.hb && !a.op && !made.includes(b.hb)) out.push(`Back on a line: ${b.hb}.`);
  else if (!a.hb && !b.hb && a.head !== b.head && !fresh.length && !b.op) out.push(`HEAD moved to station ${short(b.head)}.`);
  /* tags and remotes */
  for (const t of Object.keys(b.tags)) if (!(t in a.tags)) out.push(`Tag ${t} pinned to station ${short(b.tags[t])}: a name that never moves.`);
  for (const x of b.remotes) if (!a.remotes.includes(x)) out.push(`New remote ${x}: a short name for that address, so you can push and fetch with it.`);
  const rmoved = Object.keys(b.rr).filter(x => a.rr[x] !== b.rr[x]);
  if (rmoved.length && (sub === 'fetch' || sub === 'remote')) out.push(`Downloaded: ${list(rmoved)} now show${rmoved.length > 1 ? '' : 's'} what is on GitHub (dotted). Your own lines did not move: merge or pull to bring that work in.`);
  /* a squash merge stages the other line's changes and stops: no station until you commit */
  if (sub === 'merge' && b.op === 'squash' && a.op !== 'squash') out.push(`Squashed: every change from ${cmd.trim().split(/\s+/).pop()} is staged here as one. No new station yet: the next commit saves it all as a single station on ${on}.`);
  /* the staging area and the working folder */
  if (!fresh.length && a.head === b.head && a.hb === b.hb && !b.op && a.stash === b.stash) {
    const ign = new Set((r.statusData().ignored) || []);
    const staged = [], unstaged = [], removed = [], created = [], changed = [], deleted = [], restored = [], ignored = [];
    for (const p of new Set([...Object.keys(a.idx), ...Object.keys(b.idx), ...Object.keys(a.work), ...Object.keys(b.work)])) {
      const iA = a.idx[p], iB = b.idx[p], wA = a.work[p], wB = b.work[p];
      /* back to the saved version in both places (git reset --hard) is a discarded edit, not an unstaged one */
      if (iA !== iB) { if (iB === undefined && wB === undefined) removed.push(p); else if (iB === undefined || iB === b.ht[p]) (wA !== wB && wB === iB ? restored : unstaged).push(p); else staged.push(p); }
      else if (wA !== wB) { if (wA === undefined) (ign.has(p) ? ignored : created).push(p); else if (wB === undefined) deleted.push(p); else if (wB === b.idx[p]) restored.push(p); else changed.push(p); }
    }
    if (sub === 'mv' && removed.length === 1 && staged.length === 1) out.push(`Renamed ${removed[0]} to ${staged[0]}, and the rename is staged.`);
    else {
      if (staged.length) out.push(`Staged ${names(staged)}: copied into the staging area (the middle column), ready for the next commit.`);
      if (unstaged.length) out.push(`${names(unstaged)} taken out of the staging area. Your edits are still in the working folder.`);
      if (removed.length) out.push(`${names(removed)} deleted, and the deletion staged: the next commit records it.`);
    }
    if (created.length) out.push(`New file ${names(created)} in your working folder. Git does not track it yet (?): git add it to include it.`);
    if (ignored.length) out.push(`${names(ignored)} is ignored: .gitignore tells Git to leave it alone.`);
    if (changed.length) out.push(`${names(changed)} changed in your working folder (M). git diff shows exactly what changed.`);
    if (deleted.length) out.push(`${names(deleted)} deleted from your working folder. git restore brings it back; git rm makes the deletion official.`);
    if (restored.length) out.push(`${names(restored)} put back to the saved version: your uncommitted edit is gone.`);
  }
  const nowIgnored = (b.ign || []).filter(p => !(a.ign || []).includes(p) && p in b.work);
  if (nowIgnored.length && !out.some(t => t.includes(' is ignored'))) out.push(`${names(nowIgnored)} ${nowIgnored.length > 1 ? 'are' : 'is'} ignored now: Git will leave ${nowIgnored.length > 1 ? 'them' : 'it'} alone.`);
  if (b.stash > a.stash) out.push('Your unfinished changes went onto the stash shelf. The working folder is clean again, so you can switch lines safely.');
  else if (b.stash < a.stash) out.push(/\b(drop|clear)\b/.test(cmd) ? 'Stash entry thrown away.' : 'Your changes came back from the stash shelf.');
  if (finished && (abort || !fresh.length)) out.push(abort ? 'Stopped: everything is back to how it was before you started.' : a.op === 'merge' ? 'Merge finished.' : a.op === 'rebase' ? 'Rebase finished: your line now runs on top of the other one.' : 'Done.');
  /* look-only commands: what they are for, once for the player (every time in a clip, which keeps no record) */
  if (!out.length && ok && LOOK[sub] && !(mine && seen()['look:' + sub])) { if (mine) seen()['look:' + sub] = 1; out.push(LOOK[sub]); }
  return out;
};
/* a refused command, in plain words: what Git is protecting, and the usual way on */
const FAILS = [
  [/rejected|fetch first|non-fast-forward/, 'GitHub has stations you do not have yet, so it refused to overwrite them. Bring them down first (git pull, or git pull --rebase for a straight line), then push again.'],
  [/nothing added to commit|nothing to commit/, 'Nothing is staged, so there is nothing to save. git add the files you want in this commit first; git status shows what changed.'],
  [/pathspec '([^']*)' did not match/, 'Git found no file by that name here. ls lists the files, and Tab completes names.'],
  [/not a git repository/, 'This folder is not a repository: git init makes it one, or cd into one.'],
  [/would be overwritten by (checkout|merge|switch)/, 'You have edits that this would overwrite. Commit them, or put them aside with git stash, then try again.'],
  [/Author identity unknown/, 'Git needs to know who you are before it can sign a commit: git config --global user.name and user.email.'],
  [/has no upstream branch/, 'This line is not on GitHub yet. git push -u origin and the branch name creates it there and links the two.'],
  [/Cannot delete branch '[^']*' checked out/, 'You cannot remove the line you are on: switch to another line first.'],
  [/is not fully merged/, 'That line has stations no other line has, so Git keeps it. Merge it first, or use git branch -D to drop it on purpose.'],
  [/invalid reference|unknown revision|pathspec .* did not match any file\(s\) known/, 'Git does not know that name. git branch lists your lines; git log --oneline shows station hashes.'],
  [/already exists/, 'Something with that name already exists. Pick another name, or switch to the existing one.'],
  [/Please commit your changes or stash them/, 'Save your edits first (commit them, or git stash them), then try again.'],
  [/You have unstaged changes|cannot rebase: You have/, 'Rebase needs a clean working folder: commit or stash your edits first.']
];
UI.explainFail = function (text) { for (const [re, say] of FAILS) if (re.test(text)) return say; return null; };
/* after a step: the explanation, then a nudge when the player seems stuck */
UI.narrate = function (before, line, out) {
  const ok = !out || out.ok !== false;
  S.ui.failRun = ok ? 0 : (S.ui.failRun || 0) + 1;
  if (UI.explainOn() && !ok && out && out.lines) {
    const text = out.lines.map(l => l.map(x => x[1]).join('')).join('\n');
    const say = !/\(Mainline:/.test(text) && !/CONFLICT/.test(text) && UI.explainFail(text);
    if (say) UI.print([[['c-say c-oops', `(Mainline: ${say})`]]]);
  }
  if (UI.explainOn() && before) {
    let said = [];
    try { said = UI.explainStep(before, UI.snap(S.w), line, ok); } catch (e) { console.warn('explain', e); }
    if (said.length) UI.print(said.slice(0, 3).map(t => [['c-say', `(Mainline: ${t})`]]));
  }
  if (S.ui.failRun >= 2 && S.level && (S.level.hints || []).length && !S.completed && S.ui.nudged !== S.level.id) {
    S.ui.nudged = S.level.id;
    UI.print([[['c-say c-think', '(Mainline: Stuck? Type hint or press the Hint button. Hints are free: only showing the full solution limits your stars.)']]]);
  }
};
/* a file saved in the editor: say what it means, conflicts above all */
UI.narrateSave = function (before, path, text) {
  if (!UI.explainOn()) return;
  const b = UI.snap(S.w);
  if (b.init && b.conf && b.conf.includes(path)) {
    UI.print([[['c-say', ML.hasMarkers(text) ? `(Mainline: ${path} still has conflict markers: remove every <<<<<<<, ======= and >>>>>>> line.)` : `(Mainline: No more conflict markers in ${path}. Now git add ${path} to mark it resolved.)`]]]);
    return;
  }
  let said = []; try { said = UI.explainStep(before, b, 'edit ' + path, true); } catch (e) { /* nothing to say */ }
  if (said.length) UI.print(said.slice(0, 2).map(t => [['c-say', `(Mainline: ${t})`]]));
};

/* ================= 2. the tour of the play screen ================= */
const TOUR = [
  ['#mission', 'Your mission', 'Read what is going on, then work through the goals. The red ring marks the goal to do now. Hints are free: only showing the full solution limits your stars.'],
  ['#gbox', 'The map', 'Your repository, drawn as a metro line. Every commit is a station, every branch a coloured line, and the red marker is HEAD: where you are. It redraws after every command. Click a station to look inside.'],
  ['#term', 'The terminal', 'Type real Git commands here and press Enter. The buttons above the input fill in common ones. After each step, a purple line explains in plain words what changed.'],
  ['.side', 'Your files', 'Each file in three places: your working folder, the staging area and the last commit. git add copies a file into the middle column; git commit saves the middle column as a new station.']
];
let tourAt = -1;
UI.tour = function (i = 0) {
  UI.close();
  tourAt = i;
  let box = $('#coach');
  if (!box) { box = document.createElement('div'); box.id = 'coach'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'coach-t'); document.body.appendChild(box); }
  const [sel, title, text] = TOUR[i], el = $(sel);
  if (!el || S.screen !== 'play') { UI.endTour(); return; }
  if (matchMedia('(max-width: 860px)').matches) el.scrollIntoView({ block: 'center' });
  const place = () => {
    const r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, pad = 6;
    /* the outline stays on the screen: clamp both edges, then measure */
    const x0 = Math.max(4, r.left - pad), x1 = Math.min(vw - 4, r.right + pad), y0 = Math.max(4, r.top - pad), y1 = Math.min(vh - 4, r.bottom + pad);
    const hole = { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0) };
    const bw = Math.min(360, vw - 24);
    let bx, by;
    if (hole.x + hole.w + 16 + bw < vw) { bx = hole.x + hole.w + 16; by = Math.min(Math.max(12, hole.y + 20), vh - 260); }
    else if (hole.x - 16 - bw > 0) { bx = hole.x - 16 - bw; by = Math.min(Math.max(12, hole.y + 20), vh - 260); }
    else { bx = Math.max(12, Math.min(vw - bw - 12, hole.x + 20)); by = hole.y + hole.h + 12 + 230 < vh ? hole.y + hole.h + 12 : Math.max(12, hole.y - 242); }
    box.innerHTML = `<div class="hole" style="left:${hole.x}px;top:${hole.y}px;width:${hole.w}px;height:${hole.h}px"></div>
      <div class="bubble" style="left:${bx}px;top:${by}px;width:${bw}px"><div class="bhead">${UI.hedHead(i === TOUR.length - 1 ? 'cheer' : 'smile')}<small><b>Mayor Hedley</b> · quick tour ${i + 1} of ${TOUR.length}</small></div><h3 id="coach-t">${esc(title)}</h3><p>${esc(text)}</p>
      <div class="row"><button class="btn" data-tour="skip">${i === TOUR.length - 1 ? 'Close' : 'Skip tour'}</button>${i ? '<button class="btn" data-tour="back">Back</button>' : ''}<button class="btn pri" data-tour="next">${i === TOUR.length - 1 ? 'Start playing' : 'Next'}</button></div></div>`;
    box.querySelector('[data-tour="next"]').focus();
  };
  box.hidden = false;
  requestAnimationFrame(place);
};
UI.endTour = function () { tourAt = -1; const b = $('#coach'); if (b) b.hidden = true; seen().tour = 1; UI.save(); if (S.screen === 'play' && matchMedia('(min-width: 861px)').matches) $('#tinput').focus(); };
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tour]'); if (!t) return;
  const a = t.dataset.tour;
  if (a === 'skip') UI.endTour();
  if (a === 'back') UI.tour(Math.max(0, tourAt - 1));
  if (a === 'next') { if (tourAt < TOUR.length - 1) UI.tour(tourAt + 1); else UI.endTour(); }
});
addEventListener('resize', () => { if (tourAt >= 0) UI.tour(tourAt); });

/* ================= 3. how Git works: five pictures ================= */
const PRIMER = [
  { img: 'three-areas', alt: 'A workbench with loose pages, a loading platform with an open crate, and a station holding the sealed crate', title: 'Three places for every file',
    text: ['You edit files in your <b>working folder</b>, the workbench.', '<code>git add</code> puts a change on the platform: the <b>staging area</b>, where you choose what goes in.', '<code>git commit</code> seals everything on the platform into a crate and saves it as a station: a <b>commit</b>.'],
    cmds: ['git status', 'git add', 'git commit -m "…"'] },
  { img: 'commits', alt: 'A blue line of four stations, each carrying a sealed crate, with a red pin on the last one', title: 'Every commit is a station',
    text: ['A commit is a snapshot of the whole project, saved for good, with a unique name: its <b>hash</b>.', 'Each station links back to the one before, so your history is a line you can travel along.', 'The red pin is <b>HEAD</b>: where you are now.'],
    cmds: ['git log --oneline', 'git show'] },
  { img: 'branch', alt: 'A green line curving out of the blue line, with a flag at each tip and the red pin on the green one', title: 'A branch is a new line',
    text: ['A branch is just a name pointing at a station. <code>git switch -c</code> opens a new line from where you are.', 'New commits extend the line you are on. <b>main</b> stays exactly as it was, so you can try ideas safely.'],
    cmds: ['git switch -c feature', 'git branch'] },
  { img: 'merge', alt: 'The blue and green lines joining into one bigger junction station with the red pin', title: 'Merging joins lines',
    text: ['<code>git merge</code> brings another line’s work into yours. If both lines moved on, Git builds a <b>junction</b>: a station with two parents.', 'If both changed the same lines, Git asks you to choose: that is a <b>conflict</b>, and the game shows you how to settle it.'],
    cmds: ['git merge feature'] },
  { img: 'remote', alt: 'A small plinth for your computer joined by a ramp to a big central station, with a wagon carrying a crate up the ramp', title: 'GitHub is the central station',
    text: ['Your computer has a full copy of the network. <code>git push</code> sends your new stations up to GitHub; <code>git pull</code> brings your teammates’ down.', 'A <b>pull request</b> is how a team reviews a line before joining it to main.'],
    cmds: ['git push', 'git pull', 'gh pr create'] }
];
let primerAt = -1;
UI.primer = function (i = 0) {
  primerAt = i;
  const p = PRIMER[i];
  UI.modal(`<div class="primer">${pic(p.img, p.alt)}<div class="ptext"><small>How Git works · ${i + 1} of ${PRIMER.length}</small><h3>${esc(p.title)}</h3>${p.text.map(t => `<p>${t}</p>`).join('')}<div class="pcmds">${p.cmds.map(c => `<code>${esc(c)}</code>`).join('')}</div></div></div>
    <div class="row spread"><div class="pdots" aria-hidden="true">${PRIMER.map((x, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><div class="row tight">${i ? '<button class="btn" data-pr="back">Back</button>' : '<button class="btn" data-act="close">Close</button>'}${i < PRIMER.length - 1 ? '<button class="btn pri" data-pr="next">Next</button>' : `<button class="btn red" data-pr="go">${Object.keys(S.profile.done).length ? 'Back to the map' : 'Start the first station'}</button>`}</div></div>`, () => { primerAt = -1; });
  guardPics($('#mbox'));
  seen().primer = 1; UI.save();
};
/* ================= 4. Hedley's guide: the welcome on the very first visit =================
   Four short pages: what Mainline is, how a station works, what else the network has, and how progress is kept (in
   this browser, with the save code to carry it elsewhere). The home page's "How Mainline works" opens it again. */
const GUIDE = [
  null, /* page 1 is the welcome, with the big picture */
  { pose: 'explain', title: 'How a station works',
    say: '<p>Every station teaches one Git idea, in three steps.</p>',
    list: ['<b>Learn it.</b> I explain the idea and its key command, then ask you two quick questions.',
      '<b>Do it.</b> Type real Git commands in the terminal. The map redraws after each one, so you can see what Git did.',
      '<b>Clear it.</b> Meet every goal. Fewer moves earn more stars. Looking around with <code>git status</code> or <code>git log</code> is free.'],
    after: 'Stuck? Hints are free, from a nudge up to the exact command. Only showing the full solution costs stars.' },
  { pose: 'point', title: 'Seven lines to ride',
    say: '<p>The network has seven lines, from your first commit to running a project on GitHub. Stations open one at a time along each line, and every station you clear puts up a building in town. Click <b>Mainline</b>, top left, to come back to this map from anywhere.</p>',
    list: ['<b>Night run:</b> replay a cleared station from memory, with no map and no hints, for a bonus star.',
      '<b>Freight yard:</b> endless puzzles. Reshape the lines until they match a drawing.',
      '<b>Rapid fire:</b> sixty seconds of quick questions on commands.',
      '<b>Sandbox:</b> a repository of your own, to try anything.',
      '<b>Field guide:</b> every command and idea, with the mistake people make most.'] },
  { pose: 'cheer', title: 'Your progress saves itself',
    say: '<p>You never need to press save. Your stars, stations and badges are kept as you play, and the station you were on waits for you, just as you left it.</p>',
    list: ['<b>It lives in this browser,</b> on this device. There is no account, and nothing is sent anywhere.',
      '<b>To play on another device or browser,</b> or to keep a backup, copy your save code from the home page (under <b>Your progress</b>, below the badges) and load it there.',
      '<b>Private windows</b> forget everything when you close them, and clearing this browser’s data starts you over.'] }
];
let guideAt = -1;
const guideDots = i => `<div class="pdots" aria-hidden="true">${GUIDE.map((x, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`;
UI.welcome = function (i = 0) {
  guideAt = i;
  const started = Object.keys(S.profile.done).length > 0, last = i === GUIDE.length - 1, g = GUIDE[i];
  const nav = `<div class="row spread">${guideDots(i)}<div class="row tight">`
    + (i ? '<button class="btn" data-wl="back">Back</button>' : `<button class="btn" data-wl="map">${started ? 'Back to the map' : 'I know Git: show me the map'}</button>`)
    + (last ? `<button class="btn" data-wl="primer">How Git works (1 minute)</button><button class="btn red" data-wl="go">${started ? 'Board the next station' : 'Start the first station'}</button>` : `<button class="btn pri" data-wl="next">${i ? 'Next' : 'Show me how it works'}</button>`)
    + '</div></div>';
  const body = !g
    ? `<div class="whero">${pic('network', 'A small metro network in 3D: three coloured lines, stations, and a red pin', 'hero')}${UI.hedley('wave', 'whed')}</div><h3>Welcome aboard ${UI.wordmark()}</h3>
    ${UI.hedSay('<p>I’m Hedley, mayor of Mainline City. Our town grows one station at a time, and you build it: every station you clear puts up a new building. Let me show you around: it takes a minute.</p>')}
    <p>Learn Git the way you will use it: by typing real commands. A metro map shows what each one does, so you can watch Git think. Nothing to install, nothing you can break.</p>
    ${UI.hasVideos && UI.hasVideos() ? `<button type="button" class="btn ridego" data-wl="video"><span class="rgi"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg></span><span class="rgt"><span>Watch the welcome video</span><small>Mayor Hedley shows you around, in a minute</small></span></button>` : ''}`
    : `<div class="clear wguide">${UI.hedley(g.pose, 'ched')}<div class="cbody"><small class="eyebrow">Mayor Hedley’s guide · ${i + 1} of ${GUIDE.length}</small><h3>${esc(g.title)}</h3>${UI.hedSay(g.say, g.pose === 'cheer' ? 'cheer' : 'smile', 'cfig')}<ul class="glist2">${g.list.map(t => `<li>${t}</li>`).join('')}</ul>${g.after ? `<p class="gafter">${esc(g.after)}</p>` : ''}</div></div>`;
  UI.modal(`<div class="welcome">${body}${nav}</div>`, () => { guideAt = -1; });
  guardPics($('#mbox'));
  setTimeout(() => { const f = $('#mbox [data-wl="next"], #mbox [data-wl="go"]'); if (f) UI.focusIn(f); }, 40);
  seen().welcome = 1; UI.save();
};
UI.maybeWelcome = function () {
  if (seen().welcome || Object.keys(S.profile.done).length || S.profile.xp || S.screen !== 'map' || !$('#modal').hidden) return;
  /* the welcome video first (js/rides.js), where this copy has videos: it goes on to this guide */
  if (UI.welcomeRide && UI.welcomeRide({ first: true })) { seen().welcome = 1; UI.save(); return; }
  UI.welcome();
};
const firstStation = () => UI.start(UI.nextLevel() || ML.LEVELS[0], 'level');
document.addEventListener('click', e => {
  const p = e.target.closest('[data-pr]');
  if (p) { const a = p.dataset.pr; if (a === 'back') UI.primer(Math.max(0, primerAt - 1)); if (a === 'next') UI.primer(Math.min(PRIMER.length - 1, primerAt + 1)); if (a === 'go') { UI.close(); if (Object.keys(S.profile.done).length) UI.show('map'); else firstStation(); } return; }
  const wl = e.target.closest('[data-wl]');
  if (wl) {
    const a = wl.dataset.wl;
    if (a === 'next') UI.welcome(Math.min(GUIDE.length - 1, guideAt + 1));
    else if (a === 'back') UI.welcome(Math.max(0, guideAt - 1));
    else if (a === 'primer') { guideAt = -1; UI.primer(0); }
    else if (a === 'video') { guideAt = -1; UI.welcomeRide({ back: () => UI.welcome(0), backLabel: 'Back to the guide' }); }
    else { UI.close(); if (a === 'go') firstStation(); else if (S.screen !== 'map') UI.show('map'); }
    return;
  }
  if (e.target.closest('[data-guide]')) UI.welcome(0);
  const h = e.target.closest('[data-coach]');
  if (h) { const a = h.dataset.coach; UI.close(); if (a === 'tour') UI.tour(0); if (a === 'primer') UI.primer(0); }
});
document.addEventListener('keydown', e => {
  if (tourAt >= 0) {
    if (e.key === 'Escape') { e.preventDefault(); UI.endTour(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (tourAt < TOUR.length - 1) UI.tour(tourAt + 1); else UI.endTour(); }
    else if (e.key === 'ArrowLeft' && tourAt > 0) { e.preventDefault(); UI.tour(tourAt - 1); }
    return;
  }
  if (guideAt >= 0 && !$('#modal').hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    if (e.key === 'ArrowRight' && guideAt < GUIDE.length - 1) { e.preventDefault(); UI.welcome(guideAt + 1); }
    if (e.key === 'ArrowLeft' && guideAt > 0) { e.preventDefault(); UI.welcome(guideAt - 1); }
  }
  if (primerAt >= 0 && !$('#modal').hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    if (e.key === 'ArrowRight' && primerAt < PRIMER.length - 1) { e.preventDefault(); UI.primer(primerAt + 1); }
    if (e.key === 'ArrowLeft' && primerAt > 0) { e.preventDefault(); UI.primer(primerAt - 1); }
  }
}, true);

/* the first station a new player boards gets the tour, once */
const start0 = UI.start;
UI.start = function (def, kind, restore) {
  const r = start0.apply(this, arguments);
  if (r === false) return r;
  if (kind === 'level' && !restore && !seen().tour) setTimeout(() => { if (S.screen === 'play' && $('#modal').hidden) UI.tour(0); }, 450);
  return r;
};
UI.hintCmds = function () {
  const d = S.level; if (!d) return [];
  const out = [];
  for (const h of (d.hints || []).slice(0, S.hints)) for (const m of String(h).matchAll(/<code>([^<]+)<\/code>/g)) { const c = strip(m[1]).trim(); if (/^(git|gh|cd|ls|cat|echo|edit|npm|touch|mkdir)\b/.test(c) && !/[<>…]/.test(c) && !out.includes(c)) out.push(c); }
  return out;
};
/* once every script has run (js/rides.js, after this one, brings the welcome video) */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(() => UI.maybeWelcome(), 0));
else setTimeout(() => UI.maybeWelcome(), 0);
}
