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

// An own coin: a portrait on one side, a rack of comics on the other. tools/coin-relief.py sculpts it and tools/render-coin.py
// photographs it in Blender: each side at rest, and in 24 positions of one turn.
const FRAMES = 24, SIGNS = '€0123456789.,?';
const picture = name => `${import.meta.env.BASE_URL}coin/${name}.webp`;
let shots = null;
const load = () => shots ??= Promise.all(['rest', 'back', 'signs', ...Array.from({length: FRAMES}, (_, i) => `spin-${String(i).padStart(2, '0')}`)].map(name => {
  const image = new Image();
  image.src = picture(name);
  return image.decode().then(() => image, () => null);
}));

const opener = el('button', {type: 'button', className: 'pick coin-open', title: 'Cost', ariaLabel: 'Toss a coin to see the cost'});
opener.innerHTML = `<img class="coin-icon" src="${picture('icon')}" alt=""><span>cost</span>`;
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
opener.onpointerenter = opener.onfocus = load; // ready by the time it is pressed
opener.onclick = () => { box.showModal(); flip(); };
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('keydown', e => e.stopPropagation()); // the shelves behind listen to the arrows and Escape
box.addEventListener('close', () => { toss++; box.replaceChildren(); });

async function flip() {
  const mine = ++toss, {amount, where, known} = cost();
  const size = Math.round(Math.min(innerWidth * .72, innerHeight * .52, 400));
  const coin = el('canvas', {className: 'coin'}), fly = el('button', {type: 'button', className: 'fly', ariaLabel: 'Toss again', onclick: () => fly.classList.contains('landed') && flip()}, coin);
  const shadow = el('div', {className: 'coin-shadow'}), note = /* for screen readers */ el('p', {className: 'coin-note', role: 'status'});
  const close = el('button', {type: 'button', className: 'coin-close', textContent: '✕', ariaLabel: 'Close', onclick: () => box.close()});
  box.style.setProperty('--size', `${size}px`);
  box.replaceChildren(shadow, fly, note, close);
  coin.width = coin.height = Math.round(size * Math.min(devicePixelRatio, 2.5));
  const [rest, back, signs, ...spin] = await load();
  if (mine !== toss) return;
  const pen = coin.getContext('2d');
  const show = image => { if (!image) return; pen.clearRect(0, 0, coin.width, coin.height); pen.drawImage(image, 0, 0, coin.width, coin.height); };

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const from = opener.querySelector('.coin-icon').getBoundingClientRect(), to = fly.getBoundingClientRect();
    const dx = from.x + from.width / 2 - (to.x + to.width / 2), dy = from.y + from.height / 2 - (to.y + to.height / 2);
    const top = -(to.y + to.height * .1), small = from.width / size; // almost out of sight at the top of its flight
    const hops = [[0, 1.6, 0], [1.6, .42, .2], [2.02, .22, .05]]; // start, length and height: the throw, then two smaller hops
    const end = 2.24, turns = 5;
    await new Promise(done => {
      let began = null;
      const frame = now => {
        if (mine !== toss) return done();
        began ??= now;
        const t = Math.min((now - began) / 1000, end), [at, long, high] = hops.findLast(([start]) => t >= start), f = Math.min(1, (t - at) / long);
        let x = 0, y = -size * high * 4 * f * (1 - f), scale = 1, turn = turns + (at === 1.6 ? f : 1); // one last turn in the first hop
        if (!at) { // up quickly, slower at the top, and down again
          const up = f < .5, g = up ? 1 - (1 - 2 * f) ** 2 : 1 - (2 * f - 1) ** 2;
          x = dx * (1 - f); y = up ? dy + (top - dy) * g : top * g;
          scale = up ? small + (.62 - small) * 2 * f : .62 + .38 * (2 * f - 1);
          turn = turns * f;
        }
        const k = Math.round(turn % 1 * FRAMES) % FRAMES;
        show(k || t >= end ? spin[k] ?? rest : rest);
        fly.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
        const near = Math.max(0, 1 + y / (innerHeight * .5));
        shadow.style.opacity = near;
        shadow.style.transform = `scale(${.3 + .7 * near})`;
        if (t < end) requestAnimationFrame(frame); else done();
      };
      requestAnimationFrame(frame);
    });
    if (mine !== toss) return;
  }
  show(rest);
  fly.style.transform = '';

  // the price stands under the portrait in the letters of the rim: signs.webp holds one struck picture of every sign
  const price = [...(amount ?? '?')].filter(c => SIGNS.includes(c)), wide = c => '.,'.includes(c) ? 20.5 : 41;
  const strike = alpha => {
    show(rest);
    if (!signs) return;
    const all = price.reduce((sum, c) => sum + wide(c), 13 * (price.length - 1)), k = Math.min(1, 480 / all);
    pen.save();
    pen.globalAlpha = alpha;
    pen.scale(coin.width / 1000, coin.width / 1000);
    pen.translate(487, 799); // the middle of the smooth place
    pen.scale(k, k);
    let x = -all / 2;
    for (const c of price) {
      const middle = x + wide(c) / 2;
      pen.drawImage(signs, SIGNS.indexOf(c) * 104, 0, 104, 104, middle - 52, middle * .012 - 52, 104, 104);
      x += wide(c) + 13;
    }
    pen.restore();
  };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (let k = 1; k < 10; k++) {
    strike(k / 10);
    await new Promise(requestAnimationFrame);
    if (mine !== toss) return;
  }
  strike(1);
  note.textContent = amount ? `${where}: ${amount} for the ${known} ${known === 1 ? 'comic' : 'comics'} with a known price` : 'No prices known here yet';
  fly.classList.add('landed');

  // the other side: all three racks, with every comic where it stands
  let turned = false, busy = false;
  const over = el('button', {type: 'button', className: 'coin-over', textContent: 'other side', onclick: async () => {
    if (busy) return;
    busy = true;
    const first = turned ? FRAMES / 2 : 0;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (let k = 1; k < FRAMES / 2; k++) {
      show(spin[first + k]);
      await new Promise(next => setTimeout(next, 32));
      if (mine !== toss) return;
    }
    turned = !turned;
    if (turned) show(back); else strike(1);
    over.textContent = turned ? 'back to the price' : 'other side';
    busy = false;
  }});
  note.after(over);
  fly.focus({preventScroll: true});
}
