/* Mainline: the network map, the freight yard, rapid fire and the field guide. */
{
const ML = window.ML, UI = ML.UI = ML.UI || {};
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const BL = () => window.BL_CONTENT;
const LINE = id => ML.LINES.find(l => l.id === id) || { id, name: id, color: '#5b6670', code: '?' };
const lvOf = id => ML.LEVELS.filter(l => l.line === id);
const S = () => UI.S;
const wrap = (text, n, max = 2) => {
  const out = []; let cur = '';
  for (const w of String(text).split(' ')) { if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  if (cur) out.push(cur);
  if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, '') + '…'; }
  return out;
};
UI.TOPIC = { init: 'git init', identity: 'git config', stage: 'git add', 'first-commit': 'git commit', diff: 'git diff', restore: 'git restore', ignore: '.gitignore', history: 'git log', 'mv-rm': 'git mv · git rm',
  branch: 'git switch -c', 'branch-commit': 'commit on a branch', 'ff-merge': 'fast-forward', 'three-way': 'three-way merge', conflict: 'merge conflicts', 'branch-cleanup': 'branch -d · -m', detached: 'detached HEAD', relative: 'HEAD~2 · main^2',
  amend: 'commit --amend', rebase: 'git rebase', 'rebase-conflict': 'rebase conflicts', squash: 'rebase -i: squash', drop: 'rebase -i: drop', 'cherry-pick': 'git cherry-pick',
  'reset-soft': 'reset --soft', 'reset-hard': 'reset --hard', revert: 'git revert', stash: 'git stash', reflog: 'git reflog', bisect: 'git bisect', blame: 'git blame', 'alias-tag': 'aliases · tags',
  clone: 'git clone', push: 'git push', 'fetch-pull': 'fetch · pull', rejected: 'pull --rebase', upstream: 'push -u', 'remote-add': 'git remote add', 'force-lease': '--force-with-lease',
  issue: 'gh issue', 'pull-request': 'pull requests', review: 'code review', strategies: 'merge · squash · rebase', 'ci-fail': 'Actions CI', fork: 'forks', 'sync-fork': 'sync a fork', release: 'tags · releases', 'rush-hour': 'everything at once' };
const topic = l => UI.TOPIC[l.id] || '';
const levelCode = l => LINE(l.line).code + (lvOf(l.line).indexOf(l) + 1);
UI.levelCode = levelCode;

/* ================= network map ================= */
UI.nextLevel = () => ML.LEVELS.find(l => !S().profile.done[l.id]);
/* stations open one at a time along their line: the first of every line is open, each next one opens when the one before it is cleared */
UI.locked = l => { const lv = lvOf(l.line), i = lv.indexOf(l), P = S().profile; return i > 0 && !P.done[l.id] && !P.done[lv[i - 1].id]; };
UI.lineNext = l => lvOf(l.line).find(x => !S().profile.done[x.id]);
const LOCK = (x, y) => `<path class="lk" d="M${x - 2.6} ${y - 1}v-2.1a2.6 2.6 0 0 1 5.2 0v2.1" fill="none" stroke-width="1.8"/><rect class="lk" x="${x - 4.4}" y="${y - 1.2}" width="8.8" height="6.6" rx="1.4" stroke="none"/>`;
const BADGES = [
  ['first', 'First station', 'Make your first commit', p => !!p.done['first-commit'], '#0057b8'],
  ['basics', 'Snapshot taker', 'Clear the Snapshots line', p => lvOf('basics').every(l => p.done[l.id]), '#0057b8'],
  ['branches', 'Line builder', 'Clear the Branches line', p => lvOf('branches').every(l => p.done[l.id]), '#00a651'],
  ['rewrite', 'Time tailor', 'Clear Rewriting history', p => lvOf('rewrite').every(l => p.done[l.id]), '#8e3fa8'],
  ['undo', 'Safety net', 'Clear Undo & rescue', p => lvOf('undo').every(l => p.done[l.id]), '#f39200'],
  ['pro', 'Detective', 'Clear the Pro toolkit', p => lvOf('pro').every(l => p.done[l.id]), '#7a5c3e'],
  ['remote', 'Long-distance', 'Clear the Remotes line', p => lvOf('remote').every(l => p.done[l.id]), '#00a0b0'],
  ['github', 'Collaborator', 'Clear GitHub collaboration', p => lvOf('github').every(l => p.done[l.id]), '#e4007c'],
  ['perfect', 'Perfectionist', 'Earn three stars on ten stations', p => Object.values(p.done).filter(d => d.stars === 3).length >= 10, '#e4002b'],
  ['quiz', 'Quick draw', 'Score 2,000 in one rapid-fire round', p => p.quiz.best >= 2000, '#14161a'],
  ['streak', 'On a roll', 'Answer 10 in a row correctly', p => p.quiz.streakBest >= 10, '#14161a'],
  ['yard', 'Yard master', 'Solve 5 freight yard puzzles', p => p.yard.solved >= 5, '#5b6670'],
  ['night', 'Night owl', 'Earn five night stars', p => Object.values(p.done).filter(d => d.night).length >= 5, '#2b3a8f'],
  ['all', 'Network controller', 'Clear every station on the map', p => ML.LEVELS.every(l => p.done[l.id]), '#e4002b']
];
UI.badges = () => BADGES.map(([id, name, how, test, color]) => ({ id, name, how, color, got: (() => { try { return test(S().profile); } catch (e) { return false; } })() }));
/* the 3D medals (art/3d, set C; tools/art3d.py): an earned badge shows its own, one still to earn the locked one. A medal
   that fails to load leaves the drawn badge in its place. */
