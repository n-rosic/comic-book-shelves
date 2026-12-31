// Shelf game: a paper cut-out pushes a rack over, and the player puts the comics back in order.
// Plain JavaScript in its own <dialog>, outside React. It copies the racks and spines that the page has already drawn.
import './smash.css'
import { placeBooks, shelfName, spineUrl as spine } from './books.ts'
import { colorsOf as colors } from './drawn.ts'
import { levelLabel, RACKS as racks } from './racks.ts'

const BASE = import.meta.env.BASE_URL;
const books = (rack, level) => placeBooks(racks[rack], level);
const name = (rack, level) => shelfName(racks[rack], level) || levelLabel(racks[rack], level);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
const shuffle = a => {
  a = [...a];
  for (let i = a.length; i-- > 1;) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; }
  return a;
};

const opener = el('button', {type: 'button', className: 'smash-open', title: 'Smash a shelf'});
opener.innerHTML = `<img src="${BASE}smash-icon.webp" alt=""><span>smash</span>`;
const box = el('dialog', {className: 'smash', ariaLabel: 'Put the comics back'});
document.body.append(opener, box);

let run = 0;      // raised to cancel an animation that is still going
const FALLEN = 'comic-shelves-smashed';
let done = []; // the shelves that were already smashed, the last one at the end
try { done = JSON.parse(localStorage.getItem(FALLEN)) ?? []; } catch { /* starts empty */ }
let game = null;  // {rack, level, order, slots, held, notes, start}

const shelves = () => racks.flatMap((_, r) => Array.from({length: 8}, (_, l) => ({r, l, n: books(r, l).length}))).filter(s => s.n >= 4);
function chosen() {
  const id = document.querySelector('.bay.active')?.id;
  return shelves().find(({r, l}) => `${racks[r].id}-${l}` === id) ?? other(); // no shelf zoomed in: another one each time
}
function other() { // every shelf once, in a random order, before any comes back
  const key = s => `${s.r}-${s.l}`, all = shelves();
  let left = all.filter(s => !done.includes(key(s)));
  if (!left.length) {
    done = done.slice(-1);
    left = all.filter(s => !done.includes(key(s)));
  }
  return left[Math.floor(Math.random() * left.length)];
}

opener.onclick = () => { const s = chosen(); if (s) { box.showModal(); smash(s.r, s.l); } };
box.addEventListener('close', () => { run++; game = null; box.classList.remove('saved'); box.replaceChildren(); });
document.addEventListener('keydown', e => { // also when a redraw has taken the focus away
  if (!box.open) return;
  e.stopPropagation(); // keep the arrows and Escape away from the shelves behind
  if (e.key.toLowerCase() === 'l' && !e.metaKey && !e.ctrlKey && game?.slots) { e.preventDefault(); toggleNotes(); }
}, true);

function bar(...buttons) {
  return el('header', {}, el('p', {textContent: name(game.rack, game.level)}), ...buttons,
    el('button', {type: 'button', textContent: '✕', ariaLabel: 'Close the game', onclick: () => box.close()}));
}

/* ---------- the smash: the real rack, wall and floor, copied from the page ---------- */
const NS = 'http://www.w3.org/2000/svg';
const FEET = 2085, FPS = 9; // stop motion: nine still pictures a second
// person.webp is a paper cut-out of a photo; its pose never changes, it is only moved and tilted.
// Scale: the 2.5 m rack is 1508 units, so 1.85 m from soles to cap is 1116; the picture adds an empty edge of 8 units, where its white paper outline was.
const DOLL = {w: 515, h: 1131, foot: 304, handX: -301, handY: -972}; // foot: from its left edge; hand: from the feet
let art = new Map(); // comic id -> its drawing on the page and that drawing's box
const num = (e, k) => +e.getAttribute(k);

