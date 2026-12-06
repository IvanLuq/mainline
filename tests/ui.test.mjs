// Plays every level's official solution through the real interface, in headless Google Chrome.
// Usage: node tests/ui.test.mjs [levelId]
// Needs Node 22 or later (global WebSocket) and Google Chrome. Set CHROME=/path/to/chrome to use another browser binary.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2] || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = m => { if (process.env.DEBUG) console.error('· ' + m); };
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };

/* 1. a static server for the game folder */
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

/* 2. headless Chrome with the DevTools protocol */
const CHROME = process.env.CHROME || ({
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
})[process.platform] || 'google-chrome';
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'mainline-chrome-'));
const dport = 9300 + Math.floor(Math.random() * 600);
/* on a CI runner (GitHub sets CI) Chrome's sandbox is not available to an unprivileged user on recent Ubuntu */
const ciFlags = process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : [];
const chrome = spawn(CHROME, ['--headless=new', ...ciFlags, `--remote-debugging-port=${dport}`, `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
chrome.on('error', e => { console.error(`Could not start Chrome at "${CHROME}". Set CHROME=/path/to/chrome.\n${e.message}`); process.exit(2); });
const cleanup = () => { try { chrome.kill(); } catch (e) {} server.close(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {} };

let up = false;
for (let i = 0; i < 75 && !up; i++) { await sleep(200); try { await (await fetch(`http://127.0.0.1:${dport}/json/version`)).json(); up = true; } catch (e) {} }
if (!up) { console.error('Chrome did not open its DevTools port.'); cleanup(); process.exit(2); }
const target = await (await fetch(`http://127.0.0.1:${dport}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
say('devtools connected');
let id = 0; const pending = {}; const errors = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id]; return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending[i] = res; ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true, });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result.result.value;
};
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url }); await sleep(1500);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3. stations open one at a time along their line: a fresh player can't board S3 or B2, the locked note offers the line's next open station, and B1 is open */
const lock = await evaluate(`
  const UI = ML.UI, L = id => ML.LEVELS.find(l => l.id === id); UI.close();
  const r = UI.start(L('stage'), 'level'), note = document.querySelector('#mbox').textContent, offer = document.querySelector('#mbox [data-act=go-level]')?.dataset.id;
  UI.close();
  const r2 = UI.start(L('branch-commit'), 'level'); UI.close();
  const open = UI.start(L('branch'), 'level') !== false && UI.S.level.id === 'branch'; UI.close();
  const stn = document.querySelector('#net .stn[data-id="stage"]');
  return { ok: r === false && r2 === false && /locked/.test(note) && offer === 'init' && open && UI.locked(L('stage')) && !UI.locked(L('init')), note, offer, open };`);
console.log(`${lock.ok ? 'PASS' : 'FAIL'}  locked stations    offer ${lock.offer}, B1 open ${lock.open}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3b. theory first: a first visit opens with the welcome video; a fresh player boarding S1 gets the Snapshots ride (its one-minute video, skippable), then the line's
   chapter intro, the lesson and its two-question warm-up,
   then the exercise with the now bar, which offers the next station once it is cleared. Then the night run: the map goes
   dark, leaving it gives back the cleared run, hints are refused, and clearing it within par gives the night star and
   turns the lights back on. */
const th = await evaluate(`
  const UI = ML.UI, L = id => ML.LEVELS.find(l => l.id === id), q = s => document.querySelector(s);
  const hello = !q('#modal').hidden && !!q('#mbox .ride') && q('#mbox video source').getAttribute('src').endsWith('assets/video/welcome.mp4') && UI.S.profile.seen.welcome === 1;
  UI.close();
  UI.S.profile.seen = Object.assign(UI.S.profile.seen || {}, { tour: 1, welcome: 1 });
  UI.start(L('init'), 'level');
  const ride = !!q('#mbox .ride') && q('#mbox video source').getAttribute('src').endsWith('assets/video/basics.mp4') && /Skip the video/.test(q('#mbox [data-ride=close]').textContent);
  q('#mbox [data-ride=close]').click();
  const chap = !!q('#mbox .chap'); q('[data-ls=learn]').click();
  const learn = !!q('#mbox .lcmds'); q('[data-ls=q0]').click();
  q('[data-wq="' + ML.LESSONS.init.warmup[0].answer + '"]').click();
  const right = !!q('#mbox .choices .right') && /Right/.test(q('#mbox .explain').textContent);
  q('[data-ls=q1]').click(); q('[data-ls=go]').click();
  const closed = q('#modal').hidden, now = !q('#nowbar').hidden && /Goal 1 of/.test(q('#nowbar').textContent);
  for (const st of L('init').solution) { UI.close(); UI.exec(st); }
  UI.close();
  const nextId = ML.LEVELS[L('init').index + 1].id, dayN = UI.S.history.length;
  const cont = !!q('#nowbar .ncont') && q('#nowbar .ncont').dataset.go === nextId;
  const dark = UI.nightRun(L('init')) !== false && q('#s-play').classList.contains('night') && getComputedStyle(q('#gbox')).visibility === 'hidden' && !q('#b-day').hidden && !q('#nowbar .ncont');
  q('#b-day').click();
  const back = !q('#s-play').classList.contains('night') && UI.S.history.length === dayN && UI.S.completed && q('#b-day').hidden;
  UI.nightRun(L('init'));
  UI.exec('hint'); const nohint = /No hints on a night run/.test(q('#tout').textContent);
  for (const st of L('init').solution) UI.exec(st);
  const star = !!(UI.S.profile.done.init && UI.S.profile.done.init.night) && !q('#s-play').classList.contains('night');
  UI.close(); q('#nowbar .ncont').click(); const next = UI.S.level.id === nextId;
  return { ok: hello && ride && chap && learn && right && closed && now && cont && dark && back && nohint && star && next, hello, ride, chap, learn, right, closed, now, cont, dark, back, nohint, star, next };`);
console.log(`${th.ok ? 'PASS' : 'FAIL'}  theory and night   ${Object.entries(th).filter(([k]) => k !== 'ok').map(([k, v]) => `${k} ${v ? '✓' : '✗'}`).join(', ')}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3c. a reload brings back the station you were on with its now bar and Theory button, a night run stays dark and still
   keeps the run from before it, and the terminal keeps the height you dragged it to */
const ticks = o => Object.entries(o).filter(([k]) => k !== 'ok').map(([k, v]) => `${k} ${v ? '✓' : '✗'}`).join(', ');
await evaluate(`const UI = ML.UI, P = UI.S.profile; UI.close(); P.seen = { tour: 1, welcome: 1 }; P.done.init = { stars: 3, cmds: 2, t: 0 }; P.lessons = { init: 1, identity: 1 };
  const init = ML.LEVELS.find(l => l.id === 'init'); UI.start(init, 'level'); for (const st of init.solution) UI.exec(st); UI.close();
  UI.nightRun(init); UI.termHeight(300); UI.save(); setTimeout(() => location.reload(), 50); return 1`); await sleep(2000);
const r1 = await evaluate(`const q = s => document.querySelector(s); const night = q('#s-play').classList.contains('night'), now = !q('#nowbar').hidden && /Night run/.test(q('#nowbar').textContent), h = Math.round(q('#term').getBoundingClientRect().height);
  const n = ML.LEVELS.find(l => l.id === 'init').solution.length; q('#b-day').click();
  const kept = !q('#s-play').classList.contains('night') && ML.UI.S.history.length === n && ML.UI.S.completed;
  ML.UI.start(ML.LEVELS.find(l => l.id === 'identity'), 'level'); ML.UI.save(); setTimeout(() => location.reload(), 50); return { night, now, kept, height: Math.abs(h - 300) <= 2 };`); await sleep(2000);
const r2 = await evaluate(`const q = s => document.querySelector(s); return { day: !q('#s-play').classList.contains('night'), now2: !q('#nowbar').hidden && /Goal 1 of/.test(q('#nowbar').textContent), theory: !q('#b-theory').hidden, station: ML.UI.S.level.id === 'identity' };`);
const rl = Object.assign({}, r1, r2); rl.ok = Object.values(rl).every(Boolean);
console.log(`${rl.ok ? 'PASS' : 'FAIL'}  reload restores   ${ticks(rl)}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3d. a new player meets the welcome video on their first visit, and skipping it brings Hedley's guide (four pages,
   the last on how progress is kept); and a
   save code carries progress across: copied from one run and loaded into another, it keeps the better result for every
   station, recounts the xp, refuses what is not a code, and is saved at once. */
const sv = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), L = ML.LEVELS, wait = ms => new Promise(r => setTimeout(r, ms));
  const video = !q('#modal').hidden && !!q('#mbox .ride') && /Skip the video/.test(q('#mbox [data-ride=guide]').textContent); q('#mbox [data-ride=guide]').click();
  const guide = video && !q('#modal').hidden && /Welcome aboard/.test(q('#mbox').textContent) && /1 of|Show me how it works/.test(q('#mbox').textContent);
  q('[data-wl=next]').click(); q('[data-wl=next]').click(); q('[data-wl=next]').click();
  const savePage = /Your progress saves itself/.test(q('#mbox').textContent) && /save code/.test(q('#mbox').textContent) && !!q('[data-wl=go]') && !q('[data-wl=next]');
  UI.close();
  const P = UI.S.profile;
  P.done = { [L[0].id]: { stars: 3, cmds: 1, t: 5 }, [L[1].id]: { stars: 1, cmds: 9, t: 5 } }; P.xp = 1000; P.name = 'Ada';
  UI.show('map'); UI.renderMap(); const panel = !!q('#saves [data-save=copy]') && /2 stations cleared/.test(q('#saves').textContent);
  q('#saves [data-save=copy]').click(); await wait(300);
  const code = q('#svcode') ? q('#svcode').value : '', shaped = /^ML1[ZJ]\\.[A-Za-z0-9_-]+$/.test(code);
  UI.close();
  /* the same player in another browser: better on station 2, and with station 3 */
  P.done = { [L[1].id]: { stars: 3, cmds: 4, t: 9, night: 1 }, [L[2].id]: { stars: 2, cmds: 3, t: 9 } }; P.xp = 700; P.name = '';
  q('#saves [data-save=load]').click(); q('#svin').value = 'not a code'; q('[data-save=read]').click(); await wait(200);
  const refused = /not a whole Mainline save code/.test(q('#svmsg').textContent) && Object.keys(P.done).length === 2;
  q('#svin').value = ' ' + code.slice(0, 30) + '\\n' + code.slice(30) + ' '; q('[data-save=read]').click(); await wait(400);
  const D = UI.S.profile.done;
  const merged = Object.keys(D).length === 3 && D[L[0].id].stars === 3 && D[L[1].id].stars === 3 && D[L[1].id].night === 1 && D[L[1].id].cmds === 4 && D[L[2].id].stars === 2;
  /* the bigger total (1000: station 1 at three stars, station 2 at one) plus what the other run adds */
  const want = 1000 + (UI.stationXP(L[1], 3) + UI.NIGHT_XP(L[1]) - UI.stationXP(L[1], 1)) + UI.stationXP(L[2], 2);
  const xp = UI.S.profile.xp === want, name = UI.S.profile.name === 'Ada', told = /Save code loaded/.test(q('#mbox').textContent) && /3 stations cleared/.test(q('#mbox').textContent);
  const saved = JSON.parse(localStorage.getItem('mainline.v1')).profile.xp === want;
  return { ok: guide && savePage && panel && shaped && refused && merged && xp && name && told && saved, guide, savePage, panel, shaped, refused, merged, xp, name, told, saved };`);
console.log(`${sv.ok ? 'PASS' : 'FAIL'}  guide and save code ${ticks(sv)}`);

/* 3d2. Start over, under Your progress: it asks first (Cancel keeps everything), then clears this browser's progress but
   keeps the device's own settings, and Mainline opens as on a first visit, with no Start over until there is progress again. */
const ov1 = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s); UI.close(); UI.show('map'); UI.renderMap();
  UI.S.profile.termH = 260; UI.save();
  const shown = !!q('#saves [data-save=over]');
  q('#saves [data-save=over]').click();
  const asked = !q('#modal').hidden && /Start over\\?/.test(q('#mbox').textContent) && /your 3 cleared stations/.test(q('#mbox').textContent) && !!q('#mbox [data-save=copy]');
  q('#mbox [data-act=close]').click();
  const kept = q('#modal').hidden && Object.keys(UI.S.profile.done).length === 3 && Object.keys(JSON.parse(localStorage.getItem('mainline.v1')).profile.done).length === 3;
  q('#saves [data-save=over]').click(); setTimeout(() => q('#mbox [data-save=wipe]').click(), 50);
  return { shown, asked, kept };`); await sleep(2200);
const ov2 = await evaluate(`
  const UI = ML.UI, P = UI.S.profile, q = s => document.querySelector(s), raw = JSON.parse(localStorage.getItem('mainline.v1') || 'null');
  const cleared = !Object.keys(P.done).length && P.xp === 0 && !P.name && !P.lessons && (!raw || !Object.keys(raw.profile.done || {}).length);
  const device = P.termH === 260;
  const first = !q('#modal').hidden && !!q('#mbox .ride') && !!q('#mbox [data-ride=guide]');
  q('#mbox [data-ride=guide]').click(); UI.close(); UI.show('map'); UI.renderMap();
  const quiet = !!q('#saves [data-save=copy]') && !q('#saves [data-save=over]');
  return { cleared, device, first, quiet };`);
const ov = Object.assign({}, ov1, ov2); ov.ok = Object.values(ov).every(Boolean);
console.log(`${ov.ok ? 'PASS' : 'FAIL'}  start over         ${ticks(ov)}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3e. the finale: clearing the last station offers it, its four pages show the city complete, the seven lines, a
   graduation ticket with the player's name (a real PNG) and where to go next, and the home page offers it again. The
   ticket's name and the day the network was finished travel in the save code. With no Network tab, the Mainline name
   in the top bar leads home. */
const fin = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), P = UI.S.profile;
  UI.close(); P.seen = { welcome: 1, tour: 1 }; P.lessons = {};
  ML.LEVELS.forEach(l => { P.lessons[l.id] = 1; if (l.id !== 'init') P.done[l.id] = { stars: 3, cmds: 2, t: 5 }; });
  const d = ML.LEVELS.find(l => l.id === 'init'); UI.start(d, 'level'); for (const st of d.solution) UI.exec(st);
  await wait(700);
  const offer = !!q('#mbox [data-act=finale]') && P.complete > 0;
  q('#mbox [data-act=finale]').click();
  const city = /Mainline City is complete/.test(q('#mbox').textContent) && q('.ftiles').textContent.includes('47/47');
  q('[data-fin=next]').click(); const lines = q('#mbox').querySelectorAll('.fline').length === ML.LINES.length;
  q('[data-fin=next]').click(); const inp = q('#fnin'); inp.value = 'Ada Lovelace'; inp.dispatchEvent(new Event('input', { bubbles: true }));
  const named = P.ticket === 'Ada Lovelace' && /Ada Lovelace/.test(q('#fticket').getAttribute('aria-label'));
  const blob = await UI.ticketBlob(), png = !!blob && blob.type === 'image/png' && blob.size > 20000;
  q('[data-fin=next]').click(); const next = /Where to go from here/.test(q('#mbox').textContent) && q('#mbox').querySelectorAll('a[target=_blank]').length >= 3;
  q('#mbox [data-fin=map]').click(); const home = q('#modal').hidden && UI.S.screen === 'map' && !!q('#nextcard [data-finale]');
  P.seen = Object.assign(P.seen || {}, { ch: { basics: 1, branches: 1 }, rides: { undo: 1 } });
  const back = await UI.readSaveCode(await UI.saveCode()), merged = UI.mergeSave(back, Object.assign({}, back, { seen: { ch: { remote: 1 } } }));
  const code = back.ticket === 'Ada Lovelace' && back.complete === P.complete && !!back.seen.ch && back.seen.ch.branches === 1 && back.seen.rides.undo === 1
    && merged.seen.ch.remote === 1 && merged.seen.ch.basics === 1;
  /* there is no Network tab: the Mainline name in the top bar is the way home */
  UI.start(ML.LEVELS[0], 'level'); const away = UI.S.screen === 'play' && !q('#home').hasAttribute('aria-current');
  q('#home').click(); const brand = away && UI.S.screen === 'map' && q('#home').getAttribute('aria-current') === 'page' && !q('#modes [data-go=map]');
  return { ok: offer && city && lines && named && png && next && home && code && brand, offer, city, lines, named, png, next, home, code, brand };`);
console.log(`${fin.ok ? 'PASS' : 'FAIL'}  finale             ${ticks(fin)}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3f. Watch it: a Field guide card's clip plays in a world of its own. It starts by itself; stepping forward types the
   command into the terminal strip, changes Hedley's caption and grows the map, a step back is exact, and the keys work.
   A lesson offers its first card's clip (never one that plays the station's own solution), and closing the clip brings
   the lesson back with the focus on the button that opened it (the same from a card's dialog). A clip with files shows
   them. With reduced motion it waits, and steps at once. The station the player is on, their history and their profile
   are never touched. Then every card's clip is played to its end, and at every step its whole map is in view, on a
   laptop and on a phone. */
const key = k => `document.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(k)}, bubbles: true }))`;
const wt = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), P = UI.S.profile, L = id => ML.LEVELS.find(l => l.id === id);
  const stations = () => document.querySelectorAll('#wgraph .st').length, cap = () => q('#wcap').textContent, termText = () => q('#wout').textContent;
  UI.close(); P.seen = { welcome: 1, tour: 1 }; P.lessons = { init: 1, identity: 1 };
  UI.start(L('init'), 'level'); UI.close(); UI.exec(L('init').solution[0]);
  const w0 = UI.S.w, seq0 = w0.seq, hist0 = JSON.stringify(UI.S.history), prof0 = JSON.stringify(P), lv0 = UI.S.level.id;
  UI.GS.card = 'branches'; UI.GS.tab = 'concepts'; UI.GS.q = ''; UI.show('guide');
  q('#gcard [data-watch="branches"]').click();
  const s0 = UI.watchState(), open = !!q('#mbox .watch') && s0.id === 'branches' && s0.at === 0 && s0.n === 3 && s0.playing;
  q('[data-wv=play]').click(); const paused = !UI.watchState().playing;
  const st0 = stations(), cap0 = cap();
  q('[data-wv=next]').click(); const typing = !!q('#wout .typing'); await wait(1300);
  const typed = !q('#wout .typing') && termText().includes('git branch feature') && cap() !== cap0 && /New line feature/.test(cap());
  q('[data-wv=next]').click(); q('[data-wv=next]').click(); await wait(1300);
  const grew = UI.watchState().at === 3 && stations() === st0 + 1 && termText().includes('git commit --allow-empty -m "Add search"') && /New station/.test(cap()) && UI.watchState().failed === 0;
  q('[data-wv=back]').click(); const back = UI.watchState().at === 2 && stations() === st0 && /switched to feature/.test(cap());
  ${key('ArrowRight')}; await wait(1300); const right = UI.watchState().at === 3;
  ${key('ArrowLeft')}; const left = UI.watchState().at === 2;
  ${key(' ')}; const space = UI.watchState().playing; ${key(' ')}; const space2 = !UI.watchState().playing;
  ${key('Escape')}; await wait(50); const esc = q('#modal').hidden && !UI.watchState();
  const keys = right && left && space && space2 && esc;
  /* the player's own station, history and profile: untouched */
  const kept = UI.S.w === w0 && w0.seq === seq0 && JSON.stringify(UI.S.history) === hist0 && UI.S.level.id === lv0 && JSON.stringify(P) === prof0;
  /* a lesson: its first card's clip, and back to the lesson; never a clip that plays the station's own solution */
  UI.lesson(L('branch'), { reopen: true });
  const lb = q('#mbox [data-ls=watch]'), offered = !!lb && lb.dataset.clip === 'branches'; lb.click();
  const fromLesson = UI.watchState() && UI.watchState().id === 'branches' && /Back to the lesson/.test(q('#mbox .wclose').textContent);
  q('#mbox .wclose').click(); await wait(120);
  const lessonBack = !!q('#mbox .lesson .lcmds') && !UI.watchState() && document.activeElement === q('#mbox [data-ls=watch]');
  UI.close();
  /* from a card's dialog: back to the card, the focus on its Watch it button */
  UI.cardModal('tags'); q('#mbox [data-watch="tags"]').click();
  const fromCard = UI.watchState() && UI.watchState().id === 'tags' && /Back to the card/.test(q('#mbox .wclose').textContent);
  ${key('Escape')}; await wait(120);
  const cardBack = fromCard && !!q('#mcard') && !UI.watchState() && document.activeElement === q('#mbox [data-watch="tags"]');
  UI.close();
  /* no lesson offers a clip that plays every move of its station's solution */
  const norm = x => String(x).trim().replace(/\s+/g, ' ');
  const keeps = l => { const c = UI.lessonClip(l); if (!c) return true; const shown = new Set(UI.clipOf(c).steps.map(norm)); return !(l.solution || []).filter(st => typeof st !== 'string' || UI.isMove(st)).every(st => typeof st === 'string' && shown.has(norm(st))); };
  UI.lesson(L('rejected'), { reopen: true }); const secret = !q('#mbox [data-ls=watch]') && UI.lessonClip(L('rejected')) === null && UI.lessonClip(L('rebase')) === null && ML.LEVELS.every(keeps); UI.close();
  const lessons = ML.LEVELS.filter(l => UI.lessonClip(l)).length;
  /* a clip with files shows the Files panel's idea */
  UI.watch({ id: 'files', title: 'Stage, then commit', line: 'basics', before: ['git init', 'echo "hi" > notes.txt'], steps: ['git add notes.txt', 'git commit -m "Add notes"'] });
  if (UI.watchState().playing) q('[data-wv=play]').click();
  const f0 = /untracked/.test(q('#wfiles').textContent); q('[data-wgo="1"]').click(); await wait(1300);
  const filesRow = f0 && !q('#wfiles').hidden && /staged/.test(q('#wfiles').textContent) && /Staged notes.txt/.test(cap());
  UI.close();
  const stillKept = UI.S.w === w0 && w0.seq === seq0 && JSON.stringify(UI.S.history) === hist0;
  return { ok: open && paused && typing && typed && grew && back && keys && kept && offered && fromLesson && lessonBack && cardBack && secret && lessons > 0 && filesRow && stillKept, open, paused, typing, typed, grew, back, keys, kept, offered, fromLesson, lessonBack, cardBack, secret, filesRow, stillKept, lessons };`);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const wr = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s);
  UI.watch('github-flow'); const s = UI.watchState(), waits = s.at === 0 && !s.playing;
  const cap0 = q('#wcap').textContent; q('[data-wv=next]').click();
  const now = UI.watchState().at === 1 && !q('#wout .typing') && q('#wcap').textContent !== cap0 && q('#wout').textContent.includes('git switch -c fix-login');
  UI.close(); return { still: waits && now };`);
/* the whole map in view: every station, label and tag of every step of every clip lies inside the map's box, and the
   player fits the screen (it steps at once here, with reduced motion) */
const fits = () => evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), bad = [];
  for (const id of UI.clipCards()) {
    UI.watch(id); const n = UI.watchState().n;
    for (let k = 0; k <= n; k++) {
      if (k) q('[data-wv=next]').click();
      const m = q('#wmap').getBoundingClientRect(), box = q('#mbox');
      const out = [...document.querySelectorAll('#wgraph .st, #wgraph .pill, #wgraph text')].some(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < m.left - 1 || r.right > m.right + 1 || r.top < m.top - 1 || r.bottom > m.bottom + 1); });
      if (out || box.scrollHeight > box.clientHeight + 1) { bad.push(id + ' step ' + k); break; }
    }
    UI.close();
  }
  return bad;`);
