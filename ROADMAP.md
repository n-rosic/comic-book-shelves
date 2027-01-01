# Roadmap

Tasks for the comic book shelves, collected 24 December 2026. Nothing here is
scheduled yet. Difficulty: easy, medium or hard.

## Where things stand (24 December 2026, 20:05)

- `data/shelf-order.json` says which comics stand on which level, in what order, and the collection name of each level. Filled on 25 December from the owner's PDF: 438 of 619 comics. The PDF numbers its shelves row by row across the racks: 1 left, 2 middle, 3 right, 4 left (level 2)... 21 right (level 7). The photo confirms it for 1 and 4.
- On 1 January 2027 the owner had every level except left 1 emptied, to fill them again one by one, each with its photographed spines. The collection names stayed. The old order of the other levels (413 comics) is in `git show b85eaf6:data/shelf-order.json`; use it as the starting point for a level, and check it against the photo.
- Not in the PDF: shelves 2, 7, 8 and 9 (middle 1, left 3, middle 3, right 3), so they are empty and have no name. 181 comics have no place yet. The BOX list is not used: those issues are not in the Goodreads export.
- The order follows the PDF, e.g. the Essentials by the years of the stories (their `years` were taken off the list on 1 January 2027, as the owner asked). Titles always come from Goodreads, never from the PDF.
- Left rack, level 1 has 25 real spines, redone on 25 December from daylight photos. Later that day they were made sharper: twice the size (2200 px), with the fine detail from closer photos (`photos/left-1-close-*.jpg`). Every other comic has a drawn spine (`src/components/DrawnSpine.tsx`) with a thickness guessed from its pages, until its spine is photographed.
- Working for all levels: comic card in the Goodreads layout (cover only, no spine beside it, no Goodreads link), prices, and one label on the metal edge under the comics of each level: "list" opens its comics in order, with the collection and the number of comics as the title. The price is only above the spine, not on the card.
- All 25 have Goodreads details and covers. The last 13 (X-Men 1 to Totalni masakr 2) came on 24 December from text an AI assistant copied from the pages in the owner's browser; their stories were added from Goodreads later that evening, so all 25 have one. What is still empty (some ISBNs, original titles) is empty on Goodreads too.
- From 1 January 2027 the levels are filled one by one: the owner sends photos of the spines, prices and editions; the rest (roles, language, rating, cover, story) is read from each comic's own Goodreads page before it goes on the shelf. The Goodreads export stays only as the list of all 619 titles and for the reading status (search, "pick", "Add a comic"). The filters and My comics are only about comics that stand on a shelf (`shelvedIds` in `src/books.ts`).
- Goodreads often sends a robot check instead of pages (24 December: from 20:25, then again around 22:10 after two pages). Don't try to get past it. For more comics the owner can save the pages in a browser (Cmd+S): put them in `saved-pages/` (Chrome, "Webpage, Complete"), run `tools/fetch-goodreads.py saved`, then `tools/cut-spines.py left-1`.
- All of this is on GitHub and the live site. On 24 December the owner agreed to make the collection, reading status and prices public.
- "What to read?" uses all of `data/comics.json`, so the site now contains the whole collection list with reading status.
- Private preview: https://claude.ai/artifact/YNN6nxkof9HcaPUzsPgoHw (built with `vite build --base ./`).

Photos of shiny black spines: take them from below, looking up, so the shine disappears, plus one straight from the front for the thickness (`wide` in the shelf file). For the sharpest result also take close ones, straight from the front, about ten spines per photo. On glossy spines the close photo goes in `close` in the shelf file; matte ones (The Best of...) can use the close photo alone.

Adding a level: photos in `photos/`, spine corners in `data/shelves/<rack>-<level>.json`, run `tools/fetch-goodreads.py`, then `tools/cut-spines.py` (Python with Pillow, numpy and opencv-python-headless), and the website finds the new `src/data` file by itself. A comic also needs its place in `data/shelf-order.json`. Sizes and prices typed by the owner go in `data/details.json`.

