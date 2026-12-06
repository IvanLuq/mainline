/* Mainline: theory first, then practice. UI only: it reads ML.LESSONS and ML.CHAPTERS (js/lessons.js) and the world;
   every change to the world still goes through UI.exec and UI.record.
   - A line's first station opens with its chapter intro: what this part of Git is for, its 3D picture, what you will
     be able to do, and the stations ahead. The first time, the line's one-minute ride (js/rides.js) plays before it.
   - The first time you board a station, a short lesson (the idea, the metro picture, its commands, what to watch) and
     a two-question warm-up come before the exercise. The Theory button opens them again.
   - The now bar at the top of the terminal keeps the goal you are on in view, with your moves against par.
   - Night run: a cleared station can be run again from memory, with no map, no Files panel and no hints, within par,
     for a bonus night star. */
{
const ML = window.ML, UI = ML.UI, S = UI.S;
const $ = UI.$, esc = UI.esc;
const LINE = id => ML.LINES.find(l => l.id === id);
const lvOf = id => ML.LEVELS.filter(l => l.line === id);
const seen = () => (S.profile.seen = S.profile.seen || {});
const lessonOf = d => d && ML.LESSONS ? ML.LESSONS[d.id] || null : null;
const chapterOf = id => ML.CHAPTERS ? ML.CHAPTERS[id] || null : null;
const code = d => UI.levelCode ? UI.levelCode(d) : '';
const NIGHT_XP = d => d.boss ? 150 : 60;
const mv = n => `${n} move${n === 1 ? '' : 's'}`;
const WARM_XP = 10;
UI.NIGHT_XP = NIGHT_XP; UI.WARM_XP = WARM_XP;
/* lesson text may hold <p>, <b> and <code>; everything else is shown as text */
const unent = s => String(s == null ? '' : s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const safe = s => esc(unent(s)).replace(/&lt;(\/?)(p|b|code)&gt;/g, '<$1$2>');
const say = (html, pose) => UI.hedSay ? UI.hedSay(html, pose) : html;
const pic = (key, alt) => ML.ART && ML.ART[key] ? `<div class="pimg"><img src="${ML.ART[key]}" alt="${esc(alt)}" decoding="async"></div>` : '';
const guard = () => { $('#mbox').querySelectorAll('.pimg img').forEach(img => { const off = () => img.parentNode.classList.add('none'); if (img.complete && !img.naturalWidth) off(); else img.addEventListener('error', off); }); if (UI.loopPics) UI.loopPics($('#mbox')); };
const focus = sel => setTimeout(() => { const b = $('#mbox').querySelector(sel); if (b) UI.focusIn(b); }, 40);

/* ================= the lesson: chapter intro, learn, warm-up ================= */
let les = null; /* { d, step: 'chapter' | 'learn' | 0 | 1, picks, reopen } while a lesson is open */
const STEPS = ['Learn', 'Warm up', 'Exercise'];
/* another modal may have replaced the lesson (the editor, say): then it no longer listens */
const active = () => les && !$('#modal').hidden && $('#mbox .lesson');
const stepper = at => `<ol class="lsteps" aria-label="This station in three steps">${STEPS.map((t, i) => `<li class="${i < at ? 'done' : i === at ? 'on' : ''}"${i === at ? ' aria-current="step"' : ''}><i></i><span>${t}</span></li>`).join('')}</ol>`;
const wrap = (d, html, cls = '') => `<div class="lesson ${cls}" style="--lc:${LINE(d.line).color}">${html}</div>`;
const closed = () => {
  if (!les) return;
  const d = les.d; les = null;
  (S.profile.lessons = S.profile.lessons || {})[d.id] = 1; UI.save();
  if (S.level !== d || S.screen !== 'play') return;
  UI.renderNow();
  if (!seen().tour && UI.tour) setTimeout(() => { if (S.screen === 'play' && $('#modal').hidden) UI.tour(0); }, 350);
};

UI.lesson = function (d, opt = {}) {
  if (!lessonOf(d)) return false;
  les = { d, step: 'learn', picks: [null, null], reopen: !!opt.reopen };
  const first = lvOf(d.line)[0] === d;
  if (opt.chapter || (!opt.reopen && first && chapterOf(d.line) && !(seen().ch || {})[d.line])) {
    /* the first time, the line's one-minute ride plays first (js/rides.js); closing it or its end brings the chapter */
    if (!opt.chapter && UI.introRide && UI.introRide(d.line, () => { if (les && les.d === d && S.level === d) chapter(); })) return true;
    chapter();
  } else learn();
  return true;
};

function chapter() {
  const d = les.d, L = LINE(d.line), ch = chapterOf(d.line), lv = lvOf(d.line), n = ML.LINES.indexOf(L) + 1;
  les.step = 'chapter';
  (seen().ch = seen().ch || {})[d.line] = 1; UI.save();
  UI.modal(wrap(d, `<div class="chgrid">${pic(ch.art, `The ${L.name} line in 3D`)}<div class="chtext"><span class="eyebrow"><i class="ldot"></i>Line ${n} of ${ML.LINES.length}</span><h3>${esc(L.name)}</h3>${safe(ch.idea)}${UI.rideButton ? UI.rideButton(d.line, 'data-ls="ride"') : ''}</div></div>
    ${say(`<p>${safe(ch.analogy)}</p>`, 'smile')}
    <div class="chcols"><div><h4 class="eyebrow">By the end of this line</h4><ul class="youwill">${ch.youWill.map(t => `<li>${safe(t)}</li>`).join('')}</ul></div>
    <div><h4 class="eyebrow">${lv.length} stations</h4><ol class="chstops">${lv.map(l => `<li class="${l === d ? 'on' : S.profile.done[l.id] ? 'done' : ''}"><i></i><small>${esc(code(l))}</small><span>${esc(l.title)}</span></li>`).join('')}</ol></div></div>
    <div class="row spread"><button class="btn" data-ls="skip">Skip to the exercise</button><button class="btn red" data-ls="learn">Begin with ${esc(code(d))}: ${esc(d.title)}</button></div>`, 'chap'), closed);
  guard(); focus('[data-ls=learn]');
}

function learn() {
  const d = les.d, L = LINE(d.line), ls = lessonOf(d), lv = lvOf(d.line);
  /* the idea played as a short clip (js/watch.js), when the lesson's first card has one that keeps the exercise's secret */
  const clip = UI.lessonClip && UI.watchButton ? UI.lessonClip(d) : null;
  /* the 3D picture of the first idea this station teaches that has one */
  const art = (d.learn || []).map(id => ML.CARD_ART && ML.CARD_ART[id]).find(Boolean);
  les.step = 'learn';
  UI.modal(wrap(d, `${stepper(0)}
    <div class="lhead"><span class="code" style="background:${L.color}">${esc(code(d))}</span><div><span class="eyebrow">${esc(L.name)} · station ${lv.indexOf(d) + 1} of ${lv.length}</span><h3>${esc(d.title)}</h3></div></div>
    <div class="lgrid"><div class="lidea">${safe(ls.idea)}${ls.analogy ? say(`<p>${safe(ls.analogy)}</p>`, 'smile') : ''}</div>
    <div class="lside">${art ? pic(art[0], art[1]) : ''}<h4 class="eyebrow">The commands</h4><ul class="lcmds">${ls.commands.map(([c, t]) => `<li><code>${esc(unent(c))}</code><span>${safe(t)}</span></li>`).join('')}</ul>
    ${ls.watch ? `<div class="lwatch"><h4 class="eyebrow">What to watch</h4><p>${safe(ls.watch)}</p></div>` : ''}
    ${clip ? `<div class="lclip"><h4 class="eyebrow">See it happen</h4>${UI.watchButton(clip, { lesson: true })}</div>` : ''}</div></div>
    <div class="row spread"><button class="btn" data-ls="skip">${les.reopen ? 'Back to the exercise' : 'Skip to the exercise'}</button><button class="btn pri" data-ls="q0">Warm up: two quick questions</button></div>`), closed);
  guard(); focus('[data-ls=q0]');
}

function question(k) {
  const d = les.d, q = lessonOf(d).warmup[k], pick = les.picks[k], last = k === lessonOf(d).warmup.length - 1;
  les.step = k;
  /* a wrong first answer gets one more try before the answer shows; only a right first answer earns xp */
  const tried = (les.tries = les.tries || {})[k] || [];
  const state = i => pick == null ? (tried.includes(i) ? 'wrong' : '') : i === q.answer ? 'right' : i === pick || tried.includes(i) ? 'wrong' : '';
  const gain = les.gain && les.gain[k] ? ` <span class="gain">+${WARM_XP} xp</span>` : '';
  UI.modal(wrap(d, `${stepper(1)}
    <div class="wq"><span class="eyebrow">Warm-up · question ${k + 1} of 2</span><p class="q">${safe(q.q)}</p>
    <div class="choices" role="group" aria-label="Answers">${q.choices.map((c, i) => `<button type="button" data-wq="${i}" class="${state(i)}"${pick != null || tried.includes(i) ? ' disabled' : ''}><span>${'ABC'[i]}</span><span>${safe(c)}</span></button>`).join('')}</div>
    ${pick != null ? `<div class="explain ${pick === q.answer ? 'ok' : 'no'}" role="status"><b>${pick === q.answer ? (tried.length ? 'Right, on the second try.' : 'Right.') : 'Not quite.'}</b> ${safe(q.explain)}${gain}</div>` : tried.length ? '<div class="explain no" role="status"><b>Not quite.</b> Have another go: one more try before I show the answer.</div>' : ''}</div>
    <div class="row spread"><button class="btn" data-ls="${k ? 'q0' : 'learn'}">Back</button><button class="btn ${last ? 'red' : 'pri'}" data-ls="${last ? 'go' : 'q' + (k + 1)}">${last ? (les.reopen ? 'Back to the exercise' : 'Start the exercise') : pick == null ? 'Skip this one' : 'Next question'}</button></div>`), closed);
  focus(pick == null ? `[data-wq]:not([disabled])` : `[data-ls=${last ? 'go' : 'q' + (k + 1)}]`);
}

function answer(i) {
  const k = les.step, d = les.d, q = lessonOf(d).warmup[k];
  if (typeof k !== 'number' || les.picks[k] != null) return;
  const tried = (les.tries = les.tries || {})[k] = les.tries[k] || [];
  if (tried.includes(i)) return;
  if (i !== q.answer && !tried.length && q.choices.length > 2) { tried.push(i); question(k); return; } // one more try
  les.picks[k] = i;
  /* a right first answer earns a little xp, once per question */
  const W = (S.profile.warm = S.profile.warm || {}), got = W[d.id] = W[d.id] || [0, 0];
  if (i === q.answer && !tried.length && !got[k]) { got[k] = 1; (les.gain = les.gain || [])[k] = 1; UI.addXP(WARM_XP); UI.save(); }
  question(k);
}

document.addEventListener('click', e => {
  if (!active()) return;
  const w = e.target.closest('[data-wq]'); if (w && !w.disabled) return answer(+w.dataset.wq);
  const b = e.target.closest('[data-ls]'); if (!b) return;
  const a = b.dataset.ls;
  if (a === 'learn') learn(); else if (a === 'q0') question(0); else if (a === 'q1') question(1); else if (a === 'skip' || a === 'go') UI.close();
  /* the clip takes the lesson's place for a moment; closing it brings the lesson back */
  else if (a === 'watch' && UI.watch) UI.watch(b.dataset.clip, { back: learn, backLabel: 'Back to the lesson' });
  /* the line's one-minute video (js/rides.js), and back to the chapter */
  else if (a === 'ride' && UI.ride) UI.ride(les.d.line, { back: () => { chapter(); setTimeout(() => { const r = $('#mbox [data-ls=ride]'); if (r) UI.focusIn(r); }, 60); }, backLabel: 'Back to the line' });
});
document.addEventListener('keydown', e => {
  if (!active() || typeof les.step !== 'number' || e.metaKey || e.ctrlKey || e.altKey) return;
  const i = '123'.indexOf(e.key) >= 0 ? '123'.indexOf(e.key) : 'abc'.indexOf(e.key.toLowerCase());
  if (e.key.length === 1 && i >= 0 && les.picks[les.step] == null) { e.preventDefault(); answer(i); }
});

/* ================= the now bar: the goal you are on, at the top of the terminal ================= */
UI.renderNow = function () {
  const bar = $('#nowbar'); if (!bar) return;
  const d = S.level;
  if (!d || !S.w || !d.goals.length) { bar.hidden = true; return; }
  const res = S.goals || [], k = res.findIndex(v => !v), m = d.goals.length, n = UI.moves(), par = UI.parOf(d), done = S.completed || (res.length && k < 0);
  const tag = S.night ? 'Night run · ' : '';
  bar.hidden = false;
  bar.classList.toggle('done', !!done);
  /* once it is cleared, the way on stays here after the clear ticket is closed */
  const nx = S.kind === 'level' ? ML.LEVELS[d.index + 1] : null, arrow = ' <span aria-hidden="true">→</span>';
  const cont = !S.completed || S.night ? ''
    : S.kind === 'yard' ? `<button class="btn red ncont" data-go="yard">Next puzzle${arrow}</button>`
    : S.kind !== 'level' ? ''
    : nx ? `<button class="btn red ncont" data-go="${esc(nx.id)}" title="Next: ${esc(nx.title)}">Next station${arrow}</button>`
    : UI.allDone && UI.allDone() ? `<button class="btn red ncont" data-go="finale">See the finale${arrow}</button>`
    : `<button class="btn red ncont" data-go="map">Network map${arrow}</button>`;
  bar.innerHTML = `<i class="npin" aria-hidden="true"></i><span class="nt"><small>${tag}${done ? 'Station clear' : `Goal ${k + 1} of ${m}`}</small><span>${done ? 'Every goal is met.' : esc(d.goals[Math.max(0, k)][0])}</span></span>`
    + `<span class="nmv" title="Moves so far, and par for three stars">${n} move${n === 1 ? '' : 's'} · par ${par}</span>${cont}`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('#nowbar [data-go]'); if (!b) return;
  const go = b.dataset.go;
  if (go === 'yard') UI.newPuzzle(); else if (go === 'map') UI.show('map'); else if (go === 'finale') UI.finale(0); else UI.start(UI.levelById(go), 'level');
});
const after0 = UI.afterChange;
UI.afterChange = function () { const r = after0.apply(this, arguments); UI.renderNow(); return r; };
document.addEventListener('click', e => { if (e.target.closest('#b-theory')) UI.lesson(S.level, { reopen: true }); });

/* ================= Night run: the bonus star ================= */
const MOON = '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/></svg>';
const nightStar = on => `<svg viewBox="0 0 24 24" class="nstar ${on ? 'on' : 'off'}" aria-label="${on ? 'Night star earned' : 'No night star yet'}"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" stroke-width="1.2"/></svg>`;
UI.nightStar = nightStar;
/* what the clear ticket offers once a station is cleared */
UI.nightOffer = function (d) {
  const done = S.profile.done[d.id];
  if (!done || S.kind !== 'level') return '';
  if (done.night) return `<div class="nightoff got">${nightStar(true)}<span><b>Night star earned.</b> You have cleared this station from memory.</span></div>`;
  return `<div class="nightoff">${MOON}<span><b>Bonus star: replay it from memory.</b> The night run starts this station again with no map, no Files panel and no hints. Clear it in ${mv(UI.parOf(d))} or fewer for a night star and ${NIGHT_XP(d)} xp. The run you just finished is kept: leave the night run to get it back.</span><button class="btn" data-night="${d.id}">Replay from memory</button></div>`;
};
/* The night run starts the station again, so it keeps the run the player had (S.dayRun, saved with the session):
   leaving the night run brings that run back, with the lights on. */
const runOf = () => ({ history: S.history.slice(), times: S.times.slice(), now: S.w.fakeNow, hints: S.hints, sol: S.sol, completed: S.completed });
UI.nightRun = function (d) {
  const keep = S.night ? S.dayRun : S.kind === 'level' && S.w && S.level && S.level.id === d.id && S.history.length ? runOf() : null;
  S.nightNext = true; UI.close();
  const r = UI.start(d, 'level');
  if (r !== false) { S.dayRun = keep; sky(); UI.save(); }
  return r;
};
UI.leaveNight = function () {
  if (!S.night || S.kind !== 'level') return;
  const back = S.dayRun, r = UI.start(S.level, 'level', back ? Object.assign({}, back) : undefined);
  if (r !== false) UI.print([[['c-say', back ? '(Mainline: Lights on. This is your run from before the night run.)' : '(Mainline: Lights on. The station starts again with the map and hints.)']]]);
  return r;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-night]'); if (b) UI.nightRun(UI.levelById(b.dataset.night));
  if (e.target.closest('#b-day')) UI.leaveNight();
});
const snap0 = UI.snapshot;
UI.snapshot = function () { const d = snap0.apply(this, arguments); if (d && d.sess && S.night && S.dayRun) d.sess.day = S.dayRun; return d; };

