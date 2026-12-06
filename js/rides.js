/* Mainline: the one-minute rides. Seven short videos, one per line, narrated by Mayor Hedley: assets/video/<line>.mp4,
   with its captions (<line>.vtt) and a poster (<line>.jpg), made in Remotion in a separate project (not in this repository).
   Hedley's voice is made with ElevenLabs, credited in the player and the Videos tab. They open from a line's chapter intro
   (js/theory.js) and from the Field guide's Videos tab. UI only, and optional: a video that cannot load (the single-file
   build carries none) says where to watch it, and everything else works without them. */
{
const ML = window.ML, UI = ML.UI, $ = UI.$, esc = UI.esc;
const LINE = id => ML.LINES.find(l => l.id === id);
const still = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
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

/* the player, in the game's dialog; closing it pauses the video, then goes back where it came from (opt.back) */
UI.ride = function (line, opt = {}) {
  const L = LINE(line); if (!L || !RIDES[line]) return;
  const n = ML.LINES.indexOf(L) + 1, cues = (ML.RIDE_CUES && ML.RIDE_CUES[line]) || [];
  const board = !opt.back && nextOf(line); /* from a chapter intro, the way on is the chapter's own button */
  UI.modal(`<div class="ride" style="--lc:${L.color}"><div class="rhead"><div><span class="eyebrow"><i class="ldot"></i>The one-minute ride · line ${n} of ${ML.LINES.length}</span><h3>${esc(L.name)}</h3></div><button type="button" class="btn" data-ride="close">${esc(opt.backLabel || 'Close')}</button></div>
    <div class="rvid"><video controls playsinline preload="metadata" poster="${RIDES[line]}" aria-label="${esc(`The ${L.name} line, explained by Mayor Hedley`)}"><source src="assets/video/${line}.mp4" type="video/mp4"></video>
    <div class="rend" hidden><p><b>That was the ${esc(L.name)} line.</b>${board ? ` Its next station is ${esc(board.title)}.` : ''}</p><div class="row"><button type="button" class="btn" data-ride="again">Watch again</button>${board ? `<button type="button" class="btn red" data-ride="board" data-id="${esc(board.id)}">Board ${esc(board.title)}</button>` : ''}</div></div>
    <div class="rfail" hidden><p><b>This copy of the game has no videos.</b> They play on Mainline's website, or when you open the game from its full folder.</p></div></div>
    ${cues.length ? `<details class="rtrans"><summary>Read what Hedley says</summary>${transcript(cues)}</details>` : ''}
    <p class="note">${cues.length ? 'Captions are on; the player’s own buttons switch them off, go full screen or change the speed.' : 'The player’s own buttons go full screen or change the speed.'} Hedley’s voice was made with ElevenLabs.</p></div>`, () => { const v = $('#mbox video'); if (v) v.pause(); if (opt.back) opt.back(); });
  const box = $('#mbox'), v = box.querySelector('video'), fail = () => { v.hidden = true; box.querySelector('.rfail').hidden = false; };
  v.querySelector('source').addEventListener('error', fail); v.addEventListener('error', fail);
  /* the captions come from js/ride-captions.js (a browser will not load a .vtt file from file://) */
  if (cues.length && v.addTextTrack && window.VTTCue) { const t = v.addTextTrack('captions', 'English', 'en'); for (const [a, b, text] of cues) t.addCue(new VTTCue(a, b, text)); t.mode = 'showing'; }
  v.addEventListener('ended', () => {
    (seen().rides = seen().rides || {})[line] = 1; UI.save();
    const end = box.querySelector('.rend'); end.hidden = false; UI.focusIn(end.querySelector('.btn.red') || end.querySelector('.btn'));
  });
  v.addEventListener('play', () => { box.querySelector('.rend').hidden = true; });
  if (!still()) v.play().catch(() => { /* the browser wants a click on the player first */ });
};

/* the Field guide's Videos tab: the seven rides, in line order */
UI.renderRides = function (el, q = '') {
  const list = ML.LINES.filter(L => RIDES[L.id] && (!q || `${L.name} ${strip(ML.CHAPTERS && ML.CHAPTERS[L.id] && ML.CHAPTERS[L.id].idea)}`.toLowerCase().includes(q)));
  el.innerHTML = list.length ? `<p class="lede" style="margin:0 0 14px">One video for each line of the network, about a minute each, narrated by Mayor Hedley: the idea, the commands, and what they do to the map. Hedley’s voice was made with ElevenLabs.</p>
    <div class="rides">${list.map(L => { const ch = ML.CHAPTERS && ML.CHAPTERS[L.id], idea = ch ? strip(ch.idea).split(/(?<=[.!?])\s/)[0] : ''; return `<button type="button" class="rcard" data-ride="${L.id}" style="--lc:${L.color}"><span class="rpic"><img src="${RIDES[L.id]}" alt="" decoding="async" loading="lazy" onerror="this.remove()"><span class="rplay">${PLAY}</span></span><span class="rtxt"><span class="eyebrow"><i class="ldot"></i>Line ${ML.LINES.indexOf(L) + 1}${watched(L.id) ? `<span class="rseen">${TICK}Watched</span>` : ''}</span><b>${esc(L.name)}</b><small>${esc(idea)}</small></span></button>`; }).join('')}</div>`
    : '<p>No video matches. Try another word, or clear the search.</p>';
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-ride]'); if (!b) return;
  if (b.dataset.ride === 'close') { UI.close(); return; }
  if (b.dataset.ride === 'again') { const v = $('#mbox video'); if (v) { v.currentTime = 0; v.play().catch(() => {}); } return; }
  if (b.dataset.ride === 'board') { const lv = ML.LEVELS.find(l => l.id === b.dataset.id); UI.close(); if (lv) UI.start(lv, 'level'); return; }
  UI.ride(b.dataset.ride);
});
}
