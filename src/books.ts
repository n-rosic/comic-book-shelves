import comics from '../data/comics.json'
import order from '../data/shelf-order.json'
import { addedComics, type Added } from './added'
import { imageUrl } from './images'
import { keptOrder, type Order } from './kept'
import { peopleOf } from './people'
import { infoOf, type Comic } from './pick'
import { CM, LAST_LEVEL, POST_WIDTH, RACKS, levelBox, type Rack } from './racks'

/** What a comic's card shows. */
export interface BookInfo {
  /** Goodreads book id */
  id: string
  title: string
  people: { name: string; role: string }[]
  description: string | null
  language: string | null
  /** average rating on Goodreads and how many people rated it */
  rating: number | null
  ratings: number | null
  reviews: number | null
  cover: boolean
  allSeries: { name: string; number: string | null }[]
  originalTitle: string | null
  /** dates as YYYY-MM-DD */
  firstPublished: string | null
  published: string | null
  isbn10: string | null
  asin: string | null
  /** the shelf it is on at Goodreads: Read, Want to read... */
  status: string
  publisher: string
  year: number | null
  pages: number | null
  binding: string
  isbn: string | null
  /** book size as the shop lists it */
  size: string | null
  /** shop price in Serbian dinars */
  rsd: number | null
}

/** A comic standing on a shelf. */
export interface Book extends BookInfo {
  /** size of the spine in cm */
  height: number
  width: number
  /** false while there is no photo of its spine: it is drawn, with a size guessed from the pages */
  photo: boolean
  /** when the stories first came out, as in the owner's list */
  years: string | null
}

// Spines cut from the photos, with their sizes. Made by tools/cut-spines.py.
const SPINES = new Map(
  Object.values(
    import.meta.glob<{ id: string; height: number; width: number }[]>('./data/*.json', { eager: true, import: 'default' }),
  )
    .flat()
    .map(({ id, height, width }) => [id, { height, width }]),
)

interface Shelf {
  /** the collection on it, e.g. MARVEL; empty while not known */
  name: string
  /** left to right */
  comics: { id: string; years?: string }[]
}

// Which comics stand on which level, and in what order. Titles always come from Goodreads.
const ORDER: Record<string, Shelf> = order
const COMICS = new Map(comics.map((comic) => [comic.id, comic]))

export const shelfId = (rack: Rack, level: number) => `${rack.id}-${level}`

/** The collection on a level, e.g. MARVEL. */
export const shelfName = (rack: Rack, level: number) => ORDER[shelfId(rack, level)]?.name ?? ''

/** Free space between two books and after the last one, in cm. */
const GAP = 0.3
/** Height of a drawn spine, in cm, where the level is tall enough for it. */
const DRAWN_HEIGHT = 26

/** Guesses the size of a spine from the pages, like the spines measured so far. */
function drawnSize({ pages, binding }: Comic, rack: Rack, level: number) {
  const width = /hard/i.test(binding) ? 0.55 + pages * 0.0055 : 0.1 + pages * 0.006
  return { width, height: Math.min(DRAWN_HEIGHT, levelBox(rack, level).height / CM - 1.5) }
}

function fillLevel(rack: Rack, level: number, entries: Shelf['comics']): Book[] {
  const books = entries.flatMap(({ id, years }): Book[] => {
    const comic = COMICS.get(id)
    if (!comic) return []
    const spine = SPINES.get(id)
    return [{ ...infoOf(comic), ...(spine ?? drawnSize(comic, rack, level)), photo: Boolean(spine), years: years ?? null }]
  })
  // Guessed sizes can add up to more than the shelf is wide; then the drawn spines get thinner.
  const width = (photo: boolean) => books.reduce((sum, book) => sum + (book.photo === photo ? book.width : 0), 0)
  const free = levelBox(rack, level).width / CM - GAP * (books.length + 1) - width(true)
  const squeeze = Math.min(1, Math.max(0.2, free / width(false)))
  return books.map((book) => (book.photo ? book : { ...book, width: book.width * squeeze }))
}

/** The comics on every level: the list, then the places kept by freezing, then the comics added by hand. */
function arrange(added: readonly Added[], kept: Order | null) {
  const home = Object.entries(ORDER).map(([shelf, { comics }]) => [shelf, comics] as const)
  const known = new Map(home.flatMap(([, comics]) => comics.map((comic) => [comic.id, comic] as const)))
  // once a comic is in data/shelf-order.json, its place there counts
  const extra = added.filter(({ id, shelf }) => !known.has(id) && shelf in ORDER)
  for (const { id } of extra) known.set(id, { id })

  const entries = new Map<string, Shelf['comics']>(home.map(([shelf]) => [shelf, []]))
  const placed = new Set<string>()
  const put = (shelf: string, id: string, after: string | null) => {
    const level = entries.get(shelf)
    const comic = known.get(id)
    if (!level || !comic || placed.has(id)) return
    placed.add(id)
    const before = level.findIndex((other) => other.id === after)
    level.splice(after === null ? 0 : before < 0 ? level.length : before + 1, 0, comic)
  }
  for (const [shelf, ids] of Object.entries(kept ?? {})) ids.forEach((id, i) => put(shelf, id, ids[i - 1] ?? null))
  for (const [shelf, comics] of home) comics.forEach(({ id }, i) => put(shelf, id, comics[i - 1]?.id ?? null))
  for (const { id, shelf, after } of extra) put(shelf, id, after)
  return entries
}

