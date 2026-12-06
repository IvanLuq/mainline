// Checks the theory before each station (js/lessons.js): every line has a chapter intro, every level a lesson, every
// lesson its fields and a two-question warm-up, and the text holds only the HTML the game lets through.
const ML = require('./load.js');
let fails = 0;
const bad = (where, why) => { fails++; console.log(`FAIL  ${where}: ${why}`); };
/* the 3D pictures are named in coach.js (UI code, not loaded here): read its table, and check every file is there */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const coach = fs.readFileSync(path.join(root, 'js', 'coach.js'), 'utf8');
const artBlock = (coach.match(/const ART = ML\.ART = \{([\s\S]*?)\};/) || [])[1] || '';
const ARTMAP = Object.fromEntries([...artBlock.matchAll(/'?([\w-]+)'?:\s*'(assets\/[^']+)'/g)].map(m => [m[1], m[2]]));
const ARTS = Object.keys(ARTMAP);
if (ARTS.length < 6) bad('coach.js', 'could not read the ART table');
for (const [k, f] of Object.entries(ARTMAP)) if (!fs.existsSync(path.join(root, f))) bad('ART ' + k, f + ' is missing');
/* every card picture names a real card and a real picture */
const cardArt = (coach.match(/ML\.CARD_ART = \{([\s\S]*?)\n\};/) || [])[1] || '';
const cardIds = new Set(((global.window || globalThis).BL_CONTENT || ML.BL_CONTENT || { cards: [] }).cards.map(c => c.id));
for (const m of cardArt.matchAll(/^\s*'?([\w-]+)'?:\s*\['([\w-]+)',\s*'([^']+)'\]/gm)) {
  if (cardIds.size && !cardIds.has(m[1])) bad('CARD_ART ' + m[1], 'no Field guide card has this id');
  if (!ARTS.includes(m[2])) bad('CARD_ART ' + m[1], `picture "${m[2]}" is not in ML.ART`);
}
/* every looped picture has its loop beside it, and every badge its medal (js/modes.js MEDALS) */
const looped = ((coach.match(/const LOOPED = \[([^\]]*)\]/) || [])[1] || '').match(/'[^']+'/g) || [];
for (const q of looped) { const k = q.slice(1, -1); if (!ARTMAP[k]) bad('LOOPED ' + k, 'not in ML.ART'); else if (!fs.existsSync(path.join(root, ARTMAP[k].replace(/\.webp$/, '-loop.webp')))) bad('LOOPED ' + k, 'its -loop.webp is missing'); }
const modesSrc = fs.readFileSync(path.join(root, 'js', 'modes.js'), 'utf8');
const medals = Object.fromEntries([...(((modesSrc.match(/const MEDALS = \{([\s\S]*?)\};/) || [])[1]) || '').matchAll(/(\w+): '([^']+)'/g)].map(m => [m[1], m[2]]));
for (const [k, f] of Object.entries(medals)) if (!fs.existsSync(path.join(root, f))) bad('MEDALS ' + k, f + ' is missing');
const badgeIds = [...modesSrc.matchAll(/^\s*\['(\w+)', '[^']+', '[^']+', p =>/gm)].map(m => m[1]);
if (!medals.locked) bad('MEDALS', 'no locked medal');
for (const id of badgeIds) if (!medals[id]) bad('MEDALS ' + id, 'this badge has no medal');
if (badgeIds.length < 10) bad('modes.js', 'could not read the badge list (' + badgeIds.length + ')');
const html = (where, s) => {
  if (typeof s !== 'string' || !s.trim()) return bad(where, 'empty');
  const tags = (s.match(/<\/?([a-z0-9]+)[^>]*>/gi) || []).map(t => t.replace(/[<>/]/g, '').split(/\s/)[0].toLowerCase());
  const odd = tags.filter(t => !['p', 'b', 'code'].includes(t));
  if (odd.length) bad(where, 'tags other than <p>, <b>, <code>: ' + [...new Set(odd)].join(', '));
  if (/\$\{/.test(s)) bad(where, 'a ${…} left in the text');
};
const words = s => s.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

if (!ML.CHAPTERS || !ML.LESSONS) { console.log('FAIL  js/lessons.js did not load'); process.exit(1); }
for (const L of ML.LINES) {
  const c = ML.CHAPTERS[L.id], at = `chapter ${L.id}`;
  if (!c) { bad(at, 'missing'); continue; }
  html(at + ' idea', c.idea); html(at + ' analogy', c.analogy);
  if (!Array.isArray(c.youWill) || c.youWill.length !== 3) bad(at, 'youWill needs three outcomes');
  else c.youWill.forEach((t, i) => html(`${at} youWill ${i + 1}`, t));
  if (!ARTS.includes(c.art)) bad(at, `art "${c.art}" is not one of ${ARTS.join(', ')}`);
}
for (const l of ML.LEVELS) {
  const s = ML.LESSONS[l.id], at = `lesson ${l.id}`;
  if (!s) { bad(at, 'missing'); continue; }
  html(at + ' idea', s.idea);
  if (words(s.idea) > 100) bad(at, `idea is ${words(s.idea)} words (keep it under 100)`);
  if (s.analogy) html(at + ' analogy', s.analogy);
  html(at + ' watch', s.watch);
  if (!Array.isArray(s.commands) || !s.commands.length || s.commands.length > 3) bad(at, 'needs 1 to 3 commands');
  else s.commands.forEach(([c, t], i) => { if (!c || !t) bad(`${at} command ${i + 1}`, 'needs a command and what it does'); else html(`${at} command ${i + 1}`, t); });
  if (!Array.isArray(s.warmup) || s.warmup.length !== 2) { bad(at, 'needs exactly two warm-up questions'); continue; }
  s.warmup.forEach((q, i) => {
    const w = `${at} warm-up ${i + 1}`;
    html(w + ' question', q.q); html(w + ' explain', q.explain);
    if (!Array.isArray(q.choices) || q.choices.length !== 3) bad(w, 'needs three choices');
    else { q.choices.forEach((c, k) => html(`${w} choice ${k + 1}`, c)); if (new Set(q.choices).size !== 3) bad(w, 'two choices are the same'); }
    if (![0, 1, 2].includes(q.answer)) bad(w, `answer ${q.answer} is not 0, 1 or 2`);
  });
}
for (const id of Object.keys(ML.LESSONS)) if (!ML.LEVELS.find(l => l.id === id)) bad(`lesson ${id}`, 'no level has this id');
/* the Town Hall's story (js/story.js): a prologue, one chapter per line in line order, an epilogue; plain text, with
   the line's landmark in the town to illustrate it; a chapter opens with its whole line, the epilogue with every line */
const story = ML.STORY || [], townData = fs.readFileSync(path.join(root, 'js', 'town-data.js'), 'utf8');
const order = ['prologue', ...ML.LINES.map(L => L.id), 'epilogue'];
if (story.map(c => c.id).join() !== order.join()) bad('ML.STORY', `chapters should be ${order.join(', ')}`);
for (const c of story) {
  const at = 'story ' + c.id, words = c.paras ? c.paras.join(' ').split(/\s+/).length : 0;
  if (!c.title || !Array.isArray(c.paras) || c.paras.length < 3 || c.paras.length > 5 || c.paras.some(p => !p.trim())) bad(at, 'needs a title and 3 to 5 paragraphs');
  if (words > 300) bad(at, `${words} words: keep a chapter under 300`);
  for (const t of [c.title, c.tease, c.learned, ...(c.paras || []), ...(c.cmds || [])]) if (/[<>]/.test(t || '')) bad(at, 'plain text only: the hall escapes it');
  if (c.id !== 'prologue' && !c.tease) bad(at, 'needs a teaser for while it is locked');
  if (c.line) {
    if (!c.landmark || !c.learned || !c.cmds.length) bad(at, 'needs its landmark, what the town learned and its commands');
    if (!new RegExp(`'${c.line}':\\{'img':'assets/town/l-${c.line}\\.webp'`).test(townData)) bad(at, 'its line has no landmark in js/town-data.js');
  }
  for (const k of c.cmds || []) if (!/^(git|gh) [a-z]/.test(k)) bad(at, `"${k}" is not a git or gh command`);
}
if (ML.storyState) {
  const open = P => ML.storyState(P).filter(s => s.open).map(s => s.id).join();
  const all = Object.fromEntries(ML.LEVELS.map(l => [l.id, { stars: 1 }])), basics = Object.fromEntries(ML.LEVELS.filter(l => l.line === 'basics').map(l => [l.id, { stars: 1 }]));
  const partly = Object.assign({}, basics); delete partly[ML.LEVELS.find(l => l.line === 'basics').id];
  if (open({ done: {} }) !== 'prologue') bad('storyState', 'a new player should have only the prologue open');
  if (open({ done: partly }) !== 'prologue') bad('storyState', 'a line not finished should keep its chapter locked');
  if (open({ done: basics }) !== 'prologue,basics') bad('storyState', 'finishing Snapshots should open its chapter');
  if (open({ done: all }) !== order.join()) bad('storyState', 'every station cleared should open every chapter');
  const st = ML.storyState({ done: basics, seen: { story: { prologue: 1 } } });
  if (st[0].fresh || !st[1].fresh || st[2].fresh) bad('storyState', 'fresh should mean open and not read yet');
} else bad('ML.storyState', 'missing');
console.log(fails ? `\n${fails} problem(s) in the lessons` : `lessons: ${ML.LINES.length} chapters and ${ML.LEVELS.length} lessons, each with a two-question warm-up; the Town Hall's story in ${story.length} chapters`);
process.exit(fails ? 1 : 0);