const fitWide = await fits();
await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 1, mobile: true }); await sleep(300);
const fitPhone = await fits();
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(300);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: '' }] });
/* every card's clip, step by step to its end: each command runs, and nothing throws. Only the clips about a refusal
   (a conflict, a rejected push) have a step Git refuses, and Hedley says why. */
const wa = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), bad = [];
  const refused = { 'merge-conflicts': 1, 'merge-abort': 1, 'non-fast-forward': 1 };
  const ids = UI.clipCards();
  for (const id of ids) {
    UI.watch(id); if (UI.watchState().playing) q('[data-wv=play]').click();
    const n = UI.watchState().n;
    for (let k = 0; k < n; k++) q('[data-wv=next]').click();
    await wait(1000);
    const s = UI.watchState();
    if (!s || s.at !== n || s.failed !== (refused[id] || 0) || !q('#wcap').textContent.trim() || q('#wgraph .st') === null) bad.push(id);
    UI.close();
  }
  return { clips: ids.length, bad, all: !bad.length && ids.length > 0 };`);
wt.still = wr.still; wt.allClips = wa.all; wt.fits = !fitWide.length && !fitPhone.length; wt.ok = wt.ok && wr.still && wa.all && wt.fits;
const unfit = [...fitWide.map(x => x + ' (1440)'), ...fitPhone.map(x => x + ' (360)')];
console.log(`${wt.ok ? 'PASS' : 'FAIL'}  watch it           ${ticks(Object.fromEntries(Object.entries(wt).filter(([k]) => k !== 'lessons')))}; ${wa.clips} card clips played to the end${wa.bad.length ? ' (failed: ' + wa.bad.join(', ') + ')' : ''}, each map in view${unfit.length ? ' (not: ' + unfit.join(', ') + ')' : ''}, ${wt.lessons} lessons offer one`);
/* 3f. Ask Hedley: the top bar's Ask button opens a dialog; a typed question and a suggestion both get answers with a
   source that opens its Field guide card (and focus comes back); Escape closes it and focus returns to the button. On a
   station, "how do I do this?" points at its lesson, and the terminal's ask prints Hedley's answer without costing a
   move, offers the whole answer, and a command chip fills the terminal's input. */
const ask = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), P = UI.S.profile;
  UI.close(); P.seen = { welcome: 1, tour: 1 };
  q('#askbtn').click(); await wait(80);
  const opened = !q('#askp').hidden && q('#askbtn').getAttribute('aria-expanded') === 'true' && q('#askp [role=dialog]').getAttribute('aria-modal') === 'true' && document.activeElement === q('#askq');
  q('#askq').value = 'how do I undo my last commit?'; q('#askf').requestSubmit();
  const a1 = q('#asklog .askans:last-child');
  const answered = !!a1 && /reset|revert/i.test(a1.querySelector('.askti').textContent) && q('#asklive').textContent.length > 40;
  const chip = [...document.querySelectorAll('#asklog .asksug [data-q]')].find(b => /staging area/i.test(b.textContent)); chip.click();
  const a2 = q('#asklog .askans:last-child'), second = document.querySelectorAll('#asklog .askans').length === 2 && /staging area/i.test(a2.querySelector('.askti').textContent);
  const link = a2.querySelector('.asklink[data-src=card]'); link.click(); await wait(50);
  const card = !q('#modal').hidden && !!q('#mcard') && /staging area/i.test(q('#mcard').textContent);
  UI.close(); await wait(50); const back = !q('#askp').hidden && document.activeElement === link;
  /* a follow-up stays on the last answer's topic */
  q('#askq').value = 'what is git stash?'; q('#askf').requestSubmit(); q('#askq').value = 'how do I get it back?'; q('#askf').requestSubmit();
  const follow = /stash/i.test(q('#asklog .askans:last-child .askti').textContent);
  link.focus();
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(30);
  const escaped = q('#askp').hidden && document.activeElement === q('#askbtn');
  const d = ML.LEVELS.find(l => l.id === 'stash');
  for (const l of ML.LEVELS) if (l.line === d.line && l.index < d.index) P.done[l.id] = { stars: 1, cmds: 1, t: 0 };
  P.lessons = Object.assign({}, P.lessons, { [d.id]: 1 }); UI.start(d, 'level'); UI.close();
  UI.ask('How do I do this station?'); await wait(50);
  const s1 = q('#asklog .askans:last-child .asklink'), station = !!s1 && s1.dataset.src === 'lesson' && s1.dataset.id === 'stash';
  UI.askClose();
  const moves = UI.S.history.length; UI.exec('ask what is a commit?');
  const said = [...document.querySelectorAll('#tout .c-say')].map(e => e.textContent), offer = q('#tout .askopen');
  const term = said.some(t => /^\\(Mainline: .*snapshot/.test(t)) && !!offer && UI.S.history.length === moves;
  offer.click(); await wait(50);
  const cmd = q('#asklog .askans:last-child [data-cmd]'), c = cmd && cmd.dataset.cmd; if (cmd) cmd.click();
  const typed = !!cmd && q('#askp').hidden && q('#tinput').value === c && document.activeElement === q('#tinput');
  q('#tinput').value = '';
  /* in a short terminal the answer shows from its first line, not its last */
  const box = q('#tout'), h0 = box.style.cssText; box.style.height = box.style.maxHeight = '96px'; box.style.flex = 'none';
  UI.print(Array.from({ length: 40 }, (x, i) => [['', 'line ' + i]])); UI.exec('ask what is the difference between merge and rebase');
  const echo = [...box.querySelectorAll('.l.cmd')].pop(), first = echo && echo.nextElementSibling, br = box.getBoundingClientRect(), fr = first && first.getBoundingClientRect();
  const top = !!fr && /^\\(Mainline: /.test(first.textContent) && fr.top >= br.top - 1 && fr.bottom <= br.bottom + 1 && box.scrollTop + box.clientHeight < box.scrollHeight - 4;
  box.style.cssText = h0;
  /* on a station, "what now?" reads the repository and the command Git just refused */
  UI.exec('git switch main'); UI.ask('what now?'); await wait(50);
  const sa = q('#asklog .askans:last-child'), situ = !!sa && /where you are now/i.test(sa.querySelector('.askti').textContent) && /git switch main, was refused/.test(sa.textContent) && /changed files? not staged/.test(sa.textContent);
  UI.askClose();
  return { ok: opened && answered && second && card && back && follow && escaped && station && term && typed && top && situ, opened, answered, second, card, back, follow, escaped, station, term, typed, top, situ };`);
