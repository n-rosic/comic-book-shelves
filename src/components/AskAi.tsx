import { useEffect, useRef, useState } from 'react'
import { WITH_CLAUDE, comicsIn, keepOn, loadSample, requestFor, wordsIn, type Ask, type Message } from '../ask'
import { findBook } from '../books'
import type { OnShelf } from '../filters'
import { setGeminiKey } from '../gemini'
import type { Comic } from '../pick'
import { RACKS, levelLabel } from '../racks'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'

interface Props {
  /** the comics on the zoomed-in shelf, which the answers are then about; null for the whole collection */
  on: OnShelf
  open: boolean
  onToggle: (open: boolean) => void
  /** true while only the recommended comics stand on the shelves */
  only: boolean
  /** Leaves only these comics on the shelves; null brings the others back. `stay` keeps the view, for an answer about one shelf. */
  onOnly: (ids: string[] | null, stay?: boolean) => void
  onShow: (view: View) => void
}

/** Times in ms: for every letter of an answer, and from its last letter until the shelves change. */
const LETTER = 14
const PAUSE = 500
const wait = (time: number) => new Promise((done) => setTimeout(done, time))

const problem = (error: unknown) => {
  const { code, detail } = (error ?? {}) as { code?: string; detail?: string }
  if (code === 'not_granted') return 'Claude is not allowed to answer here. Send again to allow it.'
  if (code === 'rate_limited') return 'Too many questions for now. Try again in a little while.'
  if (code === 'used_up') return 'The free answers for today are used up. Try again tomorrow.'
  if (code === 'bad_key') return "Google doesn't accept this key. Paste it again."
  if (code === 'busy') return 'Gemini is too busy right now. Try again in a minute.'
  return detail ? `No answer came (${detail}). Try again.` : 'No answer came. Try again.'
}

