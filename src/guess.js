// Guessing game: read a short clue about a comic from the shelves and type its name. Plain JavaScript in its own <dialog>, like smash.js.
import './guess.css'
import { placeBooks, coverUrl } from './books.ts'
import roles from '../data/roles.json'
import { CLUES } from './clues.js'
import { RACKS } from './racks.ts'

const comics = () => RACKS.flatMap(rack => Array.from({length: 8}, (_, level) => placeBooks(rack, level).map(({book}) => ({book, place: `${rack.id} rack, ${level ? `level ${level} of 7` : 'top'}`})))).flat();
const coverOf = coverUrl;
const translators = new Set(roles.Translator);
/* ---- end of the page's own data ---- */

const ROUNDS = 10;
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
const authors = ({people}) => people.filter(p => p.role !== 'Translator' && !translators.has(p.name)).slice(0, 2).map(p => p.name);
const plain = s => s.toLowerCase().replaceAll('đ', 'dj').normalize('NFD').replace(/\p{M}/gu, '').replace(/&/g, ' and ')
  .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\bbetmen\b/g, 'batman').replace(/\bsupermen\b/g, 'superman').replace(/\bspajdermen\b/g, 'spider man').replace(/\bvulverin\b/g, 'wolverine')
  .replace(/\s+/g, ' ').trim();

/** How many letters must change to turn one word into the other. */
function distance(a, b) {
  let row = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
function names({book}) {
  const [, ...others] = CLUES[book.id], title = book.title.replace(/\s*\(.*?\)/g, '');
  const part = title.split(': ').slice(1).join(' ');
  const short = title.replace(/[:,]?\s*(knjiga|svezak|vol\.?)\s*\S+$/i, '').replace(/\s+\d$/, '');
  return [title, short, title.split(': ')[1] && !/^(knjiga|svezak|grafi|the director|a vision)/i.test(part) ? part : '', ...others].map(n => plain(n) || n.toLowerCase().trim()).filter(Boolean);
}
const matches = (typed, comic) => {
  const t = plain(typed) || typed.toLowerCase().trim();
  return names(comic).some(n => t === n || distance(t, n) <= Math.floor(n.length / 6));
};

const opener = el('button', {type: 'button', className: 'guess-open', title: 'Guess the comic'});
opener.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M5 7h26v18H17l-7 6v-6H5z" fill="#f6f2ea" stroke="#1d1f21" stroke-width="2.500" stroke-linejoin="round"/><path d="M14 13q1-3 4-3 4 0 4 3.500 0 2-4 4" fill="none" stroke="#c3262b" stroke-width="3"/><circle cx="18" cy="21.500" r="1.800" fill="#c3262b"/></svg><span>guess</span>';
const box = el('dialog', {className: 'guess', ariaLabel: 'Guess the comic'});
document.body.append(opener, box);

let deck = [], round = 0, score = 0, hints = 0, results = [];

opener.onclick = () => { box.showModal(); begin(); };
box.addEventListener('keydown', e => e.stopPropagation()); // the shelves behind listen to the arrows and Escape
box.addEventListener('close', () => box.replaceChildren());

function begin() {
  const last = new Set(deck.map(c => c.book.id)); // a new game avoids the comics of the one before
  const all = comics().filter(({book}) => CLUES[book.id]).map(c => [Math.random() + last.has(c.book.id), c]).sort((a, b) => a[0] - b[0]);
  deck = all.slice(0, ROUNDS).map(([, c]) => c);
  round = score = 0;
  results = [];
  ask();
}
function page(...parts) {
  box.replaceChildren(el('div', {className: 'sheet'},
    el('header', {}, el('p', {textContent: round < deck.length ? `${round + 1} of ${deck.length}` : 'the end'}), el('p', {textContent: `${score} ${score === 1 ? 'point' : 'points'}`}),
      el('button', {type: 'button', textContent: '✕', ariaLabel: 'Close the game', onclick: () => box.close()})), ...parts));
}

function ask() {
  hints = 0;
  const comic = deck[round], {book} = comic;
  const input = el('input', {type: 'text', id: 'guess-name', placeholder: 'type its name', ariaLabel: 'Name of the comic', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'go'});
  const say = el('p', {className: 'say', role: 'status'}), list = el('ul');
  const clues = [
    `by ${authors(book).join(' and ')}`,
    `${book.publisher}, ${book.year}. It stands on: ${comic.place}`,
    book.title.replace(/[\p{L}\p{N}]+/gu, w => w[0] + '_'.repeat(w.length - 1)),
  ];
  const hint = el('button', {type: 'button', textContent: 'hint', onclick: () => {
    list.append(el('li', {textContent: clues[hints++], className: hints === 3 ? 'letters' : ''}));
    hint.disabled = hints === clues.length;
    worth();
    input.focus();
  }});
  const worth = () => { say.className = 'say'; say.textContent = `worth ${4 - hints} ${hints === 3 ? 'point' : 'points'}`; };
  const form = el('form', {onsubmit: e => {
    e.preventDefault();
    if (!input.value.trim()) return;
    if (matches(input.value, comic)) return answer(4 - hints);
    say.textContent = `Not "${input.value.trim()}". Try again, or take a hint.`;
    say.className = 'say wrong';
    input.select();
  }}, input, el('button', {type: 'submit', className: 'main', textContent: 'guess'}));
  page(el('blockquote', {textContent: CLUES[book.id][0]}), list, form, say,
    el('footer', {}, hint, el('button', {type: 'button', textContent: 'give up', onclick: () => answer(0)})));
  worth();
  input.focus();
}

function answer(points) {
  const {book, place} = deck[round];
  score += points;
  results.push(points);
  const next = el('button', {type: 'button', className: 'main', textContent: round + 1 < deck.length ? 'next comic' : 'see the score', onclick: () => { round++; if (round < deck.length) ask(); else end(); }});
  page(el('div', {className: 'answer'}, book.cover ? el('img', {src: coverOf(book), alt: ''}) : '',
    el('div', {}, el('p', {className: points ? 'yes' : 'no', textContent: points ? `Yes! +${points}` : 'It was'}), el('h2', {textContent: book.title}),
      el('p', {textContent: `${authors(book).join(', ')}. ${book.publisher}, ${book.year}`}), el('p', {textContent: place}))),
    el('footer', {}, next));
  next.focus();
}
function end() {
  page(el('h2', {textContent: `${score} of ${deck.length * 4} points`}),
    el('ol', {}, ...deck.map(({book}, i) => el('li', {}, el('span', {textContent: book.title}), el('b', {textContent: results[i] ? `+${results[i]}` : '–'})))),
    el('footer', {}, el('button', {type: 'button', className: 'main', textContent: 'play again', onclick: begin})));
}
