// Generates many yard puzzles and checks that the recorded solution solves each one from a fresh start.
const ML = require('./load.js');
let bad = 0, empty = 0, n = 0;
for (let seed = 1; seed <= 300; seed++) for (const ops of [1, 2, 3]) {
  const p = ML.puzzle(seed * 7919, ops); n++;
  if (!p.words.length) { empty++; continue; }
  const w = ML.boot(p, { instant: true });
  if (ML.check(w, p)[0]) { bad++; console.log('pre-solved', seed, ops, p.solution); continue; }
  const ctx = { level: p };
  for (const s of p.solution) ML.step(w, s, ctx);
  if (!ML.check(w, p)[0]) { bad++; console.log('unsolved', seed, ops, p.solution); }
}
console.log(`${n} puzzles, ${empty} empty, ${bad} broken`);
const p = ML.puzzle(1234, 2); console.log(p.brief.replace(/<[^>]+>/g, ''), '\n', p.solution);
process.exit(bad ? 1 : 0);
