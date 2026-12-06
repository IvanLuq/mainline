/* Mainline: Watch it. A Git idea played like a short narrated clip, made live by the game's own engine, so it is exact,
   tiny and works offline. A clip is a Field guide card's demo: its "before" commands set up the starting point at once,
   then its "after" commands play one at a time. Each step types its command into a small terminal, prints Git's real
   output, redraws the map (stations slide along, new ones appear) and Mayor Hedley says what changed, in the coach's
   words (UI.snap and UI.explainStep compare the clip's world before and after the step).
   The clip runs in a world of its own, rebuilt from nothing for every step, so a step back is exact. It never touches
   the player's world, records nothing (no UI.record) and changes nothing in the profile.
   Entry points: a Watch it button on every Field guide card that has a demo, and on a station's lesson when its first
   card has one (UI.lessonClip), unless that clip would play every move of the station's own solution. */
{
const ML = window.ML, UI = ML.UI;
const $ = UI.$, esc = UI.esc;
const BL = () => window.BL_CONTENT;
const LINE = id => ML.LINES.find(l => l.id === id) || { name: '', color: '#5b6670' };
const still = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
/* about 2.5 s a step at normal speed (a long caption holds a little longer); the starting point holds a moment first */
const STEP = 2500, START = 1800, SPEEDS = [1, 1.5, 2, 0.5];
const norm = s => String(s).trim().replace(/\s+/g, ' ');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const list = a => a.length <= 1 ? (a[0] || '') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const ICON = {
  play: '<path d="M8 5.2v13.6L18.6 12z"/>',
  pause: '<path d="M6.8 5h3.8v14H6.8zM13.4 5h3.8v14h-3.8z"/>',
  back: '<path d="M5.6 5H8v14H5.6zM18.6 5.2v13.6L9.2 12z"/>',
  next: '<path d="M16 5h2.4v14H16zM5.4 5.2v13.6L14.8 12z"/>',
  again: '<path d="M6.3 8.6A7 7 0 1 1 5 12.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M6.6 3.9 6.3 8.6l4.7.4" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- clips ---------- */
/* a card id, or a clip of your own: { id, title, line, summary, before: [commands], steps: [commands] } */
const clipOf = key => {
  if (key && typeof key === 'object') return Array.isArray(key.steps) && key.steps.length ? Object.assign({ id: 'clip', title: 'Watch it', line: '', summary: '', before: [] }, key) : null;
  const c = BL().cards.find(x => x.id === key);
  return c && c.demo && (c.demo.after || []).length ? { id: c.id, title: c.title, line: c.line, summary: c.summary, before: c.demo.before || [], steps: c.demo.after } : null;
};
UI.clipOf = clipOf;
UI.clipCards = () => BL().cards.filter(c => clipOf(c.id)).map(c => c.id);
/* the clip a lesson offers: its first card's, unless that clip plays every move of the station's own solution */
UI.lessonClip = function (d) {
  const id = ((d && d.learn) || [])[0], clip = id && clipOf(id);
  if (!clip) return null;
  const shown = new Set(clip.steps.map(norm)), moves = (d.solution || []).filter(st => typeof st !== 'string' || UI.isMove(st));
  return moves.length && moves.every(st => typeof st === 'string' && shown.has(norm(st))) ? null : id;
};
UI.watchButton = function (id, opt = {}) {
  const c = clipOf(id); if (!c) return '';
  const how = opt.lesson ? `data-ls="watch" data-clip="${esc(id)}"` : `data-watch="${esc(id)}"`;
  return `<button type="button" class="btn wgo" ${how}><span class="wgi">${icon('play')}</span><span class="wgt"><span>Watch it</span><small>${opt.lesson ? esc(c.title) + ' · ' : ''}${plural(c.steps.length, 'step')}</small></span></button>`;
};

/* the clip's world after its first k steps, rebuilt from nothing (same commands, same hashes), with what each step
   printed and what the last one changed. The same salt as the Field guide's diagrams, so the stations match. */
function build(clip, k) {
  const def = { id: 'watch-' + clip.id, line: clip.line, title: clip.title, goals: [], cwd: '~/demo',
    setup(w) { w.gconfig['user.name'] = 'You'; w.gconfig['user.email'] = 'you@example.com'; w.mkdir('~/demo'); w.shell.cwd = '~/demo'; for (const x of clip.before) w.shell.run(x); } };
  const w = ML.boot(def, { instant: true, salt: 'demo-' + clip.id }), ctx = { level: def }, outs = [];
  let said = [];
  for (let i = 0; i < k; i++) {
    const cmd = clip.steps[i], prompt = w.shell.prompt(), last = i === k - 1, a = last ? UI.snap(w) : null;
    const o = ML.step(w, cmd, ctx) || {}, ok = o.ok !== false;
    w.pump();
    outs.push({ cmd, prompt, lines: o.lines || [], ok });
    if (a) try { said = UI.explainStep(a, UI.snap(w), cmd, ok, w); } catch (e) { console.error('watch: no explanation for', cmd, e); }
  }
  return { w, outs, said };
}
const repoOf = w => { const r = w.shell.repo; return r && r.initialized ? r : null; };

/* ---------- the player ---------- */
let P = null, speed = 0; /* the speed you chose stays for the next clip */
const live = () => !!(P && P.box && P.box.isConnected && !$('#modal').hidden);
const stop = () => { if (!P) return; clearTimeout(P.timer); clearInterval(P.typer); P.timer = P.typer = null; };
const q = s => P.box.querySelector(s);
/* the player let go: closed (its way back is taken), or replaced by another dialog (nothing more to do) */
const drop = () => { if (!P) return; stop(); if (P.ro) P.ro.disconnect(); P = null; };
const closed = () => {
  if (!P) return;
  const back = P.back, from = P.from, id = P.clip.id, ret = UI._ret;
  drop();
  if (!back) { if (from && from.isConnected && from.focus) setTimeout(() => from.focus(), 0); return; }
  back();
  /* the page you came back to (the card, the lesson) keeps the way back it had, and the focus goes to the Watch it
     button that opened the clip, not to the page's first button: now, and again once the page has set its own focus */
  UI._ret = ret;
  const opener = () => $('#modal').hidden ? null : [...document.querySelectorAll('#mbox [data-watch], #mbox [data-clip]')].find(b => (b.dataset.watch || b.dataset.clip) === id);
  const put = () => { const b = opener(); if (b && document.activeElement !== b) b.focus(); };
  put(); setTimeout(put, 60);
};

UI.watch = function (key, opt = {}) {
  const clip = clipOf(key); if (!clip) return false;
  drop();
  const n = clip.steps.length, L = LINE(clip.line);
  /* every step is built once, up front: the map is fitted to all of them, and stepping back and forth is instant */
  const steps = []; for (let k = 0; k <= n; k++) steps.push(build(clip, k));
  P = { clip, n, steps, at: 0, playing: false, timer: null, typer: null, hold: 0, typed: 0, cap: 0, w: null, drawn: false, back: opt.back || null, from: document.activeElement, box: null, ro: null, frame: '', view: null };
  const leave = opt.backLabel || 'Close';
  /* the way out sits under the controls; on a phone it moves up beside the title, so the controls keep one row */
  UI.modal(`<div class="watch" style="--lc:${L.color}">
    <div class="whead"><div><span class="eyebrow"><i class="ldot"></i>Watch it${L.name ? ' · ' + esc(L.name) : ''}</span><h3>${esc(clip.title)}</h3>${clip.summary ? `<p class="wsum">${esc(clip.summary)}</p>` : ''}</div><button type="button" class="btn wx" data-wv="close" aria-label="${esc(leave)}">${opt.back ? 'Back' : 'Close'}</button></div>
    <div class="wmap" id="wmap" style="overflow:hidden"><div class="wfit" style="position:absolute;left:0;top:0"><svg id="wgraph" role="img" aria-label="The map of this clip: ${esc(clip.title)}"></svg></div></div>
    <div class="wfiles" id="wfiles" hidden></div>
    <div class="wlow"><div class="wterm" role="region" aria-label="Terminal"><div class="tout" id="wout"></div></div><div class="wcap" id="wcap" aria-live="polite" aria-atomic="true"></div></div>
    <div class="wbar" role="group" aria-label="Steps">${clip.steps.map((c, i) => `<button type="button" class="wseg" data-wgo="${i + 1}" aria-label="Step ${i + 1}: ${esc(c)}" title="${esc(c)}"><i></i></button>`).join('')}</div>
    <div class="wctl"><div class="wbtns">
      <button type="button" class="wb" data-wv="restart" aria-label="Restart" title="Restart">${icon('again')}</button>
      <button type="button" class="wb" data-wv="back" aria-label="Back one step" title="Back one step (←)">${icon('back')}</button>
      <button type="button" class="wb wplay" data-wv="play" aria-label="Play" title="Play (Space)">${icon('play')}</button>
      <button type="button" class="wb" data-wv="next" aria-label="Forward one step" title="Forward one step (→)">${icon('next')}</button>
    </div><span class="wstep" id="wstep"></span><span class="wfill"></span>
    <button type="button" class="wb wspeed" data-wv="speed" title="Playback speed"></button>
    <button type="button" class="btn wclose" data-wv="close">${esc(leave)}</button></div>
  </div>`, closed);
  P.box = $('#mbox .watch');
  const box = q('#wmap');
  fit();
  /* the map takes the room the rest leaves: fit it again when that changes (a turned phone, a resized window) */
  if (window.ResizeObserver) { P.ro = new ResizeObserver(() => { if (!live() || !P.w) return; if (frameOf(box) !== P.frame) { fit(); map(P.w, true); } else view(); }); P.ro.observe(box); }
  show(0, false);
  /* the dialog focuses its first button, a step of the bar: hand the focus to Play, and show the dialog from the top */
  setTimeout(() => { if (!live()) return; q('.wplay').focus({ preventScroll: true }); $('#mbox').scrollTop = 0; }, 40);
  /* it plays by itself, unless you asked your system for less motion: then it waits for you */
  if (!still()) { P.playing = true; schedule(START); ctl(); }
  return true;
};
UI.watchState = () => P ? { id: P.clip.id, at: P.at, n: P.n, playing: P.playing, failed: P.failed } : null;

/* go to step k (0 is the starting point); typed: type its command first, as a person would */
function show(k, typed) {
  if (!live()) { drop(); return; }
  stop();
  k = Math.max(0, Math.min(P.n, k));
  const b = P.steps[k], typing = typed && k > 0 && !still();
  P.at = k; P.w = b.w; P.typed = 0; P.failed = b.outs.filter(o => !o.ok).length;
  term(b, typing); bar(); ctl();
  if (!typing) return land(b);
  /* a quick typist: under a second for any command, letters counted from the clock so a slow timer never drags it */
  const el = q('#wout .typing .tx'), cmd = b.outs[k - 1].cmd, per = Math.max(14, Math.min(42, 760 / cmd.length)) / speedOf(), t0 = performance.now();
  P.typed = per * cmd.length;
  P.typer = setInterval(() => {
    if (!live()) { drop(); return; }
    const i = Math.min(cmd.length, Math.ceil((performance.now() - t0) / per));
    el.textContent = cmd.slice(0, i);
    if (i >= cmd.length) { clearInterval(P.typer); P.typer = null; land(b); }
  }, 16);
}
/* the command has run: its output, the map, what changed */
function land(b) {
  /* the map last: it is fitted to the room the terminal, the files and the caption leave it */
  term(b, false); files(b.w); caption(b); map(b.w);
  if (P.playing) schedule(P.at ? undefined : START); else { bar(); ctl(); }
}
function schedule(ms) {
  clearTimeout(P.timer); P.timer = null;
  if (P.at >= P.n) { P.playing = false; bar(); ctl(); return; }
  const hold = ms != null ? ms : Math.max(1200, STEP - P.typed * speedOf() + Math.max(0, P.cap - 90) * 16);
  P.hold = Math.round(hold / speedOf());
  P.timer = setTimeout(() => { P.timer = null; show(P.at + 1, true); }, P.hold);
  bar(); ctl();
}
const speedOf = () => SPEEDS[speed];
function toggle() {
  if (P.playing) { P.playing = false; const mid = !!P.typer; stop(); if (mid) show(P.at, false); else { bar(); ctl(); } return; }
  P.playing = true;
  if (P.at >= P.n) show(0, false); else show(P.at + 1, true);
}
function go(k) { P.playing = false; show(k, k === P.at + 1); }

/* ---------- drawing ---------- */
const segCls = c => c.startsWith('c-') || c === 'pp' || c === 'pb' ? c : 'c-' + c;
const lineHtml = l => `<div class="l">${l.map(([c, t]) => `<span${c ? ` class="${segCls(c)}"` : ''}>${esc(t)}</span>`).join('')}</div>`;
function term(b, typing) {
  const out = q('#wout');
  let h = P.clip.before.length ? `<div class="l c-dim">(Mainline: Already run, to set up the starting point:)</div>${P.clip.before.map(c => `<div class="l c-dim">$ ${esc(c)}</div>`).join('')}` : '';
  b.outs.forEach((o, i) => {
    const t = typing && i === b.outs.length - 1;
    h += `<div class="l cmd${t ? ' typing' : ''}"><span class="pp">${esc(o.prompt.path)}</span>${o.prompt.git ? `<span class="pb"> (${esc(o.prompt.git)})</span>` : ''}<span class="c-head"> $ </span><span class="tx">${t ? '' : esc(o.cmd)}</span></div>`;
    if (!t) h += o.lines.map(lineHtml).join('');
  });
  out.innerHTML = h; out.scrollTop = out.scrollHeight;
}
const EMPTY = r => r ? 'No commits yet: the first commit builds the first station.' : 'Not a repository yet.';
function map(w, quiet) {
  const svg = q('#wgraph'), r = repoOf(w);
  ML.graph.draw(svg, r, { noAnim: quiet || !P.drawn, empty: EMPTY(r) });
  P.drawn = true; view();
}
/* The whole map is always in view. Every step of the clip is drawn once, unseen, into one frame (the same frame the
   clip then plays in, so stations keep their places), and the box shows everything those drawings covered, ghost
   stations and labels included: at full size when it fits, scaled down (never up) when the box is smaller. */
const frameOf = box => box.clientWidth < 560 ? 'near' : 'wide';
function fit() {
  const box = q('#wmap'), holder = q('.wfit'), svg = q('#wgraph');
  let cols = 1, lanes = 1;
  for (const b of P.steps) { const r = repoOf(b.w); if (r) { const l = ML.graph.layout(r); cols = Math.max(cols, l.cols); lanes = Math.max(lanes, l.lanes); } }
  /* the frame is as wide and tall as the biggest step needs; on a phone, under 560 px, so the stations stand closer */
  holder.style.width = (frameOf(box) === 'near' ? 559 : Math.max(560, 260 + (cols - 1) * 116)) + 'px'; holder.style.height = (124 + 150 * lanes) + 'px';
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const b of P.steps) {
    const r = repoOf(b.w);
    ML.graph.draw(svg, r, { noAnim: true, empty: EMPTY(r) });
    const bb = svg.getBBox();
    if (bb.width || bb.height) { x0 = Math.min(x0, bb.x); y0 = Math.min(y0, bb.y); x1 = Math.max(x1, bb.x + bb.width); y1 = Math.max(y1, bb.y + bb.height); }
  }
  delete svg._pos; P.drawn = false; P.frame = frameOf(box);
  const pad = 18;
  P.view = x1 > x0 ? { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad } : null;
  /* the box asks for the height the map needs at full size; on a short screen it gives way, and the map scales */
  if (P.view) box.style.height = Math.ceil(Math.max(180, P.view.h)) + 'px';
}
function view() {
  const box = q('#wmap'), svg = q('#wgraph'), v = P.view, bw = box.clientWidth, bh = box.clientHeight;
  if (!v || !bw || !bh) return;
  const s = Math.min(1, bw / v.w, bh / v.h), vw = bw / s, vh = bh / s;
  svg.setAttribute('viewBox', `${(v.x + v.w / 2 - vw / 2).toFixed(1)} ${(v.y + v.h / 2 - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`);
  svg.style.width = bw + 'px'; svg.style.height = bh + 'px';
}
/* the Files panel's idea, small: shown only when the clip's repository has files */
function files(w) {
  const el = q('#wfiles'), r = repoOf(w);
  const H = r ? r.headTree() : {}, I = r ? r.index : {}, W = r ? r.work : {}, paths = r ? ML.uni(H, I, W) : [];
  if (!paths.length) { el.hidden = true; el.innerHTML = ''; return; }
  const state = p => r.conflicts[p] ? 'conflict' : p in H && !(p in I) ? 'deleted, staged' : !(p in I) ? 'untracked' : !(p in W) ? 'deleted' : W[p] !== I[p] ? 'modified' : I[p] !== H[p] ? (p in H ? 'staged' : 'new, staged') : 'committed';
  el.hidden = false;
  el.innerHTML = `<span class="eyebrow">Files</span>${paths.slice(0, 6).map(p => `<span class="wf" data-state="${esc(state(p).split(',')[0])}"><code>${esc(p)}</code>${esc(state(p))}</span>`).join('')}${paths.length > 6 ? `<span class="wf">and ${paths.length - 6} more</span>` : ''}`;
}
function opening(w) {
  const r = repoOf(w), n = P.n, watch = `Watch what ${n === 1 ? 'one command does' : plural(n, 'command') + ' do'}.`;
  if (!r) return `We start in a plain folder: Git is not tracking anything yet. ${watch}`;
  const st = r.reachable().size, lines = Object.keys(r.branches);
  if (!st) return `We start with a new repository: Git is ready, but there are no stations yet. ${watch}`;
  const where = r.HEAD.b ? `you are on ${r.HEAD.b}` : `you are on station ${String(r.head()).slice(0, 7)} itself, not on a line`;
  return `We start with ${plural(st, 'station')} on ${lines.length === 1 ? 'one line, ' + lines[0] : lines.length + ' lines, ' + list(lines)}. The red pin is HEAD: ${where}. ${watch}`;
}
function caption(b) {
  const k = P.at, o = b.outs[k - 1];
  let text, expr = 'smile';
  if (!k) text = opening(b.w);
  else if (!o.ok) {
    /* a refusal says why; a conflict is no refusal: Git stopped to ask, and the coach says what to do (as in the game) */
    const out = o.lines.map(l => l.map(x => x[1]).join('')).join('\n'), conflict = /CONFLICT/.test(out);
    expr = conflict ? 'think' : 'oops';
    text = (!conflict && UI.explainFail && UI.explainFail(out)) || b.said.slice(0, 2).join(' ') || 'Git refused that command: its output says why.';
  }
  else { const said = b.said.slice(0, 2); text = said.length ? said.join(' ') : quiet(b, o.cmd); if (k === P.n) expr = 'cheer'; }
  text = clipWords(text);
  P.cap = text.length;
  const where = k ? `Step ${k} of ${P.n}: ${o.cmd}.` : `${P.clip.title}: the starting point.`;
  q('#wcap').innerHTML = `<span class="sr">${esc(where)} </span>${UI.hedSay(`<p>${esc(text)}</p>`, expr, 'wsay')}`;
}
/* a step the coach has no words for: a look-only command, or (in a conflict) a file rewritten by hand */
function quiet(b, cmd) {
  if (!UI.isMove(cmd)) return 'Nothing on the map changed: that command only looks around.';
  const r = repoOf(b.w), fixed = r ? Object.keys(r.conflicts).filter(p => r.conflicts[p] && r.work[p] != null && !ML.hasMarkers(r.work[p])) : [];
  if (fixed.length) return `No more conflict markers in ${list(fixed)}: it holds the text you chose. Now git add ${fixed.length > 1 ? 'them' : 'it'} to mark the conflict resolved.`;
  return 'Nothing on the map changed.';
}
/* the coach speaks about the play screen; the clip has no Files panel to click, so those words change */
const WORDS = [
  [' Your files show as untracked (?) in the Files panel until you add them.', ' Your files stay untracked until you add them.'],
  ['Click it in the Files panel, keep the text you want, then', 'Edit it to keep the text you want, then'],
  [' (the middle column)', '']
];
const clipWords = t => WORDS.reduce((s, [a, b]) => s.split(a).join(b), t);
function bar() {
  P.box.querySelectorAll('.wseg').forEach((s, i) => {
    const next = P.playing && !!P.timer && i === P.at;
    s.classList.toggle('on', i < P.at); s.classList.toggle('wnext', next);
    if (next) s.style.setProperty('--hold', P.hold + 'ms'); else s.style.removeProperty('--hold');
    if (i === P.at - 1) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
  });
}
function ctl() {
  const end = P.at >= P.n, pl = q('[data-wv=play]');
  const k = P.playing ? 'pause' : 'play', label = P.playing ? 'Pause' : end ? 'Play again' : 'Play';
  if (pl.getAttribute('aria-label') !== label) { pl.innerHTML = icon(k); pl.setAttribute('aria-label', label); pl.title = label + ' (Space)'; }
  const off = (sel, v) => { const b = q(sel); if (v) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
  off('[data-wv=back]', P.at === 0); off('[data-wv=next]', end); off('[data-wv=restart]', P.at === 0 && !P.playing);
  q('#wstep').textContent = P.at ? `Step ${P.at} of ${P.n}` : `Start · ${plural(P.n, 'step')}`;
  const sp = q('[data-wv=speed]'), x = speedOf() + '×';
  if (sp.textContent !== x) { sp.textContent = x; sp.setAttribute('aria-label', `Playback speed ${x}`); }
}

/* ---------- controls: buttons, the step bar and the keys ---------- */
document.addEventListener('click', e => {
  const w = e.target.closest('[data-watch]');
  if (w) { const id = w.dataset.watch; UI.watch(id, w.closest('#mbox') ? { back: () => UI.cardModal(id), backLabel: 'Back to the card' } : {}); return; }
  if (!live()) return;
  const s = e.target.closest('#mbox [data-wgo]'); if (s) { go(+s.dataset.wgo); return; }
  const b = e.target.closest('#mbox [data-wv]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
  const a = b.dataset.wv;
  if (a === 'play') toggle();
  else if (a === 'next') go(P.at + 1);
  else if (a === 'back') go(P.at - 1);
  else if (a === 'restart') show(0, false);
  else if (a === 'speed') { speed = (speed + 1) % SPEEDS.length; ctl(); if (P.playing && P.timer) schedule(P.at ? undefined : START); }
  else if (a === 'close') UI.close();
});
/* Space plays and pauses wherever the focus is in the player, the arrows step, Escape closes (app.js) */
document.addEventListener('keydown', e => {
  if (!live() || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
  if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); if (!e.repeat) toggle(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); if (P.at < P.n) go(P.at + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); if (P.at > 0) go(P.at - 1); }
});
document.addEventListener('keyup', e => { if (live() && (e.key === ' ' || e.key === 'Spacebar')) e.preventDefault(); });
}
