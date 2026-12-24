import comics from '../data/comics.json'
import { editionOf } from './editions'
import { peopleOf } from './people'
import { infoOf, type Comic } from './pick'

/** The lists in the left menu, in the order they are shown. Pages is a slider and not one of them. */
export const CATEGORIES = [
  { id: 'authors', name: 'Authors' },
  { id: 'illustrators', name: 'Illustrators' },
  { id: 'cover', name: 'Hardcover / softcover' },
  { id: 'publisher', name: 'Publisher' },
  { id: 'language', name: 'Language' },
  { id: 'year', name: 'Edition year' },
  { id: 'edition', name: 'Edition' },
] as const

export type Category = (typeof CATEGORIES)[number]['id']

const pageCounts = comics.map(({ pages }) => pages)
/** The shortest and the longest comic in the collection. */
export const PAGES = { min: Math.min(...pageCounts), max: Math.max(...pageCounts) }

export interface Filters {
  picked: Partial<Record<Category, string[]>>
  pages: [from: number, to: number]
}

export const NO_FILTERS: Filters = { picked: {}, pages: [PAGES.min, PAGES.max] }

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

function valuesOf(comic: Comic): Record<Category, string[]> {
  const info = infoOf(comic)
  const people = peopleOf(info)
  const edition = editionOf(info)
  const language = info.language ?? guessLanguage(comic)
  return {
    // only the original author, the one Goodreads shows in a list of books
    authors: people.slice(0, 1).map((p) => p.name),
    // Goodreads roles are typed by hand, e.g. "Illustator"
    illustrators: [...new Set(people.filter((p) => /illust|artist|pencil|ink/i.test(p.role)).map((p) => p.name))],
    cover: [comic.binding === 'Paperback' ? 'Softcover' : comic.binding],
    publisher: comic.publisher.split(' / '),
    language: language ? [language] : [],
    year: [String(comic.year)],
    edition: edition ? [edition.name] : [],
  }
}

const ALL = comics.map((comic) => ({ comic, values: valuesOf(comic) }))

export const TOTAL = ALL.length

export const isPageRange = ([from, to]: Filters['pages']) => from > PAGES.min || to < PAGES.max

export const isFiltering = ({ picked, pages }: Filters) =>
  Object.values(picked).some((values) => values.length) || isPageRange(pages)

/** Any of the values picked in one list, but something from every list used. */
function matching({ picked, pages: [from, to] }: Filters, except?: Category) {
  return ALL.filter(
    ({ comic, values }) =>
      comic.pages >= from &&
      comic.pages <= to &&
      CATEGORIES.every(({ id }) => {
        const wanted = picked[id]
        return id === except || !wanted?.length || wanted.some((value) => values[id].includes(value))
      }),
  )
}

export const findComics = (filters: Filters): Comic[] => matching(filters).map(({ comic }) => comic)

const { compare } = new Intl.Collator('sr-Latn')

/** What can be picked in a list, with how many comics each choice would show. */
export function optionsFor(category: Category, filters: Filters) {
  const counts = new Map((filters.picked[category] ?? []).map((value) => [value, 0]))
  for (const { values } of matching(filters, category)) {
    for (const value of values[category]) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  const options = [...counts].map(([value, count]) => ({ value, count }))
  return options.sort((a, b) => (category === 'year' ? compare(b.value, a.value) : compare(a.value, b.value)))
}

/** Lets "cuk" find "Ćuk" and "moebius" find "Mœbius". */
export const searchKey = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replaceAll('œ', 'oe')