console.log(`${ask.ok ? 'PASS' : 'FAIL'}  ask hedley         ${ticks(ask)}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3g. the one-minute rides: in the Field guide every line's heading opens its section (what the line is for, its ride,
   its concepts); the ride opens in the game's dialog with its video, captions and poster, and plays (or says where to watch it when the file is missing); a line's
   chapter intro offers its ride, and closing the ride brings the chapter back. A ride that starts by itself and can't load
   steps aside to what comes next. The welcome: Skip goes on to Hedley's guide, whose first page offers it again, and a
   welcome that can't load goes straight to the guide. */
const rd = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), P = UI.S.profile;
  UI.close(); P.seen = { welcome: 1, tour: 1 };
  UI.GS.tab = 'concepts'; UI.GS.q = ''; UI.GS.sec = null; UI.show('guide');
  const heads = document.querySelectorAll('#gbody .gsec').length; q('#gbody .gsec[data-sec="basics"]').click();
  const listed = heads === ML.LINES.length && !q('[data-gt="rides"]') && UI.GS.sec === 'basics' && !!q('#gbody .gsec.on[data-sec="basics"]') && !!q('#gcard .youwill li') && !!q('#gcard .gseclist [data-card]');
  q('#gcard .rcard[data-ride="basics"]').click(); await wait(1500);
  const v = q('#mbox .ride video'), opened = !!v && v.querySelector('source').getAttribute('src').endsWith('assets/video/basics.mp4') && v.textTracks.length === 1 && v.textTracks[0].cues.length > 10 && !q('#mbox .rtrans') && !!v.getAttribute('poster');
  const plays = !!v && q('#mbox .rfail').hidden && v.readyState >= 1;
  /* at the end: marked watched, and the way on is the line's first station */
  v.dispatchEvent(new Event('ended')); const endBox = q('#mbox .rend');
  const ended = !!endBox && !endBox.hidden && P.seen.rides && P.seen.rides.basics === 1 && q('#mbox [data-ride=board]').dataset.id === ML.LEVELS[0].id;
  q('#mbox [data-ride=close]').click(); const closed = q('#modal').hidden && v.paused;
  UI.renderGuide(); const seenMark = !!q('#gcard .rcard[data-ride="basics"] .rseen');
  q('#gbody .gsec[data-sec="undo"]').click(); const marked = seenMark && !!q('#gcard .rcard[data-ride="undo"]') && !q('#gcard .rcard .rseen');
  q('#gcard .gseclist [data-card]').click(); const toCard = !UI.GS.sec && !q('#gcard .rcard') && !!q('#gbody .glist button.on[data-card]');
  /* a missing video says so instead of a black box */
  UI.ride('github'); const g = q('#mbox .ride video'); g.querySelector('source').src = 'assets/video/none.mp4'; g.load(); await wait(800);
  const fallback = !q('#mbox .rfail').hidden; UI.close();
  /* from a chapter intro, and back to it */
  P.seen.ch = {}; UI.start(ML.LEVELS[0], 'level');
  const btn = q('#mbox [data-ls=ride]'), offered = !!btn; btn.click();
  const fromChapter = !!q('#mbox .ride') && /Back to the line/.test(q('#mbox [data-ride=close]').textContent);
  q('#mbox [data-ride=close]').click(); const back = !q('#modal').hidden && !!q('#mbox [data-ls=learn]');
  UI.close();
  let next = 0; UI.ride('github', { auto: true, back: () => { next++; } }); const a = q('#mbox .ride video'); a.querySelector('source').src = 'assets/video/none.mp4'; a.load(); await wait(800);
  const aside = q('#modal').hidden && next === 1;
  UI.welcomeRide({ first: true }); await wait(1200);
  const w = q('#mbox .ride video'), welcome = !!w && w.querySelector('source').getAttribute('src').endsWith('assets/video/welcome.mp4') && w.readyState >= 1 && q('#mbox .rfail').hidden && w.textTracks.length === 1 && /Skip the video/.test(q('#mbox [data-ride=guide]').textContent);
  q('#mbox [data-ride=guide]').click(); const guide = !!q('#mbox .welcome') && w.paused && !!q('#mbox [data-wl=video]');
  q('#mbox [data-wl=video]').click(); const fromGuide = !!q('#mbox .ride') && /Back to the guide/.test(q('#mbox [data-ride=close]').textContent);
  q('#mbox [data-ride=close]').click(); const guideBack = !!q('#mbox .welcome');
  UI.close(); UI.welcomeRide({ first: true }); const f = q('#mbox .ride video'); f.querySelector('source').src = 'assets/video/none.mp4'; f.load(); await wait(800);
  const welcomeFails = !!q('#mbox .welcome'); UI.close();
  return { ok: listed && opened && plays && ended && closed && marked && toCard && fallback && offered && fromChapter && back && aside && welcome && guide && fromGuide && guideBack && welcomeFails, listed, opened, plays, ended, closed, marked, toCard, fallback, offered, fromChapter, back, aside, welcome, guide, fromGuide, guideBack, welcomeFails };`);
