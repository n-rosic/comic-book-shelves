import { useState } from 'react'
import type { Book } from '../books'

/** The small "n" in the corner: every comic on this level, first to last. */
export function ShelfNotes({ books, onSelect }: { books: Book[]; onSelect: (book: number) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <aside className="notes">
      <button type="button" aria-expanded={open} aria-label="Notes: comics on this level" onClick={() => setOpen(!open)}>
        n
      </button>
      {open && (
        <ol>
          {books.map((book, i) => (
            <li key={book.id}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onSelect(i)
                }}
              >
                {book.title}
              </button>
            </li>
          ))}
        </ol>
      )}
    </aside>
  )
}
