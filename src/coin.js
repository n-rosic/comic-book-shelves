// Coin toss: a coin flies up from the corner, spins, lands, and shows what the comics cost. Plain JavaScript in its own <dialog>.
import './coin.css'
import { placeBooks } from './books.ts'
import { RACKS } from './racks.ts'

const racks = RACKS;
const books = (rack, level) => placeBooks(RACKS[rack], level);
/* ---- end of the page's own data ---- */

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

// An own design in two metals: a brass ring with the site's name, and a steel middle with a rack of comics or an open one.
const INK = '#1d2226';
const comic = (x, y, w, h, fill, lean = 0) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${fill}" transform="rotate(${lean} ${x + w} ${y})"/>`;
const RACK = `<g stroke="${INK}" stroke-width="2.200" stroke-linejoin="round">
  ${comic(63, 97, 9, 30, '#eef1f2')}${comic(72, 97, 7, 26, '#7f8b92')}${comic(79, 97, 11, 32, '#c9d0d3')}${comic(90, 97, 7, 28, '#eef1f2')}${comic(97, 97, 9, 31, '#98a3a9')}${comic(106, 97, 7, 25, '#eef1f2')}${comic(121, 97, 8, 30, '#c9d0d3', -14)}
  ${comic(63, 138, 7, 27, '#98a3a9')}${comic(70, 138, 11, 31, '#eef1f2')}${comic(81, 138, 8, 25, '#c9d0d3')}${comic(100, 138, 9, 30, '#eef1f2', -16)}${comic(110, 138, 9, 29, '#7f8b92')}${comic(119, 138, 7, 32, '#eef1f2')}${comic(126, 138, 10, 27, '#c9d0d3')}
  <path d="M59 97H141V103H59ZM59 138H141V144H59Z" fill="#dfe4e6"/><path d="M53 58H61V150H53ZM139 58H147V150H139Z" fill="#b4bdc2"/></g>
  <path d="M57 66v4M57 80v4M57 112v4M57 126v4M143 66v4M143 80v4M143 112v4M143 126v4" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"/>`;
const OPEN = `<g stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"><path d="M52 74q26-12 48 4 22-16 48-4v58q-26-11-48 5-22-16-48-5z" fill="#eef1f2"/><path d="M100 78v59" fill="none"/>
  <path d="M60 82q9-3 17-1v20q-8-2-17 1zM83 82l10 5v19l-10-4zM60 109q18-4 33 5v14q-16-8-33-5zM107 87q16-8 33-6v18q-17-1-33 6zM107 113l14-6v17l-14 5zM127 105l13-1v18l-13 1z" fill="#a9b4ba"/></g>`;
const face = inside => `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="coin-arc" d="M100 100m-80 0a80 80 0 1 1 160 0a80 80 0 1 1-160 0"/></defs>
  <circle cx="100" cy="100" r="98.500" fill="#cf9f3f" stroke="${INK}" stroke-width="3"/><path d="M33 172A98 98 0 0 0 172 33A110 110 0 0 1 33 172Z" fill="#a87a28"/>
  <circle cx="100" cy="100" r="70" fill="#bcc5ca" stroke="${INK}" stroke-width="3"/><path d="M51 150A70 70 0 0 0 150 51A84 84 0 0 1 51 150Z" fill="#9aa5ab"/>
  <text class="ring"><textPath href="#coin-arc" textLength="494" lengthAdjust="spacing">COMIC BOOK SHELVES • COMIC BOOK SHELVES • </textPath></text>${inside}</svg>`;

const opener = el('button', {type: 'button', className: 'pick coin-open', ariaLabel: 'Toss a coin to see the cost'});
opener.innerHTML = `<span class="coin-icon">${face(RACK)}</span><span>cost</span>`;
const box = el('dialog', {className: 'coin-toss', ariaLabel: 'What the comics cost'});
document.body.append(box);
(function stand() { // beside "What to read?" and "Ask AI", as soon as the page has drawn them
  const picks = document.querySelector('.picks');
  if (picks) picks.append(opener); else requestAnimationFrame(stand);
})();

/** The page works out the sum itself: of the zoomed-in shelf, or of the whole collection. */
function cost() {
  const text = document.querySelector('.cost strong')?.textContent ?? '', id = document.querySelector('.bay.active')?.id;
  const shelves = racks.flatMap((rack, r) => Array.from({length: 8}, (_, l) => ({id: `${rack.id}-${l}`, list: books(r, l)})));
  const known = shelves.filter(s => !id || s.id === id).flatMap(s => s.list).filter(({book}) => book.rsd !== null).length;
  return {amount: /\d/.test(text) ? text : null, where: id ? 'this shelf' : 'all comics', known};
}

