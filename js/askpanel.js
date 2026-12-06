/* Mainline: Ask Hedley. The top bar's Ask button opens a drawer (a sheet on phones) where the player asks about Git,
   GitHub or the game in their own words, and Mayor Hedley answers from js/ask.js; the terminal's `ask <question>` and
   `hedley <question>` print his short answer. UI only: it reads ML.ask and the world, it never changes the world (a
   command chip only fills the terminal's input). On a station he talks about its idea, never its solution. */
{
const ML = window.ML, UI = ML.UI, S = UI.S;
const $ = UI.$, esc = UI.esc;
const btn = $('#askbtn');
if (typeof ML.ask !== 'function') { if (btn) btn.hidden = true; } else {

const unent = s => String(s == null ? '' : s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const safe = s => esc(unent(s)).replace(/&lt;(\/?)(p|b|code)&gt;/g, '<$1$2>');
const narrow = () => matchMedia('(max-width: 600px)').matches;
const modalOpen = () => !$('#modal').hidden;
/* the station whose idea Hedley may talk about: a level on the play screen, not on a night run (that one is from memory) */
const station = () => S.screen === 'play' && S.kind === 'level' && S.level && S.w && !S.night ? S.level : null;
/* command chips fill the terminal whenever one is on screen */
const canType = () => S.screen === 'play' && !!S.w;

/* ================= the drawer ================= */
const root = document.createElement('div');
root.className = 'askp'; root.id = 'askp'; root.hidden = true;
root.innerHTML = `<div class="askscrim" data-askx></div>
  <section class="askd" role="dialog" aria-modal="true" aria-labelledby="askt" aria-describedby="asksub" tabindex="-1">
    <header class="askh">${UI.hedHead ? UI.hedHead('smile') : ''}<div class="askht"><h2 id="askt">Ask Hedley</h2><p id="asksub">Git, GitHub and the game, answered from the Field guide and the lessons</p></div>
      <button type="button" class="askx" data-askx aria-label="Close Ask Hedley" title="Close (Esc)"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></header>
    <div class="asklog" id="asklog"></div>
    <p class="sr" id="asklive" aria-live="polite"></p>
    <form class="askf" id="askf" autocomplete="off"><label class="sr" for="askq">Your question for Hedley</label><input id="askq" type="text" maxlength="300" enterkeyhint="send" spellcheck="false" placeholder="Ask about Git, GitHub or the game"><button class="btn pri" type="submit">Ask</button></form>
  </section>`;
document.body.appendChild(root);
if (btn && UI.hedHead) btn.insertAdjacentHTML('afterbegin', UI.hedHead('smile'));

const log = [];
let opener = null;

function suggestions() {
  const st = station();
  if (st) {
    const ls = ML.LESSONS && ML.LESSONS[st.id], cards = (st.learn || []).map(id => window.BL_CONTENT.cards.find(c => c.id === id)).filter(Boolean);
    const cmd = ls && ls.commands && ls.commands[0] ? unent(ls.commands[0][0]).replace(/\s*<.*$/, '').trim() : '';
    const out = ['How do I do this station?', ...cards.slice(0, 2).map(c => c.title)];
    if (cmd && !out.some(s => s.includes(cmd))) out.push(`What does ${cmd} do?`);
    out.push('How are stars counted?');
    return out.slice(0, 5);
  }
  return ['How do I undo my last commit?', 'What is the staging area?', 'Merge vs rebase', 'How do I save my progress?', 'What does the dotted line on the map mean?'];
}
function greeting() {
  const st = station();
  if (st) return `<p>You’re at <b>${esc(st.title)}</b>. Ask me about its idea, a command, or anything else about Git, GitHub and the game.</p><p>I won’t give the solution away: that’s what the hints are for.</p>`;
  if (S.screen === 'play' && S.night) return '<p>This is a night run, from memory, so I’ll keep quiet about this station. Ask me anything else about Git, GitHub or the game.</p>';
  return '<p>I’m Hedley. Ask me anything about Git, GitHub or Mainline itself, in your own words.</p><p>I answer from the Field guide, the lessons and my notes on the game.</p>';
}
/* commands, flags and refs in Hedley's sentences are set as code, the way the Field guide sets them */
const SUB2 = '(?: (?:pop|list|apply|drop|push|show|good|bad|start|reset|add|remove|rename|set-url|continue|abort|skip|login|status|create|view|merge|checkout|review|checks|sync|fork|clone|close|run|rerun|download)(?![\\w-]))?';
const CODE = new RegExp(`\\b(?:git|gh) [a-z][a-z-]*${SUB2}(?: (?:--?[a-z][\\w-]*(?:=[^\\s,;]+)?|<[^<>\\s]+>|"[^"]*"|HEAD(?:[~^]\\d*|@\\{\\d+\\})*|[\\w.-]+\\/[\\w.-]+|[a-f0-9]{7,}|(?:origin|upstream|main)(?![\\w/-])))*` +
  '|(?<![\\w-])--?[a-z][\\w-]*(?:=[^\\s,;]+)?(?![\\w-])|\\bHEAD(?:~\\d*|\\^\\d*|@\\{\\d+\\})+|\\b(?:origin|upstream)\\/[\\w.-]+|<[a-z][\\w-]*>|(?<![\\w/])\\.git(?:ignore|attributes|modules)?\\b', 'g');
const rich = t => {
  let out = '', i = 0; t = String(t || '');
  for (const m of t.matchAll(CODE)) { const s = m[0].replace(/[.,;:]+$/, ''); out += esc(t.slice(i, m.index)) + `<code>${esc(s)}</code>`; i = m.index + s.length; }
  return out + esc(t.slice(i));
};
const label = s => s.type === 'lesson' ? `Lesson: ${s.title}` : s.type === 'chapter' ? `The ${s.title} line` : s.title;
function bubble(a) {
  const typing = canType();
  const cmds = a.commands.length ? `<ul class="askcmds" aria-label="Commands">${a.commands.map(([c, t]) => `<li>${typing
    ? `<button type="button" class="askcmd" data-cmd="${esc(c)}" title="Put it in the terminal"><code>${esc(c)}</code></button>`
    : `<code class="askcode">${esc(c)}</code>`}${t ? `<span>${rich(t)}</span>` : ''}</li>`).join('')}</ul>` : '';
  const pit = a.pitfall ? `<p class="askpit"><b>Watch out:</b> ${rich(a.pitfall)}</p>` : '';
  const act = a.action ? `<p class="askact"><button type="button" class="btn" ${a.action.act === 'save-copy' ? 'data-save="copy"' : `data-askact="${esc(a.action.act)}"`}>${esc(a.action.label)}</button></p>` : '';
  const links = a.sources.filter(s => s.type !== 'faq');
  const src = links.length ? `<p class="asksrc"><span>From</span> ${links.map(s => `<button type="button" class="asklink" data-src="${esc(s.type)}" data-id="${esc(s.id)}">${esc(label(s))}</button>`).join('')}</p>`
    : a.kind === 'game' ? '<p class="asksrc"><span>From my notes on the game</span></p>' : '';
  const rel = a.related.length ? `<div class="askrel"><span>${a.kind === 'unknown' ? 'Closest topics' : 'Related'}</span>${a.related.map(s => `<button type="button" class="askchip" data-topic="${esc(s.type + ':' + s.id)}">${esc(label(s))}</button>`).join('')}</div>` : '';
  const body = `<h3 class="askti">${esc(a.title)}</h3>${a.paragraphs.map(p => `<p>${rich(p)}</p>`).join('')}${cmds}${pit}${act}${src}${rel}`;
  return UI.hedSay ? UI.hedSay(body, a.kind === 'unknown' ? 'think' : 'smile', 'askans') : `<div class="askans hbub">${body}</div>`;
}
const entry = e => e.me != null ? `<div class="askme"><p>${esc(e.me)}</p></div>` : bubble(e.a);
function render() {
  $('#asklog').innerHTML = (UI.hedSay ? UI.hedSay(greeting(), 'smile', 'askgreet') : `<div class="hbub">${greeting()}</div>`)
    + `<div class="asksug" role="group" aria-label="Try asking">${suggestions().map(s => `<button type="button" class="askchip" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`
    + log.map(entry).join('');
}
const spoken = a => [a.title + '.', ...a.paragraphs, a.pitfall ? 'Watch out: ' + a.pitfall : '', a.related.length && a.kind === 'unknown' ? 'Closest topics: ' + a.related.map(s => s.title).join(', ') + '.' : ''].filter(Boolean).join(' ');

let lastFail = null;
const narrate0 = UI.narrate;
if (narrate0) UI.narrate = function (before, line, out) {
  lastFail = out && out.ok === false ? { line: String(line || ''), text: (out.lines || []).map(l => l.map(x => x[1]).join('')).join('\n'), w: S.w, n: S.history.length } : null;
  return narrate0.apply(this, arguments);
};
function stateNow() {
  if (!ML.ask.stateOf || !S.w) return undefined;
  const st = ML.ask.stateOf(S.w), f = lastFail;
  st.failed = f && f.w === S.w && f.n === S.history.length ? { line: f.line, text: f.text } : null;
  return st;
}
function ctx(topic) { const st = station(); return { levelId: st ? st.id : undefined, topic, state: st ? stateNow() : undefined }; }
/* the first source of my last answer in this conversation: a follow-up ("how do I undo it?") stays on that topic */
const prevKey = () => { const e = log[log.length - 1], a = e && e.a; return a && a.kind !== 'unknown' && a.sources[0] ? `${a.sources[0].type}:${a.sources[0].id}` : undefined; };
function send(q, topic) {
  q = String(q || '').trim(); if (!q && !topic) return;
  let a = null; try { a = ML.ask(q, Object.assign(ctx(topic), { prev: prevKey() })); } catch (e) { console.warn('Ask Hedley failed', e); }
  if (!a) return;
  const box = $('#asklog');
  log.push({ me: topic ? a.q : q }, { a }); while (log.length > 40) log.shift();
  box.insertAdjacentHTML('beforeend', entry({ me: topic ? a.q : q }) + entry({ a }));
  const mine = box.querySelectorAll('.askme'), last = mine[mine.length - 1];
  box.scrollTop = Math.max(0, last.offsetTop - 8);
  $('#asklive').textContent = spoken(a);
}

function open(q) {
  if (!root.hidden) { if (q) send(q); return; }
  opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
  render();
  root.hidden = false; document.documentElement.classList.add('askon');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  if (q) send(q); else $('#asklog').scrollTop = $('#asklog').scrollHeight;
  /* on a phone the keyboard would cover the sheet: focus the dialog, and the input waits for a tap */
  setTimeout(() => (narrow() ? root.querySelector('.askd') : $('#askq')).focus(), 30);
}
function close(back = true) {
  if (root.hidden) return;
  root.hidden = true; document.documentElement.classList.remove('askon');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  if (back) { const t = opener && document.contains(opener) && opener.offsetParent !== null && !root.contains(opener) ? opener : btn; if (t) t.focus(); }
  opener = null;
}
UI.ask = open; UI.askClose = close;

/* a card, a command or a lesson opens in the game's modal, over the drawer; closing it comes back here */
const backTo = el => () => setTimeout(() => { if (!root.hidden && document.contains(el)) el.focus(); }, 0);
function lessonModal(id, back) {
  const d = (ML.LEVELS || []).find(l => l.id === id), ls = ML.LESSONS && ML.LESSONS[id]; if (!d || !ls) return false;
  const L = UI.LINE(d.line);
  UI.modal(`<div class="asklesson" style="--lc:${L.color}"><span class="eyebrow">${esc(L.name)} line · lesson</span><h3>${esc(d.title)}</h3>${safe(ls.idea)}
    ${ls.analogy && UI.hedSay ? UI.hedSay(`<p>${safe(ls.analogy)}</p>`) : ''}
    <h4 class="eyebrow">The commands</h4><ul class="lcmds">${ls.commands.map(([c, t]) => `<li><code>${esc(unent(c))}</code><span>${safe(t)}</span></li>`).join('')}</ul></div>
    <div class="row"><button class="btn pri" data-act="close">Back to Hedley</button></div>`, back);
  return true;
}
function chapterModal(id, back) {
  const L = (ML.LINES || []).find(l => l.id === id), ch = ML.CHAPTERS && ML.CHAPTERS[id]; if (!L || !ch) return false;
  UI.modal(`<div class="asklesson" style="--lc:${L.color}"><span class="eyebrow">Chapter</span><h3>The ${esc(L.name)} line</h3>${safe(ch.idea)}
    ${ch.analogy && UI.hedSay ? UI.hedSay(`<p>${safe(ch.analogy)}</p>`) : ''}
    ${(ch.youWill || []).length ? `<h4 class="eyebrow">By the end of this line</h4><ul>${ch.youWill.map(t => `<li>${safe(t)}</li>`).join('')}</ul>` : ''}</div>
    <div class="row"><button class="btn pri" data-act="close">Back to Hedley</button></div>`, back);
  return true;
}
function openSource(b) {
  const type = b.dataset.src, id = b.dataset.id, back = backTo(b);
  if (type === 'card') { UI.cardModal(id); UI._onClose = back; return; }
  if (type === 'command') { UI.openGuide(id); UI._onClose = back; return; }
  if (type === 'lesson') {
    /* this station's own lesson is its Theory page */
    const st = station();
    if (st && st.id === id && UI.lesson) { close(false); UI.lesson(st, { reopen: true }); return; }
    lessonModal(id, back); return;
  }
  if (type === 'chapter') chapterModal(id, back);
}
function typeIt(c) {
  close(false);
  const i = $('#tinput'); if (!i) return;
  i.value = c; i.focus();
  /* a placeholder such as <branch> comes selected, ready to be typed over */
  const a = c.indexOf('<'), z = a >= 0 ? c.indexOf('>', a) : -1;
  if (z > a) i.setSelectionRange(a, z + 1); else i.setSelectionRange(c.length, c.length);
}
function act(a) {
  close(false);
  if (a === 'primer') { if (UI.primer) UI.primer(0); return; }
  const go = document.querySelector(`#modes [data-go="${a}"]`); if (go) go.click();
}

if (btn) btn.addEventListener('click', () => root.hidden ? open() : close());
root.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-askx]')) return close();
  if (t.closest('[data-save]')) return close(false); /* the save code's own handler opens its modal */
  const q = t.closest('[data-q]'); if (q) return send(q.dataset.q);
  const tp = t.closest('[data-topic]'); if (tp) return send('', tp.dataset.topic);
  const c = t.closest('[data-cmd]'); if (c) return typeIt(c.dataset.cmd);
  const s = t.closest('[data-src]'); if (s) return openSource(s);
  const a = t.closest('[data-askact]'); if (a) return act(a.dataset.askact);
});
$('#askf').addEventListener('submit', e => { e.preventDefault(); const i = $('#askq'), v = i.value; i.value = ''; send(v); });
/* a dialog: Escape closes it, and Tab stays inside while it is open (the game's own modal, over it, has the keys) */
const focusables = () => [...root.querySelectorAll('button, input')].filter(x => !x.disabled && x.offsetParent !== null);
root.addEventListener('keydown', e => {
  if (modalOpen()) return;
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  if (e.key !== 'Tab') return;
  const f = focusables(); if (!f.length) return;
  const first = f[0], last = f[f.length - 1], at = document.activeElement;
  if (e.shiftKey && (at === first || !root.contains(at) || at === root.querySelector('.askd'))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
});
document.addEventListener('focusin', e => { if (!root.hidden && !modalOpen() && !root.contains(e.target)) $('#askq').focus(); });
/* another screen closes the drawer */
const show0 = UI.show;
UI.show = function (name) { if (!root.hidden && name !== S.screen) close(); return show0.apply(this, arguments); };

/* ================= the terminal: ask <question>, hedley <question> ================= */
const clip = (s, n) => s.length > n ? s.slice(0, s.lastIndexOf(' ', n - 1) > n * .6 ? s.lastIndexOf(' ', n - 1) : n - 1).replace(/[,;:]$/, '') + '…' : s;
function shortly(a) {
  if (a.kind === 'unknown') return [`I don’t know that one yet. The closest topics I have: ${a.related.map(s => s.title).join('; ')}.`];
  const out = [];
  let room = 460;
  for (const p of a.paragraphs.slice(0, 3)) { if (room < 80) break; const t = clip(p, room); out.push(t); room -= t.length; }
  if (a.commands.length) out.push(`Commands: ${a.commands.map(c => c[0]).join(' · ')}`);
  if (a.pitfall && a.pitfall.length < 200) out.push(`Watch out: ${a.pitfall}`);
  return out;
}
UI.askTerm = function (q) {
  q = String(q || '').trim().replace(/^(["'])(.*)\1$/, '$2').trim();
  if (!q) { open(); return; }
  let a = null; try { a = ML.ask(q, ctx()); } catch (e) { console.warn('Ask Hedley failed', e); }
  if (!a) return;
  const box = $('#tout'), mark = box.lastElementChild;
  UI.print(shortly(a).map(t => [[a.kind === 'unknown' ? 'c-say c-think' : 'c-say', `(Mainline: ${t})`]]));
  const first = mark && mark.parentNode === box ? mark.nextElementSibling : box.firstElementChild;
  const row = document.createElement('div'), b = document.createElement('button');
  row.className = 'l askoffer'; b.type = 'button'; b.className = 'askopen';
  b.textContent = a.kind === 'unknown' ? 'Ask it another way in Ask Hedley' : 'Open the full answer in Ask Hedley';
  b.addEventListener('click', () => open(q));
  row.appendChild(b); box.appendChild(row);
  box.scrollTop = box.scrollHeight;
  if (first) box.scrollTop -= Math.max(0, box.getBoundingClientRect().top + 6 - first.getBoundingClientRect().top);
};
}
}
