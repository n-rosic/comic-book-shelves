// Moving comics: pick a comic and put it on any shelf, freeze a shelf so that nothing on it moves, or restart one shelf.
// Plain JavaScript in its own <dialog>. It works on a copy of the racks that the page has drawn; freezing a shelf
// also gives its comics their new places on the page itself (kept.ts).
import './move.css'
import { firstOrder, placeBooks, realOrder, spineUrl as spine } from './books.ts'
import { colorsOf as colors } from './drawn.ts'
import { freezeShelf, keepOrder, keptOrder } from './kept.ts'
import { RACKS as racks } from './racks.ts'

const BASE = import.meta.env.BASE_URL;
const books = (rack, level) => placeBooks(racks[rack], level);
/* ---- end of the page's own data ---- */

const NS = 'http://www.w3.org/2000/svg', SAVE = 'comic-shelves-moved';
const POST = 24.128, LIP = 18.096, GAP = 1.81, FULL = 12; // drawing units, 6 to a centimetre; with 2 cm left a shelf counts as full
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const svg = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const opener = el('button', {type: 'button', className: 'move-open', title: 'Move comics, freeze a shelf'});
opener.innerHTML = `<img src="${BASE}move/icon.webp" alt=""><span>move</span>`;
const box = el('dialog', {className: 'move', ariaLabel: 'Move comics between the shelves'});
// the games stand together in the corner
document.body.append(el('div', {className: 'games'}, opener, ...document.querySelectorAll('.guess-open, .smash-open')), box);

let shelves, first, items, held, mode, view, scene, bar, layer, marker, drag = null, alarmed = 0;

opener.onclick = () => { box.showModal(); build(); };
box.addEventListener('close', () => { box.replaceChildren(); drag = null; });
box.addEventListener('cancel', e => { if (held) { e.preventDefault(); let_go(); } });
document.addEventListener('keydown', e => { // also when a redraw has taken the focus away
  if (!box.open) return;
  e.stopPropagation(); // the shelves behind listen to the arrows and Escape
  if (held && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); neighbour(e.key === 'ArrowLeft' ? -1 : 1); }
}, true);

