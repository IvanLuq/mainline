/* Mainline: Freight yard, endless generated puzzles. Reach the target layout. */
(function (G) {
'use strict';
const ML = G.ML;
const STATIONS = ['Alder', 'Birch', 'Cedar', 'Dune', 'Elm', 'Fern', 'Gorse', 'Hazel', 'Iris', 'Juniper', 'Kelp', 'Larch', 'Maple', 'Nettle', 'Oak', 'Pine', 'Quill', 'Rowan', 'Sage', 'Thyme', 'Umber', 'Vale', 'Willow', 'Yew', 'Zinnia'];
const LINES = ['north', 'east', 'loop', 'harbor', 'summit', 'quarry'];
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

function sigOf(repo) {
  const memo = {};
  const sig = id => { if (memo[id]) return memo[id]; const c = repo.obj(id); const s = c.parents.length > 1 ? `M(${c.parents.map(sig).join(',')})` : `${ML.first(c.msg)}(${c.parents[0] ? sig(c.parents[0]) : ''})`; return (memo[id] = s); };
  const out = {}; for (const b of Object.keys(repo.branches)) out[b] = sig(repo.branches[b]);
  return out;
}
function build(w, seed) {
  const r = rng(seed), names = STATIONS.slice().sort(() => r() - 0.5);
  w.gconfig['user.name'] = 'You'; w.gconfig['user.email'] = 'you@example.com';
  const repo = w.repo('~/yard'); let n = 0;
  const commit = () => { const m = names[n++]; repo.qc(m, { [m.toLowerCase() + '.txt']: m + '\n' }); return m; };
  const mainLen = 2 + Math.floor(r() * 2);
  for (let i = 0; i < mainLen; i++) commit();
  const lines = LINES.slice().sort(() => r() - 0.5).slice(0, 1 + Math.floor(r() * 2) + (r() < 0.3 ? 1 : 0));
  for (const b of lines) {
    const back = Math.floor(r() * (mainLen - 1));
    const start = repo.resolve('main~' + back);
    repo.mkBranch(b, start); repo.toBranch(b);
    const k = 1 + Math.floor(r() * 2); for (let i = 0; i < k; i++) commit();
    repo.toBranch('main');
    if (r() < 0.4) commit();
  }
  w.out = new ML.Out();
  return { repo, lines, rand: r, next: () => names[n++] };
}
/* generate a puzzle: returns a level-shaped object */
function gen(seed, ops) {
  const tw = new ML.World({ instant: true, salt: 'p' + seed }), T = build(tw, seed), r = T.rand, repo = T.repo;
  const sol = [], words = [];
  const branches = () => Object.keys(repo.branches);
  const run = cmd => { const o = tw.shell.run(cmd); if (!o.ok) throw new Error(cmd); sol.push(cmd); };
  tw.shell.cwd = '~/yard';
  const startSig = JSON.stringify(sigOf(repo));
  let guard = 0;
  while (words.length < ops && guard++ < 40) {
    const kind = pick(r, ['merge', 'rebase', 'rebase', 'cherry', 'reset', 'branch']);
    const bs = branches(), x = pick(r, bs), y = pick(r, bs);
    const X = repo.branches[x], Y = repo.branches[y];
    try {
      if (kind === 'merge' && x !== y && !repo.isAnc(X, Y)) {
        if (repo.HEAD.b !== y) run(`git switch ${y}`); run(`git merge ${repo.isAnc(Y, X) && r() < 0.5 ? '--no-ff ' : ''}${x}`.replace('  ', ' '));
        words.push(`${x} is merged into ${y}${sol[sol.length - 1].includes('--no-ff') ? ' with a junction (no fast-forward)' : ''}`);
      } else if (kind === 'rebase' && x !== y && !repo.isAnc(Y, X) && !repo.isAnc(X, Y) && repo.toReplay(Y, X).length) {
        if (repo.HEAD.b !== x) run(`git switch ${x}`); run(`git rebase ${y}`); words.push(`${x} is replayed on top of ${y}`);
      } else if (kind === 'cherry' && x !== y) {
        const cand = repo.between(Y, X).filter(i => repo.obj(i).parents.length < 2); if (!cand.length) continue;
        const c = pick(r, cand), m = ML.first(repo.obj(c).msg);
        if (repo.HEAD.b !== y) run(`git switch ${y}`); run(`git cherry-pick ${x}${repo.between(c, X).length ? '~' + repo.between(c, X).length : ''}`);
        words.push(`a copy of ${m} sits on top of ${y}`);
      } else if (kind === 'reset' && y !== 'main' && repo.obj(Y).parents.length === 1 && !Object.values(repo.branches).some(v => v !== Y && repo.isAnc(Y, v))) {
        if (repo.HEAD.b !== y) run(`git switch ${y}`); run(`git reset --hard HEAD~1`); words.push(`${y} has lost its last station`);
      } else if (kind === 'branch') {
        const nb = LINES.find(l => !repo.branches[l]); if (!nb) continue;
        const back = Math.floor(r() * 2), target = back ? `${x}~${back}` : x; if (!repo.tryResolve(target)) continue;
        run(`git branch ${nb} ${target}`); words.push(`a new line ${nb} starts at ${back ? back + ' station' + (back > 1 ? 's' : '') + ' before the end of ' + x : 'the end of ' + x}`);
      }
    } catch (e) { /* skip invalid op */ }
  }
  const target = sigOf(repo);
  if (!words.length || JSON.stringify(target) === startSig) return null;
  return {
    id: 'yard-' + seed, line: 'yard', title: `Freight yard #${seed % 10000}`, cwd: '~/yard', seed, ops,
    brief: `<p>Rearrange the yard until your lines match the <b>target layout</b> drawn under your goals. Same stations, same shape: hashes may differ.</p><p>What changed: ${words.join('; ')}.</p>`,
    setup(w) { w.salt = 'q' + seed; build(w, seed); },
    goals: [['Your branches match the target layout', g => { const s = sigOf(g.r); const k1 = Object.keys(s).sort(), k2 = Object.keys(target).sort(); return k1.join() === k2.join() && k1.every(k => s[k] === target[k]); }]],
    hints: words.map(x => 'In the target, ' + x + '.'), solution: sol, par: sol.length, learn: ['rebase', 'three-way-merge', 'cherry-pick', 'reset'],
    targetRepo: repo, words
  };
};
ML.puzzle = function (seed, ops = 2) { for (let k = 0; k < 50; k++) { const p = gen(seed + k * 101, ops); if (p) return p; } return gen(seed, 1); };
ML.sigOf = sigOf;
})(typeof window !== 'undefined' ? window : globalThis);