/** The "Ask AI" button and its chat: describe a comic, and only the ones like it stay on the shelves. */
export function AskAi({ on, open, onToggle, only, onOnly, onShow }: Props) {
  /** undefined while it is not known yet whether this page can ask Claude */
  const [sample, setSample] = useState<{ ask: Ask | null }>()
  const [messages, setMessages] = useState<Message[]>([])
  /** the answer being written; null while there is none */
  const [writing, setWriting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [comic, setComic] = useState<Comic | null>(null)
  const inside = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const stop = useRef<AbortController | null>(null)

  useEffect(() => {
    let gone = false
    loadSample().then((ask) => {
      if (!gone) setSample({ ask })
    })
    return () => {
      gone = true
      stop.current?.abort()
    }
  }, [])
  useEffect(() => {
    // on a touch screen that would open the keyboard over the shelves
    if (open && matchMedia('(hover:hover)').matches) input.current?.focus()
  }, [open])
  useEffect(() => {
    const box = inside.current
    const last = box?.lastElementChild
    if (!box || !last) return
    // a finished answer is read from its start
    const answered = writing === null && !error && messages.at(-1)?.role === 'assistant'
    box.scrollTop = answered ? box.scrollTop + last.getBoundingClientRect().top - box.getBoundingClientRect().top - 4 : box.scrollHeight
  }, [messages, writing, error, open])

  const ask = sample?.ask
  /** Saves the key for Gemini, or forgets it so another one can be typed in. */
  const changeKey = async (key: string | null) => {
    setGeminiKey(key)
    setSample({ ask: await loadSample() })
  }
  const send = async (question: string) => {
    if (!ask || writing !== null || !question.trim()) return
    const asked: Message[] = [...messages, { role: 'user', content: question.trim() }]
    const control = new AbortController()
    stop.current = control
    setMessages(asked)
    setText('')
    setError(null)
    // puts the keyboard of a phone away, so the shelves are in sight
    if (!matchMedia('(hover:hover)').matches) input.current?.blur()
    setWriting('')
    let words = ''
    let complete = false
    let failed = false
    // The answer is typed calmly, letter by letter, however fast it comes.
    const type = async () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      for (let n = 0; !failed && !control.signal.aborted && !(complete && n >= words.length); await wait(LETTER)) {
        if (n < words.length) setWriting(words.slice(0, ++n))
      }
    }
    try {
      const typed = type()
      const answer = await ask(requestFor(asked), on, {
        onText: (part) => {
          words = wordsIn(part.text)
        },
        signal: control.signal,
        cache: false,
      })
      const content = keepOn(answer.text, on)
      words = wordsIn(content)
      complete = true
      await typed
      if (control.signal.aborted) return
      setMessages([...asked, { role: 'assistant', content }])
      const placed = comicsIn(content).filter(({ id }) => findBook(id))
      setWriting(null)
      await wait(PAUSE)
      if (control.signal.aborted || stop.current !== control) return
      if (placed.length) onOnly(placed.map(({ id }) => id), on !== null)
    } catch (reason) {
      failed = true
      if (control.signal.aborted) return
      // the question goes back into the field, to be sent again
      setMessages(messages)
      setText(question)
      setError(problem(reason))
      if ((reason as { code?: string } | null)?.code === 'bad_key') changeKey(null)
    } finally {
      if (stop.current === control) setWriting(null)
    }
  }
  const startOver = () => {
    stop.current?.abort()
    stop.current = null
    setWriting(null)
    setMessages([])
    setError(null)
    onOnly(null)
  }
  const choose = (next: Comic) => {
    const place = findBook(next.id)
    if (place) onShow(place.view)
    else setComic(next)
  }

  return (
    <>
      <button type="button" className="pick" title="Ask AI" aria-expanded={open} onClick={() => onToggle(!open)}>
        <img src={`${import.meta.env.BASE_URL}ask-ai.webp`} alt="" />
        <span>ask ai</span>
      </button>
      {open && (
        <aside
          className={messages.length || error ? 'ask' : 'ask empty'}
          aria-label="Ask AI"
          // keep the arrows from also moving the shelves
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Escape') onToggle(false)
          }}
        >
          <header>
            <p>{!messages.length && (on ? 'what to read from this shelf?' : 'what would you like to read?')}</p>
            {only && (
              <button type="button" onClick={() => onOnly(null)}>
                Show all
              </button>
            )}
            {ask && !WITH_CLAUDE && !messages.length && (
              <button
                type="button"
                title="Forget the Gemini key in this browser"
                onClick={() => {
                  setError(null)
                  changeKey(null)
                }}
              >
                Key
              </button>
            )}
            {messages.length > 0 && (
              <button type="button" onClick={startOver}>
                New chat
              </button>
            )}
            <button type="button" aria-label="Close" onClick={() => onToggle(false)}>
              ✕
            </button>
          </header>
          <div className="inside" ref={inside} role="log">
            {sample && !ask && WITH_CLAUDE && <p>Claude can't answer here now. Open the page again, signed in to Claude.</p>}
            {sample && !ask && !WITH_CLAUDE && (
              <p>
                {'The answers come from Gemini and need a free key from '}
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
                  Google AI Studio
                </a>
                . It is saved only in this browser.
              </p>
            )}
            {messages.map(({ role, content }, i) =>
              role === 'user' ? (
                <p key={i} className="mine">
                  {content}
                </p>
              ) : (
                <div key={i} className={i === messages.length - 1 ? 'fresh' : undefined}>
                  <p>{wordsIn(content)}</p>
                  <ul>
                    {comicsIn(content).map((c, n) => {
                      const place = findBook(c.id)
                      return (
                        <li key={c.id} style={{ animationDelay: `${Math.min(n, 12) * 90}ms` }}>
                          <button type="button" onClick={() => choose(c)}>
                            {c.title}
                            <small>{place ? levelLabel(RACKS[place.view.rack], place.view.level) : 'Not on the shelves yet'}</small>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ),
            )}
            {writing !== null && <p>{writing || <span className="soft">Looking...</span>}</p>}
            {error && <p role="alert">{error}</p>}
          </div>
          {sample && !ask && !WITH_CLAUDE && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const key = String(new FormData(e.currentTarget).get('key')).trim()
                if (!key) return
                setError(null)
                changeKey(key)
              }}
            >
              <input name="key" type="password" aria-label="Gemini key" placeholder="Paste the key" autoComplete="off" />
              <button type="submit">Save</button>
            </form>
          )}
          {ask !== null && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                send(text)
              }}
            >
              <input
                ref={input}
                id="ask-ai"
                aria-label="Describe a comic"
                placeholder={on ? 'Only on this shelf' : 'Describe a comic'}
                autoComplete="off"
                enterKeyHint="send"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button type="submit" disabled={!ask || writing !== null || !text.trim()}>
                Send
              </button>
            </form>
          )}
        </aside>
      )}
      <ComicDialog comic={comic} label="Comic" onClose={() => setComic(null)} onShow={onShow} />
    </>
  )
}