/* ---------- the racks ---------- */
function build() {
  shelves = []; items = new Map(); held = null; mode = null;
  const portrait = innerWidth < innerHeight;
  view = portrait ? 0 : null;
  const parts = racks.map(r => document.getElementById(`${r.id}-0`).parentNode), all = [...parts[0].parentNode.children];
  const room = all.slice(0, all.indexOf(parts[0])).filter(e => e.tagName !== 'defs').map(e => e.cloneNode(true));
  const rears = parts.map(e => e.cloneNode(true)), fronts = parts.map(e => all[all.indexOf(e) + racks.length].cloneNode(true));
  layer = svg('g'); marker = svg('rect', {class: 'marker', width: 4, rx: 2, visibility: 'hidden'});
  const ice = svg('g');
  racks.forEach((rack, r) => {
    const drawn = [...rears[r].querySelectorAll('.bay')];
    for (let level = 1; level < 8; level++) {
      const top = rack.boards[level - 1] + LIP, floor = rack.boards[level], list = books(r, level), nodes = [...drawn[level].querySelectorAll('.book')];
      const shelf = {id: `${rack.id}-${level}`, r, level, x: rack.x0 + POST, w: rack.x1 - rack.x0 - 2 * POST, top, floor, list: [], frozen: false};
      list.forEach(({book, place}, i) => {
        const g = svg('g', {class: 'comic'});
        if (nodes.length === list.length) {
          nodes[i].querySelectorAll('title,.outline').forEach(e => e.remove());
          g.append(...nodes[i].childNodes);
        } else g.append(plain(book, place)); // a filter hides some comics on the page
        const item = {id: book.id, book, place, g};
        items.set(book.id, item);
        layer.append(g);
        shelf.list.push(item);
      });
      shelf.glow = svg('rect', {class: 'glow', x: shelf.x, y: top, width: shelf.w, height: floor - top});
      shelf.ice = svg('g');
      ice.append(shelf.glow, shelf.ice);
      shelves.push(shelf);
    }
    drawn.forEach(e => e.remove());
  });
  first = new Map(Object.entries(firstOrder()));
  restore();

  scene = svg('svg', {role: 'group', 'aria-label': 'Three steel shelving racks'}, svg('g', {}, ...room), ...rears, layer, ice, ...fronts, marker);
  bar = el('p', {className: 'said', role: 'status'});
  const tab = (name, v) => el('button', {type: 'button', textContent: name, className: 'tab', onclick: () => look(v)});
  box.replaceChildren(
    el('header', {},
      el('button', {type: 'button', className: 'freeze', textContent: '❄ freeze', onclick: () => choose('freeze')}),
      el('button', {type: 'button', className: 'restart', textContent: 'restart', onclick: () => choose('restart')}),
      el('span', {className: 'tabs'}, tab('all', null), ...racks.map((r, i) => tab(r.id, i))),
      el('button', {type: 'button', textContent: '✕', className: 'shut', ariaLabel: 'Close', onclick: () => box.close()})),
    el('div', {className: 'said-row'}, el('button', {type: 'button', textContent: '‹', className: 'step', ariaLabel: 'The comic to its left', onclick: () => neighbour(-1)}), bar,
      el('button', {type: 'button', textContent: '›', className: 'step', ariaLabel: 'The comic to its right', onclick: () => neighbour(1)})),
    el('div', {className: 'view'}, scene));
  scene.addEventListener('pointerdown', down);
  scene.addEventListener('pointermove', hover);
  scene.addEventListener('click', click);
  look(view);
  layout(false);
  shelves.filter(s => s.frozen).forEach(s => frost(s, false));
  let_go();
  for (const name of PICTURES) new Image().src = art(name); // ready before they are needed
}
function plain(book, {x, y, width, height}) {
  if (book.photo) return svg('image', {href: spine(book), x, y, width, height, preserveAspectRatio: 'none'});
  const [bg, ink] = colors(book), text = svg('text', {class: 'drawn', transform: `translate(${x + width / 2} ${y + 6}) rotate(90)`, 'dominant-baseline': 'central', 'font-size': Math.min(8, width * .72), fill: ink});
  text.textContent = book.title.slice(0, 38);
  return svg('g', {}, svg('rect', {x, y, width, height, fill: bg}), text);
}
function look(v) {
  view = v;
  const [x0, x1] = v === null ? [racks[0].x0, racks.at(-1).x1] : [racks[v].x0, racks[v].x1];
  scene.setAttribute('viewBox', `${x0 - 14} 560 ${x1 - x0 + 28} 1570`);
  box.querySelectorAll('.tab').forEach((t, i) => t.setAttribute('aria-pressed', (i ? i - 1 : null) === v));
  scene.style.aspectRatio = `${x1 - x0 + 28} / 1570`;
}

const used = (shelf, without) => shelf.list.reduce((sum, i) => i === without ? sum : sum + i.place.width + GAP, GAP);
const room = (shelf, without) => shelf.w - used(shelf, without);
const called = s => `${racks[s.r].id} rack, level ${s.level}`;

/** Puts every comic where the lists say, sliding when `move` is true. */
function layout(move) {
  layer.classList.toggle('sliding', move && !calm());
  for (const shelf of shelves) {
    let x = shelf.x + GAP;
    for (const item of shelf.list) {
      const {place} = item, k = Math.min(1, (shelf.floor - shelf.top - 7) / place.height); // a comic too tall for a low shelf is drawn smaller
      Object.assign(item, {x, k, shelf});
      if (item !== drag?.item) pose(item, x, shelf.floor - place.height * k - (item === held ? 9 : 0));
      x += place.width + GAP;
    }
  }
}
function pose({g, place, k}, x, y) { g.style.transform = `translate(${x - place.x * k}px, ${y - place.y * k}px) scale(${k})`; }

