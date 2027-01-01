import comics from '../data/comics.json'
import { editionOf } from './editions'
import { peopleOf } from './people'
import { infoOf, type Comic } from './pick'
import { originalPublishers } from './publishers'

/** The lists in the left menu. FilterMenu adds the pages and rating sliders after them. */
export const CATEGORIES = [
  { id: 'authors', name: 'Authors' },
  { id: 'illustrators', name: 'Illustrators' },
  { id: 'original', name: 'Original publisher' },
  { id: 'publisher', name: 'Publisher' },
  { id: 'edition', name: 'Edition' },
  { id: 'year', name: 'Year' },
  { id: 'language', name: 'Language' },
  { id: 'cover', name: 'Hardcover / softcover' },
] as const

export type Category = (typeof CATEGORIES)[number]['id']

const pageCounts = comics.map(({ pages }) => pages)
/** The shortest and the longest comic in the collection. */
export const PAGES = { min: Math.min(...pageCounts), max: Math.max(...pageCounts) }

const ratings = new Map(comics.map((comic) => [comic.id, infoOf(comic).rating]))
export const ratingOf = ({ id }: { id: string }) => ratings.get(id) ?? null

const known = [...ratings.values()].filter((rating) => rating !== null)
/** From just under the lowest rating in the collection to the highest one possible. */
export const RATINGS = { min: Math.floor(Math.min(5, ...known) * 10) / 10, max: 5 }

/** The comics with the highest rating; more than one when they share it. */
export function highestRated<T extends { id: string }>(from: T[]): T[] {
  const best = Math.max(...from.map((comic) => ratingOf(comic) ?? 0))
  return best > 0 ? from.filter((comic) => ratingOf(comic) === best) : []
}

export type Range = [from: number, to: number]

export interface Filters {
  picked: Partial<Record<Category, string[]>>
  pages: Range
  rating: Range
}

export const NO_FILTERS: Filters = { picked: {}, pages: [PAGES.min, PAGES.max], rating: [RATINGS.min, RATINGS.max] }

const ENGLISH_FROM_ABROAD = new Set(['TASCHEN', 'TANIBIS', 'Editions Tanibis'])
const SERBIAN = /Beli Put|Besna Kobila|Čarobna knjiga|Darkwood|Komiko|Lavirint|Lom|Makondo|Phoenix Press|System Comics/
const ISBN_LANGUAGES: [start: string, language: string][] = [
  ['978953', 'Croatian'],
  ['97886', 'Serbian'],
  ['97888', 'Italian'],
  ['9780', 'English'],
  ['9781', 'English'],
  ['9798', 'English'],
  ['9782', 'French'],
  ['9783', 'German'],
]

/** The language that goes with the ISBN's country, or with the publisher when there is no ISBN. */
function guessLanguage({ isbn, publisher }: Comic) {
  if (ENGLISH_FROM_ABROAD.has(publisher)) return 'English'
  if (isbn) return ISBN_LANGUAGES.find(([start]) => isbn.startsWith(start))?.[1]
  if (publisher === 'Fibra') return 'Croatian'
  if (SERBIAN.test(publisher)) return 'Serbian'
  return /Verl/.test(publisher) ? 'German' : 'English'
}

export const UNKNOWN = 'Not known yet'

/** Writers who also drew the comic. Goodreads gives one role per name, so these are named here, by comic id. */
const ALSO_DREW: Record<string, string> = { '49548057': 'John Byrne', '54440052': 'Barry Windsor-Smith' }

function valuesOf(comic: Comic): Record<Category, string[]> {
  const info = infoOf(comic)
  const people = peopleOf(info)
  const originals = originalPublishers(comic.id)
  const edition = editionOf(info)
  const language = info.language ?? guessLanguage(comic)
  return {
    // everybody who wrote it, not only the first name that Goodreads shows in a list of books
    authors: [...new Set(people.filter((p) => p.role === 'Author').map((p) => p.name))],
    // colorists too, but no letterers, editors or introductions; Goodreads roles are typed by hand, e.g. "Illustator"
    illustrators: [...new Set(people.filter((p) => /illust|artist|pencil|ink|colou?r/i.test(p.role) || p.name === ALSO_DREW[comic.id]).map((p) => p.name))],
    cover: [comic.binding === 'Paperback' ? 'Softcover' : comic.binding],
    original: originals.length ? originals : [UNKNOWN],
    publisher: comic.publisher.split(' / '),
    language: language ? [language] : [],
    year: [String(comic.year)],
    edition: edition ? [edition.name] : [],
  }
}

