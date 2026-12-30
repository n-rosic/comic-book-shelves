// Moving comics: pick a comic and put it on any shelf, freeze a shelf so that nothing on it moves, or restart.
// Plain JavaScript in its own <dialog>. It works on a copy of the racks that the page has drawn; the page itself stays as it is.
import './move.css'
import { placeBooks, spineUrl as spine } from './books.ts'
import { colorsOf as colors } from './drawn.ts'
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

const opener = el('button', {type: 'button', className: 'move-open'});
opener.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M4 15h28M4 32h28" stroke="#1d1f21" stroke-width="3"/><path d="M7 4h4v10H7z" fill="#1f3d66"/><path d="M12 5h4v9h-4z" fill="#e3b32f"/><path d="M25 21h4v10h-4z" fill="#c3262b"/><path d="M20 5q9 0 7 12m-4-4l4 5 4-5" fill="none" stroke="#1d1f21" stroke-width="2.500"/></svg><span>move<i> comics</i></span>';
const box = el('dialog', {className: 'move', ariaLabel: 'Move comics between the shelves'});
// the games stand together in the corner
document.body.append(el('div', {className: 'games'}, opener, ...document.querySelectorAll('.guess-open, .smash-open')), box);

let shelves, first, items, held, freezing, view, scene, bar, layer, marker, drag = null, alarmed = 0;

opener.onclick = () => { box.showModal(); build(); };
box.addEventListener('close', () => { box.replaceChildren(); drag = null; });
box.addEventListener('cancel', e => { if (held) { e.preventDefault(); let_go(); } });
box.addEventListener('keydown', e => {
  e.stopPropagation(); // the shelves behind listen to the arrows and Escape
  if (held && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); neighbour(e.key === 'ArrowLeft' ? -1 : 1); }
});

/* ---------- the racks ---------- */
function build() {
  shelves = []; items = new Map(); held = null; freezing = false;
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
  first = new Map(shelves.map(s => [s.id, s.list.map(i => i.id)]));
  restore();

  scene = svg('svg', {role: 'group', 'aria-label': 'Three steel shelving racks'}, svg('g', {}, ...room), ...rears, layer, ice, ...fronts, marker);
  bar = el('p', {className: 'said', role: 'status'});
  const tab = (name, v) => el('button', {type: 'button', textContent: name, className: 'tab', onclick: () => look(v)});
  box.replaceChildren(
    el('header', {},
      el('button', {type: 'button', className: 'freeze', textContent: '❄ freeze', onclick: () => { freezing = !freezing; let_go(); }}),
      el('button', {type: 'button', textContent: 'restart', onclick: restart}),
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
  box.classList.toggle('freezing', freezing);
  box.querySelector('.freeze').setAttribute('aria-pressed', freezing);
}
function let_go() {
  held = null;
  mark();
  layout(true);
  say(freezing ? 'Press a shelf to freeze it, press it again to thaw it.' : 'Press a comic to pick it up.');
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
  if (freezing) { if (spot.shelf) freeze(spot.shelf); return; }
  if (!held) { if (spot.item) pick(spot.item); else if (spot.shelf?.frozen) refuse(spot.shelf); return; }
  if (spot.item === held) return let_go();
  put(spot);
}
function hover(e) { // with a mouse, the bar names the comic under the pointer
  if (e.pointerType !== 'mouse' || drag || held || freezing) return;
  const {item} = at(e);
  if (item) say(item.book.title);
}
function down(e) { // dragging is for the mouse; a finger scrolls, and presses twice
  dragged = false;
  if (e.pointerType !== 'mouse' || e.button || freezing) return;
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
  say(shelf.frozen ? `Frozen: ${called(shelf)}.` : `Thawed: ${called(shelf)}. Its comics move again.`);
}
function frost(shelf, grow) {
  const {x, w, top, floor, ice} = shelf, h = floor - top, id = `ice-${shelf.id}`;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const branch = (bx, by, len, angle) => { // a frost fern: a stem with short twigs on both sides
    const c = Math.cos(angle), s = Math.sin(angle);
    let d = `M${bx} ${by}l${c * len} ${s * len}`;
    for (let t = .2; t < .95; t += .15) for (const side of [-1, 1]) {
      const twig = len * .34 * (1.05 - t), a = angle + side * .95;
      d += `M${bx + c * len * t} ${by + s * len * t}l${Math.cos(a) * twig} ${Math.sin(a) * twig}`;
    }
    return d;
  };
  let ferns = '', icicles = '';
  for (let i = 0; i < 11; i++) {
    const low = i % 2, bx = x + w * (i + rnd(.1, .9)) / 11;
    ferns += `<path pathLength="1" style="--d:${rnd(.1, .8).toFixed(2)}s" d="${branch(bx, low ? floor : top, rnd(.45, .85) * h, (low ? -1 : 1) * Math.PI / 2 + rnd(-.6, .6))}"/>`;
  }
  for (let ix = x + 6; ix < x + w - 14;) {
    const iw = rnd(8, 17), il = rnd(14, h * .42);
    icicles += `<path style="--d:${rnd(.5, 1.1).toFixed(2)}s" d="M${ix} ${top - 2}h${iw}q${-iw * .3} ${il * .5} ${-iw / 2} ${il}q${-iw * .2} ${-il * .5} ${-iw / 2} ${-il}z"/>`;
    ix += iw + rnd(0, 16);
  }
  ice.innerHTML = `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#eefaff" stop-opacity=".85"/><stop offset=".45" stop-color="#a9dcf5" stop-opacity=".42"/><stop offset="1" stop-color="#e2f5ff" stop-opacity=".8"/></linearGradient></defs>
    <rect class="sheet" x="${x}" y="${top}" width="${w}" height="${h}" fill="url(#${id})"/><g class="ferns">${ferns}</g>
    <path class="shine" d="M${x + w * .12} ${floor}l${h * .5} ${-h}h26l${-h * .5} ${h}zM${x + w * .22} ${floor}l${h * .5} ${-h}h9l${-h * .5} ${h}z"/>
    <path class="snow" d="M${x} ${floor}v-7q${w * .08} -9 ${w * .17} -3t${w * .2} -2 ${w * .22} 1 ${w * .2} -1 ${w * .21} 0v12z"/><g class="icicles">${icicles}</g>`;
  ice.setAttribute('class', grow && !calm() ? 'ice growing' : 'ice');
}
function thaw({ice}) {
  if (calm()) return ice.replaceChildren();
  const gone = [...ice.children].filter(e => e.tagName !== 'defs').map(e => e.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'translateY(26px)'}], {duration: 650, easing: 'ease-in', fill: 'forwards'}).finished);
  Promise.all(gone).then(() => { if (!shelves.find(s => s.ice === ice)?.frozen) ice.replaceChildren(); }, () => {});
}

