/* Mainline: the Town Hall. Clicking the hall in the middle of the town (js/town.js) opens Mayor Hedley's office: the
   story of Mainline City (ML.STORY, js/story.js), a prologue, a chapter for each line's landmark and an epilogue.
   A chapter opens when its line is finished; until then it shows how far along the line is and offers its next
   station. The pictures are the town's own (ML.TOWN): the hall, each line's landmark, the crane for a chapter still
   being built. UI only: it reads the profile and marks chapters read (profile.seen.story, carried by the save code). */
{
const ML = window.ML, UI = ML.UI, S = UI.S, $ = UI.$, esc = UI.esc;
const LINE = id => ML.LINES.find(l => l.id === id);
const lvOf = id => ML.LEVELS.filter(l => l.line === id);
const nextOf = id => ML.LEVELS.find(l => (!id || l.line === id) && !S.profile.done[l.id] && !(UI.locked && UI.locked(l)));
const BLUE = '#0057b8';
const LOCK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.6" fill="currentColor"/><path d="M5.2 7V5.4a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
let at = -1; // the chapter showing, while the hall is open

const chapterNo = c => c.line ? ML.LINES.findIndex(L => L.id === c.line) + 1 : 0;
const kicker = c => c.kicker || `Chapter ${chapterNo(c)} · ${LINE(c.line).name} line`;
const colour = c => c.line ? LINE(c.line).color : BLUE;
/* the picture for a chapter: its landmark, the hall for the prologue, the finished network for the epilogue, the
   crane while it is locked */
function picture(c, open) {
  const T = ML.TOWN || {};
  if (!open) return T.crane ? { src: T.crane.img, alt: '' } : null;
  if (c.line) { const m = (T.marks || {})[c.line]; return m ? { src: m.img, alt: `${c.landmark[0].toUpperCase() + c.landmark.slice(1)}, the ${LINE(c.line).name} line’s landmark in Mainline City` } : null; }
  if (c.id === 'prologue') return T.hall ? { src: T.hall.img, alt: 'The Town Hall, with its clock tower, in the middle of Mainline City' } : null;
  return ML.ART && ML.ART.network ? { src: ML.ART.network, alt: 'The finished network in 3D, every line built' } : null;
}

function chapterHTML(i) {
  const c = ML.STORY[i], st = ML.storyState(S.profile)[i], open = st.open, pic = picture(c, open);
  const fig = pic ? `<div class="hpic${open ? '' : ' shut'}" style="--lc:${colour(c)}"><img src="${pic.src}" alt="${esc(pic.alt)}" decoding="async" onerror="this.parentNode.classList.add('none');this.remove()"></div>` : '';
  const head = `<small class="eyebrow" style="--lc:${colour(c)}"><i class="ldot"></i>${esc(kicker(c))}</small><h4 class="htitle" id="hchap" tabindex="-1">${esc(c.title)}</h4>`;
  if (!open) {
    let why, board = null;
    if (c.line) {
      const lv = lvOf(c.line), d = lv.filter(l => S.profile.done[l.id]).length; board = nextOf(c.line);
      why = `<p>This chapter opens when the ${esc(LINE(c.line).name)} line is finished and ${esc(c.landmark)} rises in the town. <b>${d} of ${lv.length}</b> stations built so far.</p>
        <div class="hbar" style="--lc:${colour(c)}" aria-hidden="true"><i style="width:${Math.round(d / lv.length * 100)}%"></i></div>`;
    } else {
      const d = ML.LEVELS.filter(l => S.profile.done[l.id]).length; board = nextOf();
      why = `<p>The last chapter opens when every line is finished. <b>${d} of ${ML.LEVELS.length}</b> stations built so far.</p>`;
    }
    return `${fig}<div class="htext">${head}<blockquote class="htease">${esc(c.tease)}</blockquote>${why}
      ${board ? `<div class="row left"><button type="button" class="btn red" data-hall="board" data-id="${esc(board.id)}">Board ${esc(board.title)} (${esc(UI.levelCode(board))})</button></div>` : ''}</div>`;
  }
  const words = c.paras.map(p => `<p>${esc(p)}</p>`).join('');
  const learned = c.learned ? `<div class="hlearn" style="--lc:${colour(c)}"><b>${c.line ? 'What the town learned' : 'How the city grows'}</b><p>${esc(c.learned)}</p>${c.cmds.length ? `<div class="hlcmds">${c.cmds.map(k => `<code>${esc(k)}</code>`).join('')}</div>` : ''}</div>` : '';
  const end = c.id === 'epilogue' && UI.finale ? '<div class="row left"><button type="button" class="btn red" data-hall="finale">See the finale</button></div>' : '';
  return `${fig}<div class="htext">${head}<div class="hby">${UI.hedHead ? UI.hedHead(c.id === 'epilogue' ? 'cheer' : 'smile') : ''}<span>Told by Mayor Hedley</span></div><div class="hwords">${words}</div>${learned}${end}</div>`;
}

function listHTML(i) {
  const st = ML.storyState(S.profile);
  return ML.STORY.map((c, k) => {
    const s = st[k], n = c.line ? `${chapterNo(c)}` : c.id === 'prologue' ? 'P' : 'E';
    return `<li><button type="button" class="hitem${s.open ? '' : ' locked'}" data-hall="go" data-i="${k}" style="--lc:${colour(c)}"${k === i ? ' aria-current="true"' : ''}>
      <span class="hnum" aria-hidden="true">${s.open ? n : LOCK}</span><span class="hlname"><span>${esc(c.title)}</span><small>${c.line ? esc(LINE(c.line).name) : esc(c.kicker)}${s.open ? '' : ' · locked'}</small></span>${s.fresh && k !== i ? '<span class="hnew">New</span>' : ''}</button></li>`;
  }).join('');
}

function navHTML(i) {
  const prev = ML.STORY[i - 1], next = ML.STORY[i + 1];
  return `<div class="row spread hnav"><button type="button" class="btn" data-hall="prev"${prev ? '' : ' disabled'}>Previous</button><span class="hcount">${i + 1} of ${ML.STORY.length}</span><button type="button" class="btn pri" data-hall="next"${next ? '' : ' disabled'}>Next chapter</button></div>`;
}

/* show chapter i in the open hall: an open chapter counts as read once it is shown */
function go(i, focus) {
  at = Math.max(0, Math.min(ML.STORY.length - 1, i));
  const c = ML.STORY[at], st = ML.storyState(S.profile)[at], box = $('#mbox');
  if (st.open && !st.read) { const seen = (S.profile.seen = S.profile.seen || {}); (seen.story = seen.story || {})[c.id] = 1; UI.save(); }
  box.querySelector('.hlist').innerHTML = listHTML(at);
  box.querySelector('.hchap').innerHTML = chapterHTML(at);
  box.querySelector('.hfoot').innerHTML = navHTML(at);
  box.scrollTop = 0;
  const cur = box.querySelector('.hitem[aria-current]'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (focus) { const f = box.querySelector(focus); UI.focusIn(f && !f.disabled ? f : box.querySelector('#hchap')); }
  if (UI.townFlag) UI.townFlag();
}

/* open the hall at a chapter (by id), or at the first one waiting to be read, else the latest open one */
UI.townHall = function (id) {
  if (!ML.STORY || !ML.storyState) return;
  const st = ML.storyState(S.profile);
  let i = id ? ML.STORY.findIndex(c => c.id === id) : st.findIndex(s => s.fresh);
  if (i < 0) i = st.map(s => s.open).lastIndexOf(true);
  const open = st.filter(s => s.open).length;
  UI.modal(`<div class="hall"><div class="hlhead"><div><small class="eyebrow">Town Hall · Mayor Hedley’s office</small><h3>The story of Mainline City</h3><p class="hsub">${open} of ${st.length} chapters open. A chapter opens each time a line is finished and its landmark rises.</p></div><button type="button" class="btn" data-hall="close">Close</button></div>
    <div class="hbody"><nav class="hside" aria-label="Chapters"><ol class="hlist"></ol></nav><article class="hchap" aria-labelledby="hchap"></article></div><div class="hfoot"></div></div>`, () => { at = -1; if (UI.townFlag) UI.townFlag(); });
  go(i);
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-hall]'); if (!b || at < 0) return;
  const a = b.dataset.hall;
  if (a === 'close') UI.close();
  else if (a === 'go') go(+b.dataset.i, `.hitem[data-i="${b.dataset.i}"]`);
  else if (a === 'next') go(at + 1, '[data-hall=next]');
  else if (a === 'prev') go(at - 1, '[data-hall=prev]');
  else if (a === 'finale') { UI.close(); UI.finale(0); }
  else if (a === 'board') { const lv = ML.LEVELS.find(l => l.id === b.dataset.id); UI.close(); if (lv) UI.start(lv, 'level'); }
});
/* the arrow keys turn the pages, as in the finale */
document.addEventListener('keydown', e => {
  if (at < 0 || $('#modal').hidden || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === 'ArrowRight' && at < ML.STORY.length - 1) { e.preventDefault(); go(at + 1, document.activeElement.closest('.hitem') ? `.hitem[data-i="${at + 1}"]` : '[data-hall=next]'); }
  if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); go(at - 1, document.activeElement.closest('.hitem') ? `.hitem[data-i="${at - 1}"]` : '[data-hall=prev]'); }
}, true);
}
