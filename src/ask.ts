import { findBook } from './books'
import { LISTS } from './lists'
import { infoOf, type Comic } from './pick'

/** Claude's answers to a page. Only a page opened on claude.ai has them, paid by the plan of whoever is asking. */
export type Sample = (
  input: { role: 'user' | 'assistant'; content: string }[],
  options?: { onText?: (part: { text: string }) => void; signal?: AbortSignal; cache?: boolean },
) => Promise<{ text: string }>

declare global {
  interface Window {
    claude?: { use: (name: 'sample') => Promise<Sample | null> }
  }
}

/** The same site on claude.ai, where the chat works. */
export const CLAUDE_VERSION = 'https://claude.ai/artifact/YNN6nxkof9HcaPUzsPgoHw'

export const loadSample = async () => (await window.claude?.use('sample').catch(() => null)) ?? null

export interface Message {
  role: 'user' | 'assistant'
  /** as Claude wrote it, with the line of numbers at the end */
  content: string
}

const [{ comics: ALL }] = LISTS

/** The whole collection, a comic per line, under short numbers that Claude can answer with. */
const collection = () =>
  ALL.map((comic, i) => {
    const { originalTitle } = infoOf(comic)
    const names = [comic.title, originalTitle !== comic.title && originalTitle, comic.series].filter(Boolean).join(' / ')
    return [i + 1, names, comic.authors.slice(0, 2).join(', '), comic.publisher, comic.status, findBook(comic.id) ? 'shelf' : 'no shelf'].join(' | ')
  }).join('\n')

const instructions = () => `You are the quiet, well-read helper of a website that shows somebody's real comic book collection on its shelves. The visitor describes what they would like to read, and you find it in this collection. You can also just talk about comics.

Rules:
- Recommend only comics from the list below. Many titles are Serbian or Croatian translations; recognize the original work from the title and the authors.
- Judge genre and theme by what you know about the work. If you don't know a comic, leave it out. If nothing fits well, say so.
- Choose the best matches, usually 3 to 12, the best first. When asked for all of a kind, give all, up to 40. Prefer comics marked "shelf" over "no shelf". For a series, prefer its first unread part.
- Answer in the language of the visitor. Serbian is always ekavian, in Latin letters.
- Write short, plain text without Markdown: one or two calm sentences, naming at most two comics and why they fit. Be understated, like a good bookseller: no greeting, praise, superlatives, exclamation marks or emoji, and no offer at the end. The website lists all of them under your answer.
- When you recommend comics, end with one line of their numbers, exactly like this: COMICS: 12, 45, 301
- Without recommendations, leave that line out. Never mention the numbers or that line.

The collection, as number | title / original title / series | authors | publisher | reading status | on a shelf or not:
${collection()}`

/** Only the last messages go along, so a long chat stays quick. */
const REMEMBERED = 12

/** What to send for the next answer. Claude remembers nothing, so the collection goes along every time. */
export function requestFor(messages: Message[]): Message[] {
  const last = messages.slice(-REMEMBERED)
  while (last[0]?.role === 'assistant') last.shift()
  return last.map((message, i) =>
    i ? message : { ...message, content: `${instructions()}\n\nThe visitor writes:\n${message.content}` },
  )
}

/** The answer without its line of numbers, also while that line is still being written. */
export const wordsIn = (answer: string) => answer.replace(/(^|\n)\s*C(O(M(I(C(S(:.*)?)?)?)?)?)?$/s, '').trim()

/** The recommended comics, the best first. */
export function comicsIn(answer: string): Comic[] {
  const line = /(?:^|\n)\s*COMICS:(.*)$/s.exec(answer)?.[1] ?? ''
  const numbers = new Set((line.match(/\d+/g) ?? []).map(Number))
  return [...numbers].flatMap((n) => ALL[n - 1] ?? [])
}