const REST = 'rotateX(17deg) rotateY(-19deg)'; // it comes to rest a little turned, so that its edge shows
let toss = 0;
opener.onclick = () => { box.showModal(); flip(); };
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => e.stopPropagation()); // the shelves behind listen to the arrows and Escape
box.addEventListener('close', () => { toss++; box.replaceChildren(); });

async function flip() {
  const mine = ++toss, {amount, where, known} = cost();
  const size = Math.min(innerWidth * .62, innerHeight * .46, 330);
  const coin = el('div', {className: 'coin'}), fly = el('button', {type: 'button', className: 'fly', ariaLabel: 'Toss again', onclick: () => fly.classList.contains('landed') && flip()}, coin);
  const shadow = el('div', {className: 'coin-shadow'}), note = el('p', {className: 'coin-note', role: 'status'});
  for (let z = -11; z <= 11; z++) { // the thick milled edge
    const rim = el('i');
    rim.style.transform = `translateZ(${z}px)`;
    coin.append(rim);
  }
  const front = el('div', {className: 'front'}), back = el('div', {className: 'back'});
  front.innerHTML = face(RACK);
  back.innerHTML = face(OPEN);
  coin.append(front, back);
  const close = el('button', {type: 'button', className: 'coin-close', textContent: '✕', ariaLabel: 'Close', onclick: () => box.close()});
  box.style.setProperty('--size', `${size}px`);
  box.replaceChildren(shadow, fly, note, close);

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const from = opener.querySelector('.coin-icon').getBoundingClientRect(), to = fly.getBoundingClientRect();
    const dx = from.x + from.width / 2 - (to.x + to.width / 2), dy = from.y + from.height / 2 - (to.y + to.height / 2);
    const top = -(to.y + to.height * .1); // almost out of sight at the top of its flight
    const small = from.width / size, turns = 6 * 360;
    // sideways at an even pace, up and down like a real throw, and round and round
    const x = fly.animate([{translate: `${dx}px 0`}, {translate: '0 0'}], {duration: 1700, easing: 'linear', fill: 'backwards'});
    const at = (y, scale, turn, tip = 0) => `translateY(${y}px) scale(${scale}) rotateZ(${tip}deg) rotate3d(1, .28, 0, ${turn}deg) ${REST}`;
    coin.animate([
      {transform: at(dy, small, 0), easing: 'cubic-bezier(.2,.6,.4,1)'},
      {transform: at(top, .62, turns * .52, -14), offset: .5, easing: 'cubic-bezier(.6,0,.85,.45)'},
      {transform: at(0, 1, turns)},
    ], {duration: 1700, fill: 'backwards'});
    shadow.animate([{opacity: 0, transform: 'scale(.2)'}, {opacity: .15, transform: 'scale(.35)', offset: .5}, {opacity: 1, transform: 'scale(1)'}], {duration: 1700, easing: 'ease-in', fill: 'backwards'});
    await x.finished.catch(() => {});
    if (mine !== toss) return;
    // two smaller hops, rocking until it stands still
    await coin.animate([
      {transform: at(0, 1, 0), easing: 'ease-out'},
      {transform: at(-size * .22, 1, -38, 5), offset: .3, easing: 'ease-in'},
      {transform: at(0, 1, 20, -3), offset: .58, easing: 'ease-out'},
      {transform: at(-size * .06, 1, -10, 1), offset: .76, easing: 'ease-in'},
      {transform: at(0, 1, 0)},
    ], {duration: 750}).finished.catch(() => {});
    if (mine !== toss) return;
  }

  const text = amount ?? '?', px = Math.min(50, 205 / text.length);
  front.innerHTML = face(`<g class="stamp"><text x="100" y="68">${where}</text><text x="100" y="${100 + px * .36}" class="sum" style="font-size:${amount ? px : 90}px">${text.replace(/[<&]/g, '')}</text>${amount ? '<text x="100" y="142">in total</text>' : ''}</g>`);
  note.textContent = amount ? `${amount} for the ${known} ${known === 1 ? 'comic' : 'comics'} with a known price` : 'No prices known here yet';
  fly.classList.add('landed');
  fly.focus({preventScroll: true});
}
