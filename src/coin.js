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

// An own design in two metals: a brass ring with the site's name, and a steel middle with a portrait or an open comic.
const INK = '#1d2226';
// Nikola, drawn by hand after his own photo
const PORTRAIT = `<g clip-path="url(#coin-middle)"><g transform="translate(12 18) scale(.36)"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M-60 600L-20 420L34 318L62 250L118 214L132 172L160 176L186 250L240 312L292 338L322 304L396 326L392 378L470 440L540 600Z" fill="#56636b"/>
<path d="M132 172L160 176L178 236L196 282L244 330L300 396L330 600H232L214 420L150 330L118 214Z" fill="#2c3439"/>
<path d="M322 304L396 326L388 420L372 600H336L320 420L300 372Z" fill="#7c8a92"/><path d="M236 312L306 408L340 470" fill="none"/><path d="M372 336L364 470M40 330Q90 300 118 330M20 430Q80 410 140 440" fill="none" stroke-width="4.500"/>
<path d="M240 270L322 292L318 330L300 372L262 344Z" fill="#8b979e"/>
<path d="M190 170Q164 164 162 190Q160 220 176 240Q186 250 196 242Z" fill="#c3ccd1"/><path d="M174 190Q184 200 180 224" fill="none" stroke-width="4.500"/>
<path d="M186 178L200 120L250 92L316 104L342 150L346 214L344 256L330 296L306 322L276 322L236 300L202 262Z" fill="#e6ebed"/>
<path d="M186 178L200 128L226 116L224 170L214 214L236 262L270 300L300 322H276L236 300L202 262Z" fill="#aab5bb" stroke="none"/>
<path d="M172 172Q168 118 206 90Q240 70 280 74Q326 84 340 142L330 134L318 110L262 100L226 116L214 146L206 178L190 176Z" fill="#2c3439"/><path d="M196 116Q220 90 262 86" fill="none" stroke="#7c8a92" stroke-width="5"/>
<path d="M194 218L206 246L240 262L250 254L300 250L328 254L340 250L338 276L326 302L306 324L280 326L240 306L208 274L196 244Z" fill="#2c3439"/>
<path d="M256 272L292 266L322 270L316 284L288 288Z" fill="#c3ccd1" stroke-width="4"/><path d="M256 273L290 272L322 270" fill="none" stroke-width="5"/><path d="M264 296Q288 304 312 292" fill="none" stroke="#7c8a92" stroke-width="5"/>
<path d="M298 206L312 236L304 246L280 244" fill="none" stroke-width="5.500"/>
<path d="M174 172L216 176L290 180L342 174L354 184L350 212L330 222L308 216L298 196L288 214L262 222L230 214L214 192L176 184Z" fill="#14181b"/>
<path d="M232 188L262 188L244 210ZM314 188L334 186L322 208Z" fill="#8b979e" stroke="none"/>
<path d="M236 158L286 166M308 164L336 158" fill="none" stroke-width="7"/></g></g></g>`;
const OPEN = `<g stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"><path d="M52 74q26-12 48 4 22-16 48-4v58q-26-11-48 5-22-16-48-5z" fill="#eef1f2"/><path d="M100 78v59" fill="none"/>
  <path d="M60 82q9-3 17-1v20q-8-2-17 1zM83 82l10 5v19l-10-4zM60 109q18-4 33 5v14q-16-8-33-5zM107 87q16-8 33-6v18q-17-1-33 6zM107 113l14-6v17l-14 5zM127 105l13-1v18l-13 1z" fill="#a9b4ba"/></g>`;
const face = inside => `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><clipPath id="coin-middle"><circle cx="100" cy="100" r="68.500"/></clipPath><path id="coin-arc" d="M100 100m-80 0a80 80 0 1 1 160 0a80 80 0 1 1-160 0"/></defs>
  <circle cx="100" cy="100" r="98.500" fill="#cf9f3f" stroke="${INK}" stroke-width="3"/><path d="M33 172A98 98 0 0 0 172 33A110 110 0 0 1 33 172Z" fill="#a87a28"/>
  <circle cx="100" cy="100" r="70" fill="#bcc5ca" stroke="${INK}" stroke-width="3"/><path d="M51 150A70 70 0 0 0 150 51A84 84 0 0 1 51 150Z" fill="#9aa5ab"/>
  <text class="ring"><textPath href="#coin-arc" textLength="494" lengthAdjust="spacing">COMIC BOOK SHELVES • COMIC BOOK SHELVES • </textPath></text>${inside}</svg>`;

const opener = el('button', {type: 'button', className: 'pick coin-open', ariaLabel: 'Toss a coin to see the cost'});
opener.innerHTML = `<span class="coin-icon">${face(PORTRAIT)}</span><span>cost</span>`;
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
  front.innerHTML = face(PORTRAIT);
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

  const text = amount ?? '?';
  front.innerHTML = face(`${PORTRAIT}<g class="stamp"><g clip-path="url(#coin-middle)"><path d="M20 119H180V152H20Z" fill="#f2cf74" stroke="${INK}" stroke-width="3"/></g><text x="100" y="146" class="sum" style="font-size:${Math.min(30, 160 / text.length)}px">${text.replace(/[<&]/g, '')}</text></g>`);
  note.textContent = amount ? `${where}: ${amount} for the ${known} ${known === 1 ? 'comic' : 'comics'} with a known price` : 'No prices known here yet';
  fly.classList.add('landed');
  fly.focus({preventScroll: true});
}