Speed on phones (26 December): Safari draws the whole room again after every move, so nothing in it may be slow. No SVG blur filters, patterns or blend modes; soft shadows and the bolts' steel are ready pictures from `tools/make-shadows.py`. Phones get small copies of the spines, toys and floor from `public/small/`, made by `tools/make-small.py` (the cutting tools run it by themselves).

Phone held sideways (26 December): the buttons stand in columns at the sides, so the shelf gets the whole height, the prices lie flat and the comic card is on the right. Upright stays as it was. The condition is in `src/turned.ts` and at the end of `src/index.css`.

## Shelves and books

- [x] Same racks as the real ones: Bauhaus posts, 62 holes, same distance in holes between boards (check the board positions once more; e.g. from the top board to the next there are 6 free holes)
- [x] Selecting a shelf zooms in on it
- [x] Search bar at the top (26 December): finds a comic by title, series, original title or people, always in the whole collection, and opens it on its shelf (`src/search.ts`, `src/components/Search.tsx`)
- [x] Zoomed in on one shelf, the filters, My comics, "What to read?" and the cost are only about its comics (26 December); from further away, also with one rack chosen, they are about the whole collection
- [ ] Cut spines from the photos and put them on the shelves, so it looks exactly like the real ones (medium to hard)
- [ ] Front photos of the comics with the Sony camera, used together with the spines (easy to add, slow to photograph)
- [ ] Book thickness from the Goodreads page count, height from the shelf photos or the web (medium)
- [x] Number of comics shown for each shelf (easy)
- [ ] (works; the Goodreads part needs a new export) Add a new comic by hand between two others: press "list" on a shelf, then "Add a comic". It is kept in that browser (`src/added.ts`); "Copy the list" gives the text for adding it to `data/shelf-order.json`, for everyone. New Goodreads comics and reading status come in with `tools/import-goodreads.py`
- [x] List for each shelf: a small "list" on its metal edge opens all its comics in order, first to last, with Goodreads names; new comics are added automatically (easy)
- [x] Price above every spine on a zoomed-in level, for the prices known so far (`src/components/PriceTags.tsx`)
- [ ] (the four LEGO sets on top of the left rack are done, 25 December; Agent Scully in her X-Files box is still missing, she needs a photo of the whole box) Toys copied and placed on the shelves. Photos in `photos/`, outlines and places in cm in `data/toys.json`, then `tools/cut-toys.py`
- [x] View shelves by collection: Marvel, DC, Vertigo... This is "Original publisher" in the left menu, also shown on the comic's card. Goodreads doesn't have it, so it is in `data/original-publishers.json` (comic id: publisher). Emptied on 26 December 2026, because the names filled in from general knowledge were wrong; see the next task
- [ ] (shelf 1 is done: all 25 are Marvel) Original publishers again, step by step: one shelf at a time, all 21, together with adding its comics. Only names the owner gave or confirmed go in `data/original-publishers.json`, two names as `A / B`; the others stay "Not known yet"

## Comic details

- [ ] (works on every shelf; full details only for the 25 saved Goodreads pages) Selecting a comic opens all its Goodreads information; the same for a random pick (easy)
- [ ] Stopping the mouse on a spine shows the cover, all covers the same size, from Goodreads (medium: finding covers)

## Left menu

- [x] Filters: authors, illustrators, rating, original publisher, publisher, edition, language, year, pages, hardcover/softcover (`src/filters.ts`). Where a Goodreads page is not saved yet, roles come from `data/roles.json` and the language from the ISBN or publisher; the saved page always wins, except that further "Author" names get their role from `data/roles.json`. Authors lists every writer of a comic, not only the first name (since 1 January 2027, as the owner asked)
- [x] Edition means the publisher's line, e.g. Stari kontinent 4. It is in `data/editions.json` (comic id: edition), filled on 25 December from the owner's PDF. DC Gold, The Best of Marvel etc. come from Goodreads
- [x] Authors and illustrators as separate categories, each with a sliding list (medium)
- [ ] (works, but the names without a saved Goodreads page are sorted into roles by `data/roles.json`) Choosing Authors opens a sliding window with all of them; selecting one shows where their comics are. Authors get updated on Goodreads, without translators (easy after the data is ready)
- [x] Page slider: one bar with two handles, from the shortest to the longest comic in the collection (now 40 to 1192, read from the data)
- [x] Rating slider with two handles, e.g. 4.3 to 5; "Show comics" then starts with the best. Under it, only when zoomed in on a shelf: its highest rated comic. Only comics with a saved Goodreads page have a rating (25 of 619)

