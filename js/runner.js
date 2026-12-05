/* Mainline: boot a level, check goals, apply steps (shared by the game and the tests). */
(function (G) {
'use strict';
const ML = G.ML;
ML.boot = function (level, opt = {}) {
  const w = new ML.World({ instant: !!opt.instant, virt: !!opt.virt, salt: opt.salt || '' });
  w.vars.player = opt.player || null;
  w.hooks = level.hooks || {};
  w.test = level.test || null;
  level.setup(w);
  w.out = new ML.Out(); w.events = []; w.cmdlog = []; w.shell.hist = [];
  if (level.start) w.shell.cwd = level.start; else if (w.shell.cwd === '~' && w.fs[level.cwd]) w.shell.cwd = level.cwd;
  return w;
};
ML.check = function (w, level) {
  const g = ML.goalCtx(w, level);
  if (level.watch) try { level.watch(w, g); } catch (e) { /* ignore */ }
  return level.goals.map(([, f]) => { try { return !!f(g); } catch (e) { return false; } });
};
/* run one step: a command line, a file write, a rebase todo plan or a wait */
ML.step = function (w, st, ctx) {
  if (typeof st === 'function') st = st(ML.goalCtx(w, ctx.level));
  if (typeof st === 'string') { const o = w.shell.run(st); if (o.ui && o.ui.rebase) ctx.rebase = o.ui.rebase; return o; }
  if (st.write) { w.shell.write(st.write, st.text); const o = new ML.Out(); return o; }
  if (st.wait) { w.pump(Infinity); w.pump(Infinity); return new ML.Out(); }
  if (st.plan) {
    const info = st.info || ctx.rebase; if (!info) throw new Error('no rebase todo open');
    const plan = st.plan.map((p, i) => Array.isArray(p) ? { action: p[0], id: info.items[i].id, msg: p[1] } : p);
    ctx.rebase = null;
    return w.shell.plan(info, plan);
  }
  throw new Error('bad step');
};
})(typeof window !== 'undefined' ? window : globalThis);