function copyRack(rack) {
  const {id} = racks[rack], back = document.getElementById(`${id}-0`).parentNode, all = [...back.parentNode.children];
  const front = all[all.indexOf(back) + racks.length].cloneNode(true);
  const room = all.slice(0, all.indexOf(document.getElementById(`${racks[0].id}-0`).parentNode))
    .filter(e => e.tagName !== 'defs' && !/shadow-|#mirror/.test(e.outerHTML)).map(e => e.cloneNode(true));
  const rear = back.cloneNode(true), found = [];
  art = new Map();
  rear.querySelectorAll('.bay').forEach((bay, level) => {
    const list = books(rack, level), nodes = [...bay.querySelectorAll('.book')];
    nodes.forEach((n, i) => {
      const g = document.createElementNS(NS, 'g'), r = n.querySelector('rect');
      n.querySelectorAll('title,.outline').forEach(e => e.remove());
      g.append(...n.childNodes);
      const place = {x: num(r, 'x'), y: num(r, 'y'), w: num(r, 'width'), h: num(r, 'height')};
      found.push({g, ...place});
      if (nodes.length === list.length) art.set(list[i].book.id, {g: g.cloneNode(true), ...place});
    });
    bay.remove();
  });
  return {room, rear, front, found};
}

function smash(rack, level) {
  const mine = ++run, {x0, x1} = racks[rack];
  done = [...done.filter(k => k !== `${rack}-${level}`), `${rack}-${level}`];
  try { localStorage.setItem(FALLEN, JSON.stringify(done)); } catch { /* it lasts until the page closes */ }
  game = {rack, level, notes: false, order: books(rack, level).map(p => p.book),
    rest: racks[rack].boards.map((_, l) => l).filter(l => l !== level && books(rack, l).length > 1)};
  const {room, rear, front, found} = copyRack(rack);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return play();

  const items = found.map(b => ({...b, cx: b.x + b.w / 2, cy: b.y + b.h / 2,
    at: 2.7 + 1.6 * (b.x - x0) / (x1 - x0) + Math.random() * .9}));
  const holder = el('div', {className: 'stage'});
  holder.innerHTML = `<svg viewBox="${x0 - 330} 520 ${x1 - x0 + 860} 1790" role="img" aria-label="Stop motion: a paper cut-out of a man in a cap pushes the rack over until every comic falls out">
   <g class="room"></g><image href="${BASE}room/shadow-floor.webp" x="${x0 - 30}" y="2040" width="${x1 - x0 + 60}" height="80" preserveAspectRatio="none"/>
   <g class="all"><g class="rack"><g class="back"></g><g class="in"></g><g class="front"></g></g><g class="man"><ellipse cx="0" cy="-6" rx="215" ry="16" fill="#2b1708" opacity=".35"/><image class="doll" href="${BASE}person.webp" x="${-DOLL.foot}" y="${-DOLL.h + 8}" width="${DOLL.w}" height="${DOLL.h}"/></g><g class="out"></g></g></svg>`;
  const $ = q => holder.querySelector(q);
  $('.room').append(...room); $('.back').append(rear); $('.front').append(front); $('.in').append(...items.map(b => b.g));
  box.replaceChildren(bar(el('button', {type: 'button', textContent: 'skip', onclick: () => { run++; play(); }})), holder);
  const [all, shelf, fallen, man, doll] = ['.all', '.rack', '.out', '.man', '.doll'].map($);
  const heap = {};
  const turn = (x, y, a) => { // the rack pivots on its left foot
    const c = Math.cos(a), s = Math.sin(a), dx = x - x0, dy = y - FEET;
    return [x0 + dx * c - dy * s, FEET + dx * s + dy * c];
  };
  const pose = (b, x, y, r) => b.g.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) translate(${-b.cx} ${-b.cy})`);

  const wobble = n => (Math.random() - .5) * n; // no two pictures line up exactly
  const picture = t => {
    // three shoves: two that rock the rack and one that holds it over
    const bump = at => t > at && t < at + .5 ? Math.sin((t - at) / .5 * Math.PI) : 0;
    const held = ease((t - 2.5) / .7) * (1 - clamp((t - 5.2) / .3, 0, 1) ** 2);
    const a = -(bump(1.3) * .045 + bump(1.9) * .075 + held * (.19 + (t > 3 && t < 5 ? wobble(.03) : 0))), deg = a * 180 / Math.PI;
    shelf.setAttribute('transform', `rotate(${deg} ${x0} ${FEET})`);

    // the hand stays on the right post while he pushes
    const lean = deg * .55 + wobble(1.2), c = Math.cos(lean * Math.PI / 180), n = Math.sin(lean * Math.PI / 180);
    const [post] = turn(x1, FEET + 8 + DOLL.handY, a);
    const touch = post - (DOLL.handX * c - DOLL.handY * n) - 20;
    const away = 900 * (1 - ease(t / 1.2)) + 1100 * ease((t - 6.5) / 1), walk = t < 1.2 || t > 6.5;
    const hop = walk ? Math.abs(Math.sin(t * 9)) * 45 : t > 5.6 ? Math.abs(Math.sin((t - 5.6) * 7)) * 90 : 0;
    man.setAttribute('transform', `translate(${touch + away + wobble(5)} ${FEET + 8})`);
    doll.setAttribute('transform', `translate(0 ${-hop}) rotate(${walk ? Math.sin(t * 9) * 6 : lean})`);

    for (const b of items) {
      if (b.free || t < b.at) continue;
      const [x, y] = turn(b.cx, b.cy, a);
      Object.assign(b, {free: true, px: x, py: y, r: deg, vx: -60 - Math.random() * 260 + (x1 - x) * .25, vy: -Math.random() * 200, vr: (Math.random() < .3 ? 1 : -1) * (70 + Math.random() * 190)});
      fallen.append(b.g);
    }
    for (let k = 0; k < 6; k++) items.forEach(b => b.free && !b.done && fall(b, 1 / FPS / 6));
    for (const b of items) if (b.free && !b.still) { pose(b, b.px, b.py, b.r); b.still = b.done; }
    all.setAttribute('transform', `translate(0 ${t > 5.4 && t < 5.8 ? wobble(36) : 0})`);
  };
  const fall = (b, dt) => {
    b.vy += 2900 * dt; b.px += b.vx * dt; b.py += b.vy * dt; b.r += b.vr * dt;
    const bin = Math.round(b.px / 120), ground = 2215 - (heap[bin] ?? 0);
    if (b.py <= ground || b.vy <= 0) return;
    b.py = ground;
    if (!b.bounced) { b.bounced = true; b.vy *= -.2; b.vx *= .5; b.vr *= .5; return; }
    b.done = true;
    b.r = Math.round((b.r - 90) / 180) * 180 + 90 + wobble(16);
    heap[bin] = Math.min(190, (heap[bin] ?? 0) + b.w * .7);
  };

  let began = null, shown = -1;
  const frame = now => {
    if (mine !== run) return;
    began ??= now;
    const due = Math.floor((now - began) / 1000 * FPS);
    if (due > shown) picture(++shown / FPS); // a slow phone shows every picture, only later
    if (shown / FPS > 7.4) return play();
    requestAnimationFrame(frame);
  };
  const photo = new Image(); // start once the cut-out can be drawn
  photo.src = `${BASE}person.webp`;
  photo.decode().catch(() => {}).then(() => requestAnimationFrame(frame));
}

/* ---------- putting them back ---------- */
function play() {
  run++;
  const n = game.order.length;
  Object.assign(game, {slots: Array(n).fill(null), pile: shuffle(game.order), held: null, start: Date.now(), over: false,
    tilt: new Map(game.order.map(b => [b.id, [Math.random() * 5 - 2.5, Math.random() * .4]]))});
  const again = el('button', {type: 'button', textContent: 'restart', onclick: () => smash(game.rack, game.level)});
  const next = el('button', {type: 'button', textContent: 'other shelf', onclick: () => { const s = other(); if (s) smash(s.r, s.l); }});
  const notes = el('button', {type: 'button', className: 'n', textContent: 'list', title: 'The comics in order (L)', ariaLabel: 'List: the comics in order', onclick: toggleNotes});
  const list = el('aside', {className: 'list', hidden: !game.notes}, el('h2', {textContent: 'list'}), el('ol', {}, ...game.order.map(b => el('li', {textContent: b.title}))));
  game.rows = el('div', {className: 'rows'});
  game.say = el('p', {className: 'say', role: 'status'});
  game.heap = el('div', {className: 'pile'});
  box.replaceChildren(bar(notes, again, next), el('div', {className: 'play'}, el('div', {className: 'table'}, game.rows, game.say, game.heap), list));
  notes.setAttribute('aria-pressed', game.notes);
  say('Pick a comic, then its place on the shelf.');
  box.classList.remove('saved');
  draw();
}
addEventListener('resize', () => game?.slots && draw());

function toggleNotes() {
  game.notes = !game.notes;
  box.querySelector('.list').hidden = !game.notes;
  box.querySelector('.n').setAttribute('aria-pressed', game.notes);
  draw();
}
function say(text, wrong = false) { game.say.textContent = text; game.say.classList.toggle('wrong', wrong); }
const right = i => game.slots[i]?.title === game.order[i].title; // two copies of one title are interchangeable

function draw() {
  const {order, slots, held, rows, heap, tilt} = game, n = order.length;
  const wide = rows.clientWidth || innerWidth - 28, per = Math.ceil(n / Math.ceil(n / Math.max(4, Math.floor((wide - 30) / 27))));
  const lines = Math.ceil(n / per), H = clamp((innerHeight * (game.notes && innerWidth <= 700 ? .28 : .46)) / lines - 8, 74, 300);
  const tall = Math.max(...order.map(b => b.height));
  box.classList.toggle('holding', !!held);
  rows.style.setProperty('--h', `${H}px`);
  rows.style.setProperty('--w', `${Math.min(40, (wide - 30) / per)}px`);
  rows.replaceChildren(...Array.from({length: lines}, (_, row) => el('div', {className: 'shelf'}, ...slots.slice(row * per, row * per + per).map((b, c) => {
    const i = row * per + c;
    const slot = el('button', {type: 'button', className: `slot${b ? right(i) ? ' good' : ' bad' : ''}${b && b === held ? ' held' : ''}`,
      ariaLabel: `Place ${i + 1}: ${b ? `${b.title}, ${right(i) ? 'right' : 'wrong'}` : 'empty'}`, onclick: () => tapSlot(i)}, el('i'), el('b', {textContent: i + 1}));
    slot.dataset.i = i;
    if (b) {
      const h = (H - 26) * b.height / tall, [bg, ink] = colors(b);
      const real = art.get(b.id), s = el('span', {className: 'spine-box'}, real ? '' : b.photo ? el('img', {src: spine(b), alt: ''}) : el('em', {textContent: b.title}));
      if (real) { // the same drawing as on the page
        const v = document.createElementNS(NS, 'svg');
        v.setAttribute('viewBox', `${real.x} ${real.y} ${real.w} ${real.h}`);
        v.setAttribute('preserveAspectRatio', 'none');
        v.append(real.g.cloneNode(true));
        s.append(v);
      }
      s.style.cssText = `height:${h}px;width:${clamp(h * b.width / b.height, 9, 46)}px;background:${bg};color:${ink}`;
      slot.firstChild.append(s);
      if (!right(i)) drag(slot, b);
    }
    return slot;
  }))));
  [...rows.children].forEach(shelf => shelf.style.setProperty('--n', shelf.children.length));
  heap.replaceChildren(...game.pile.map(b => {
    const [bg, ink] = colors(b), [r, d] = tilt.get(b.id);
    const e = el('button', {type: 'button', title: b.title, ariaLabel: b.title, className: b === held ? 'held' : '', onclick: () => hold(b)});
    const real = b.photo && art.get(b.id);
    if (real) e.append(lying(real)); else e.textContent = b.title;
    e.classList.toggle('real', !!real);
    e.style.cssText = `--c:${bg};--t:${ink};--r:${r}deg;--d:${d}s`;
    if (game.settled) e.style.animation = 'none';
    drag(e, b);
    return e;
  }));
  game.settled = true;
  heap.classList.toggle('fits', heap.scrollHeight <= heap.clientHeight + 1);
  if (game.over) heap.replaceChildren(win());
  heap.style.display = game.over ? 'flex' : '';
}

function lying({g, x, y, w, h}) { // a photographed spine on its side, so its title reads from left to right
  const v = document.createElementNS(NS, 'svg'), turned = document.createElementNS(NS, 'g');
  v.setAttribute('viewBox', `0 0 ${h} ${w}`);
  v.setAttribute('preserveAspectRatio', 'none');
  v.style.height = `${clamp(w / h * 230, 20, 40)}px`;
  turned.setAttribute('transform', `translate(${-y} ${x + w}) rotate(-90)`);
  turned.append(g.cloneNode(true));
  v.append(turned);
  return v;
}

function hold(b) {
  game.held = game.held === b ? null : b;
  say(game.held ? `${b.title}: where does it go?` : 'Pick a comic.');
  draw();
}
function tapSlot(i) {
  const b = game.slots[i];
  if (game.held && game.held !== b) return put(game.held, i);
  if (b && !right(i)) hold(b);
}
function put(b, i) {
  if (right(i)) { game.held = null; say(`Place ${i + 1} is already right.`); return draw(); }
  const from = game.slots.indexOf(b), there = game.slots[i];
  if (from === i) { game.held = null; return draw(); }
  if (from >= 0) game.slots[from] = null; else game.pile = game.pile.filter(x => x !== b);
  if (there) game.pile.push(there);
  game.slots[i] = b;
  game.held = null;
  const ok = right(i), left = game.slots.filter((_, k) => !right(k)).length;
  if (!left) { game.over = true; box.classList.add('saved'); }
  say(ok ? left ? `Right! ${left} to go.` : 'Every comic is back.' : `${b.title} does not go in place ${i + 1}.`, !ok);
  draw();
  box.querySelector(`.slot[data-i="${i}"]`)?.focus({preventScroll: true});
}
function win() {
  const s = Math.round((Date.now() - game.start) / 1000);
  game.time ??= `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return el('div', {className: 'win'}, el('h2', {textContent: 'shelf saved!'}), el('p', {textContent: `${game.order.length} comics in ${game.time}`}),
    game.rest.length ? el('button', {type: 'button', textContent: `next fallen shelf (${game.rest.length} left)`, onclick: nextShelf}) : '');
}

