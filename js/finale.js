/* Mainline: the finale, once every station is cleared. Four pages with Mayor Hedley: the city complete, what you can
   do now (each line's outcomes, from ML.CHAPTERS), a graduation ticket you can keep as a picture, and where to go
   next, in real Git and in the game. The ticket is drawn on a canvas, with shapes and text only, so it can always be
   saved. UI only: it reads the profile and changes nothing but the name on the ticket. */
{
const ML = window.ML, UI = ML.UI, S = UI.S;
const $ = UI.$, esc = UI.esc;

const allDone = () => ML.LEVELS.every(l => S.profile.done[l.id]);
UI.allDone = allDone;
const n = v => Number(v || 0).toLocaleString('en');
const stats = () => {
  const P = S.profile, D = Object.values(P.done), b = UI.badges();
  /* the day the network was finished; a profile that finished before the date was kept uses its latest clear */
  const at = P.complete || D.reduce((m, d) => Math.max(m, d.t || 0), 0) || Date.now();
  return {
    stations: D.length, total: ML.LEVELS.length, stars: D.reduce((a, d) => a + (d.stars || 0), 0), maxStars: ML.LEVELS.length * 3,
    night: D.filter(d => d.night).length, xp: P.xp, rank: UI.rank(P.xp).name, badges: b.filter(x => x.got).length, allBadges: b.length,
    under3: ML.LEVELS.filter(l => P.done[l.id] && P.done[l.id].stars < 3).length,
    date: new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  };
};
const ticketName = () => (S.profile.ticket || S.profile.name || '').trim();

/* ---------- the graduation ticket, drawn ---------- */
const W = 1400, H = 700, STUB = 368;
const FONT = { head: '"Barlow Semi Condensed", "Arial Narrow", system-ui, sans-serif', body: 'Barlow, system-ui, sans-serif' };
const PIN = new Path2D('M0 0C0 0-12.7-11.9-12.7-19.7A12.7 12.7 0 0 1 12.7-19.7C12.7-11.9 0 0 0 0Z');
const round = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const fit = (c, text, font, size, max) => { let s = size; do { c.font = font.replace('#', s); if (c.measureText(text).width <= max) break; s -= 2; } while (s > 24); return s; };
const wrap = (c, text, x, y, max, lh) => { let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > max && line) { c.fillText(line, x, y); y += lh; line = w; } else line = t; } if (line) c.fillText(line, x, y); return y; };
function drawTicket(cv) {
  const c = cv.getContext('2d'), st = stats(), name = ticketName() || 'A Mainline graduate';
  c.clearRect(0, 0, W, H);
  /* the card, with its stub torn along a perforation */
  round(c, 0, 0, W, H, 34); c.fillStyle = '#ffffff'; c.fill();
  c.save(); round(c, 0, 0, W, H, 34); c.clip();
  c.fillStyle = '#0f1419'; c.fillRect(0, 0, STUB, H);
  ML.LINES.forEach((L, i) => { c.fillStyle = L.color; c.fillRect(STUB + i * (W - STUB) / ML.LINES.length, 0, (W - STUB) / ML.LINES.length + 1, 12); });
  c.restore();
  c.save(); c.globalCompositeOperation = 'destination-out';
  for (const y of [0, H]) { c.beginPath(); c.arc(STUB, y, 22, 0, Math.PI * 2); c.fill(); }
  c.restore();
  c.strokeStyle = '#c9d0d8'; c.lineWidth = 3; c.setLineDash([10, 12]); c.beginPath(); c.moveTo(STUB, 40); c.lineTo(STUB, H - 40); c.stroke(); c.setLineDash([]);
  /* the stub: the HEAD pin and the name of the line */
  c.save(); c.translate(STUB / 2, 250); c.scale(5, 5); c.fillStyle = '#e4002b'; c.fill(PIN); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -19.7, 5.4, 0, Math.PI * 2); c.fill(); c.restore();
  c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.font = `700 64px ${FONT.head}`; c.fillText('Mainline', STUB / 2, 336);
  c.fillStyle = '#9aa4ae'; c.font = `600 22px ${FONT.body}`; c.fillText('GRADUATION TICKET', STUB / 2, 378);
  c.fillStyle = '#ffffff'; c.font = `600 26px ${FONT.body}`; c.fillText('All 7 lines', STUB / 2, 560);
  c.fillStyle = '#9aa4ae'; c.font = `500 22px ${FONT.body}`; c.fillText(`Valid for life · ${st.total} stations`, STUB / 2, 596);
  /* the main part */
  const x = STUB + 64, R = W - 64; c.textAlign = 'left';
  c.fillStyle = '#5b6670'; c.font = `600 22px ${FONT.body}`; c.fillText('THIS TICKET CERTIFIES THAT', x, 98);
  c.font = `700 40px ${FONT.head}`; const sw = c.measureText('NETWORK CLEAR').width + 48; /* the stamp, top right: the name keeps clear of it */
  c.fillStyle = '#14161a'; fit(c, name, `700 #px ${FONT.head}`, 80, R - x - sw - 28); c.fillText(name, x, 180);
  c.fillStyle = '#14161a'; c.font = `400 28px ${FONT.body}`;
  wrap(c, `has cleared every station on the Mainline network, from the first commit to a GitHub release, on ${st.date}.`, x, 234, R - x, 38);
  /* the route: the seven lines end to end, three stations each, and the pin at the end of the line */
  const y = 368, seg = (R - x - 30) / ML.LINES.length;
  ML.LINES.forEach((L, i) => {
    const a = x + i * seg, b = a + seg; c.strokeStyle = L.color; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(a + 8, y); c.lineTo(b - 8, y); c.stroke();
    for (const k of [0.2, 0.5, 0.8]) { c.beginPath(); c.arc(a + seg * k, y, 10, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 5; c.strokeStyle = L.color; c.stroke(); }
  });
  c.save(); c.translate(x + ML.LINES.length * seg - seg * 0.2, y - 6); c.scale(1.6, 1.6); c.fillStyle = '#e4002b'; c.fill(PIN); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -19.7, 5, 0, Math.PI * 2); c.fill(); c.restore();
  c.fillStyle = '#5b6670'; c.font = `500 22px ${FONT.body}`;
  wrap(c, ML.LINES.map(L => L.name).join(' · '), x, 418, R - x, 30);
  /* the numbers */
  const cells = [[`${n(st.stars)} of ${st.maxStars}`, 'stars'], [`${st.night} of ${st.total}`, 'night stars'], [n(st.xp), 'xp'], [st.rank, 'rank']], cw = (R - x) / cells.length;
  cells.forEach(([big, small], i) => {
    const cx = x + i * cw; c.fillStyle = '#14161a'; fit(c, big, `700 #px ${FONT.head}`, 44, cw - 16); c.fillText(big, cx, 540);
    c.fillStyle = '#5b6670'; c.font = `500 22px ${FONT.body}`; c.fillText(small, cx, 572);
  });
  c.strokeStyle = '#e3e7ec'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 616); c.lineTo(R, 616); c.stroke();
  c.fillStyle = '#5b6670'; c.font = `500 22px ${FONT.body}`; c.fillText('Signed, Mayor Hedley · Mainline City', x, 656);
  /* the stamp */
  c.save(); c.translate(R - sw / 2 - 6, 132); c.rotate(-0.16); c.strokeStyle = '#e4002b'; c.lineWidth = 6; round(c, -sw / 2, -40, sw, 80, 14); c.stroke();
  c.fillStyle = '#e4002b'; c.textAlign = 'center'; c.font = `700 40px ${FONT.head}`; c.fillText('NETWORK CLEAR', 0, 14); c.restore();
  cv.setAttribute('aria-label', `Graduation ticket for ${name}: every station on the Mainline network cleared on ${st.date}. ${st.stars} of ${st.maxStars} stars, ${st.night} night stars, ${n(st.xp)} xp, rank ${st.rank}. Signed, Mayor Hedley.`);
}
/* draw at once, and again when the game's fonts are ready (if they fail to load, the fallbacks stay) */
const paint = cv => { drawTicket(cv); if (document.fonts && document.fonts.load) Promise.all([`700 60px "Barlow Semi Condensed"`, '400 28px Barlow', '500 22px Barlow', '600 22px Barlow'].map(f => document.fonts.load(f))).then(() => { if (cv.isConnected) drawTicket(cv); }, () => {}); };
UI.ticketBlob = () => new Promise(res => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; drawTicket(cv); cv.toBlob(res, 'image/png'); });
async function saveTicket(btn) {
  const msg = $('#fmsg');
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const blob = await UI.ticketBlob(); if (!blob) throw new Error('empty');
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mainline-graduation-ticket.png';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    if (msg) msg.textContent = 'Saved as mainline-graduation-ticket.png, in your downloads.';
    if (btn) btn.textContent = 'Saved';
  } catch (e) { if (msg) msg.textContent = 'This browser could not make the picture. Try again, or in another browser.'; }
}

