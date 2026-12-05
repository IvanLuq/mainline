/* Mainline: draws a repository as a transit map. Commits are stations, branches are lines, HEAD is “you are here”. */
(function (G) {
'use strict';
const ML = G.ML;
const PALETTE = ['#00a651', '#8e3fa8', '#f39200', '#00a0b0', '#e4007c', '#7a5c3e', '#6d8a00', '#c8102e', '#3d5afe'];
const MAIN = '#0057b8', GHOST = '#9aa3ad', HEADC = '#e4002b';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function colorFor(repo, name) {
  if (!name) return GHOST;
  const base = name.includes('/') && repo.remotes && repo.remotes[name.split('/')[0]] ? name.slice(name.indexOf('/') + 1) : name;
  if (base === 'main' || base === 'master') return MAIN;
  const all = Object.keys(repo.branches).concat(Object.keys(repo.rrefs || {}).map(r => r.slice(r.indexOf('/') + 1))).filter(b => b !== 'main' && b !== 'master');
  const uniq = [...new Set(all)].sort((a, b) => ((repo.created || {})[a] || 1e9) - ((repo.created || {})[b] || 1e9) || a.localeCompare(b));
  const i = uniq.indexOf(base);
  if (i >= 0) return PALETTE[i % PALETTE.length];
  let h = 0; for (const c of base) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PALETTE[h % PALETTE.length];
}

/* compute a layout: nodes with lane/gen and edges */
function layout(repo, opt = {}) {
  if (!repo || !repo.initialized) return { nodes: [], edges: [], cols: 0, lanes: 0 };
  const W = repo.w, obj = id => W.obj[id];
  const reach = repo.reachable();
  const ghosts = opt.ghosts === false ? [] : [...repo.known].filter(id => !reach.has(id));
  const shown = new Set([...reach, ...ghosts]);
  const ids = [...shown].sort((a, b) => obj(a).seq - obj(b).seq);
  const gen = {};
  for (const id of ids) gen[id] = obj(id).parents.filter(p => shown.has(p)).reduce((m, p) => Math.max(m, gen[p] + 1), 0);
  const def = repo.branches.main ? 'main' : repo.branches.master ? 'master' : Object.keys(repo.branches).sort((a, b) => (repo.created[a] || 0) - (repo.created[b] || 0))[0];
  const owners = [];
  if (def) owners.push([def, repo.branches[def], false]);
  Object.keys(repo.branches).filter(b => b !== def).sort((a, b) => (repo.created[a] || 0) - (repo.created[b] || 0)).forEach(b => owners.push([b, repo.branches[b], false]));
  Object.keys(repo.rrefs || {}).sort().forEach(r => owners.push([r, repo.rrefs[r], false]));
  if (!repo.HEAD.b && repo.HEAD.d) owners.push([null, repo.HEAD.d, false]);
  Object.keys(repo.tags).forEach(t => owners.push([null, repo.tags[t].target, false]));
  if (repo.op && repo.op.orig) owners.push([repo.op.branch, repo.op.orig, false]);
  ids.slice().reverse().forEach(id => owners.push([null, id, !reach.has(id)]));
  const lane = {}, laneOf = {}, color = {}, occ = [];
  let lanes = 0;
  for (const [name, tip, ghost] of owners) {
    if (!tip || lane[tip] !== undefined || !shown.has(tip)) continue;
    const chain = []; let c = tip;
    while (c && shown.has(c) && lane[c] === undefined) { chain.push(c); c = obj(c).parents[0]; }
    if (!chain.length) continue;
    const lo = gen[chain[chain.length - 1]] - (c && shown.has(c) ? 1 : 0), hi = gen[tip] + (name ? 0.6 : 0);
    let L = 0;
    if (!(name === def && !occ.length)) {
      L = occ.length ? 1 : 0;
      for (; ; L++) { if (!occ[L]) break; if (!occ[L].some(([a, b]) => !(hi < a - 0.4 || lo > b + 0.4))) break; }
      if (L === 0 && occ[0]) L = 1;
    }
    (occ[L] = occ[L] || []).push([lo, hi]); lanes = Math.max(lanes, L + 1);
    const col = ghost ? GHOST : name ? colorFor(repo, name) : (laneOf[obj(chain[0]).parents[0]] !== undefined ? '#5b6670' : '#5b6670');
    for (const x of chain) { lane[x] = L; color[x] = col; }
    chain.forEach(x => { laneOf[x] = L; });
  }
  /* refs at each commit */
  const pills = {};
  const add = (id, p) => { if (id && shown.has(id)) (pills[id] = pills[id] || []).push(p); };
  const headB = repo.HEAD.b;
  for (const b of Object.keys(repo.branches)) add(repo.branches[b], { kind: 'branch', text: b, color: colorFor(repo, b), head: !opt.noHead && b === headB });
  for (const r of Object.keys(repo.rrefs || {})) add(repo.rrefs[r], { kind: 'remote', text: r, color: colorFor(repo, r) });
  for (const t of Object.keys(repo.tags)) add(repo.tags[t].target, { kind: 'tag', text: t });
  if (!opt.noHead && !headB && repo.HEAD.d) add(repo.HEAD.d, { kind: 'head', text: 'HEAD' });
  for (const id in pills) pills[id].sort((a, b) => (b.head ? 1 : 0) - (a.head ? 1 : 0) || ['head', 'branch', 'remote', 'tag'].indexOf(a.kind) - ['head', 'branch', 'remote', 'tag'].indexOf(b.kind));
  const head = opt.noHead ? null : repo.head();
  const remoteOnly = new Set();
  if (repo.rrefs && Object.keys(repo.rrefs).length) {
    const local = new Set(); for (const r of [...Object.values(repo.branches), repo.head(), ...Object.values(repo.tags).map(t => t.target)]) if (r) for (const x of repo.anc(r)) local.add(x);
    for (const id of reach) if (!local.has(id)) remoteOnly.add(id);
  }
  const nodes = ids.map(id => ({ id, gen: gen[id], lane: lane[id] || 0, color: color[id] || '#5b6670', ghost: !reach.has(id), remote: remoteOnly.has(id), merge: obj(id).parents.length > 1, root: !obj(id).parents.length, msg: ML.first(obj(id).msg), hash: id.slice(0, 7), pills: pills[id] || [], head: id === head }));
  const edges = [];
  for (const n of nodes) obj(n.id).parents.forEach((p, i) => { if (shown.has(p)) edges.push({ from: p, to: n.id, first: i === 0, color: i === 0 ? (lane[p] === lane[n.id] ? color[n.id] : color[n.id]) : color[p], ghost: n.ghost || !reach.has(p), remote: n.remote }); });
  return { nodes, edges, cols: ids.length ? Math.max(...ids.map(i => gen[i])) + 1 : 0, lanes: Math.max(lanes, ids.length ? 1 : 0) };
}

/* the labels above a station: a branch is a filled tag in its line colour, HEAD on a branch is a red segment pointing
   into it, a remote-tracking branch is dashed, a tag is a luggage label */
const PH = 24, PR = 7;
function pillSvg(p, x, y) {
  const w = Math.max(32, p.text.length * 7.6 + 18) + (p.head ? 48 : 0);
  const x0 = x - w / 2, t = y - PH / 2, ty = y + 4.5;
  if (p.kind === 'head') return { w, s: `<g class="pill"><rect x="${x0}" y="${t}" width="${w}" height="${PH}" rx="${PH / 2}" fill="${HEADC}"/><text x="${x}" y="${ty}" class="pt" fill="#fff">HEAD</text></g>` };
  if (p.kind === 'tag') return { w, s: `<g class="pill"><path d="M${x0 + 9} ${t}H${x0 + w - PR}a${PR} ${PR} 0 0 1 ${PR} ${PR}v${PH - 2 * PR}a${PR} ${PR} 0 0 1 -${PR} ${PR}H${x0 + 9}L${x0} ${y}Z" class="tagb" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${x0 + 9}" cy="${y}" r="2.2" fill="var(--ink)"/><text x="${x + 4}" y="${ty}" class="pt" fill="var(--ink)">${esc(p.text)}</text></g>` };
  if (p.kind === 'remote') return { w, s: `<g class="pill"><rect x="${x0}" y="${t}" width="${w}" height="${PH}" rx="${PR}" class="rmb" stroke="${p.color}" stroke-width="2" stroke-dasharray="5 3"/><text x="${x}" y="${ty}" class="pt" fill="${p.color}">${esc(p.text)}</text></g>` };
  if (p.head) return { w, s: `<g class="pill"><rect x="${x0}" y="${t}" width="${w}" height="${PH}" rx="${PR}" fill="${p.color}"/><path d="M${x0 + PR} ${t}h37l9 ${PH / 2}-9 ${PH / 2}h-37a${PR} ${PR} 0 0 1 -${PR} -${PR}v-${PH - 2 * PR}a${PR} ${PR} 0 0 1 ${PR} -${PR}z" fill="${HEADC}"/><text x="${x0 + 24}" y="${ty}" class="pt" fill="#fff">HEAD</text><text x="${x0 + 52 + (w - 52) / 2}" y="${ty}" class="pt" fill="#fff">${esc(p.text)}</text></g>` };
  return { w, s: `<g class="pill"><rect x="${x0}" y="${t}" width="${w}" height="${PH}" rx="${PR}" fill="${p.color}"/><text x="${x}" y="${ty}" class="pt" fill="#fff">${esc(p.text)}</text></g>` };
}
/* “you are here”: the red pin of the logo, its tip on the station */
const PIN = 'M0 0C0 0-12.7-11.9-12.7-19.7A12.7 12.7 0 0 1 12.7-19.7C12.7-11.9 0 0 0 0Z', PIN_H = 32.4;

/* drawing state lives on the svg element so redraws can animate from the previous positions */
function draw(svg, repo, opt = {}) {
  const mini = !!opt.mini, C = mini ? 46 : 116, R = mini ? 66 : 150, padX = mini ? 26 : 70, padY = mini ? 46 : 124;
  const lay = layout(repo, opt);
  const box = svg.parentNode.getBoundingClientRect();
  const cw = padX * 2 + Math.max(0, lay.cols - 1) * C + (mini ? 30 : 120), ch = padY + Math.max(1, lay.lanes) * R - (mini ? 20 : 60) + (mini ? 0 : 20);
  const W = Math.max(box.width, cw), H = Math.max(opt.minH || 0, mini ? ch : Math.max(box.height, ch));
  const ox = cw < W ? (W - cw) / 2 : 0, oy = mini ? 0 : Math.max(0, (H - ch) / 2 - 10);
  const pos = {}; for (const n of lay.nodes) pos[n.id] = [ox + padX + n.gen * C, oy + padY + n.lane * R];
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const prev = svg._pos || {};
  const reduce = G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const moving = !opt.noAnim && !reduce && Object.keys(prev).length && lay.nodes.some(n => prev[n.id] && (prev[n.id][0] !== pos[n.id][0] || prev[n.id][1] !== pos[n.id][1]));
  const fresh = new Set(lay.nodes.filter(n => !prev[n.id]).map(n => n.id));
  const paint = t => {
    const e = t * (2 - t), P = {};
    for (const n of lay.nodes) { const a = prev[n.id], b = pos[n.id]; P[n.id] = a && moving ? [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e] : b; }
    let s = '';
    if (!mini && opt.empty && !lay.nodes.length) {
      /* wrapped to the box, so a phone shows the whole message */
      const per = Math.max(16, Math.floor((Math.min(W, box.width || W) - 32) / 8.4)), rows = [];
      for (const word of String(opt.empty).split(' ')) { const last = rows[rows.length - 1]; if (last && (last + ' ' + word).length <= per) rows[rows.length - 1] = last + ' ' + word; else rows.push(word); }
      s += `<text x="${W / 2}" y="${H / 2 - (rows.length - 1) * 11}" class="empty" text-anchor="middle">${rows.map((t, i) => `<tspan x="${W / 2}" dy="${i ? 22 : 0}">${esc(t)}</tspan>`).join('')}</text>`;
    }
    for (const ed of lay.edges) {
      const [x1, y1] = P[ed.from], [x2, y2] = P[ed.to]; let d;
      if (Math.abs(y1 - y2) < 0.5) d = `M${x1} ${y1}H${x2}`;
      else { const span = Math.min(x2 - x1, C * 0.95); d = ed.first ? `M${x1} ${y1}C${x1 + span / 2} ${y1} ${x1 + span / 2} ${y2} ${x1 + span} ${y2}H${x2}` : `M${x1} ${y1}H${x2 - span}C${x2 - span / 2} ${y1} ${x2 - span / 2} ${y2} ${x2} ${y2}`; }
      /* a casing in the background colour under each line keeps crossings and the map grid apart */
      s += `<path d="${d}" class="cs" stroke-width="${mini ? 9 : 15}"/><path d="${d}" class="ln${ed.ghost ? ' gh' : ''}${ed.remote ? ' rm' : ''}" stroke="${ed.ghost ? GHOST : ed.color}" stroke-width="${mini ? 5 : 8}"/>`;
    }
    for (const n of lay.nodes) {
      const [x, y] = P[n.id], r = mini ? 6 : 11;
      const cls = 'st' + (n.ghost ? ' gh' : '') + (opt.sel === n.id ? ' sel' : '') + (fresh.has(n.id) && t < 1 && !reduce ? ' pop' : '');
      s += `<g class="${cls}" data-id="${n.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><title>${esc(n.hash + ' ' + n.msg)}</title>`;
      if (!mini) s += `<rect x="-${C / 2 - 4}" y="-${r + 8}" width="${C - 8}" height="${r * 2 + 50}" fill="transparent"/>`;
      const pin = n.head && !mini;
      if (pin) s += `<circle r="24" class="halo"/>`;
      /* a station is a white disc ringed in its line's colour; a junction (a merge) is the white interchange ring */
      s += n.merge ? `<circle r="${r + (mini ? 4 : 6)}" class="jxo"/><circle r="${r + (mini ? 2 : 3)}" class="jx" stroke-width="${mini ? 2.5 : 3.5}"/>`
        : `<circle r="${r}" class="disc${n.ghost ? ' gd' : ''}" stroke="${n.ghost ? GHOST : n.color}" stroke-width="${mini ? 3 : 4.5}"${n.ghost ? ' stroke-dasharray="4 3"' : ''}/>`;
      if (n.head && mini) s += `<circle r="3.5" fill="${HEADC}" class="you"/>`;
      if (pin) s += `<g class="pin"><g class="pinb"><path d="${PIN}" fill="${HEADC}"/><circle cy="-19.7" r="5" fill="#fff"/></g></g>`;
      if (!mini) {
        const m = n.msg.length > 14 ? n.msg.slice(0, 13) + '…' : n.msg;
        s += `<text y="${r + 24}" class="msg">${esc(m)}</text><text y="${r + 41}" class="hash">${n.hash}</text>`;
        const top = pin ? -PIN_H - 2 : -r, show = n.pills.slice(0, 3);
        let py = top - 11 - PH / 2;
        if (show.length) s += `<line y1="${py + PH / 2}" y2="${top}" class="stem" stroke="${show[0].kind === 'tag' ? 'var(--ink)' : show[0].kind === 'head' || show[0].head ? HEADC : show[0].color}"/>`;
        show.forEach((p, i) => { const extra = i === 2 && n.pills.length > 3 ? { kind: 'tag', text: '+' + (n.pills.length - 2) } : p; s += pillSvg(extra, 0, py).s; py -= PH + 5; });
      } else if (n.pills.length && opt.pills !== false) {
        const ps = n.pills.length > 3 ? n.pills.slice(0, 2).concat([{ kind: 'tag', text: '+' + (n.pills.length - 2) }]) : n.pills;
        ps.forEach((p, k) => { s += `<text y="${-r - 7 - k * 14}" class="mp" fill="${p.kind === 'tag' ? 'var(--ink)' : p.kind === 'head' ? HEADC : p.color}">${esc(p.text)}</text>`; });
      }
      s += '</g>';
    }
    svg.innerHTML = s;
  };
  if (svg._raf) cancelAnimationFrame(svg._raf);
  if (moving || (fresh.size && Object.keys(prev).length && !reduce)) {
    const t0 = performance.now(), dur = 460;
    const step = now => { const t = Math.min(1, (now - t0) / dur); paint(t); if (t < 1) svg._raf = requestAnimationFrame(step); else svg._raf = null; };
    paint(0); svg._raf = requestAnimationFrame(step);
  } else paint(1);
  svg._pos = pos;
  const hp = lay.nodes.find(n => n.head) || lay.nodes[lay.nodes.length - 1];
  return { lay, headPos: hp ? pos[hp.id] : null, W, H };
}
ML.graph = { draw, layout, colorFor, MAIN, HEADC, PALETTE };
})(typeof window !== 'undefined' ? window : globalThis);
