// Plays every level's solution and checks that all goals are met, and that no goal is met at the start.
const ML = require('./load.js');
const txt = o => o.lines.map(l => l.map(s => s[1]).join('')).join('\n');
let fails = 0;
const only = process.argv[2];
for (const level of ML.LEVELS) {
  if (only && level.id !== only) continue;
  const w = ML.boot(level, { instant: true });
  const start = ML.check(w, level);
  const ctx = { level }, log = [];
  let err = null;
  for (const st of level.solution) {
    try {
      const o = ML.step(w, st, ctx);
      const line = typeof st === 'string' ? st : typeof st === 'function' ? '(fn) ' + st(ML.goalCtx(w, level)) : JSON.stringify(st).slice(0, 60);
      log.push('$ ' + line + (o.ok ? '' : '   [exit 1]') + '\n' + txt(o).split('\n').map(x => '    ' + x).join('\n'));
      w.pump(Infinity);
      ML.check(w, level);
    } catch (e) { err = e; break; }
  }
  const end = ML.check(w, level);
  const bad = end.map((v, i) => v ? null : level.goals[i][0]).filter(Boolean);
  const pre = start.map((v, i) => v ? level.goals[i][0] : null).filter(Boolean);
  const ok = !bad.length && !err;
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${level.line.padEnd(9)} ${level.id.padEnd(16)} ${pre.length ? ' (already met at start: ' + pre.join('; ') + ')' : ''}`);
  if (!ok || only) { if (err) console.log('  error:', err.stack); bad.forEach(b => console.log('  unmet:', b)); if (!ok || process.env.V) console.log(log.join('\n')); }
}
/* saved progress is keyed by station id (profile.done, lessons, warm-ups, the saved session): an update that renamed or
   removed one would take that station away from every player. Every id ever shipped must still be here. */
if (!only) {
  const shipped = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'station-ids.json'), 'utf8'));
  const ids = new Set(ML.LEVELS.map(l => l.id)), gone = shipped.filter(id => !ids.has(id)), added = [...ids].filter(id => !shipped.includes(id));
  if (gone.length) { fails++; console.log(`\nFAIL  station ids: ${gone.join(', ')} shipped before but no longer exist. Players' progress is keyed by these ids: keep them.`); }
  else console.log(`\nstation ids: all ${shipped.length} shipped ids still exist${added.length ? ` (add the new ${added.join(', ')} to tests/station-ids.json once released)` : ''}`);
}
console.log(fails ? `\n${fails} level(s) failing` : '\nall levels pass');
process.exit(fails ? 1 : 0);