function fillShelves(added: readonly Added[], kept: Order | null) {
  const entries = arrange(added, kept)
  const shelves = new Map<string, Book[]>()
  for (const rack of RACKS) {
    for (let level = 1; level <= LAST_LEVEL; level++) {
      const id = shelfId(rack, level)
      shelves.set(id, fillLevel(rack, level, entries.get(id) ?? []))
    }
  }
  return shelves
}

const idsOf = (entries: ReturnType<typeof arrange>): Order =>
  Object.fromEntries([...entries].map(([shelf, comics]) => [shelf, comics.map(({ id }) => id)]))

/** Where the comics stand now, and where they stood before any of them was moved. */
export const realOrder = () => idsOf(arrange(addedComics(), keptOrder()))
export const firstOrder = () => idsOf(arrange(addedComics(), null))

let filled: { added: readonly Added[]; kept: Order | null; shelves: Map<string, Book[]>; ids: ReadonlySet<string> } | null = null

function filledShelves() {
  const added = addedComics()
  const kept = keptOrder()
  if (filled?.added !== added || filled.kept !== kept) {
    const shelves = fillShelves(added, kept)
    filled = { added, kept, shelves, ids: new Set([...shelves.values()].flat().map(({ id }) => id)) }
  }
  return filled
}

/** Books on a level, left to right. */
export const booksOn = (rack: Rack, level: number): Book[] => filledShelves().shelves.get(shelfId(rack, level)) ?? []

/** Every comic with a place on a shelf, by id. */
export const shelvedIds = () => filledShelves().ids

/** True for a comic with a place in data/shelf-order.json, for every visitor. */
const PUBLISHED = new Set(Object.values(ORDER).flatMap(({ comics }) => comics.map(({ id }) => id)))
export const isPublished = (id: string) => PUBLISHED.has(id)

/** Where a comic stands, or null while its level is not filled yet. */
export function findBook(id: string) {
  for (let rack = 0; rack < RACKS.length; rack++) {
    for (let level = 0; level <= LAST_LEVEL; level++) {
      const books = booksOn(RACKS[rack], level)
      const book = books.findIndex((b) => b.id === id)
      if (book >= 0) return { book: books[book], view: { rack, level, book } }
    }
  }
  return null
}

export const coverUrl = (book: BookInfo) => `${import.meta.env.BASE_URL}covers/${book.id}.webp`

/** Loads a cover, ready to be shown at once. */
export async function loadCover(book: BookInfo) {
  const image = new Image()
  image.src = coverUrl(book)
  await image.decode()
  return image
}

export const spineUrl = (book: BookInfo) => imageUrl(`spines/${book.id}.webp`)

/** National Bank of Serbia's official middle rate, 1 January 2027. */
const RSD_PER_EUR = 117.4335
const euros = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' })

/** A price in dinars, shown in euros. */
export const priceTag = (rsd: number) => euros.format(rsd / RSD_PER_EUR)

export const priceLabel = ({ rsd }: Pick<BookInfo, 'rsd'>) => (rsd === null ? null : priceTag(rsd))

const longFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
export const longDate = (date: string | null) => (date ? longFormat.format(new Date(date)) : null)

/** People grouped by what they did: writers, then illustrators, then the rest. The owner doesn't need translators. */
export function credits(book: BookInfo) {
  const roles = new Map<string, string[]>([['Author', []], ['Illustrator', []]])
  for (const { name, role } of peopleOf(book)) {
    // a name stays on one line
    if (role !== 'Translator') roles.set(role, [...(roles.get(role) ?? []), name.replaceAll(' ', '\u00a0')])
  }
  return [...roles].filter(([, names]) => names.length).map(([role, names]) => ({
    role: names.length > 1 ? `${role}s` : role,
    names: names.join(', '),
  }))
}

/** Where each book stands, in drawing units. */
export function placeBooks(rack: Rack, level: number) {
  const box = levelBox(rack, level)
  const floor = box.y + box.height
  let x = level ? rack.x0 + POST_WIDTH + GAP * CM : rack.x0
  return booksOn(rack, level).map((book) => {
    const width = book.width * CM
    const height = book.height * CM
    const place = { x, y: floor - height, width, height }
    x += width + GAP * CM
    return { book, place }
  })
}