/* ---------- picking and putting ---------- */
function say(text, wrong = false) { bar.textContent = text; bar.parentNode.classList.toggle('wrong', wrong); }
function mark() {
  items.forEach(i => i.g.classList.toggle('held', i === held));
  box.classList.toggle('holding', !!held);
  box.classList.toggle('choosing', !!mode);
  for (const m of ['freeze', 'restart']) box.querySelector(`.${m}`).setAttribute('aria-pressed', mode === m);
}
/** What a press on a shelf does: freeze it, restart it, or (null) pick a comic. */
function choose(next) { mode = mode === next ? null : next; let_go(); }
function let_go() {
  held = null;
  mark();
  layout(true);
  say(mode === 'freeze' ? 'Press a shelf to freeze it, press it again to thaw it.'
    : mode === 'restart' ? 'Press a shelf to put it back as it was at first.' : 'Press a comic to pick it up.');
}
function pick(item) {
  if (item.shelf.frozen) return refuse(item.shelf);
  held = item;
  mark();
  layout(true);
  say(`${item.book.title}: press its new place.`);
}
function neighbour(step) {
  if (!held) return;
  const {list} = held.shelf, next = list[list.indexOf(held) + step];
  if (next) pick(next);
}
function refuse(shelf) {
  say(`Frozen solid: ${called(shelf)}. Nothing on it moves.`, true);
  if (!calm()) shelf.ice.animate([0, -4, 4, -3, 3, 0].map(x => ({transform: `translateX(${x}px)`})), 320);
}
function at(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(scene.getScreenCTM().inverse());
  const shelf = shelves.find(s => p.x > s.x - POST && p.x < s.x + s.w + POST && p.y > s.top - 8 && p.y < s.floor + LIP);
  if (!shelf) return {p};
  const others = shelf.list.filter(i => i !== held), far = i => Math.max(i.x - p.x, p.x - i.x - i.place.width, 0);
  const near = shelf.list.reduce((a, b) => a && far(a) <= far(b) ? a : b, null);
  return {p, shelf, item: near && far(near) < 14 ? near : null, index: others.filter(i => i.x + i.place.width / 2 < p.x).length};
}
function put({shelf, index}) {
  if (!shelf) return let_go();
  if (shelf.frozen) return refuse(shelf);
  const item = held, from = item.shelf;
  if (item.place.width + GAP > room(shelf, item)) {
    layout(true);
    return alarm(shelf, `No room for ${item.book.title}.`);
  }
  const before = room(shelf);
  from.list.splice(from.list.indexOf(item), 1);
  shelf.list.splice(index, 0, item);
  held = null;
  mark();
  layout(true);
  save();
  say(`${item.book.title} stands on: ${called(shelf)}.`);
  if (shelf !== from && before >= FULL && room(shelf) < FULL) alarm(shelf, 'That was the last comic that fits.');
}

let dragged = false;
function click(e) {
  if (dragged) { dragged = false; return; }
  const spot = at(e);
  if (mode) { if (spot.shelf) (mode === 'freeze' ? freeze : restart)(spot.shelf); return; }
  if (!held) { if (spot.item) pick(spot.item); else if (spot.shelf?.frozen) refuse(spot.shelf); return; }
  if (spot.item === held) return let_go();
  put(spot);
}
function hover(e) { // with a mouse, the bar names the comic under the pointer
  if (e.pointerType !== 'mouse' || drag || held || mode) return;
  const {item} = at(e);
  if (item) say(item.book.title);
}
function down(e) { // dragging is for the mouse; a finger scrolls, and presses twice
  dragged = false;
  if (e.pointerType !== 'mouse' || e.button || mode) return;
  const {item} = at(e), {clientX, clientY} = e;
  if (!item) return;
  const stop = new AbortController(), on = (type, f) => addEventListener(type, f, {signal: stop.signal});
  on('pointermove', m => {
    if (!drag) {
      if (Math.hypot(m.clientX - clientX, m.clientY - clientY) < 6) return;
      dragged = true;
      if (item.shelf.frozen) { stop.abort(); return refuse(item.shelf); }
      pick(item);
      drag = {item};
      layer.append(item.g);
      item.g.classList.add('dragged');
    }
    const {p, shelf, index} = at(m);
    pose(item, p.x - item.place.width / 2, p.y - item.place.height * item.k / 2);
    marker.setAttribute('visibility', shelf ? 'visible' : 'hidden');
    if (!shelf) return;
    const others = shelf.list.filter(i => i !== item), next = others[index], prev = others[index - 1];
    marker.setAttribute('x', (next ? next.x : prev ? prev.x + prev.place.width + GAP : shelf.x + GAP) - 3);
    marker.setAttribute('y', shelf.top + 4);
    marker.setAttribute('height', shelf.floor - shelf.top - 4);
    marker.classList.toggle('no', shelf.frozen || item.place.width + GAP > room(shelf, item));
  });
  on('pointerup', u => { stop.abort(); if (drag) { drop(); put(at(u)); if (held) setTimeout(() => held === item && letGoQuietly()); } });
  on('pointercancel', () => { stop.abort(); if (drag) { drop(); let_go(); } });
  const drop = () => { drag = null; item.g.classList.remove('dragged'); marker.setAttribute('visibility', 'hidden'); };
}
function letGoQuietly() { held = null; mark(); layout(true); } // keeps the message that says why it went back

