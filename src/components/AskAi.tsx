import { useEffect, useRef, useState } from 'react'
import { CLAUDE_VERSION, comicsIn, loadSample, requestFor, wordsIn, type Message, type Sample } from '../ask'
import { findBook } from '../books'
import type { Comic } from '../pick'
import { RACKS, levelLabel } from '../racks'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'

interface Props {
  open: boolean
  onToggle: (open: boolean) => void
  /** true while only the recommended comics stand on the shelves */
  only: boolean
  /** Leaves only these comics on the shelves; null brings the others back. */
  onOnly: (ids: string[] | null) => void
  onShow: (view: View) => void
}

const IDEAS = ['Fantasy in space', 'Mythology', 'A superhero story', 'Something dark and short']

const problem = (error: unknown) => {
  const code = (error as { code?: string } | null)?.code
  if (code === 'not_granted') return 'Claude is not allowed to answer here. Send again to allow it.'
  if (code === 'rate_limited') return 'Too many questions for now. Try again in a little while.'
  return 'No answer came. Try again.'
}

/** The "Ask AI" button and its chat: describe a comic, and only the ones like it stay on the shelves. */
export function AskAi({ open, onToggle, only, onOnly, onShow }: Props) {
  /** undefined while it is not known yet whether this page can ask Claude */
  const [sample, setSample] = useState<{ ask: Sample | null }>()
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
    try {
      const answer = await ask(requestFor(asked), { onText: (part) => setWriting(part.text), signal: control.signal, cache: false })
      if (control.signal.aborted) return
      setMessages([...asked, { role: 'assistant', content: answer.text }])
      const placed = comicsIn(answer.text).filter(({ id }) => findBook(id))
      if (placed.length) onOnly(placed.map(({ id }) => id))
    } catch (reason) {
      if (control.signal.aborted) return
      // the question goes back into the field, to be sent again
      setMessages(messages)
      setText(question)
      setError(problem(reason))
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
      <button type="button" className="pick" aria-expanded={open} onClick={() => onToggle(!open)}>
        <img src={`${import.meta.env.BASE_URL}ask-ai.svg`} alt="" />
        <span>ASK AI</span>
      </button>
      {open && (
        <aside
          className="ask"
          aria-label="Ask AI"
          // keep the arrows from also moving the shelves
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Escape') onToggle(false)
          }}
        >
          <header>
            <h2>ASK AI</h2>
            {only && (
              <button type="button" onClick={() => onOnly(null)}>
                Show all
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
            {sample && !ask ? (
              <p>
                The chat needs Claude, so it works only in the <a href={CLAUDE_VERSION}>version of this site on claude.ai</a>.
              </p>
            ) : (
              !messages.length && (
                <>
                  <p>What would you like to read? Describe it, and only comics like that stay on the shelves.</p>
                  <div className="ideas">
                    {IDEAS.map((idea) => (
                      <button key={idea} type="button" disabled={!ask} onClick={() => send(idea)}>
                        {idea}
                      </button>
                    ))}
                  </div>
                </>
              )
            )}
            {messages.map(({ role, content }, i) =>
              role === 'user' ? (
                <p key={i} className="mine">
                  {content}
                </p>
              ) : (
                <div key={i}>
                  <p>{wordsIn(content)}</p>
                  <ul>
                    {comicsIn(content).map((c) => {
                      const place = findBook(c.id)
                      return (
                        <li key={c.id}>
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
            {writing !== null && <p>{wordsIn(writing) || 'Looking through the shelves...'}</p>}
            {error && <p role="alert">{error}</p>}
          </div>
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
                placeholder="Describe a comic"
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