const ALL = comics.map((comic) => ({ comic, values: valuesOf(comic) }))

/** The comics on the zoomed-in shelf, by id; null from further away, for the whole collection. */
export type OnShelf = ReadonlySet<string> | null

/** What the menu says about the comics it is for: how many, their best, and where the sliders start and end. */
export function summaryOf(on: OnShelf) {
  const from = on ? comics.filter(({ id }) => on.has(id)) : comics
  const pages = from.map((comic) => comic.pages)
  const stars = from.map(ratingOf).filter((rating) => rating !== null)
  return {
    total: from.length,
    rated: stars.length,
    /** How many have a known original publisher. */
    originals: from.filter(({ id }) => originalPublishers(id).length).length,
    best: highestRated(from),
    pages: pages.length ? { min: Math.min(...pages), max: Math.max(...pages) } : PAGES,
    ratings: stars.length ? { min: Math.floor(Math.min(...stars) * 10) / 10, max: RATINGS.max } : RATINGS,
  }
}

export const isPageRange = ([from, to]: Range) => from > PAGES.min || to < PAGES.max
export const isRatingRange = ([from, to]: Range) => from > RATINGS.min || to < RATINGS.max

export const isFiltering = ({ picked, pages, rating }: Filters) =>
  Object.values(picked).some((values) => values.length) || isPageRange(pages) || isRatingRange(rating)

/** Any of the values picked in one list, but something from every list used. */
function matching({ picked, pages: [from, to], rating }: Filters, on: OnShelf, except?: Category) {
  const byRating = isRatingRange(rating)
  // a comic without a known rating is left out as soon as the rating slider is used
  const wellRated = (comic: Comic) => {
    const stars = ratingOf(comic)
    return !byRating || (stars !== null && stars >= rating[0] && stars <= rating[1])
  }
  return ALL.filter(
    ({ comic, values }) =>
      (!on || on.has(comic.id)) &&
      comic.pages >= from &&
      comic.pages <= to &&
      wellRated(comic) &&
      CATEGORIES.every(({ id }) => {
        const wanted = picked[id]
        return id === except || !wanted?.length || wanted.some((value) => values[id].includes(value))
      }),
  )
}

/** The comics the filters leave; the best come first once the rating slider is used. */
export function findComics(filters: Filters, on: OnShelf = null): Comic[] {
  const found = matching(filters, on).map(({ comic }) => comic)
  if (!isRatingRange(filters.rating)) return found
  return found.sort((a, b) => (ratingOf(b) ?? 0) - (ratingOf(a) ?? 0))
}

const { compare } = new Intl.Collator('sr-Latn')

/** What can be picked in a list, with how many comics each choice would show. */
export function optionsFor(category: Category, filters: Filters, on: OnShelf) {
  const counts = new Map((filters.picked[category] ?? []).map((value) => [value, 0]))
  for (const { values } of matching(filters, on, category)) {
    for (const value of values[category]) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  const options = [...counts].map(([value, count]) => ({ value, count }))
  return options.sort((a, b) => {
    if (category === 'year') return compare(b.value, a.value)
    // the big ones first: Marvel, DC, Vertigo... as most of the others have only one comic
    if (category === 'original') {
      return +(a.value === UNKNOWN) - +(b.value === UNKNOWN) || b.count - a.count || compare(a.value, b.value)
    }
    return compare(a.value, b.value)
  })
}

/** Lets "cuk" find "Ćuk" and "moebius" find "Mœbius". */
export const searchKey = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replaceAll('œ', 'oe')
