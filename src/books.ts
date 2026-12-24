import left1 from './data/left-1.json'
import { peopleOf } from './people'
import { CM, LAST_LEVEL, POST_WIDTH, RACKS, levelBox, type Rack } from './racks'

export interface Book {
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
  genres: string[]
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
  /** size of the spine in cm */
  height: number
  width: number
}

/** What a comic's card shows; the size of its spine only matters on a shelf. */
export type BookInfo = Omit<Book, 'height' | 'width'>

// Books on each level, left to right. Made by tools/cut-spines.py.
const SHELVES: Record<string, Book[]> = {
  'left-1': left1,
}

export const booksOn = (rack: Rack, level: number): Book[] => SHELVES[`${rack.id}-${level}`] ?? []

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

export const spineUrl = (book: BookInfo) => `${import.meta.env.BASE_URL}spines/${book.id}.webp`

const RSD_PER_EUR = 117.2
const euros = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' })
const dinars = new Intl.NumberFormat('sr-Latn', { maximumFractionDigits: 0 })

export const priceLabel = ({ rsd }: Pick<BookInfo, 'rsd'>) =>
  rsd === null ? null : `${euros.format(rsd / RSD_PER_EUR)} (${dinars.format(rsd)} din)`

/** The short price above a spine. */
export const priceTag = (rsd: number) => euros.format(rsd / RSD_PER_EUR)

const longFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
export const longDate = (date: string | null) => (date ? longFormat.format(new Date(date)) : null)

/** People grouped by what they did, e.g. Author, Illustrator, Translator. */
export function credits(book: BookInfo) {
  const roles = new Map<string, string[]>()
  for (const { name, role } of peopleOf(book)) roles.set(role, [...(roles.get(role) ?? []), name])
  return [...roles].map(([role, names]) => ({ role, names: names.join(', ') }))
}

/** Free space between two books and after the last one, in cm. */
const GAP = 0.3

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