/* ---------- the four pages ---------- */
const PAGES = 4;
let at = -1;
const dots = i => `<div class="pdots" aria-hidden="true">${Array.from({ length: PAGES }, (x, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`;
const say = (html, expr = 'smile') => UI.hedSay ? UI.hedSay(html, expr) : html;
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
function page(i) {
  const st = stats();
  if (i === 0) return `<div class="whero">${ML.ART ? `<div class="pimg hero"><img src="${ML.ART.network}" alt="The finished metro network in 3D: every line built, with the red pin at the end" decoding="async"></div>` : ''}${UI.hedley ? UI.hedley('ribbon', 'whed') : ''}<div class="fstamp" aria-hidden="true">NETWORK CLEAR</div></div>
    <small class="eyebrow fin-in" style="--d:0">Finale</small><h3 class="fin-in" style="--d:1">Mainline City is complete</h3>
    <div class="fin-in" style="--d:2">${say(`<p>You did it: all ${st.total} stations, on every line. When you boarded the first one, a repository was just a folder. Now you can branch, merge, rewrite, rescue and ship work with a whole team. I’m proud to have you on the network.</p>`, 'cheer')}</div>
    <div class="ftiles fin-in" style="--d:3">${[[`${st.stations}<small>/${st.total}</small>`, 'stations cleared'], [`${n(st.stars)}<small>/${st.maxStars}</small>`, 'stars'], [`${st.night}<small>/${st.total}</small>`, 'night stars'], [n(st.xp), `xp · ${esc(st.rank)}`], [`${st.badges}<small>/${st.allBadges}</small>`, 'badges']].map(([b, s]) => `<div class="ftile"><b>${b}</b><span>${s}</span></div>`).join('')}</div>`;
  if (i === 1) return `<small class="eyebrow">Finale · ${i + 1} of ${PAGES}</small><h3>What you can do now</h3>
    ${say('<p>This is what you learned to do, line by line. All of it is real Git, and it works the same on any computer.</p>', 'smile')}
    <div class="flines">${ML.LINES.map(L => { const ch = (ML.CHAPTERS || {})[L.id]; return `<div class="fline" style="--lc:${L.color}"><h4>${esc(L.name)}</h4>${ch ? `<ul>${ch.youWill.map(t => `<li>${esc(t.replace(/^You can /, ''))}</li>`).join('')}</ul>` : ''}</div>`; }).join('')}</div>`;
  if (i === 2) return `<small class="eyebrow">Finale · ${i + 1} of ${PAGES}</small><h3>Your graduation ticket</h3>
    ${say('<p>Every graduate of Mainline gets a ticket. Put your name on it, then keep it or share it.</p>', 'cheer')}
    <canvas id="fticket" class="fticket" width="${W}" height="${H}" role="img"></canvas>
    <div class="fname"><label for="fnin">Name on the ticket</label><input id="fnin" maxlength="60" autocomplete="name" spellcheck="false" placeholder="Your name" value="${esc(ticketName())}"><button class="btn red" data-fin="save">Save as a picture</button></div>
    <p class="note" id="fmsg" role="status">The picture is made here, in your browser, and goes to your downloads.</p>`;
  const id2 = ML.LEVELS.find(l => l.id === 'identity');
  const left = [];
  if (st.night < st.total) left.push(`<li><b>${st.total - st.night} night runs</b> to ride from memory, for the night stars.</li>`);
  if (st.under3) left.push(`<li><b>${st.under3} station${st.under3 === 1 ? '' : 's'}</b> to clear again in fewer moves, for three stars.</li>`);
  if (st.badges < st.allBadges) left.push(`<li><b>${st.allBadges - st.badges} badge${st.allBadges - st.badges === 1 ? '' : 's'}</b> still to earn.</li>`);
  left.push(`<li><b>Freight yard:</b> endless puzzles${S.profile.yard && S.profile.yard.solved ? `, ${n(S.profile.yard.solved)} solved so far` : ''}.</li>`, `<li><b>Rapid fire:</b> ${S.profile.quiz && S.profile.quiz.best ? `your best is ${n(S.profile.quiz.best)}. Beat it.` : 'set your first score.'}</li>`);
  return `<small class="eyebrow">Finale · ${i + 1} of ${PAGES}</small><h3>Where to go from here</h3>
    ${say('<p>Mainline was practice. The real network works the same way, so take what you learned to your own projects.</p>', 'smile')}
    <div class="fnext"><div><h4>On your own computer</h4><ol>
      <li>${ext('https://git-scm.com/downloads', 'Install Git')} and tell it who you are, as you did in “${esc(id2 ? id2.title : 'Tell Git who you are')}”: <code>git config --global user.name "Your Name"</code></li>
      <li>Start a repository for something you care about, like notes, a website or a game. Commit small and often.</li>
      <li>Put it on GitHub and publish it with ${ext('https://docs.github.com/en/pages', 'GitHub Pages')}.</li>
      <li>Send your first pull request to a project you use. Many mark easy first tasks with a ${ext('https://github.com/topics/good-first-issue', '“good first issue”')} label.</li>
      <li>Keep ${ext('https://git-scm.com/book', 'Pro Git')}, the free book, for everything else.</li></ol></div>
      <div><h4>Still to ride in Mainline</h4><ul>${left.join('')}</ul></div></div>`;
}
UI.finale = function (i = 0) {
  at = i;
  const last = i === PAGES - 1;
  const nav = `<div class="row spread">${dots(i)}<div class="row tight">${i ? '<button class="btn" data-fin="back">Back</button>' : '<button class="btn" data-fin="map">Back to the map</button>'}`
    + (last ? '<button class="btn" data-fin="quiz">Rapid fire</button><button class="btn" data-fin="yard">Freight yard</button><button class="btn red" data-fin="map">Back to the map</button>' : `<button class="btn pri" data-fin="next">${i ? 'Next' : 'See what you can do'}</button>`)
    + '</div></div>';
  UI.modal(`<div class="welcome finale${i === 0 ? ' fin0' : ''}">${page(i)}${nav}</div>`, () => { at = -1; });
  $('#mbox').querySelectorAll('.pimg img').forEach(img => { const off = () => img.parentNode.classList.add('none'); if (img.complete && !img.naturalWidth) off(); else img.addEventListener('error', off); });
  const cv = $('#fticket'); if (cv) paint(cv);
  setTimeout(() => { const f = $('#mbox [data-fin="next"]') || $('#mbox [data-fin="save"]') || $('#mbox .btn.red'); if (f) UI.focusIn(f); }, 40);
};
let saveSoon = 0;
document.addEventListener('input', e => {
  if (e.target.id !== 'fnin') return;
  S.profile.ticket = e.target.value.slice(0, 60);
  const cv = $('#fticket'); if (cv) drawTicket(cv);
  clearTimeout(saveSoon); saveSoon = setTimeout(() => UI.save(), 400);
});
document.addEventListener('click', e => {
  const f = e.target.closest('[data-finale]'); if (f) { UI.finale(0); return; }
  const b = e.target.closest('[data-fin]'); if (!b) return;
  const a = b.dataset.fin;
  if (a === 'next') UI.finale(Math.min(PAGES - 1, at + 1));
  else if (a === 'back') UI.finale(Math.max(0, at - 1));
  else if (a === 'save') saveTicket(b);
  else { UI.close(); UI.show(a === 'quiz' ? 'quiz' : a === 'yard' ? 'yard' : 'map'); }
});
document.addEventListener('keydown', e => {
  if (at < 0 || $('#modal').hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === 'ArrowRight' && at < PAGES - 1) { e.preventDefault(); UI.finale(at + 1); }
  if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); UI.finale(at - 1); }
}, true);
}
