import comics from '../data/comics.json'
import typedIn from '../data/details.json'
import type { BookInfo } from './books'
import { NOT_A_STORY } from './editions'

export type Comic = (typeof comics)[number]

// Numbered albums that can be read in any order.
const ANY_ORDER = /^Lustiges Taschenbuch/

// Sequels whose title and series don't say so: comic -> the one to read first.
const COMES_AFTER: Record<string, string> = {
  'DCeased: Mrtva planeta': 'DCeased: Mrtve duše',
  'Fables: The Deluxe Edition, Book Sixteen': 'Bajke, Knjiga 15: Zbogom',
  'Kastaka: Poreklo Metabarona': 'Kasta Metabarona II Tom, Kuća predaka',
  'Oružje Metabarona': 'Kasta Metabarona II Tom, Kuća predaka',
}

const ORDINALS = ['prv', 'drug', 'treć', 'četvrt', 'pet']
const NUMBER = String.raw`(\d{1,2}|i{1,3}|(?:${ORDINALS.join('|')})[aio])`
const PART_PATTERNS = [
  // "Ex Machina: knjiga druga", "Ascender, Vol. 2: The Dead Sea"
  String.raw`^(.+?)[\s,:]+(?:knjiga|vol\.?|volume|book|tom|svezak|deo)\s*${NUMBER}(?=$|[\s:,])`,
  // "Kuća X/Moći X, drugi tom", "Sedam života kopca II Tom"
  String.raw`^(.+?)[\s,:]+${NUMBER}\s+(?:tom|deo)(?=$|[\s:,])`,
  // "Sendmen 4: Sezona sumaglica", "Tehnooci 2"
  String.raw`^(.+?)\s+(\d{1,2}|i{1,3})(?=$|:)`,
].map((pattern) => new RegExp(pattern, 'i'))

const nameKey = (name: string) => name.replace(/\s*\(.*?\)/g, '').trim().toLowerCase()

function toNumber(text: string) {
  if (/^\d/.test(text)) return parseInt(text, 10)
  if (/^i+$/i.test(text)) return text.length
  return ORDINALS.findIndex((ordinal) => text.toLowerCase().startsWith(ordinal)) + 1
}

/** Which story a comic belongs to and which part it is. A title without a number counts as part 1. */
export function partOf({ title, series, number }: Comic) {
  if (series && number && !NOT_A_STORY.has(series)) return { story: nameKey(series), part: toNumber(number) }
  for (const pattern of ANY_ORDER.test(title) ? [] : PART_PATTERNS) {
    const match = pattern.exec(title)
    if (match) return { story: nameKey(match[1]), part: toNumber(match[2]) }
  }
  return { story: nameKey(title), part: 1 }
}

const isRead = (comic: Comic) => comic.status === 'Read'

/** Unread comics that can be started now: every earlier part has been read. */
export function readyToRead(all: Comic[]): Comic[] {
  const parts = all.map((comic) => ({ comic, ...partOf(comic) }))
  return parts
    .filter(({ comic, story, part }) => {
      if (comic.status !== 'Want to read') return false
      const first = COMES_AFTER[comic.title]
      if (first) return all.some((other) => other.title === first && isRead(other))
      if (part === 1) return true
      const others = parts.filter((other) => other.story === story && other.comic !== comic)
      // Part 0 is a prequel made later, so it waits for part 1.
      const earlier = others.filter((other) => (part === 0 ? other.part === 1 : other.part > 0 && other.part < part))
      // With no earlier part in the collection, the beginning is unread too.
      return earlier.length > 0 && earlier.every((other) => isRead(other.comic))
    })
    .map(({ comic }) => comic)
}

const READY = readyToRead(comics)

/** The comics that can be started now, on one shelf or, without `on`, in the whole collection. */
export const readyOn = (on: ReadonlySet<string> | null) => (on ? READY.filter(({ id }) => on.has(id)) : READY)

/** A random comic to read next, different from the one just shown. */
export function pickComic(ready: Comic[], previous: Comic | null): Comic | null {
  const choices = ready.length > 1 ? ready.filter((comic) => comic !== previous) : ready
  return choices[Math.floor(Math.random() * choices.length)] ?? null
}

/** A comic's Goodreads page as tools/fetch-goodreads.py saves it. */
interface GoodreadsPage {
  id: string
  description: string | null
  people: BookInfo['people']
  language: string | null
  genres: string[]
  rating: number | null
  ratings: number | null
  reviews: number | null
  series: BookInfo['allSeries']
  originalTitle: string | null
  firstPublished: string | null
  published: string | null
  isbn10: string | null
  asin?: string | null
  /** address of the cover; the image itself is saved in public/covers */
  cover: string | null
}

const PAGES = new Map(
  Object.values(import.meta.glob<GoodreadsPage>('../data/goodreads/*.json', { eager: true, import: 'default' })).map(
    (page) => [page.id, page],
  ),
)
const TYPED_IN: Record<string, { size?: string; rsd?: number }> = typedIn

/** Everything known about a comic, also when it is not on a shelf yet or its Goodreads page is missing. */
export function infoOf({ authors, series, number, ...comic }: Comic): BookInfo {
  const page = PAGES.get(comic.id)
  return {
    ...comic,
    people: page?.people.length ? page.people : authors.map((name) => ({ name, role: 'Author' })),
    description: page?.description?.replaceAll('\r\n', '\n') ?? null,
    language: page?.language ?? null,
    rating: page?.rating ?? null,
    ratings: page?.ratings ?? null,
    reviews: page?.reviews ?? null,
    cover: Boolean(page?.cover),
    genres: page?.genres ?? [],
    allSeries: page?.series ?? (series ? [{ name: series, number }] : []),
    originalTitle: page?.originalTitle ?? null,
    firstPublished: page?.firstPublished ?? null,
    published: page?.published ?? null,
    isbn10: page?.isbn10 ?? null,
    asin: page?.asin ?? null,
    size: TYPED_IN[comic.id]?.size ?? null,
    rsd: TYPED_IN[comic.id]?.rsd ?? null,
  }
}