/* ---------- ice ---------- */
function freeze(shelf) {
  shelf.frozen = !shelf.frozen;
  if (shelf.frozen) frost(shelf, true); else thaw(shelf);
  save();
  if (shelf.frozen) keepOrder(freezeShelf(realOrder(), Object.fromEntries(shelves.map(s => [s.id, s.list.map(i => i.id)])), shelf.id));
  say(shelf.frozen ? `Frozen: ${called(shelf)}. Its comics now stand there on the main page too.` : `Thawed: ${called(shelf)}. Its comics move again.`);
}
const BEATS = Array.from({length: 8}, (_, i) => `wing-${i + 1}`); // the eight positions of one beat of the wing
const PICTURES = ['frost-1', 'frost-2', 'frost-3', 'frost-4', 'frost-5', 'icicles', 'fur', ...BEATS]; // rendered by tools/render-ice.py and tools/render-wing.py
const art = name => `${BASE}move/${name}.webp`;

function frost(shelf, grow) {
  const {x, w, top, floor, ice} = shelf, h = floor - top, flip = (shelf.level + shelf.r) % 2; // neighbours get the picture turned round
  const box = `x="${x}" y="${top}" width="${w}" height="${h}" preserveAspectRatio="none"`;
  const breath = Array.from({length: 7}, (_, i) => `<ellipse class="mist" style="--d:${(i * .23).toFixed(2)}s" cx="${x + w * (i + .5) / 7}" cy="${floor - 6}" rx="${w / 7}" ry="${h * .2}"/>`).join('');
  ice.innerHTML = `<defs><radialGradient id="ice-mist"><stop stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <g ${flip ? `transform="matrix(-1 0 0 1 ${2 * x + w} 0)"` : ''}><rect class="chill" ${box}/>${[1, 2, 3, 4, 5].map(k => `<image class="frost" style="--k:${k}" href="${art(`frost-${k}`)}" ${box}/>`).join('')}
    <g class="hanging"><image href="${art('icicles')}" x="${x}" y="${top - 3}" width="${w}" height="${h * .82}" preserveAspectRatio="none"/></g></g>${grow ? breath : ''}`;
  ice.setAttribute('class', grow && !calm() ? 'ice growing' : 'ice');
}
function thaw(shelf) {
  const {ice, x, w, floor} = shelf;
  if (calm()) return ice.replaceChildren();
  ice.querySelectorAll('.mist').forEach(e => e.remove());
  for (let i = 0; i < 14; i++) ice.append(svg('ellipse', {class: 'drop', cx: x + Math.random() * w, cy: floor + 6, rx: 1.5, ry: 2.6, style: `--d:${(Math.random() * 1.1).toFixed(2)}s`}));
  ice.setAttribute('class', 'ice melting');
  setTimeout(() => { if (!shelf.frozen) ice.replaceChildren(); }, 1900);
}

/* ---------- the alarm of a full shelf ---------- */
function alarm(shelf, why) {
  say(`Shelf full: ${called(shelf)}. ${why}`, true);
  const mine = ++alarmed;
  shelf.glow.classList.remove('on');
  shelf.glow.getBoundingClientRect(); // starts the flashing over
  shelf.glow.classList.add('on');
  box.querySelector('.alarm')?.remove();
  const sign = el('div', {className: 'alarm', ariaHidden: 'true'});
  const wing = `<g class="wing">${BEATS.map((b, i) => `<image style="--i:${i}" href="${art(b)}" x="-13" y="-98" width="240" height="218"/>`).join('')}</g>`;
  sign.innerHTML = `<div class="beams"></div><svg viewBox="-250 -150 500 300">
    <defs><linearGradient id="sign-red" x2="0" y2="1"><stop stop-color="#f0444a"/><stop offset="1" stop-color="#a80f18"/></linearGradient></defs>
    <path d="M0-138L146 118H-146Z" fill="url(#sign-red)" stroke="url(#sign-red)" stroke-width="12" stroke-linejoin="round"/>
    <g transform="translate(20 0)">${wing}</g><g transform="translate(-20 0) scale(-1 1)">${wing}</g>
    <image href="${art('fur')}" x="-43" y="-28" width="86" height="104"/><image href="${BASE}face.webp" x="-47" y="-76" width="94" height="118"/>
    <text y="106">SHELF FULL</text></svg>`;
  box.append(sign);
  setTimeout(() => { if (mine === alarmed) { sign.remove(); shelf.glow.classList.remove('on'); } }, 2800);
}

