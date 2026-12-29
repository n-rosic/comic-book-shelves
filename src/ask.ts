import { findBook } from './books'
import { askGemini, geminiKey } from './gemini'
import type { OnShelf } from './filters'
import { LISTS } from './lists'
import { infoOf, type Comic } from './pick'

/** The answers. A page opened on claude.ai has them from Claude, on the plan of whoever is asking; elsewhere they come from Gemini. */
export type Sample = (
  input: { role: 'user' | 'assistant'; content: string }[],
  options?: { onText?: (part: { text: string }) => void; signal?: AbortSignal; cache?: boolean },
) => Promise<{ text: string }>

/** Asks about the comics on the zoomed-in shelf, or with null about the whole collection. */
export type Ask = (messages: Message[], on: OnShelf, options?: Parameters<Sample>[1]) => Promise<{ text: string }>

declare global {
  interface Window {
    claude?: { use: (name: 'sample') => Promise<Sample | null> }
  }
}

/** On claude.ai Claude answers, so no key is needed. */
export const WITH_CLAUDE = Boolean(window.claude)

/** null when nobody can answer: Claude is not allowed to, or there is no key for Gemini yet */
export async function loadSample(): Promise<Ask | null> {
  if (!window.claude) {
    return geminiKey() ? (messages, on, { onText, signal } = {}) => askGemini(instructions(on), messages, onText, signal) : null
  }
  const sample = await window.claude.use('sample').catch(() => null)
  return sample && ((messages, on, options) => sample(withInstructions(messages, on), options))
}

export interface Message {
  role: 'user' | 'assistant'
  /** as Claude wrote it, with the line of numbers at the end */
  content: string
}

const [{ comics: ALL }] = LISTS

/** The comics to choose from, one per line, under short numbers that Claude can answer with. A comic has the same number on its shelf as in the whole collection. */
const collection = (on: OnShelf) =>
  ALL.flatMap((comic, i) => {
    if (on && !on.has(comic.id)) return []
    const { originalTitle } = infoOf(comic)
    const names = [comic.title, originalTitle !== comic.title && originalTitle, comic.series].filter(Boolean).join(' / ')
    return [i + 1, names, comic.authors.slice(0, 2).join(', '), comic.publisher, comic.status, findBook(comic.id) ? 'shelf' : 'no shelf'].join(' | ')
  }).join('\n')

const SHELF_RULES = `
- The visitor is zoomed in on one shelf, and the list below has only the comics on it. Answer only about these, also when earlier messages were about other comics. Fewer than 3 is fine. If nothing on this shelf fits, say so, and don't suggest comics from elsewhere.`

const instructions = (on: OnShelf) => `You are the quiet, well-read helper of a website that shows somebody's real comic book collection on its shelves. The visitor describes what they would like to read, and you find it in this collection. You can also just talk about comics.

Rules:
- Recommend only comics from the list below. Many titles are Serbian or Croatian translations; recognize the original work from the title and the authors.
- Judge genre and theme by what you know about the work. If you don't know a comic, leave it out. If nothing fits well, say so.
- Choose the best matches, usually 3 to 12, the best first. When asked for all of a kind, give all, up to 40. Prefer comics marked "shelf" over "no shelf". For a series, prefer its first unread part.
- Answer in the language of the visitor. Serbian is always ekavian, in Latin letters.
- Write short, plain text without Markdown: one or two calm sentences, naming at most two comics and why they fit. Be understated, like a good bookseller: no greeting, praise, superlatives, exclamation marks or emoji, and no offer at the end. The website lists all of them under your answer.
- When you recommend comics, end with one line of their numbers, exactly like this: COMICS: 12, 45, 301
- Without recommendations, leave that line out. Never mention the numbers or that line.${on ? SHELF_RULES : ''}

${on ? 'The comics on this shelf' : 'The collection'}, as number | title / original title / series | authors | publisher | reading status | on a shelf or not:
${collection(on) || '(none, it is empty)'}`

/** Only the last messages go along, so a long chat stays quick. */
const REMEMBERED = 12

/** What to send for the next answer. */
export function requestFor(messages: Message[]): Message[] {
  const last = messages.slice(-REMEMBERED)
  while (last[0]?.role === 'assistant') last.shift()
  return last
}

/** Nothing is remembered there, so the instructions and the collection go along every time, in front of the first message. */
const withInstructions = (messages: Message[], on: OnShelf) =>
  messages.map((message, i) =>
    i ? message : { ...message, content: `${instructions(on)}\n\nThe visitor writes:\n${message.content}` },
  )

/** The answer without its line of numbers, also while that line is still being written. */
export const wordsIn = (answer: string) => answer.replace(/(^|\n)\s*C(O(M(I(C(S(:.*)?)?)?)?)?)?$/s, '').trim()

/** The recommended comics, the best first. */
export function comicsIn(answer: string): Comic[] {
  const line = /(?:^|\n)\s*COMICS:(.*)$/s.exec(answer)?.[1] ?? ''
  const numbers = new Set((line.match(/\d+/g) ?? []).map(Number))
  return [...numbers].flatMap((n) => ALL[n - 1] ?? [])
}

/** The answer with only the comics from the shelf it was asked about, in case others slipped in. */
export function keepOn(answer: string, on: OnShelf): string {
  if (!on) return answer
  const numbers = comicsIn(answer).flatMap((comic) => (on.has(comic.id) ? [ALL.indexOf(comic) + 1] : []))
  return wordsIn(answer) + (numbers.length ? `\nCOMICS: ${numbers.join(', ')}` : '')
}
