import typedIn from '../data/editions.json'

const EDITIONS: Record<string, string> = typedIn

/** Publisher lines and magazines that Goodreads keeps as series. Their numbers are not a reading order. */
export const NOT_A_STORY = new Set([
  'The Best of Marvel',
  'The Best of Marvel Right Now',
  'DC Gold',
  'DC Gold Hot!',
  'Heavy Metal',
  'Heavy Metal Special',
  'House of Secrets',
  'Le Spirou de...',
  'Manara Artist Collection',
])

interface Numbered {
  id: string
  allSeries: { name: string; number: string | null }[]
}

/**
 * The publisher's line a comic came out in, e.g. "Stari kontinent" and number 4. Goodreads shows it
 * only on its list of editions, so it is copied from there into data/editions.json by comic id.
 */
export function editionOf({ id, allSeries }: Numbered) {
  const [, name, number] = /^(.*?)(?:,?\s+#?(\d+))?$/.exec(EDITIONS[id] ?? '') ?? []
  if (name) return { name, number: number ?? null }
  return allSeries.find((series) => NOT_A_STORY.has(series.name)) ?? null
}