console.log(`${rd.ok ? 'PASS' : 'FAIL'}  rides              ${ticks(rd)}`);

/* 3h. styles stay apart: on a station the terminal keeps its dark panel and monospace text in the light theme, and a Git
   word linked in the brief stays a word (a class name shared by two parts once turned the terminal white). */
const sty = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), P = UI.S.profile;
  UI.close(); P.seen = { welcome: 1, tour: 1, ch: { basics: 1, branches: 1 } }; P.lessons = {};
  ML.LEVELS.slice(0, 13).forEach(l => { P.done[l.id] = { stars: 2, cmds: 1, t: 1 }; P.lessons[l.id] = 1; });
  document.documentElement.dataset.theme = 'light';
  const lv = ML.LEVELS.find(l => l.id === 'ff-merge'); P.lessons[lv.id] = 1; UI.start(lv, 'level'); UI.close();
  const cs = getComputedStyle(q('#term')), rgb = (cs.backgroundColor.match(/\\d+/g) || [255, 255, 255]).map(Number);
  const dark = rgb[0] + rgb[1] + rgb[2] < 200 && (rgb.length < 4 || rgb[3] > 0), mono = /JetBrains Mono/.test(cs.fontFamily), plain = cs.textDecorationLine === 'none';
  const w = q('#lbrief .gterm'), word = !!w && w.getBoundingClientRect().height < 40 && getComputedStyle(w).display !== 'flex';
  delete document.documentElement.dataset.theme;
  return { ok: dark && mono && plain && word, dark, mono, plain, word };`);
console.log(`${sty.ok ? 'PASS' : 'FAIL'}  styles apart       ${ticks(sty)}`);

/* 3i. a linked word in a brief opens a note beside it (the card's summary), and its button opens the whole card */
const tip = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(300); /* boarding focuses the terminal 30 ms later */
  const w = q('#lbrief .gterm'); w.click(); await wait(100);
  const el = q('#gtip'), card = window.BL_CONTENT.cards.find(c => c.id === w.dataset.card);
  const shown = !!el && el.matches(':popover-open') && el.textContent.includes(card.summary.slice(0, 30)) && w.getAttribute('aria-expanded') === 'true';
  const r = el.getBoundingClientRect(), inside = r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, focused = el.contains(document.activeElement);
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); el.hidePopover(); await wait(50);
  const back = document.activeElement === w && w.getAttribute('aria-expanded') === 'false';
  w.click(); await wait(100); q('#gtip [data-tip]').click(); await wait(100);
  const full = !q('#modal').hidden && !!q('#mbox #mcard') && !q('#gtip').matches(':popover-open'); UI.close();
  return { ok: shown && inside && focused && back && full, shown, inside, focused, back, full };`);
