import comics from '../data/comics.json'
import { infoOf, type Comic } from './pick'

const { compare } = new Intl.Collator('sr-Latn', { numeric: true })
const ALL = [...comics].sort((a, b) => compare(a.title, b.title))

/** The lists in the right menu, named as on Goodreads. Each is sorted by name. */
export const LISTS = ['All', 'Want to read', 'Currently reading', 'Read', 'Did not finish'].map((name) => ({
  name,
  comics: name === 'All' ? ALL : ALL.filter(({ status }) => status === name),
}))

export type List = { name: string; comics: Comic[] }

const prices = ALL.map((comic) => infoOf(comic).rsd).filter((rsd) => rsd !== null)

/** What the collection cost, from the prices known so far. */
export const COST = { rsd: prices.reduce((sum, rsd) => sum + rsd, 0), known: prices.length, total: ALL.length }
