import { useState } from 'react'
import { addComic, removeComic, useAdded } from '../added'
import { booksOn, findBook, isPublished, shelfId, shelfName } from '../books'
import { editionOf } from '../editions'
import { LISTS } from '../lists'
import type { Comic } from '../pick'
import { RACKS, levelLabel } from '../racks'

/** What "list" on a shelf opens: the list of its comics, and from there the form for a new one. */
export type Panel = 'notes' | 'add'

interface Props {
  panel: Panel
  rack: number
  level: number
  onSelect: (book: number) => void
  onPanel: (panel: Panel) => void
  onClose: () => void
}

const [{ comics: ALL }] = LISTS
const TITLES = new Map(ALL.map(({ id, title }) => [id, title]))

/** "Čudesni" is also found by typing "cudesni". */
const plain = (text: string) => text.toLowerCase().replaceAll('đ', 'dj').normalize('NFD').replace(/\p{M}/gu, '')

/** Every comic on this level, first to last. */
function Notes({ rack, level, onSelect }: Pick<Props, 'rack' | 'level' | 'onSelect'>) {
  const books = booksOn(RACKS[rack], level)
  if (!books.length) return <p>No comics here yet.</p>
  return (
    <ol>
      {books.map((book, i) => {
        const edition = editionOf(book)
        const line = [edition && [edition.name, edition.number].filter(Boolean).join(' '), book.years].filter(Boolean).join(' · ')
        return (
          <li key={book.id}>
            <button type="button" onClick={() => onSelect(i)}>
              {book.title}
              {line && <small>{line}</small>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** The comics added in this browser, with a text that says where they go. */
function AddedList() {
  const added = useAdded().filter(({ id }) => !isPublished(id) && TITLES.has(id))
  const [copied, setCopied] = useState<string | null>(null)
  if (!added.length) return null
  const text = `Add these to data/shelf-order.json, in this order:\n${added
    .map(({ id, shelf, after }) => `- ${TITLES.get(id)} (${id}): ${shelf}, ${after ? `after ${TITLES.get(after) ?? 'comic'} (${after})` : 'first place'}`)
    .join('\n')}`
  return (
    <section>
      <h3>Added in this browser</h3>
      <ul>
        {added.map(({ id }) => (
          <li key={id} className="row">
            <span>{TITLES.get(id)}</span>
            <button type="button" aria-label={`Take ${TITLES.get(id)} off the shelf`} onClick={() => removeComic(id)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      <p>Only you see these. To put them on the website for everyone, copy the list and send it to Claude.</p>
      <button
        type="button"
        className="main"
        onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(text), () => setCopied(''))}
      >
        {copied === text ? 'Copied!' : 'Copy the list'}
      </button>
      {copied === '' && <textarea readOnly rows={5} aria-label="List to copy" value={text} />}
    </section>
  )
}

/** Puts a comic from Goodreads between two others. */
function AddComic({ rack, level }: Pick<Props, 'rack' | 'level'>) {
  useAdded()
  const books = booksOn(RACKS[rack], level)
  const [search, setSearch] = useState('')
  const [comic, setComic] = useState<Comic | null>(null)
  const [after, setAfter] = useState('')
  const [message, setMessage] = useState('')
  const free = ALL.filter(({ id }) => !findBook(id))
  const words = plain(search).split(/\s+/)
  const found = free.filter(({ title }) => words.every((word) => plain(title).includes(word)))

  if (comic) {
    const add = () => {
      const saved = addComic({ id: comic.id, shelf: shelfId(RACKS[rack], level), after: after || null })
      setMessage(`${comic.title} is on the shelf.${saved ? '' : ' This browser does not save it, so copy the list below before you close the page.'}`)
      setComic(null)
      setSearch('')
    }
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <h3>{comic.title}</h3>
        <label>
          Put it after
          <select value={after} onChange={(e) => setAfter(e.target.value)}>
            <option value="">nothing, it goes first</option>
            {books.map(({ id, title }, i) => (
              <option key={id} value={id}>
                {i + 1}. {title}
              </option>
            ))}
          </select>
        </label>
        <footer>
          <button type="button" onClick={() => setComic(null)}>
            Back
          </button>
          <button type="submit" className="main">
            Put on the shelf
          </button>
        </footer>
      </form>
    )
  }
  return (
    <>
      {message && <p role="status" className="done">{message}</p>}
      <input
        type="search"
        placeholder="Add a comic: type its name"
        aria-label="Comic to add"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <ul className="choices">
        {found.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => {
                setComic(c)
                setAfter(books.at(-1)?.id ?? '')
                setMessage('')
              }}
            >
              {c.title}
              <small>{[c.publisher, c.year].filter(Boolean).join(', ')}</small>
            </button>
          </li>
        ))}
        {!found.length && <li className="none">Not found among the {free.length} comics without a place. A new comic must be on Goodreads first.</li>}
      </ul>
      <AddedList />
    </>
  )
}

export function ShelfPanel({ panel, rack, level, onSelect, onPanel, onClose }: Props) {
  const count = booksOn(RACKS[rack], level).length
  const name = shelfName(RACKS[rack], level)
  return (
    <aside
      className="notes"
      aria-label={panel === 'notes' ? 'List: comics on this level' : 'Add a comic to this level'}
      // keep the arrows from also moving the shelves
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') onClose()
      }}
    >
      <h2>
        {name || levelLabel(RACKS[rack], level)} <small>{count} comics</small>
      </h2>
      <button type="button" className="close" aria-label="Close" onClick={onClose}>
        ✕
      </button>
      <div className="inside">
        {panel === 'notes' ? <Notes rack={rack} level={level} onSelect={onSelect} /> : <AddComic rack={rack} level={level} />}
      </div>
      <footer>
        {panel === 'notes' ? (
          <button type="button" className="main" onClick={() => onPanel('add')}>
            Add a comic
          </button>
        ) : (
          <button type="button" onClick={() => onPanel('notes')}>
            Back to the list
          </button>
        )}
      </footer>
    </aside>
  )
}