console.log(`${tip.ok ? 'PASS' : 'FAIL'}  word notes         ${ticks(tip)}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3j. the Town Hall: a new player sees a flag over it; clicking it tells the prologue and marks it read, a line's chapter
   is locked with its teaser and its line's next station until the whole line is cleared, then the flag says a new
   chapter waits and the hall opens at it. Read chapters travel in the save code, the arrow keys turn the pages, focus
   goes back to the hall, and the epilogue leads to the finale. */
const hall = await evaluate(`
  const UI = ML.UI, q = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), P = UI.S.profile;
  UI.close(); P.seen = { welcome: 1, tour: 1 }; UI.show('map'); await wait(300);
  const f = q('.tflag'), h = q('.thall');
  const flagged = !!f && !f.hidden && /story/.test(f.textContent) && /1 of 9 chapters open/.test(h.getAttribute('aria-label'));
  h.focus(); h.click(); await wait(100);
  const prologue = !q('#modal').hidden && !!q('#mbox .hall') && q('#hchap').textContent === ML.STORY[0].title && q('#mbox .hitem[aria-current]').dataset.i === '0' && P.seen.story && P.seen.story.prologue === 1;
  q('#mbox [data-hall=next]').click();
  const first = ML.LEVELS.find(l => l.line === 'basics');
  const locked = !!q('#mbox .htease') && !q('#mbox .hwords') && q('#mbox [data-hall=board]').dataset.id === first.id && !(P.seen.story || {}).basics;
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  const keys = q('#mbox .hitem[aria-current]').dataset.i === '0';
  UI.close(); await wait(50);
  const back = document.activeElement === h && f.hidden;
  /* the whole Snapshots line cleared: its landmark stands and its chapter opens */
  ML.LEVELS.filter(l => l.line === 'basics').forEach(l => { P.done[l.id] = { stars: 3, cmds: 1, t: 1 }; }); UI.renderMap(); await wait(100);
  const news = !f.hidden && /New chapter/.test(f.textContent) && !q('.town img.tb[data-src$="l-basics.webp"]').hidden;
  h.click(); await wait(100);
  const chapter = q('#hchap').textContent === ML.STORY[1].title && !!q('#mbox .hwords p') && !!q('#mbox .hlearn') && P.seen.story.basics === 1;
  UI.close(); await wait(50);
  const read = f.hidden;
  const got = await UI.readSaveCode(await UI.saveCode()), carried = got.seen.story && got.seen.story.prologue === 1 && got.seen.story.basics === 1;
  const merged = UI.mergeSave({ seen: { story: { prologue: 1 } }, done: {} }, got).seen.story.basics === 1;
  /* a locked chapter boards its line's next station */
  UI.townHall('branches'); const nb = ML.LEVELS.find(l => l.line === 'branches');
  q('#mbox [data-hall=board]').click(); await wait(100);
  const boards = UI.S.level && UI.S.level.id === nb.id; UI.close(); UI.show('map');
  /* every station: the epilogue opens and leads to the finale */
  ML.LEVELS.forEach(l => { P.done[l.id] = P.done[l.id] || { stars: 1, cmds: 1, t: 1 }; }); P.complete = P.complete || 1;
  UI.townHall(); const all = q('#hchap').textContent === ML.STORY[2].title;
  UI.townHall('epilogue'); q('#mbox [data-hall=finale]').click(); await wait(100);
  const finale = !!q('#mbox .finale'); UI.close();
  return { ok: flagged && prologue && locked && keys && back && news && chapter && read && carried && merged && boards && all && finale, flagged, prologue, locked, keys, back, news, chapter, read, carried, merged, boards, all, finale };`);
console.log(`${hall.ok ? 'PASS' : 'FAIL'}  town hall          ${ticks(hall)}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 3k. an update never loses progress. A save in the first version's shape (no seen sets, lessons or warm-ups, a session
   without the night flag) and a field this version doesn't know load in this one: every station, the xp, the name, the
   quiz and yard records and the station it was on all come back, no welcome greets a returning player, and saving again
   writes the unknown field back, so going back to an older copy loses nothing either. */