/* ---------- the alarm of a full shelf ---------- */
const PAGE = '<path d="M0 0Q34-50 118-58Q104-34 112-12Q88-16 84 8Q62 0 54 22Q34 12 0 34Z" fill="#fff8e6" stroke="#1d1f21" stroke-width="4" stroke-linejoin="round"/><path d="M20-14L52-34L56-12L26 4ZM62-38L96-46L92-26L66-16ZM16 10L44 0" fill="#ffd23f" stroke="#1d1f21" stroke-width="2.500" stroke-linejoin="round"/>';
function alarm(shelf, why) {
  say(`Shelf full: ${called(shelf)}. ${why}`, true);
  const mine = ++alarmed;
  shelf.glow.classList.remove('on');
  shelf.glow.getBoundingClientRect(); // starts the flashing over
  shelf.glow.classList.add('on');
  box.querySelector('.alarm')?.remove();
  const sign = el('div', {className: 'alarm', ariaHidden: 'true'});
  sign.innerHTML = `<div class="beams"></div><svg viewBox="-160 -150 320 300">
    <path d="M0-138L146 118H-146Z" fill="#d3202a" stroke="#fff" stroke-width="12" stroke-linejoin="round"/><path d="M0-138L146 118H-146Z" fill="none" stroke="#1d1f21" stroke-width="3" stroke-linejoin="round"/>
    <g transform="translate(34 14)"><g class="wing">${PAGE}</g></g><g transform="translate(-34 14) scale(-1 1)"><g class="wing">${PAGE}</g></g>
    <image href="${BASE}face.webp" x="-49" y="-66" width="98" height="123"/><text y="104">SHELF FULL</text></svg>`;
  box.append(sign);
  setTimeout(() => { if (mine === alarmed) { sign.remove(); shelf.glow.classList.remove('on'); } }, 2800);
}

/* ---------- restart, and what this browser remembers ---------- */
function restart() {
  shelves.forEach(s => {
    s.list = first.get(s.id).map(id => items.get(id));
    if (s.frozen) { s.frozen = false; thaw(s); }
  });
  freezing = false;
  let_go();
  try { localStorage.removeItem(SAVE); } catch { /* nothing was kept */ }
  say('Every comic is back in its first place.');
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
