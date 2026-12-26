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

/** What these comics cost, from the prices known so far; null while none is known. */
export function costOf(comics: { rsd: number | null }[]) {
  const prices = comics.map(({ rsd }) => rsd).filter((rsd) => rsd !== null)
  return { rsd: prices.length ? prices.reduce((sum, rsd) => sum + rsd, 0) : null }
}

/** What the whole collection cost. */
export const COST = costOf(ALL.map(infoOf))