await evaluate(`
  const UI = ML.UI, P = UI.S.profile, L = id => ML.LEVELS.find(l => l.id === id); UI.close();
  P.done = { init: { stars: 3, cmds: 2, t: 5 }, identity: { stars: 2, cmds: 4, t: 9 } }; P.lessons = { stage: 1 }; P.seen = { welcome: 1, tour: 1 };
  UI.start(L('stage'), 'level'); UI.close(); UI.exec('git status');
  const sess = Object.assign({}, UI.snapshot().sess); delete sess.night;
  localStorage.clear();
  localStorage.setItem('mainline.v1', JSON.stringify({ screen: 'map', sess, profile: { done: { init: { stars: 3, cmds: 2, t: 5 }, identity: { stars: 2, cmds: 4, t: 9 } }, xp: 400, name: 'Ada', email: 'ada@example.com',
    quiz: { rounds: 2, best: 9, right: 14, answered: 20, streakBest: 6 }, yard: { solved: 3, ops: 2 }, sandbox: 1, later: { kept: 1 } } }));
  location.hash = ''; location.reload(); return 1`); await sleep(1800);
const old = await evaluate(`
  const UI = ML.UI, P = UI.S.profile, q = s => document.querySelector(s);
  const kept = P.done.init.stars === 3 && P.done.identity.stars === 2 && P.xp === 400 && P.name === 'Ada' && P.quiz.best === 9 && P.quiz.rounds === 2 && P.yard.solved === 3;
  const station = UI.S.kind === 'level' && UI.S.level.id === 'stage' && UI.S.history.length === 1;
  const quiet = q('#modal').hidden;
  UI.save(); const back = JSON.parse(localStorage.getItem('mainline.v1')).profile, written = !!back.later && back.later.kept === 1 && back.done.identity.stars === 2;
  UI.show('map'); UI.renderMap(); const map = /2 stations cleared/.test(q('#saves').textContent);
  return { ok: kept && station && quiet && written && map, kept, station, quiet, written, map };`);