const MEDALS = {
  first: 'assets/badges/first.webp', basics: 'assets/badges/basics.webp', branches: 'assets/badges/branches.webp',
  rewrite: 'assets/badges/rewrite.webp', undo: 'assets/badges/undo.webp', pro: 'assets/badges/pro.webp',
  remote: 'assets/badges/remote.webp', github: 'assets/badges/github.webp', perfect: 'assets/badges/perfect.webp',
  quiz: 'assets/badges/quiz.webp', streak: 'assets/badges/streak.webp', yard: 'assets/badges/yard.webp',
  night: 'assets/badges/night.webp', all: 'assets/badges/all.webp', locked: 'assets/badges/locked.webp'
};
const medal = b => { const src = MEDALS[b.got ? b.id : 'locked']; return src ? `<img class="medal" src="${src}" alt="" decoding="async" onerror="this.parentNode.classList.add('nomedal');this.remove()">` : ''; };
UI.medal = medal;
UI.checkBadges = function (before) {
  const now = UI.badges();
  for (const b of now) if (b.got && before && !before.find(x => x.id === b.id).got) UI.flash(`Badge earned: ${b.name}`, MEDALS[b.id]);
};
UI.flash = function (text, pic) {
  const t = document.createElement('div'); t.className = 'toast pass' + (pic ? ' medalt' : ''); t.innerHTML = `${pic ? `<img class="medal" src="${pic}" alt="" onerror="this.parentNode.classList.remove('medalt');this.remove()">` : ''}<i></i><span>${esc(text)}</span>`;
  /* on the play screen in its corner of the map; elsewhere in a stack at the bottom right, so two at once don't overlap */
  let box = $('#toasts');
  if (S().screen !== 'play') { box = $('#ftoasts'); if (!box) { box = document.createElement('div'); box.id = 'ftoasts'; box.className = 'ftoasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); } }
  box.appendChild(t); setTimeout(() => t.remove(), 5000);
};

function stationSvg(l, i, x, y, L, dir, chars, next, P) {
  const d = P.done[l.id], isNext = next && next.id === l.id, lk = UI.locked(l);
  let g = `<g class="stn${lk ? ' locked' : ''}" data-id="${l.id}" tabindex="0" role="button" aria-label="${esc(`${L.name}, station ${i + 1}: ${l.title}${d ? `, cleared, ${d.stars} of 3 stars${d.night ? ', night star' : ''}` : isNext ? ', next station' : lk ? ', locked' : ''}`)}">`;
  g += `<rect x="${x - 40}" y="${y - 22}" width="80" height="44" fill="transparent"/>`;
  if (isNext) g += `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#e4002b" stroke-width="3" class="pulse"/>`;
  if (l.boss) g += `<rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="9" fill="${d ? L.color : 'var(--bg)'}" stroke="var(--ink)" stroke-width="4.5" class="o"/>`;
  else g += `<circle cx="${x}" cy="${y}" r="12" fill="${d ? L.color : 'var(--bg)'}" stroke="${d ? 'var(--ink)' : L.color}" stroke-width="${d ? 3.5 : 5}" class="o"/>`;
  if (d) g += `<path d="M${x - 5} ${y}l3.6 3.6 6.4-7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (isNext) g += `<circle cx="${x}" cy="${y}" r="5.5" fill="#e4002b"/>`;
  if (lk) g += LOCK(x, y);
  const lines = wrap(l.title, chars), st0 = 0, st = d ? `<tspan fill="#e4b100">${'★'.repeat(d.stars)}</tspan><tspan class="nostar">${'★'.repeat(3 - d.stars)}</tspan>${d.night ? '<tspan class="nst"> ★</tspan>' : ''}` : '';
    if (dir === 'down') {
    if (st) g += `<text x="${x}" y="${y + 30}" text-anchor="middle" style="font-size:13px">${st}</text>`;
    lines.forEach((t, k) => { g += `<text x="${x}" y="${y + 47 + k * 16}" text-anchor="middle">${esc(t)}</text>`; });
    g += `<text x="${x}" y="${y + 47 + lines.length * 16}" text-anchor="middle" class="tp">${esc(topic(l))}</text>`;
  } else {
    if (st) g += `<text x="${x}" y="${y - 22}" text-anchor="middle" style="font-size:13px">${st}</text>`;
    g += `<text x="${x}" y="${y - 37}" text-anchor="middle" class="tp">${esc(topic(l))}</text>`;
    lines.slice().reverse().forEach((t, k) => { g += `<text x="${x}" y="${y - 53 - k * 16}" text-anchor="middle">${esc(t)}</text>`; });
  }
  return g + '</g>';
}
UI.renderMap = function () {
  const P = S().profile, svg = $('#net'), box = $('.netwrap'), next = UI.nextLevel();
  const Wd = Math.max(300, box.clientWidth || 1000);
  /* the next card */
  const cur = S().kind && S().w && !S().completed && S().level ? S().level : null;
  if (next) {
    const L = LINE(next.line), first = strip(next.brief).split(/(?<=[.!?])\s/)[0];
    $('#nextcard').innerHTML = `<small>${Object.keys(P.done).length ? 'Next station' : 'Start here'} · <span style="color:${ML.graph.ink(L.color)};font-weight:600">${esc(L.name)}</span> · ${levelCode(next)}</small><b>${esc(next.title)}</b><span class="nd" style="font-size:15px"><code>${esc(topic(next))}</code> <span class="nds">${esc(first)}</span></span>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="go" data-level="${next.id}">Board here</button>${cur && cur.id !== next.id ? `<button class="btn" data-resume>Resume ${esc(cur.title)}</button>` : ''}${Object.keys(P.done).length ? '' : '<button class="btn" data-primer>New to Git? How it works</button>'}</div>`;
  } else {
    $('#nextcard').innerHTML = `<small>Every station cleared</small><b>The network is yours</b><span style="font-size:15px">Keep your edge sharp: shunt puzzles in the Freight yard, or beat your rapid-fire score.</span><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="go" data-go2="yard">Freight yard</button><button class="btn" data-go2="quiz">Rapid fire</button><button class="btn" data-finale>See the finale</button></div>`;
  }
  /* the map */
  let s = '', W, H;
  const maxN = Math.max(...ML.LINES.map(L => lvOf(L.id).length));
  if (Wd >= 200 + 96 * maxN + 30) { // the lines across only when every station fits; otherwise down the page
    const G = 200;
    const step = Math.max(96, Math.min(136, (Wd - G - 30) / maxN)), alt = step < 124, rowH = alt ? 200 : 140;
    W = Math.max(Wd, G + step * maxN + 20); H = ML.LINES.length * rowH + 16;
    ML.LINES.forEach((L, li) => {
      const lv = lvOf(L.id), y = 8 + li * rowH + rowH / 2, done = lv.filter(l => P.done[l.id]).length;
      const nm = wrap(L.name, 13);
      s += `<g><circle cx="24" cy="${y}" r="18" fill="${L.color}"/><text x="24" y="${y + 6}" text-anchor="middle" class="ln" style="fill:#fff">${L.code}</text>`;
      nm.forEach((t, k) => { s += `<text x="52" y="${y - 4 - (nm.length - 1) * 9 + k * 18}" class="ln">${esc(t)}</text>`; });
      s += `<text x="52" y="${y + 14 + (nm.length - 1) * 9}" class="sub">${done} of ${lv.length} cleared</text></g>`;
      const x0 = G + step / 2, x1 = x0 + (lv.length - 1) * step;
      s += `<path d="M${G - 16} ${y}H${x1 + 22}" stroke="${L.color}" stroke-width="10" stroke-linecap="round"/>`;
      lv.forEach((l, i) => { s += stationSvg(l, i, x0 + i * step, y, L, alt && i % 2 ? 'up' : 'down', Math.floor((alt ? step * 2 - 14 : step - 8) / 7.3), next, P); });
    });
  } else {
    W = Wd; let y = 26; const lx = 30, chars = Math.floor((W - 70 - 56) / 7.6);
    ML.LINES.forEach(L => {
      const lv = lvOf(L.id), done = lv.filter(l => P.done[l.id]).length;
      s += `<circle cx="${lx - 6}" cy="${y}" r="16" fill="${L.color}"/><text x="${lx - 6}" y="${y + 6}" text-anchor="middle" class="ln" style="fill:#fff">${L.code}</text><text x="${lx + 20}" y="${y + 6}" class="ln">${esc(L.name)}</text><text x="${W - 8}" y="${y + 5}" text-anchor="end" class="sub">${done}/${lv.length}</text>`;
      y += 40;
      s += `<path d="M${lx} ${y - 14}V${y + (lv.length - 1) * 50 + 14}" stroke="${L.color}" stroke-width="10" stroke-linecap="round"/>`;
      lv.forEach((l, i) => {
        const d = P.done[l.id], isNext = next && next.id === l.id, yy = y + i * 50, lk = UI.locked(l);
        s += `<g class="stn${lk ? ' locked' : ''}" data-id="${l.id}" tabindex="0" role="button" aria-label="${esc(`${L.name}, station ${i + 1}: ${l.title}${d ? ', cleared' : isNext ? ', next station' : lk ? ', locked' : ''}`)}"><rect x="0" y="${yy - 24}" width="${W}" height="48" fill="transparent"/>`;
        if (isNext) s += `<circle cx="${lx}" cy="${yy}" r="15" fill="none" stroke="#e4002b" stroke-width="3" class="pulse"/>`;
        s += l.boss ? `<rect x="${lx - 14}" y="${yy - 14}" width="28" height="28" rx="8" fill="${d ? L.color : 'var(--bg)'}" stroke="var(--ink)" stroke-width="4.5" class="o"/>` : `<circle cx="${lx}" cy="${yy}" r="11" fill="${d ? L.color : 'var(--bg)'}" stroke="${d ? 'var(--ink)' : L.color}" stroke-width="${d ? 3.5 : 5}" class="o"/>`;
        if (d) s += `<path d="M${lx - 5} ${yy}l3.6 3.6 6.4-7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
        if (isNext) s += `<circle cx="${lx}" cy="${yy}" r="5" fill="#e4002b"/>`;
        if (lk) s += LOCK(lx, yy);
        s += `<text x="${lx + 26}" y="${yy - 1}">${esc(wrap(l.title, chars, 1)[0])}</text><text x="${lx + 26}" y="${yy + 15}" class="tp">${esc(topic(l))}</text>`;
        if (d) s += `<text x="${W - 8}" y="${yy + 5}" text-anchor="end" style="font-size:13px"><tspan fill="#e4b100">${'★'.repeat(d.stars)}</tspan><tspan class="nostar">${'★'.repeat(3 - d.stars)}</tspan>${d.night ? '<tspan class="nst"> ★</tspan>' : ''}</text>`;
        else if (isNext) s += `<text x="${W - 8}" y="${yy + 5}" text-anchor="end" class="sub" style="fill:#e4002b">next</text>`;
        s += '</g>';
      });
      y += lv.length * 50 + 6;
    });
    H = y;
  }
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
  /* legend & badges */
  $('#legend').innerHTML = ML.LINES.map(L => { const lv = lvOf(L.id), d = lv.filter(l => P.done[l.id]), st = d.reduce((a, l) => a + P.done[l.id].stars, 0); return `<div class="lrow"><span class="bul" style="background:${L.color}">${L.code}</span><span>${esc(L.name)}</span><small>${st}/${lv.length * 3} ★</small><span class="bar"><i style="width:${Math.round(d.length / lv.length * 100)}%;background:${L.color}"></i></span></div>`; }).join('');
  UI.renderSaves();
  const all = UI.badges(), got = all.filter(b => b.got).length;
  $('#badges').innerHTML = `<h3 style="flex-basis:100%;font-size:20px;margin-bottom:4px">Badges <small class="bcount">${got} of ${all.length}</small></h3>` + all.map(b => `<span class="badge${b.got ? ' got' : ''}" title="${esc(b.how)}">${medal(b)}<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9" fill="${b.got ? b.color : 'none'}" stroke="${b.got ? 'var(--ink)' : 'var(--rule)'}" stroke-width="2.5"/>${b.got ? '<path d="M6.5 11.2l3 3 6-6.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg><span class="bt"><b>${esc(b.name)}</b><small>${b.got ? 'Earned' : esc(b.how)}</small></span></span>`).join('');
};
function boardLevel(id) { const l = ML.LEVELS.find(x => x.id === id); if (!l) return; if (S().kind === 'level' && S().level && S().level.id === id && S().w && !S().completed) UI.show('play'); else UI.start(l, 'level'); }
UI.boardLevel = boardLevel;
$('#net').addEventListener('click', e => { const g = e.target.closest('.stn'); if (g) boardLevel(g.dataset.id); });
$('#net').addEventListener('keydown', e => { const g = e.target.closest('.stn'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); boardLevel(g.dataset.id); } });
$('#nextcard').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.level) boardLevel(b.dataset.level);
  if (b.hasAttribute('data-resume')) UI.show('play');
  if (b.hasAttribute('data-primer') && UI.primer) UI.primer(0);
  if (b.dataset.go2) UI.show(b.dataset.go2);
});