## Right menu

- [x] Lists sorted by name: All (619), Want to read, Currently reading, Read, Did not finish (`src/lists.ts`, `src/components/ListMenu.tsx`)
- [x] Choosing a list, e.g. Read, opens it and leaves only those comics on the shelves; choosing it again brings the others back
- [x] Clicking a name lights the comic up on the shelf; double-clicking, or the "i" beside it on a phone, opens its information. Only comics on a filled level can light up
- [ ] Read and unread comics, taken from Goodreads (easy after the update works)
- [x] "What to read?" button in the bottom left corner: shows a random unread comic in the middle of the screen, never part 2, 3... if an earlier part is unread. The rules and exceptions are in `src/pick.ts`. It uses the same card as the shelves; most unread comics still need their saved Goodreads page (`tools/fetch-goodreads.py saved`) to get their cover, rating and story
- [x] "Ask ai" beside "What to read?" (28 December): a chat; describe a comic, and only the ones like it stay on the shelves. Zoomed in on one shelf, it answers only from that shelf and stays there (29 December) (`src/ask.ts`, `src/components/AskAi.tsx`). On GitHub Pages Gemini answers for free (`src/gemini.ts`): each browser asks once for a key from Google AI Studio and keeps it, never write the key in this repository, it is public. In the claude.ai version Claude answers, on the plan of whoever is asking
- [ ] (the total is shown and adds up the prices in `data/details.json`, now 25 of 619: all of left rack, level 1) Collection value in the bottom right corner: prices from Alan Ford, Fibra, Darkwood, Amazon etc. added up; prices that can't be found are typed in by hand (hard)

## Look

- [x] Icon: a metal gray rectangle with two vertical lines inside, like the three racks: 80/100/80 cm (`public/favicon.svg`; the PNGs for phones are made by `tools/make-icons.py`)

- [x] Technical style on the controls (25 December, instead of the comic lettering, "POW!" and the spider): no title on the wall, small typewriter text (Courier Prime) in small letters, capitals only in names and titles, no boxes around text: it stands on the wall and the floor, with a soft haze behind it only over the comics. Buttons get taller on touch screens (`--tap`)
- [x] The room and the racks are as real as possible (25 December, after the owner's first photo): white plaster wall, white skirting board, pine floor with knots, steel cut from the photos, and slots that lean left and right in turn. The textures are in `public/room/`, made by `tools/make-textures.py`

## Decided

- Goodreads is the main source. Finished comics are marked as read there, never on the website, and the website is updated from it.
- All book details on Goodreads are complete: the owner edited them as a Goodreads librarian. Use them instead of other sources.
- Prices that can't be found are added by hand.
- alanford.co.rs has prices (take only the red one, in dinars; show them in euros) and exact sizes on each comic's page. It blocks automated visits (403), so its details come from text the owner copies from the pages.
- Spines and covers are done one by one, with corrections by hand where needed.

## To decide

- How updates come from Goodreads: exporting again works; check whether its RSS feeds can do it automatically.
- The author menu was described on both the left and the right side; it is listed under the left menu here.
- What replaces mouse hover and double-click on a phone.

## Known about the data

- The Goodreads export has no covers, average ratings, language, edition or roles, so these must be read from Goodreads in another way. Illustrators, writers and translators are mixed in "Additional Authors".
- All ratings of our own in the export are 0.
- 116 of 619 comics have a separate series number. For many others the part is only in the title ("knjiga druga").
