// Interesting facts about the comics on the shelves, one at a time. None comes back before all of them were seen. Plain JavaScript in its own <dialog>, like guess.js.
import './facts.css'
import { placeBooks, coverUrl } from './books.ts'
import { FACTS } from './facts-list.js'
import { RACKS } from './racks.ts'

const racks = RACKS;
const books = (rack, level) => placeBooks(RACKS[rack], level);
const coverOf = coverUrl;
/* ---- end of the page's own data ---- */

const SAVE = 'comic-shelves-facts';
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

const opener = el('button', {type: 'button', className: 'pick facts-open', title: 'Interesting facts about the comics'});
opener.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 3a11 11 0 0 0-6 20q2 1.500 2 4h8q0-2.500 2-4a11 11 0 0 0-6-20z" fill="#e3b32f" stroke="#1d1f21" stroke-width="2.500" stroke-linejoin="round"/><path d="M14 31h8M16 34.500h4" stroke="#1d1f21" stroke-width="2.500"/><path d="M14.500 15l3.500 3 3.500-3M18 18v8" fill="none" stroke="#1d1f21" stroke-width="2"/></svg><span>facts</span>';
const box = el('dialog', {className: 'facts', ariaLabel: 'Interesting facts about the comics'});
document.body.append(box);
(function stand() { // between "Ask AI" and the coin, as soon as the page has drawn them
  const picks = document.querySelector('.picks');
  if (picks) picks.insertBefore(opener, picks.querySelector('.coin-open')); else requestAnimationFrame(stand);
})();

// The seen ones are remembered by their text, so new facts in the list come first.
let seen = [];
try {
  const kept = JSON.parse(localStorage.getItem(SAVE) ?? '[]');
  if (Array.isArray(kept)) seen = kept;
} catch { /* it starts from the beginning */ }
const remember = () => { try { localStorage.setItem(SAVE, JSON.stringify(seen)); } catch { /* it lasts until the page closes */ } };
const key = ([id, text]) => id + text.slice(0, 40);

/** Where the comic stands now, also after it was moved. */
function find(id) {
  for (let r = 0; r < racks.length; r++) for (let l = 0; l < 8; l++) {
    const at = books(r, l).find(({book}) => book.id === id);
    if (at) return {book: at.book, shelf: `${racks[r].id}-${l}`, place: `${racks[r].id} rack, ${l ? `level ${l} of 7` : 'top'}`};
  }
  return null;
}

let last = null;
function draw() {
  const here = FACTS.filter(([id]) => find(id));
  let fresh = here.filter(fact => !seen.includes(key(fact)));
  if (!fresh.length) { // all of them were seen: from the beginning, but not with the same one
    seen = [];
    fresh = here.filter(fact => fact !== last);
  }
  const other = fresh.filter(([id]) => id !== last?.[0]); // two in a row are about different comics
  const from = other.length ? other : fresh;
  last = from[Math.floor(Math.random() * from.length)];
  seen.push(key(last));
  remember();
  return {fact: last, nth: here.filter(fact => seen.includes(key(fact))).length, all: here.length};
}

function show() {
  const {fact: [id, text, source, link], nth, all} = draw(), {book, shelf, place} = find(id);
  const next = el('button', {type: 'button', className: 'main', textContent: 'another one', onclick: show});
  box.replaceChildren(el('div', {className: 'sheet'},
    el('header', {}, el('p', {textContent: 'did you know?'}), el('p', {textContent: `${nth} of ${all}`}),
      el('button', {type: 'button', textContent: '✕', ariaLabel: 'Close the facts', onclick: () => box.close()})),
    el('blockquote', {textContent: text, role: 'status'}),
    el('div', {className: 'about'}, book.cover ? el('img', {src: coverOf(book), alt: ''}) : '',
      el('div', {}, el('h2', {textContent: book.title}), el('p', {textContent: place}),
        el('p', {}, 'source: ', el('a', {href: link, target: '_blank', rel: 'noopener', textContent: source})))),
    el('footer', {}, next, el('button', {type: 'button', textContent: 'show the shelf', onclick: () => {
      box.close();
      const bay = document.getElementById(shelf);
      if (bay && !bay.classList.contains('active')) bay.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    }}))));
  next.focus({preventScroll: true});
}
opener.onclick = () => { box.showModal(); show(); };
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => e.stopPropagation()); // the shelves behind listen to the arrows and Escape
box.addEventListener('close', () => box.replaceChildren());
