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

const EMBLEM = `<path d="M100 38l9 22 23-9-7 23 25 7-22 13 15 21-26-2-1 27-19-18-19 18-1-27-26 2 15-21-22-13 25-7-7-23 23 9z" fill="#c98a1c" stroke="#7c4f0c" stroke-width="3" stroke-linejoin="round"/>
  <path d="M62 128q20-9 38 3 18-12 38-3v30q-20-8-38 4-18-12-38-4z" fill="#f7d675" stroke="#7c4f0c" stroke-width="4" stroke-linejoin="round"/><path d="M100 131v31M71 137q10-3 20 1M71 146q10-3 20 1M109 138q10-4 20-1M109 147q10-4 20-1" fill="none" stroke="#7c4f0c" stroke-width="3" stroke-linecap="round"/>`;
const face = inside => `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="coin-gold" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#fff0ae"/><stop offset=".45" stop-color="#eebb45"/><stop offset="1" stop-color="#b5750f"/></radialGradient></defs>
  <circle cx="100" cy="100" r="98" fill="url(#coin-gold)" stroke="#7c4f0c" stroke-width="3"/><circle cx="100" cy="100" r="88" fill="none" stroke="#7c4f0c" stroke-width="7" stroke-dasharray="2 5.68"/><circle cx="100" cy="100" r="81" fill="none" stroke="#8f5d10" stroke-width="2.500"/>${inside}</svg>`;

const opener = el('button', {type: 'button', className: 'pick coin-open', ariaLabel: 'Toss a coin to see the cost'});
opener.innerHTML = `<span class="coin-icon">${face(EMBLEM)}</span><span>cost</span>`;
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
  for (let z = -6; z <= 6; z++) { // the milled edge
    const rim = el('i');
    rim.style.transform = `translateZ(${z}px)`;
    coin.append(rim);
  }
  const front = el('div', {className: 'front'}), back = el('div', {className: 'back'});
  front.innerHTML = back.innerHTML = face(EMBLEM);
  coin.append(front, back);
  const close = el('button', {type: 'button', className: 'coin-close', textContent: '✕', ariaLabel: 'Close', onclick: () => box.close()});
  box.style.setProperty('--size', `${size}px`);
  box.replaceChildren(shadow, fly, note, close);

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const from = opener.querySelector('.coin-icon').getBoundingClientRect(), to = fly.getBoundingClientRect();
    const dx = from.x + from.width / 2 - (to.x + to.width / 2), dy = from.y + from.height / 2 - (to.y + to.height / 2);
    const top = -(to.y + to.height * .1); // almost out of sight at the top of its flight
    const small = from.width / size, turns = 7 * 360;
    // sideways at an even pace, up and down like a real throw, and round and round
    const x = fly.animate([{translate: `${dx}px 0`}, {translate: '0 0'}], {duration: 1700, easing: 'linear', fill: 'backwards'});
    coin.animate([
      {transform: `translateY(${dy}px) scale(${small}) rotateX(0deg)`, easing: 'cubic-bezier(.2,.6,.4,1)'},
      {transform: `translateY(${top}px) scale(.62) rotateX(${turns * .52}deg)`, offset: .5, easing: 'cubic-bezier(.6,0,.85,.45)'},
      {transform: `translateY(0) scale(1) rotateX(${turns}deg)`},
    ], {duration: 1700, fill: 'backwards'});
    shadow.animate([{opacity: 0, transform: 'scale(.2)'}, {opacity: .15, transform: 'scale(.35)', offset: .5}, {opacity: 1, transform: 'scale(1)'}], {duration: 1700, easing: 'ease-in', fill: 'backwards'});
    await x.finished.catch(() => {});
    if (mine !== toss) return;
    // two smaller hops, rocking until it stands still
    await coin.animate([
      {transform: 'translateY(0) rotateX(0) rotateZ(0)', easing: 'ease-out'},
      {transform: `translateY(${-size * .22}px) rotateX(-38deg) rotateZ(5deg)`, offset: .3, easing: 'ease-in'},
      {transform: 'translateY(0) rotateX(20deg) rotateZ(-3deg)', offset: .58, easing: 'ease-out'},
      {transform: `translateY(${-size * .06}px) rotateX(-10deg) rotateZ(1deg)`, offset: .76, easing: 'ease-in'},
      {transform: 'translateY(0) rotateX(0) rotateZ(0)'},
    ], {duration: 750}).finished.catch(() => {});
    if (mine !== toss) return;
  }

  const text = amount ?? '?', px = Math.min(58, 232 / text.length);
  front.innerHTML = face(`<g class="stamp"><text x="100" y="66">${where}</text><text x="100" y="${100 + px * .36}" class="sum" style="font-size:${amount ? px : 90}px">${text.replace(/[<&]/g, '')}</text>${amount ? '<text x="100" y="146">in total</text>' : ''}</g>`);
  note.textContent = amount ? `${amount} for the ${known} ${known === 1 ? 'comic' : 'comics'} with a known price` : 'No prices known here yet';
  fly.classList.add('landed');
  fly.focus({preventScroll: true});
}