const sky = () => {
  const box = $('#nightsky'), on = !!S.night;
  $('#s-play').classList.toggle('night', on);
  const lv = $('#b-day'); if (lv) lv.hidden = !on;
  if (box) box.innerHTML = on ? `<div class="nsbox">${MOON}<b>Night run</b><p>The map and the Files panel are dark tonight, and there are no hints. Picture the lines in your head, and ask Git instead: <code>git status</code>, <code>git log --oneline --graph --all</code>. Looking is free.</p><p class="par">Clear every goal in ${mv(UI.parOf(S.level))} or fewer for the night star.</p>${S.dayRun ? '<p>Your earlier run is kept: leave the night run to get it back.</p>' : ''}</div>` : '';
};
const nightFor = (def, kind, restore) => kind === 'level' && !!S.profile.done[def.id] && (restore ? !!restore.night : !!S.nightNext);
/* after a station is boarded: the night sky, the Theory button, the lesson the first time, the now bar */
const boarded = (def, kind, restore) => {
  sky();
  if (S.night && !restore) UI.print([[['c-tip', `(Mainline: Night run. No map, no Files panel, no hints: look around with git status and git log, which are free. Par ${UI.parOf(def)}.)`]]]);
  const th = $('#b-theory'); if (th) th.hidden = !(kind === 'level' && lessonOf(def)) || S.night;
  if (kind === 'level' && !restore && !S.night && lessonOf(def) && !S.profile.done[def.id] && !(S.profile.lessons || {})[def.id]) UI.lesson(def);
  UI.renderNow();
};
const start1 = UI.start;
UI.start = function (def, kind, restore) {
  const was = S.night;
  S.night = nightFor(def, kind, restore);
  S.nightNext = false;
  const r = start1.apply(this, arguments);
  if (r === false) { S.night = was; return r; }
  if (!S.night) S.dayRun = null; else if (restore) S.dayRun = restore.day || null;
  boarded(def, kind, restore);
  return r;
};
/* the game brings back the station you were on before this file loads: catch up with it */
if (UI.restored && S.level && S.w) { S.night = nightFor(S.level, S.kind, UI.restored); S.dayRun = S.night ? UI.restored.day || null : null; boarded(S.level, S.kind, UI.restored); }
const restart0 = UI.restart;
UI.restart = function () { S.nightNext = !!S.night; return restart0.apply(this, arguments); };
const hint0 = UI.nextHint, sol0 = UI.showSolution;
const dark = () => { UI.print([[['c-dim', '(Mainline: No hints on a night run. git status and git log --oneline --graph --all show where you are, and looking is free.)']]]); };
UI.nextHint = function () { return S.night ? dark() : hint0.apply(this, arguments); };
UI.showSolution = function () { return S.night ? dark() : sol0.apply(this, arguments); };
const explain0 = UI.explainOn;
if (explain0) UI.explainOn = () => !S.night && explain0();

