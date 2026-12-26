import { searchKey } from './filters'
import { LISTS } from './lists'
import { infoOf, type Comic } from './pick'

/** Only letters and numbers, so "x men" finds "X-Men". */
const wordsOf = (text: string) => searchKey(text).match(/[\p{L}\p{N}]+/gu) ?? []

const ALL = LISTS[0].comics.map((comic) => {
  const { allSeries, originalTitle, people } = infoOf(comic)
  const title = wordsOf(comic.title).join(' ')
  const series = allSeries.map(({ name, number }) => `${name} ${number ?? ''}`)
  const rest = [comic.series ?? '', ...series, originalTitle ?? '', ...people.map(({ name }) => name)]
  return { comic, title, joined: title.replaceAll(' ', ''), all: `${title} ${wordsOf(rest.join(' ')).join(' ')}` }
})

/** The comics with every typed word in their title, series, original title or people; the closest titles come first. */
export function searchComics(text: string): Comic[] {
  const words = wordsOf(text)
  if (!words.length) return []
  const typed = words.join(' ')
  const joined = words.join('')
  return ALL.flatMap(({ comic, title, joined: joinedTitle, all }) => {
    // "xmen" finds "X-Men" too
    const inTitle = words.every((word) => title.includes(word)) || joinedTitle.includes(joined)
    if (!inTitle && !words.every((word) => all.includes(word))) return []
    return [{ comic, rank: title.startsWith(typed) ? 0 : title.includes(typed) ? 1 : inTitle ? 2 : 3 }]
  })
    .sort((a, b) => a.rank - b.rank)
    .map(({ comic }) => comic)
}