/* ---------- restart, and what this browser remembers ---------- */
/** One shelf as it was at first: its comics come back from the other shelves, and the others on it go home. */
function restart(shelf) {
  const was = shelf.list, wasFrozen = shelf.frozen, start = (first.get(shelf.id) ?? []).map(id => items.get(id)).filter(Boolean);
  if (wasFrozen) { shelf.frozen = false; thaw(shelf); }
  const list = start.filter(i => i.shelf === shelf || !i.shelf.frozen), stuck = start.length - list.length; // nothing leaves another frozen shelf
  for (const i of list) if (i.shelf !== shelf) i.shelf.list = i.shelf.list.filter(other => other !== i);
  shelf.list = list;
  let elsewhere = 0;
  for (const item of was) if (!list.includes(item) && !goHome(item, shelf)) elsewhere++;
  const changed = wasFrozen || was.length !== list.length || was.some((i, n) => i !== list[n]);
  layout(true);
  save();
  if (keptOrder()) { // the page itself only differs once a shelf was frozen
    const order = freezeShelf(realOrder(), Object.fromEntries(shelves.map(s => [s.id, s.list.map(i => i.id)])), shelf.id);
    const same = [...first].every(([id, list]) => list.join() === (order[id] ?? []).join());
    keepOrder(same ? null : order);
  }
  say(`${changed ? 'Restarted' : stuck ? 'Nothing could come back' : 'Already as it was at first'}: ${called(shelf)}.`
    + (stuck ? ` Still on a frozen shelf: ${stuck}.` : '') + (elsewhere ? ` No room on their own shelf: ${elsewhere}, so they stand on another one.` : ''));
}
/** False when its own shelf is frozen or full: then it goes to the one with the most room. */
function goHome(item, from) {
  const fits = s => s !== from && !s.frozen && item.place.width + GAP <= room(s);
  const home = shelves.find(s => first.get(s.id)?.includes(item.id));
  if (home && fits(home)) {
    const ids = first.get(home.id), before = ids.slice(0, ids.indexOf(item.id)).findLast(id => home.list.some(i => i.id === id));
    home.list.splice(home.list.findIndex(i => i.id === before) + 1, 0, item);
    return true;
  }
  (shelves.filter(fits).sort((a, b) => room(b) - room(a))[0] ?? from).list.push(item);
  return false;
}
function save() {
  try { localStorage.setItem(SAVE, JSON.stringify({order: shelves.map(s => [s.id, s.list.map(i => i.id)]), frozen: shelves.filter(s => s.frozen).map(s => s.id)})); } catch { /* it lasts until the page closes */ }
}
function restore() {
  try {
    const {order, frozen} = JSON.parse(localStorage.getItem(SAVE)), ids = order.flatMap(([, list]) => list);
    if (ids.length !== items.size || new Set(ids).size !== ids.length || !ids.every(id => items.has(id))) return; // the collection has changed since
    for (const s of shelves) {
      s.list = order.find(([id]) => id === s.id)[1].map(id => items.get(id));
      s.frozen = frozen.includes(s.id);
    }
  } catch { /* nothing saved yet */ }
}

// Shelves that were frozen before freezing counted on the page itself; for the others this changes nothing.
try {
  const {order, frozen} = JSON.parse(localStorage.getItem(SAVE)), moved = Object.fromEntries(order), real = realOrder();
  const sorted = o => Object.values(o).flat().sort().join();
  if (frozen.length && sorted(moved) === sorted(real)) keepOrder(frozen.reduce((now, id) => freezeShelf(now, moved, id), real));
} catch { /* nothing saved yet */ }