const win0 = UI.win;
UI.win = function () {
  if (!S.night || S.kind !== 'level') return win0.apply(this, arguments);
  S.completed = true;
  const d = S.level, n = UI.moves(), par = UI.parOf(d), badgesBefore = UI.badges();
  const done = S.profile.done[d.id] || (S.profile.done[d.id] = { stars: 1, cmds: n, t: Date.now() });
  const ok = n <= par, first = ok && !done.night, xp = first ? NIGHT_XP(d) : 0;
  if (first) { done.night = 1; UI.addXP(xp); }
  UI.save(); UI.checkBadges(badgesBefore);
  /* the lights come back on: see the network you just built in the dark */
  S.night = false; sky(); UI.renderGraph(); UI.renderFiles(); UI.renderNow(); UI.save();
  const next = ML.LEVELS[d.index + 1];
  const words = !ok ? `All goals met in ${n} moves, but par is ${par}. Run it again with fewer moves for the night star.`
    : first ? 'Cleared in the dark, from memory. That is how Git looks on a real terminal: no map, just the commands.'
    : 'Cleared in the dark again. The night star is already yours.';
  const hed = UI.hedley ? UI.hedley(ok ? 'cheer' : 'think', 'ched') : '';
  setTimeout(() => UI.modal(`<div class="clear">${hed}<div class="cbody">${UI.hedSay ? UI.hedSay(`<p>${esc(words)}</p>`, ok ? 'cheer' : 'think', 'cfig') : ''}<div class="ticket night"><div class="stamp">NIGHT RUN</div><h3>${esc(d.title)}</h3><div class="stars">${nightStar(ok)}</div><div>${xp ? `<span class="xp">+${xp} xp</span> · ` : ''}${n} move${n === 1 ? '' : 's'}, par ${par}</div></div></div></div>
    <div class="row">${ok ? (next ? `<button class="btn red" data-act="next" data-id="${next.id}">Next: ${esc(next.title)}</button>` : '') : `<button class="btn red" data-night="${d.id}">Run it again</button>`}<button class="btn" data-act="stay">Keep exploring here</button><button class="btn" data-act="map">Network map</button></div>`), 450);
};
}
