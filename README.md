# Comic book shelves

A virtual copy of three real comic book shelves, drawn to scale: galvanized
racks 80, 100 and 80 cm wide and 2.5 m tall, with 62 slots per post.
Built with React, TypeScript and Vite.

```sh
npm install      # once
npm run dev      # work on it, with live reload
npm run lint
npm run build    # production build in dist/
```

- `src/racks.ts`: rack sizes, and the slot each board is bolted into
- `src/components/`: the room, racks, levels and buttons
- `src/useCamera.ts`: zooming to a rack or level
- `src/smash.js`: the "smash a shelf" game, with the cut-out in `public/person.webp`
- `src/guess.js`: the "guess the comic" game, with its clues in `src/clues.js`
- `src/facts.js`: the "facts" button, with the facts and their sources in `src/facts-list.js`
- `src/coin.js`: the coin toss that shows the cost; the coin is sculpted by `tools/coin-relief.py` and rendered with Blender by `tools/render-coin.py`
- `src/move.js`: moving comics between shelves, freezing a shelf (its comics then keep their new places on the page too, in that browser: `src/kept.ts`), and the alarm of a full one; its ice and bat wings are rendered with Blender by `tools/render-ice.py` and `tools/render-wing.py`

Every push to `main` updates https://n-rosic.github.io/comic-book-shelves/.