console.log(`${old.ok ? 'PASS' : 'FAIL'}  old save loads     ${ticks(old)}`);
await evaluate('localStorage.clear(); location.hash = ""; location.reload(); return 1'); await sleep(1500);

/* 4. play each level the way a person would: typed commands, the editor, the rebase todo list.
   The stations before it on its line are marked cleared first if a run skipped them (one level alone, or a failure). */
const ids = (await evaluate('return ML.LEVELS.map(l => l.id)')).filter(x => !only || x === only);
const results = [];
for (const lid of ids) {
  say(lid);
  results.push(await evaluate(`
  const UI = ML.UI, level = ML.LEVELS.find(l => l.id === ${JSON.stringify(lid)});
  UI.close();
  for (const l of ML.LEVELS) if (l.line === level.line && l.index < level.index && !UI.S.profile.done[l.id]) UI.S.profile.done[l.id] = { stars: 1, cmds: 1, t: 0 };
  if (UI.start(level, 'level') === false) return { id: level.id, ok: false, err: 'locked', moves: 0, par: 0, goals: [] };
  let err = '';
  for (let st of level.solution) {
    try {
      if (typeof st === 'function') st = st(ML.goalCtx(UI.S.w, level));
      if (typeof st === 'string') { UI.close(); UI.exec(st); }
      else if (st.write) {
        UI.exec('edit ' + st.write);
        const ta = document.querySelector('#ed'); if (!ta) { err += ' editor did not open;'; break; }
        ta.value = st.text; document.querySelector('[data-act=save]').click();
      } else if (st.plan) {
        if (!UI._todo) { err += ' rebase todo did not open;'; break; }
        st.plan.forEach((p, i) => { const r = UI._todo.rows[i]; r.action = p[0]; if (p[1]) r[p[0] === 'squash' ? 'sqMsg' : 'newMsg'] = p[1]; });
        document.querySelector('[data-act=todo]').click();
      } else if (st.wait) { for (let k = 0; k < 30; k++) { UI.S.w.fakeNow += 1000; UI.S.w.pump(); } UI.afterChange(); }
    } catch (e) { err += ' ' + e.message; }
  }
  /* let CI and teammates finish, as the clock would while you watch */
  for (let k = 0; k < 20 && !UI.S.completed; k++) { UI.S.w.fakeNow += 1000; UI.S.w.pump(); UI.afterChange(); }
  const moves = UI.moves(), par = UI.parOf(level);
  UI.close();
  return { id: level.id, ok: UI.S.completed && !err && moves <= par, moves, par, err, goals: ML.check(UI.S.w, level) };`));
}

let fails = (old.ok ? 0 : 1) + (ov.ok ? 0 : 1) + (lock.ok ? 0 : 1) + (th.ok ? 0 : 1) + (rl.ok ? 0 : 1) + (sv.ok ? 0 : 1) + (fin.ok ? 0 : 1) + (wt.ok ? 0 : 1) + (ask.ok ? 0 : 1) + (rd.ok ? 0 : 1) + (sty.ok ? 0 : 1) + (tip.ok ? 0 : 1) + (hall.ok ? 0 : 1);
for (const r of results) {
  if (!r.ok) fails++;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.id.padEnd(16)} moves ${r.moves}, par ${r.par}${r.ok ? '' : '  goals ' + r.goals.map(g => g ? '✓' : '✗').join('')}${r.err ? '  ' + r.err : ''}`);
}
if (errors.length) { fails++; console.log('\nPage errors:\n' + errors.join('\n')); }
console.log(fails ? `\n${fails} problem(s)` : `\nall ${results.length} levels clear through the interface, no page errors`);
ws.close(); cleanup();
process.exit(fails ? 1 : 0);