/* ================= freight yard ================= */
const YARD = [[1, 'Shunting', 'One change to spot and make. A warm-up.'], [2, 'Freight', 'Two changes. Sometimes on the same line.'], [3, 'Express', 'Three changes. The order you make them in matters.'], [4, 'Night freight', 'Four changes. Plan before you type.']];
UI.renderYard = function () {
  const P = S().profile, cur = S().kind === 'yard' && S().w && !S().completed ? S().level : null;
  $('#s-yard').innerHTML = `<div class="ywrap"><div class="qtop"><div><h2>Freight yard</h2><p class="lede">Endless shunting puzzles. Your yard starts in one layout and the target drawing shows how the lines must end up. Get there with <code>merge</code>, <code>rebase</code>, <code>cherry-pick</code>, <code>reset</code> and <code>branch</code>, in as few moves as you can.</p></div><div class="qstats"><span><b>${P.yard.solved}</b>puzzles solved</span></div></div>
    ${cur ? `<p><button class="btn red" data-resume>Resume ${esc(cur.title)}</button></p>` : ''}
    <div class="ycards">${YARD.map(([n, t, d]) => `<button class="ycard" data-ops="${n}"><b>${t}</b><small>${n} change${n > 1 ? 's' : ''} · ${[0, 45, 75, 105, 135][n]} xp and up</small><span>${d}</span></button>`).join('')}</div>
    <h3 style="margin:28px 0 8px;font-size:22px">Shunting moves</h3>
    <table class="reftab"><tbody>
      <tr><td><code>git merge &lt;line&gt;</code></td><td>Joins another line into the one you are on. A fast-forward just slides your branch along; otherwise a junction (merge commit) appears.</td></tr>
      <tr><td><code>git merge --no-ff &lt;line&gt;</code></td><td>Always builds a junction, even when a fast-forward was possible.</td></tr>
      <tr><td><code>git rebase &lt;line&gt;</code></td><td>Lifts the stations of your line and rebuilds them on top of another line. Old stations become ghosts.</td></tr>
      <tr><td><code>git cherry-pick &lt;station&gt;</code></td><td>Copies one station onto your line. Name it by line and distance: <code>east~1</code>.</td></tr>
      <tr><td><code>git reset --hard HEAD~1</code></td><td>Pulls your line back one station.</td></tr>
      <tr><td><code>git branch &lt;name&gt; &lt;where&gt;</code></td><td>Opens a new line starting at any station. <code>git switch</code> moves you between lines.</td></tr>
    </tbody></table></div>`;
};
UI.newPuzzle = function (ops) {
  ops = ops || (S().level && S().level.ops) || S().profile.yard.ops || 2; S().profile.yard.ops = ops;
  const seed = 1 + Math.floor(Math.random() * 99998);
  UI.start(ML.puzzle(seed, ops), 'yard');
};
$('#s-yard').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ops) UI.newPuzzle(+b.dataset.ops); if (b.hasAttribute('data-resume')) UI.show('play'); });

/* ================= rapid fire ================= */
const Q = UI.Q = { phase: 'menu', line: 'mine', tier: 0, mode: 'sprint', pool: [], cur: null, score: 0, streak: 0, best: 0, right: 0, answered: 0, wrong: [], left: 60000, lock: false, picked: null, typed: '', ok: null, xp: 0, newBest: false };
const TIERS = [[0, 'Mixed'], [1, 'Basics'], [2, 'Working knowledge'], [3, 'Expert']];
const mult = () => Q.streak >= 10 ? 4 : Q.streak >= 6 ? 3 : Q.streak >= 3 ? 2 : 1;
const norm = s => String(s).trim().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/'/g, '"').replace(/\s+/g, ' ').replace(/[.;]$/, '').toLowerCase();
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* question text may mark commands with <code>: that tag alone is let through, everything else stays escaped */
const qtext = t => esc(t).replace(/&lt;(\/?)code&gt;/g, '<$1code>');
/* "Lines you've ridden": the lines with a station cleared, or the first line before any; the default, so the questions are
   about what the player has met */