function nextShelf() { // the whole rack came down, so its other shelves are waiting too
  const {rack, rest: [level, ...rest], notes} = game;
  game = {rack, level, rest, notes, order: books(rack, level).map(p => p.book)};
  play();
}

function drag(node, book) {
  node.addEventListener('pointerdown', e => {
    if (e.button) return;
    const {clientX: x, clientY: y} = e;
    let ghost = null, over = null;
    const stop = new AbortController(), on = (type, f) => addEventListener(type, f, {signal: stop.signal});
    const end = () => { stop.abort(); ghost?.remove(); over?.classList.remove('over'); };
    on('pointermove', m => {
      if (!ghost) {
        if (Math.hypot(m.clientX - x, m.clientY - y) < 7) return;
        ghost = el('div', {className: 'smash-ghost', textContent: book.title});
        const [bg, ink] = colors(book);
        ghost.style.background = bg; ghost.style.color = ink;
        box.append(ghost);
      }
      ghost.style.left = `${m.clientX}px`; ghost.style.top = `${m.clientY}px`;
      const at = document.elementFromPoint(m.clientX, m.clientY)?.closest('.slot');
      if (at !== over) { over?.classList.remove('over'); at?.classList.add('over'); over = at; }
    });
    on('pointerup', () => {
      const moved = !!ghost, i = over?.dataset.i;
      end();
      if (!moved) return;
      addEventListener('click', c => { c.stopPropagation(); c.preventDefault(); }, {capture: true, once: true, signal: AbortSignal.timeout(60)});
      if (i !== undefined) put(book, +i);
    });
    on('pointercancel', end);
  });
  node.addEventListener('dragstart', e => e.preventDefault());
}
