/* Mainline: the one-minute rides. Short videos narrated by Mayor Hedley, in assets/video/: one per line (<line>.mp4,
   with its captions <line>.vtt and a poster <line>.jpg) and a welcome (welcome.*), made in Remotion in a separate
   project (not in this repository). Hedley's voice is made with ElevenLabs, credited in the player and on each card.
   - The welcome plays on the very first visit, before Hedley's guide (UI.maybeWelcome in js/coach.js); the guide's
     first page offers it again.
   - A line's ride plays by itself the first time you board the line's first station, before its chapter intro
     (UI.introRide, from js/theory.js), unless you have already watched it; the chapter and the line's section in the
     Field guide (UI.rideCard, from js/modes.js) offer it again.
   UI only, and optional: the single-file build carries only the posters, so it never starts a video by itself, and a
   video that cannot load says where to watch it (or, when it was meant to start by itself, steps aside). */
{
const ML = window.ML, UI = ML.UI, $ = UI.$, esc = UI.esc;
const LINE = id => ML.LINES.find(l => l.id === id);
const still = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
/* the posters are named in full so the single-file build carries them; the videos and captions stay files */
const RIDES = ML.RIDES = {
  basics: 'assets/video/basics.jpg',
  branches: 'assets/video/branches.jpg',
  rewrite: 'assets/video/rewrite.jpg',
  undo: 'assets/video/undo.jpg',
  pro: 'assets/video/pro.jpg',
  remote: 'assets/video/remote.jpg',
  github: 'assets/video/github.jpg'
};
const WELCOME = 'assets/video/welcome.jpg';
/* the single-file build turns the posters into data URLs and carries no videos: it never starts one by itself */
const SINGLE = /^data:/.test(RIDES.basics);
UI.hasVideos = () => !SINGLE;
/* the words as a transcript: a new paragraph at the end of a sentence once the one before has about 35 words */
const transcript = cues => {
  const paras = [[]], words = p => p.join(' ').split(/\s+/).length;
  for (const [, , t] of cues) { const p = paras[paras.length - 1]; p.push(t); if (/[.!?]["”’)]?$/.test(t) && words(p) >= 35) paras.push([]); }
  return paras.filter(p => p.length).map(p => `<p>${esc(p.join(' '))}</p>`).join('');
};
/* rides watched to the end (profile.seen.rides, carried by the save code), and the station a ride can board */
const seen = () => (UI.S.profile.seen = UI.S.profile.seen || {});
const watched = line => !!(seen().rides || {})[line];
const nextOf = line => ML.LEVELS.find(l => l.line === line && !UI.S.profile.done[l.id] && !(UI.locked && UI.locked(l)));
const TICK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.4l2.8 2.8 6.2-6.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';

UI.rideButton = (line, attrs = '') => RIDES[line] ? `<button type="button" class="btn ridego" ${attrs}><span class="rgi">${PLAY}</span><span class="rgt"><span>Watch the one-minute ride</span><small>Mayor Hedley explains the ${esc(LINE(line).name)} line</small></span></button>` : '';

/* the player, in the game's dialog. v: { key (the file's name), color, poster, eyebrow, title, label, close (its button),
   end (the buttons once it has played), bigX (where its big play button sits across the
   poster, when not in the middle), back (runs when the dialog closes), auto (it started by itself: a video that
   cannot load steps aside, to fail()) }. Closing it pauses the video, then runs back. */
let cur = null;
const player = v => {
  const cues = (ML.RIDE_CUES && ML.RIDE_CUES[v.key]) || [];
  cur = v;
  UI.modal(`<div class="ride" style="--lc:${v.color}"><div class="rhead"><div><span class="eyebrow"><i class="ldot"></i>${esc(v.eyebrow)}</span><h3>${esc(v.title)}</h3></div>${v.close}</div>
    <div class="rvid"><video controls playsinline preload="metadata" poster="${v.poster}" aria-label="${esc(v.label)}"><source src="assets/video/${v.key}.mp4" type="video/mp4"></video>
    <button type="button" class="rbig" data-ride="play" aria-label="Play the video"${v.bigX ? ` style="left:${v.bigX}"` : ''} hidden>${PLAY}</button>
    <div class="rend" hidden>${v.end}</div>
    <div class="rfail" hidden><p><b>This copy of the game has no videos.</b> They play on Mainline's website, or when you open the game from its full folder.</p></div></div>
    ${cues.length ? `<details class="rtrans"><summary>Read what Hedley says</summary>${transcript(cues)}</details>` : ''}
    <p class="note">${cues.length ? 'Captions are on; the player’s own buttons switch them off, go full screen or change the speed.' : 'The player’s own buttons go full screen or change the speed.'} Hedley’s voice was made with ElevenLabs.</p></div>`,
  () => { const el = $('#mbox video'); if (el) el.pause(); const b = v.back; if (cur === v) cur = null; if (b) b(); });
  const box = $('#mbox'), vid = box.querySelector('video'), big = box.querySelector('.rbig');
  let failed = false;
  const fail = () => {
    if (failed || cur !== v) return; failed = true;
    if (v.auto) { if (v.fail) v.fail(); else UI.close(); return; }
    vid.hidden = true; big.hidden = true; box.querySelector('.rfail').hidden = false;
  };
  vid.querySelector('source').addEventListener('error', fail); vid.addEventListener('error', fail);
  /* the captions come from js/ride-captions.js (a browser will not load a .vtt file from file://) */
  if (cues.length && vid.addTextTrack && window.VTTCue) { const t = vid.addTextTrack('captions', 'English', 'en'); for (const [a, b, text] of cues) t.addCue(new VTTCue(a, b, text)); t.mode = 'showing'; }
  vid.addEventListener('ended', () => {
    (seen().rides = seen().rides || {})[v.key] = 1; UI.save(); big.hidden = true;
    const end = box.querySelector('.rend'); end.hidden = false; UI.focusIn(end.querySelector('.btn.red') || end.querySelector('.btn'));
  });
  vid.addEventListener('play', () => { box.querySelector('.rend').hidden = true; big.hidden = true; });
  /* it plays at once, unless the player asks for reduced motion or the browser wants a click first (a first visit has
     had none): then a big play button sits on the poster */
  const wait = () => { if (failed || cur !== v) return; big.hidden = false; UI.focusIn(big); };
  if (still()) wait(); else vid.play().catch(wait);
};

/* a line's ride, from its chapter intro, its Field guide section or by itself (opt.auto) on boarding the line's first station */
UI.ride = function (line, opt = {}) {
  if (line === 'welcome') return UI.welcomeRide(opt);
  const L = LINE(line); if (!L || !RIDES[line]) return;
  const n = ML.LINES.indexOf(L) + 1, nx = nextOf(line);
  const board = !opt.back && nx; /* from a chapter intro, the way on is the chapter's own button */
  player({ key: line, color: L.color, poster: RIDES[line], auto: opt.auto, back: opt.back,
    eyebrow: `The one-minute ride · line ${n} of ${ML.LINES.length}`, title: L.name, label: `The ${L.name} line, explained by Mayor Hedley`,
    close: `<button type="button" class="btn" data-ride="close">${esc(opt.backLabel || 'Close')}</button>`,
    end: `<p><b>That was the ${esc(L.name)} line.</b>${board ? ` Its next station is ${esc(board.title)}.` : opt.auto && nx ? ` Its first station, ${esc(nx.title)}, is next.` : ''}</p><div class="row"><button type="button" class="btn" data-ride="again">Watch again</button>${board ? `<button type="button" class="btn red" data-ride="board" data-id="${esc(board.id)}">Board ${esc(board.title)}</button>` : opt.auto ? '<button type="button" class="btn red" data-ride="close">On to the line</button>' : ''}</div>` });
};

/* the first time you board a line's first station, its ride plays before the chapter (next), unless it can't play here
   or you have watched it already */
UI.introRide = function (line, next) {
  if (SINGLE || !RIDES[line] || watched(line)) return false;
  UI.ride(line, { auto: true, back: next, backLabel: 'Skip the video' });
  return true;
};

/* the welcome: on the very first visit (opt.first), before Hedley's guide, and from the guide's first page (opt.back).
   On the first visit it can't start by itself (the browser waits for a click), so it waits on its poster
   with a big play button; Skip, or its end, go on to the guide. */
const startFirst = () => UI.start(UI.nextLevel() || ML.LEVELS[0], 'level');
UI.welcomeRide = function (opt = {}) {
  if (opt.first && SINGLE) return false;
  const fresh = !Object.keys(UI.S.profile.done).length;
  /* its poster has the wordmark in the middle: the play button sits in the gap between the wordmark and Hedley */
  player({ key: 'welcome', color: '#0057b8', poster: WELCOME, bigX: '61%', auto: opt.first, back: opt.back, fail: opt.first ? () => UI.welcome(0) : null,
    eyebrow: 'Welcome to Mainline · one minute', title: 'Mayor Hedley shows you around', label: 'Welcome to Mainline: Mayor Hedley shows you around',
    close: opt.first ? '<button type="button" class="btn" data-ride="guide">Skip the video</button>' : `<button type="button" class="btn" data-ride="close">${esc(opt.backLabel || 'Close')}</button>`,
    end: `<p><b>That was Mainline in a minute.</b> ${fresh ? 'Your first station is waiting.' : 'Your next station is waiting.'}</p><div class="row"><button type="button" class="btn" data-ride="again">Watch again</button>${opt.back ? '' : '<button type="button" class="btn" data-ride="guide">Show me around</button>'}<button type="button" class="btn red" data-ride="first">${fresh ? 'Start the first station' : 'Board the next station'}</button></div>` });
  return true;
};

/* a line's ride as a card, for its section in the Field guide (js/modes.js): the poster, its length and a play button */
const len = key => { const c = (ML.RIDE_CUES && ML.RIDE_CUES[key]) || []; const t = c.length ? Math.ceil(c[c.length - 1][1]) : 0; return t ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : ''; };
UI.rideCard = function (line) {
  const L = LINE(line); if (!L || !RIDES[line]) return '';
  const t = len(line);
  return `<button type="button" class="rcard rwide" data-ride="${line}" style="--lc:${L.color}"><span class="rpic"><img src="${RIDES[line]}" alt="" decoding="async" loading="lazy" onerror="this.remove()"><span class="rplay">${PLAY}</span></span><span class="rtxt"><span class="eyebrow"><i class="ldot"></i>The one-minute ride${t ? ` · ${t}` : ''}${watched(line) ? `<span class="rseen">${TICK}Watched</span>` : ''}</span><b>Mayor Hedley explains the ${esc(L.name)} line</b><small>The idea, its commands, and what they do to the map. Captions and a transcript are in the player. Hedley’s voice was made with ElevenLabs.</small></span></button>`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-ride]'); if (!b) return;
  const a = b.dataset.ride;
  if (a === 'close') { UI.close(); return; }
  if (a === 'play' || a === 'again') { const v = $('#mbox video'); if (v) { if (a === 'again') v.currentTime = 0; v.play().catch(() => {}); } return; }
  /* these go somewhere else: what the player would do on closing (back) is dropped */
  if (a === 'board' || a === 'guide' || a === 'first') {
    if (cur) cur.back = null;
    if (a === 'guide') { const v = $('#mbox video'); if (v) v.pause(); cur = null; UI.welcome(0); return; }
    UI.close();
    if (a === 'first') startFirst(); else { const lv = ML.LEVELS.find(l => l.id === b.dataset.id); if (lv) UI.start(lv, 'level'); }
    return;
  }
  UI.ride(a);
});
}