const ridden = () => { const P = S().profile, ids = ML.LINES.filter(L => lvOf(L.id).some(l => P.done[l.id])).map(L => L.id); return ids.length ? ids : [ML.LINES[0].id]; };
function quizPool() {
  const mine = Q.line === 'mine' ? ridden() : null, inTopic = q => Q.line === 'all' || (mine ? mine.includes(q.line) : q.line === Q.line);
  let p = BL().quiz.filter(q => inTopic(q) && (!Q.tier || q.tier === Q.tier));
  if (p.length < 5) p = BL().quiz.filter(inTopic);
  return p;
}
function quizStart() {
  Object.assign(Q, { phase: 'run', pool: shuffle(quizPool()), score: 0, streak: 0, best: 0, right: 0, answered: 0, wrong: [], left: 60000, lock: false, xp: 0, newBest: false });
  if (Q.mode === 'practice') Q.pool = Q.pool.slice(0, 12);
  quizNext();
}
function quizNext() {
  if (!Q.pool.length) return quizOver();
  const q = Q.pool.shift();
  Q.cur = q.type === 'choice' ? Object.assign({}, q, { order: shuffle(q.choices.map((c, i) => i)) }) : q;
  Q.lock = false; Q.picked = null; Q.typed = ''; Q.ok = null;
  UI.renderQuiz();
}
function quizAnswer(ok, picked, typed) {
  if (Q.lock) return;
  Q.lock = true; Q.ok = ok; Q.picked = picked; Q.typed = typed || ''; Q.answered++;
  const q = Q.cur;
  if (ok) { Q.score += (q.type === 'type' ? 150 : 100) * mult() + (Q.mode === 'sprint' ? 0 : 0); Q.streak++; Q.right++; Q.best = Math.max(Q.best, Q.streak); }
  else { Q.streak = 0; Q.wrong.push({ q, typed: Q.typed, picked }); }
  UI.renderQuiz();
  if (ok && Q.mode === 'sprint') setTimeout(() => { if (Q.phase === 'run' && Q.cur === q) quizNext(); }, 750);
}
function quizOver() {
  const P = S().profile, before = UI.badges();
  Q.phase = 'over';
  Q.xp = Q.mode === 'sprint' ? Math.min(250, Math.round(Q.score / 40)) : Q.right * 5;
  Q.newBest = Q.mode === 'sprint' && Q.score > (P.quiz.best || 0);
  P.quiz.rounds++; P.quiz.right += Q.right; P.quiz.answered += Q.answered; P.quiz.streakBest = Math.max(P.quiz.streakBest || 0, Q.best);
  if (Q.mode === 'sprint') P.quiz.best = Math.max(P.quiz.best || 0, Q.score);
  UI.addXP(Q.xp); UI.save(); UI.checkBadges(before);
  UI.renderQuiz();
}
UI.renderQuiz = function () {
  const P = S().profile, box = $('#s-quiz');
  if (Q.phase === 'menu') {
    const n = quizPool().length, acc = P.quiz.answered ? Math.round(P.quiz.right / P.quiz.answered * 100) + '%' : '–';
    box.innerHTML = `<div class="qwrap"><div class="qtop"><div><h2>Rapid fire</h2><p class="lede" style="max-width:52ch">Sixty seconds on the clock. Answer right three, six and ten times in a row to raise the multiplier to ×2, ×3 and ×4. Typed commands score more than picks.</p></div>
      <div class="qstats"><span><b>${P.quiz.best || 0}</b>best score</span><span><b>${P.quiz.streakBest || 0}</b>best streak</span><span><b>${acc}</b>accuracy</span></div></div>
      <div class="qsetup"><h3 class="eyebrow">Topic</h3><div class="opts" data-k="line"><button data-v="mine" class="${Q.line === 'mine' ? 'on' : ''}" title="${esc(ridden().map(id => LINE(id).name).join(', '))}">Lines you’ve ridden</button><button data-v="all" class="${Q.line === 'all' ? 'on' : ''}">Everything</button>${ML.LINES.map(L => `<button data-v="${L.id}" class="${Q.line === L.id ? 'on' : ''}"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${L.color};margin-right:6px"></span>${esc(L.name)}</button>`).join('')}</div>
      <h3 class="eyebrow">Level</h3><div class="opts" data-k="tier">${TIERS.map(([v, t]) => `<button data-v="${v}" class="${Q.tier === v ? 'on' : ''}">${t}</button>`).join('')}</div>
      <h3 class="eyebrow">Mode</h3><div class="opts" data-k="mode"><button data-v="sprint" class="${Q.mode === 'sprint' ? 'on' : ''}">60-second sprint</button><button data-v="practice" class="${Q.mode === 'practice' ? 'on' : ''}">Practice: 12 questions, no clock</button></div>
      <p class="qgo"><button class="go" data-q="start">Start the clock</button><span>${n} questions in this set. Keys 1 to 4 pick an answer, Enter moves on.</span></p></div></div>`;
    return;
  }
  if (Q.phase === 'over') {
    const acc = Q.answered ? Math.round(Q.right / Q.answered * 100) : 0;
    box.innerHTML = `<div class="qwrap"><div class="ticket qend">${Q.newBest ? '<div class="stamp">NEW BEST</div>' : ''}<h3>${Q.mode === 'sprint' ? 'Time!' : 'Practice done'}</h3>
      <div class="qstats" style="margin:10px 0"><span><b>${Q.score}</b>score</span><span><b>${Q.right}/${Q.answered}</b>right (${acc}%)</span><span><b>${Q.best}</b>best streak</span><span><b class="xp">+${Q.xp}</b>xp</span></div></div>
      <p style="display:flex;gap:10px;flex-wrap:wrap"><button class="go" data-q="start">Go again</button><button class="btn" data-q="menu">Change topic</button></p>
      ${Q.wrong.length ? `<h3 style="font-size:22px;margin-top:20px">Worth another look</h3><div class="review">${Q.wrong.map(w => `<div><b>${qtext(w.q.q)}</b><br>Answer: <code>${esc(w.q.type === 'choice' ? w.q.choices[w.q.answer] : w.q.accept[0])}</code>${w.typed ? ` · you typed <code>${esc(w.typed)}</code>` : ''}<br><span style="color:var(--muted)">${esc(w.q.explain)}</span></div>`).join('')}</div>` : Q.answered ? '<p>No mistakes. Try a harder level or another topic.</p>' : ''}</div>`;
    return;
  }
  const q = Q.cur, L = LINE(q.line), pct = Q.mode === 'sprint' ? Math.max(0, Q.left / 600) : (Q.answered / (Q.answered + Q.pool.length + (Q.lock ? 0 : 1))) * 100;
  let body;
  if (q.type === 'choice') {
    body = `<div class="choices">${q.order.map((ci, k) => { const cls = Q.lock ? (ci === q.answer ? 'right' : ci === Q.picked ? 'wrong' : '') : ''; return `<button data-ci="${ci}" class="${cls}"${Q.lock ? ' disabled' : ''}><span>${k + 1}</span><span>${esc(q.choices[ci])}</span></button>`; }).join('')}</div>`;
  } else {
    body = `<form class="qtype" id="qform" autocomplete="off"><input id="qin" spellcheck="false" autocapitalize="off" autocorrect="off" aria-label="Your command" placeholder="type the command" value="${esc(Q.typed)}"${Q.lock ? ' disabled' : ''}><button class="btn pri"${Q.lock ? ' disabled' : ''}>Check</button>${Q.lock ? '' : '<button type="button" class="btn" data-q="skip">Skip</button>'}</form>`;
  }
  const fb = Q.lock ? `<div class="explain" style="border-left:4px solid ${Q.ok ? 'var(--green)' : 'var(--red)'}"><b>${Q.ok ? 'Right.' : 'Not quite.'}</b> ${q.type === 'type' && !Q.ok ? `One answer: <code>${esc(q.accept[0])}</code>. ` : ''}${esc(q.explain)}${!Q.ok || Q.mode === 'practice' ? `<div style="margin-top:10px"><button class="btn pri" data-q="next">${Q.pool.length ? 'Next question' : 'See results'}</button></div>` : ''}</div>` : '';
  box.innerHTML = `<div class="qwrap"><div class="qtop"><div class="qstats"><span><b>${Q.score}</b>score</span><span><b>×${mult()}</b>${Q.streak} in a row</span><span><b>${Q.mode === 'sprint' ? Math.ceil(Q.left / 1000) + 's' : Q.answered + 1 + '/' + (Q.answered + Q.pool.length + (Q.lock ? 0 : 1))}</b>${Q.mode === 'sprint' ? 'left' : 'question'}</span></div><button class="btn" data-q="end">End round</button></div>
    <div class="qbar"><i id="qtime" style="width:${pct}%"></i></div>
    <div class="qcard"><div class="qmeta"><span style="color:${ML.graph.ink(L.color)};font-weight:700">● ${esc(L.name)}</span><span>${['', 'basics', 'working knowledge', 'expert'][q.tier] || ''}</span><span>${q.type === 'type' ? 'type the command · 150 points' : 'pick one · 100 points'}</span></div><p class="q">${qtext(q.q)}</p>${body}${fb}</div></div>`;
  if (q.type === 'type' && !Q.lock) setTimeout(() => { const i = $('#qin'); if (i) i.focus(); }, 20);
  if (Q.lock) setTimeout(() => { const n = box.querySelector('[data-q="next"]'); if (n) n.focus(); }, 20);
};
$('#s-quiz').addEventListener('click', e => {
  const o = e.target.closest('.opts button'); if (o) { const k = o.parentNode.dataset.k; Q[k] = k === 'tier' ? +o.dataset.v : o.dataset.v; UI.renderQuiz(); return; }
  const c = e.target.closest('[data-ci]'); if (c && !Q.lock) { quizAnswer(+c.dataset.ci === Q.cur.answer, +c.dataset.ci); return; }
  const b = e.target.closest('[data-q]'); if (!b) return;
  const a = b.dataset.q;
  if (a === 'start') quizStart();
  if (a === 'menu') { Q.phase = 'menu'; UI.renderQuiz(); }
  if (a === 'next') quizNext();
  if (a === 'skip') quizAnswer(false, null, '');
  if (a === 'end') { if (Q.answered) quizOver(); else { Q.phase = 'menu'; UI.renderQuiz(); } }
});
$('#s-quiz').addEventListener('submit', e => { e.preventDefault(); const v = $('#qin').value; if (!v.trim() || Q.lock) return; const ok = Q.cur.accept.some(a => norm(a) === norm(v)); quizAnswer(ok, null, v.trim()); });
document.addEventListener('keydown', e => {
  if (S().screen !== 'quiz' || Q.phase !== 'run' || !$('#modal').hidden) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (!Q.lock && Q.cur.type === 'choice' && /^[1-4]$/.test(e.key)) { const ci = Q.cur.order[+e.key - 1]; if (ci != null) { e.preventDefault(); quizAnswer(ci === Q.cur.answer, ci); } }
  else if (Q.lock && e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); quizNext(); }
});
let qlast = performance.now();
setInterval(() => {
  const t = performance.now(), dt = t - qlast; qlast = t;
  if (Q.phase !== 'run' || Q.mode !== 'sprint' || Q.lock || S().screen !== 'quiz' || document.hidden || !$('#modal').hidden) return;
  Q.left -= dt;
  const bar = $('#qtime'); if (bar) bar.style.width = Math.max(0, Q.left / 600) + '%';
  const sec = document.querySelector('#s-quiz .qstats span:nth-child(3) b'); if (sec) sec.textContent = Math.max(0, Math.ceil(Q.left / 1000)) + 's';
  if (Q.left <= 0) quizOver();
}, 100);

/* ================= field guide ================= */
const GS = UI.GS = { tab: 'concepts', card: null, sec: null, q: '' }; /* sec: a line's section page instead of a card */
/* chapter text (js/lessons.js) may hold <p>, <b> and <code>; everything else is shown as text */
const unent = s => String(s == null ? '' : s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const lessonHtml = s => esc(unent(s)).replace(/&lt;(\/?)(p|b|code)&gt;/g, '<$1$2>');
const practised = id => ML.LEVELS.some(l => (l.learn || []).includes(id) && S().profile.done[l.id]);
const matches = (c, q) => !q || [c.title, c.summary, strip(c.body), (c.commands || []).join(' ')].join(' ').toLowerCase().includes(q);
UI.renderGuide = function () {
  const box = $('#s-guide');
  if (!GS.card) GS.card = BL().cards[0].id;
  box.innerHTML = `<div class="gwrap"><div class="gtop"><div><h2>Field guide</h2><p class="lede" style="margin-top:4px">${BL().cards.length} concepts and ${BL().commands.length} commands, each with the mistake people make most.</p></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><div class="opts" style="margin:0" role="tablist"><button data-gt="concepts" class="${GS.tab === 'concepts' ? 'on' : ''}">Concepts</button><button data-gt="ref" class="${GS.tab === 'ref' ? 'on' : ''}">Command reference</button></div>
    <input type="search" id="gq" placeholder="Search: rebase, upstream, stash…" value="${esc(GS.q)}" aria-label="Search the field guide"></div></div>
    <div id="gbody"></div></div>`;
  guideBody();
};
function guideBody() {
  const q = GS.q.trim().toLowerCase(), el = $('#gbody'); if (!el) return;
  if (GS.tab === 'ref') {
    const groups = [...new Set(BL().commands.map(c => c.group))];
    const hit = c => !q || [c.cmd, c.desc, c.example, (c.flags || []).map(f => f.join(' ')).join(' ')].join(' ').toLowerCase().includes(q);
    el.innerHTML = `<div class="scroll"><table class="reftab"><thead><tr><th>Command</th><th>What it does</th><th>Flags worth knowing</th></tr></thead><tbody>${groups.map(g => { const list = BL().commands.filter(c => c.group === g && hit(c)); return list.length ? `<tr><th colspan="3" style="padding-top:18px;font:700 18px 'Barlow Semi Condensed',sans-serif;color:var(--ink)">${esc(g)}</th></tr>` + list.map(c => `<tr><td><code>${esc(c.cmd)}</code></td><td>${esc(c.desc)}<div class="fl" style="margin-top:4px"><code>${esc(c.example)}</code></div></td><td class="fl">${(c.flags || []).map(f => `<div><code>${esc(f[0])}</code> ${esc(f[1])}</div>`).join('')}</td></tr>`).join('') : ''; }).join('') || '<tr><td colspan="3">Nothing matches that search.</td></tr>'}</tbody></table></div>`;
    return;
  }
  const cards = BL().cards.filter(c => matches(c, q));
  if (cards.length && !cards.find(c => c.id === GS.card)) GS.card = cards[0].id;
  const lines = Object.keys(BL().lines);
  /* a line's heading opens its section: a short explanation of the line and its one-minute ride */
  if (GS.sec && !cards.some(c => c.line === GS.sec)) GS.sec = null;
  el.innerHTML = `<div class="gcols"><nav class="glist" aria-label="Concepts">${lines.map(id => { const list = cards.filter(c => c.line === id); return list.length ? `<button class="gsec${GS.sec === id ? ' on' : ''}" data-sec="${id}" style="--lc:${LINE(id).color}"${GS.sec === id ? ' aria-current="true"' : ''}><i></i><span>${esc(BL().lines[id])}</span>${UI.rideCard && ML.RIDES && ML.RIDES[id] ? `<small class="gsv">${PLAY_SM}Intro</small>` : '<small class="gsv">Intro</small>'}</button>` + list.map(c => `<button data-card="${c.id}" class="${!GS.sec && c.id === GS.card ? 'on' : ''}"${!GS.sec && c.id === GS.card ? ' aria-current="true"' : ''}><span>${esc(c.title)}</span>${practised(c.id) ? '<small title="Practised in a station">✓</small>' : ''}</button>`).join('') : ''; }).join('') || '<p>Nothing matches that search.</p>'}</nav>
    <article class="gcard" id="gcard"></article></div>`;
  if (GS.sec) $('#gcard').innerHTML = secHtml(GS.sec);
  else if (cards.length) cardInto($('#gcard'), BL().cards.find(c => c.id === GS.card), true);
  else $('#gcard').innerHTML = '<p>Try another word, or clear the search.</p>';
}
const PLAY_SM = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
/* a line's section: what the line is for (its chapter, js/lessons.js), its one-minute ride, its concepts and the way aboard */
function secHtml(id) {
  const L = LINE(id), ch = ML.CHAPTERS && ML.CHAPTERS[id], n = ML.LINES.indexOf(L) + 1, list = BL().cards.filter(c => c.line === id);
  const next = ML.LEVELS.find(l => l.line === id && !S().profile.done[l.id] && !(UI.locked && UI.locked(l)));
  return `<div class="ghead"><div><div class="qmeta" style="display:flex;gap:8px;color:var(--muted);font-size:14px"><span style="color:${ML.graph.ink(L.color)};font-weight:700">● Line ${n} of ${ML.LINES.length}</span></div>
    <h3>${esc(BL().lines[id] || L.name)}</h3>${ch ? `<p class="sum">${esc(unent(ch.analogy))}</p>` : ''}</div></div>
    ${ch ? `<div class="body">${lessonHtml(ch.idea)}</div>` : ''}
    ${UI.rideCard ? UI.rideCard(id) : ''}
    ${ch ? `<h4 class="gsh">By the end of this line</h4><ul class="youwill" style="--lc:${L.color}">${ch.youWill.map(t => `<li>${lessonHtml(t)}</li>`).join('')}</ul>` : ''}
    <h4 class="gsh">${list.length} concepts in this section</h4><div class="gseclist">${list.map(c => `<button class="btn" data-card="${c.id}">${esc(c.title)}${practised(c.id) ? ' <small title="Practised in a station">✓</small>' : ''}</button>`).join('')}</div>
    ${next ? `<div class="gsecgo"><button class="btn red" data-level="${next.id}">Board <span>${levelCode(next)}</span> ${esc(next.title)}</button></div>` : ''}`;
}
function cardHtml(c, full) {
  const L = LINE(c.line), lv = ML.LEVELS.filter(l => (l.learn || []).includes(c.id));
  const all = BL().cards, i = all.indexOf(c);
  /* the card's 3D picture beside its title, when it has one (coach.js ML.CARD_ART); one that fails to load goes away */
  const art = ML.CARD_ART && ML.CARD_ART[c.id], src = art && ML.ART && ML.ART[art[0]];
  return `<div class="ghead${src ? ' has-pic' : ''}"><div><div class="qmeta" style="display:flex;gap:8px;color:var(--muted);font-size:14px"><span style="color:${ML.graph.ink(L.color)};font-weight:700">● ${esc(BL().lines[c.line] || L.name)}</span></div>
    <h3>${esc(c.title)}</h3><p class="sum">${esc(c.summary)}</p></div>${src ? `<div class="pimg gpic"><img src="${src}" alt="${esc(art[1])}" decoding="async" onerror="this.parentNode.classList.add('none');this.closest('.ghead').classList.remove('has-pic')"></div>` : ''}</div><div class="body">${c.body}</div>
    ${c.commands && c.commands.length ? `<div class="cmds">${c.commands.map(x => `<code>${esc(x)}</code>`).join('')}</div>` : ''}
    ${c.pitfall ? `<div class="pit"><b>Common mistake.</b> ${c.pitfall}</div>` : ''}
    ${c.demo ? `<div class="demo"><div><h5>Before</h5><div class="mini"><svg data-demo="before"></svg></div><div class="cm">${c.demo.before.map(esc).join('<br>')}</div></div><span class="ar" aria-hidden="true">→</span><div><h5>After</h5><div class="mini"><svg data-demo="after"></svg></div><div class="cm">${c.demo.after.map(esc).join('<br>')}</div></div></div>${UI.watchButton ? `<div class="wcall">${UI.watchButton(c.id)}<span>See it happen: the commands run one at a time, the map changes, and Mayor Hedley says what changed.</span></div>` : ''}` : ''}
    ${lv.length ? `<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b>Practise it:</b>${lv.map(l => `<button class="btn" data-level="${l.id}"><span style="color:${ML.graph.ink(LINE(l.line).color)};font-weight:700">${levelCode(l)}</span> ${esc(l.title)}${S().profile.done[l.id] ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
    ${full ? `<div style="margin-top:18px;display:flex;justify-content:space-between;gap:8px">${i > 0 ? `<button class="btn" data-card="${all[i - 1].id}">← ${esc(all[i - 1].title)}</button>` : '<span></span>'}${i < all.length - 1 ? `<button class="btn" data-card="${all[i + 1].id}">${esc(all[i + 1].title)} →</button>` : ''}</div>` : ''}`;
}
function cardInto(el, c, full) { el.innerHTML = cardHtml(c, full); if (c.demo) demo(c, el); }
function demo(c, el) {
  const w = new ML.World({ instant: true, salt: 'demo-' + c.id });
  w.gconfig['user.name'] = 'You'; w.gconfig['user.email'] = 'you@example.com';
  w.mkdir('~/demo'); w.shell.cwd = '~/demo';
  const draw = which => { const svg = el.querySelector(`[data-demo="${which}"]`); const r = w.shell.repo; ML.graph.draw(svg, r && r.initialized ? r : null, { mini: true, noAnim: true, minH: 90 }); if (!svg.querySelector('.st')) svg.innerHTML += `<text x="50%" y="50%" text-anchor="middle" style="font:13px Barlow,sans-serif;fill:var(--muted)">no commits yet</text>`; };
  const run = list => { for (const x of list) { try { w.shell.run(x); } catch (e) { /* demo step skipped */ } } };
  try { run(c.demo.before); draw('before'); run(c.demo.after); draw('after'); } catch (e) { console.warn('demo failed', c.id, e); }
}
UI.cardModal = function (id) {
  const c = BL().cards.find(x => x.id === id); if (!c) return;
  UI.modal(`<div class="gcard" style="border:0;padding:0" id="mcard"></div><div class="row"><button class="btn" data-act="guide" data-id="${c.id}">Open in the field guide</button><button class="btn pri" data-act="close">Back to the terminal</button></div>`);
  cardInto($('#mcard'), c, false);
};
UI.openGuide = function (key) {
  key = String(key).trim();
  const cmd = BL().commands.find(c => c.cmd === key) || BL().commands.find(c => key.startsWith(c.cmd + ' '));
  const rel = BL().cards.filter(c => (c.commands || []).some(x => x === key || x.startsWith(key + ' '))).slice(0, 4);
  if (!cmd && !rel.length) { UI.helpModal(); return; }
  UI.modal(`${cmd ? `<h3 class="mono" style="font-size:24px">${esc(cmd.cmd)}</h3><p style="font-size:17px">${esc(cmd.desc)}</p><p><code>${esc(cmd.example)}</code></p>${(cmd.flags || []).length ? `<table class="reftab"><tbody>${cmd.flags.map(f => `<tr><td><code>${esc(f[0])}</code></td><td>${esc(f[1])}</td></tr>`).join('')}</tbody></table>` : ''}` : `<h3>${esc(key)}</h3>`}
    ${rel.length ? `<h4 style="margin-top:14px">Related concepts</h4><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">${rel.map(c => `<button class="btn" data-act="card" data-id="${c.id}">${esc(c.title)}</button>`).join('')}</div>` : ''}
    <div class="row"><button class="btn pri" data-act="close">Back to the terminal</button></div>`);
};
$('#s-guide').addEventListener('click', e => {
  const t = e.target.closest('[data-gt]'); if (t) { GS.tab = t.dataset.gt; UI.renderGuide(); return; }
  const sc = e.target.closest('[data-sec]'); if (sc) { GS.sec = sc.dataset.sec; guideBody(); const g = $('#gcard'); if (g && matchMedia('(max-width: 860px)').matches) g.scrollIntoView({ behavior: 'smooth', block: 'start' }); else $('#s-guide').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const c = e.target.closest('[data-card]'); if (c) { GS.sec = null; GS.card = c.dataset.card; guideBody(); const g = $('#gcard'); if (g && matchMedia('(max-width: 860px)').matches) g.scrollIntoView({ behavior: 'smooth', block: 'start' }); else $('#s-guide').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const l = e.target.closest('[data-level]'); if (l) boardLevel(l.dataset.level);
});
$('#s-guide').addEventListener('input', e => { if (e.target.id === 'gq') { GS.q = e.target.value; guideBody(); } });

/* ================= Your progress: the save code =================
   Progress lives in this browser (localStorage). A save code carries it to another device or browser: the profile,
   minus what belongs to this device, as JSON, deflated where the browser can and written in URL-safe base64. Loading
   one merges it in, keeping the better result for every station, so a code never takes progress away. */
const SAVE_KEYS = ['done', 'xp', 'name', 'email', 'quiz', 'yard', 'sandbox', 'lessons', 'warm', 'seen', 'ticket', 'complete'];
const b64 = bytes => { let t = ''; for (let i = 0; i < bytes.length; i += 0x8000) t += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
UI.saveCode = async function () {
  const P = S().profile, o = { v: 1, at: Date.now() };
  for (const k of SAVE_KEYS) if (P[k] !== undefined) o[k] = P[k];
  let bytes = new TextEncoder().encode(JSON.stringify(o)), kind = 'J';
  if (typeof CompressionStream === 'function') { try { bytes = await pipe(bytes, new CompressionStream('deflate-raw')); kind = 'Z'; } catch (e) { /* keep it plain */ } }
  return `ML1${kind}.${b64(bytes)}`;
};
/* a code comes from outside: keep only fields of the right shape, for stations and lessons that exist */
const num = (v, max = 1e9) => Number.isFinite(+v) && +v >= 0 ? Math.min(Math.floor(+v), max) : 0;
const str = v => typeof v === 'string' ? v.slice(0, 120) : '';
const ids = () => new Set(ML.LEVELS.map(l => l.id));
/* what the player has already been shown: flags, plus sets (ch: chapter intros, by line; rides: videos watched, by line or welcome;
   story: the Town Hall's chapters read, by ML.STORY id) */
const isLine = k => ML.LINES.some(L => L.id === k), isStory = k => (ML.STORY || []).some(c => c.id === k);
const SETS = { ch: isLine, rides: k => isLine(k) || k === 'welcome', story: isStory }, NESTED = Object.keys(SETS);
function seenOf(src, flags) {
  const r = flags(src, k => /^[a-z]{1,20}$/.test(k) && !NESTED.includes(k));
  for (const k of NESTED) { const f = flags(src && src[k], SETS[k]); if (Object.keys(f).length) r[k] = f; }
  return r;
}
function cleanSave(o) {
  if (!o || typeof o !== 'object' || o.v !== 1) throw new Error('shape');
  const known = ids(), done = {}, flags = (src, ok) => { const r = {}; if (src && typeof src === 'object') for (const k of Object.keys(src)) if (ok(k) && src[k]) r[k] = 1; return r; };
  for (const [id, d] of Object.entries(o.done && typeof o.done === 'object' ? o.done : {})) {
    if (!known.has(id) || !d || typeof d !== 'object') continue;
    const stars = num(d.stars, 3); if (!stars) continue;
    done[id] = { stars, cmds: num(d.cmds, 999), t: num(d.t, 4e12) }; if (d.night) done[id].night = 1;
  }
  const warm = {}; if (o.warm && typeof o.warm === 'object') for (const [id, w] of Object.entries(o.warm)) if (known.has(id) && Array.isArray(w)) warm[id] = [w[0] ? 1 : 0, w[1] ? 1 : 0];
  const q = o.quiz || {}, y = o.yard || {};
  return { at: num(o.at, 4e12), done, xp: num(o.xp, 1e7), name: str(o.name), email: str(o.email),
    quiz: { rounds: num(q.rounds), best: num(q.best), right: num(q.right), answered: num(q.answered), streakBest: num(q.streakBest) },
    yard: { solved: num(y.solved), ops: Math.max(1, Math.min(4, num(y.ops, 4) || 2)) }, sandbox: num(o.sandbox),
    lessons: flags(o.lessons, k => known.has(k)), warm, seen: seenOf(o.seen, flags),
    ticket: str(o.ticket).slice(0, 60), complete: num(o.complete, 4e12) };
}
UI.readSaveCode = async function (text) {
  const m = String(text || '').replace(/\s+/g, '').match(/^ML1([JZ])\.([A-Za-z0-9_-]+)$/);
  if (!m) throw new Error('shape');
  let bytes = unb64(m[2]);
  if (m[1] === 'Z') { if (typeof DecompressionStream !== 'function') throw new Error('old'); bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); }
  return cleanSave(JSON.parse(new TextDecoder().decode(bytes)));
};
/* the better of the two, station by station. The xp is the larger of the two totals plus what the other side earned
   that it lacks: better stars, night stars and warm-up answers (the rest, like quiz and yard xp, keeps the larger). */
UI.mergeSave = function (A, B) {
  const stationXP = (l, e) => e ? UI.stationXP(l, e.stars) + (e.night ? UI.NIGHT_XP(l) : 0) : 0;
  const big = (B.xp || 0) > (A.xp || 0) ? B : A, out = Object.assign({}, A), done = {};
  let gain = 0;
  for (const l of ML.LEVELS) {
    const a = A.done && A.done[l.id], b = B.done && B.done[l.id]; if (!a && !b) continue;
    const both = [a, b].filter(Boolean), m = { stars: Math.max(...both.map(e => e.stars || 0)), cmds: Math.min(...both.map(e => e.cmds == null ? 999 : e.cmds)), t: Math.max(...both.map(e => e.t || 0)) };
    if (both.some(e => e.night)) m.night = 1;
    done[l.id] = Object.assign({}, a, m);
    gain += Math.max(0, stationXP(l, m) - stationXP(l, big.done && big.done[l.id]));
  }
  const warm = Object.assign({}, B.warm, A.warm);
  for (const id of Object.keys(Object.assign({}, A.warm, B.warm))) {
    const a = (A.warm || {})[id] || [0, 0], b = (B.warm || {})[id] || [0, 0], w = [a[0] || b[0] ? 1 : 0, a[1] || b[1] ? 1 : 0], g = (big.warm || {})[id] || [0, 0];
    warm[id] = w; gain += UI.WARM_XP * ((w[0] && !g[0] ? 1 : 0) + (w[1] && !g[1] ? 1 : 0));
  }
  const max2 = (x, y, keys) => { const r = Object.assign({}, x); for (const k of keys) r[k] = Math.max(+(x || {})[k] || 0, +(y || {})[k] || 0); return r; };
  out.done = done; out.warm = warm; out.xp = (big.xp || 0) + gain;
  out.quiz = max2(A.quiz, B.quiz, ['rounds', 'best', 'right', 'answered', 'streakBest']);
  out.yard = Object.assign({}, A.yard, { solved: Math.max((A.yard || {}).solved || 0, (B.yard || {}).solved || 0) });
  out.sandbox = Math.max(A.sandbox || 0, B.sandbox || 0);
  out.lessons = Object.assign({}, B.lessons, A.lessons); out.seen = Object.assign({}, B.seen, A.seen);
  for (const k of NESTED) { const m = Object.assign({}, (B.seen || {})[k], (A.seen || {})[k]); if (Object.keys(m).length) out.seen[k] = m; else delete out.seen[k]; }
  out.name = A.name || B.name || ''; out.email = A.email || B.email || ''; out.ticket = A.ticket || B.ticket || '';
  const ends = [A.complete, B.complete].filter(Boolean); out.complete = ends.length ? Math.min(...ends) : 0; /* the first time it was finished */
  return out;
};
const cleared = P => Object.keys(P.done || {}).length;
const plural = (n, one, many) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
UI.renderSaves = function () {
  const box = $('#saves'); if (!box) return;
  const P = S().profile, n = cleared(P), any = n || P.xp || Object.keys(P.lessons || {}).length;
  box.innerHTML = `<div class="svtext"><h3>Your progress</h3><p>Mainline saves as you play, in this browser on this device${n ? `: ${plural(n, 'station', 'stations')} cleared and ${plural(P.xp, 'xp', 'xp')} so far` : ''}. There is no account and nothing is sent anywhere. To play on another device or browser, or to keep a backup, copy your save code and load it there.</p></div>
    <div class="svbtns"><button class="btn" data-save="copy">Copy save code</button><button class="btn" data-save="load">Load a save code</button><button class="btn" data-guide>How Mainline works</button>${any ? '<button class="btn" data-save="over">Start over</button>' : ''}</div>`;
};
function askOver() {
  const P = S().profile, n = cleared(P);
  UI.modal(`<div class="svmodal"><h3>Start over?</h3><p>This clears everything Mainline saved in this browser: ${n || P.xp ? `your ${plural(n, 'cleared station', 'cleared stations')} and ${plural(P.xp, 'xp', 'xp')}, ` : ''}your stars, badges, lessons and records, and the station you are on. Mainline then opens as on your first visit.</p>
    <p class="note">This can’t be undone. To keep a copy, copy your save code first: loading it later brings everything back. Other browsers and devices keep their own progress.</p>
    <div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn" data-save="copy">Copy save code first</button><button class="btn red" data-save="wipe">Start over</button></div></div>`);
}
async function showCode() {
  let code = '';
  try { code = await UI.saveCode(); } catch (e) { UI.modal('<h3>No save code this time</h3><p>This browser could not write a save code. Try again, or in another browser.</p><div class="row"><button class="btn" data-act="close">Close</button></div>'); return; }
  UI.modal(`<div class="svmodal"><h3>Your save code</h3><p>Copy it, then on the other device or browser open Mainline and choose <b>Load a save code</b>, under Your progress on the home page.</p>
    <textarea id="svcode" readonly spellcheck="false" aria-label="Your save code">${esc(code)}</textarea>
    <p class="note">It holds your stations, stars, xp and badges, and the name and email you gave Git in the game. It does not hold the station you are on right now.</p><p class="svmsg" id="svmsg" role="status"></p>
    <div class="row"><button class="btn" data-act="close">Done</button><button class="btn red" data-save="clip">Copy</button></div></div>`);
  const ta = $('#svcode'); ta.focus({ preventScroll: true }); ta.select();
}
function askCode() {
  UI.modal(`<div class="svmodal"><h3>Load a save code</h3><p>Paste the code you copied on another device or browser. Nothing is lost: for every station, this browser keeps the better result of the two.</p>
    <textarea id="svin" spellcheck="false" autocomplete="off" aria-label="Save code" placeholder="ML1Z.…"></textarea><p class="svmsg" id="svmsg" role="alert"></p>
    <div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn red" data-save="read">Load</button></div></div>`);
}
async function loadCode() {
  const msg = $('#svmsg'), text = $('#svin').value;
  if (!text.trim()) { msg.textContent = 'Paste your save code into the box first.'; return; }
  let got;
  try { got = await UI.readSaveCode(text); }
  catch (e) { msg.textContent = e.message === 'old' ? 'This browser is too old to read save codes. Update it, or load the code in another browser.' : 'That is not a whole Mainline save code. Copy all of it, from ML1 to the end, and paste it again.'; return; }
  const before = cleared(S().profile), xpBefore = S().profile.xp;
  S().profile = Object.assign(S().profile, UI.mergeSave(S().profile, got));
  UI.save(); UI.renderMe(true); if (S().screen === 'map') UI.renderMap();
  const P = S().profile, more = cleared(P) - before, when = got.at ? new Date(got.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  UI.modal(`<div class="svmodal"><h3>Save code loaded</h3>${UI.hedSay(`<p>${more || P.xp > xpBefore ? `Welcome back! ${more ? `That adds ${plural(more, 'station', 'stations')}. ` : ''}You now have ${plural(cleared(P), 'station', 'stations')} cleared and ${plural(P.xp, 'xp', 'xp')}.` : 'This browser already had everything in that code, so nothing changed.'}</p>`, 'cheer')}
    ${when ? `<p class="note">The code was made on ${esc(when)}.</p>` : ''}<div class="row"><button class="btn red" data-act="close">Back to the map</button></div></div>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const a = b.dataset.save;
  if (a === 'copy') showCode();
  else if (a === 'load') askCode();
  else if (a === 'read') loadCode();
  else if (a === 'over') askOver();
  else if (a === 'wipe') UI.startOver();
  else if (a === 'clip') {
    const ta = $('#svcode'), msg = $('#svmsg'), manual = () => { ta.focus(); ta.select(); msg.textContent = 'Press Ctrl+C (⌘C on a Mac) to copy the selected code.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(() => { msg.textContent = 'Copied. Now load it on the other device or browser.'; b.textContent = 'Copied'; }, manual);
    else manual();
  }
});
}
