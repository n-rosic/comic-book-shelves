import type { ReactNode } from 'react'
import { coverUrl, credits, longDate, spineUrl, type Book, type BookInfo } from '../books'
import { editionOf } from '../editions'
import { originalPublishers } from '../publishers'

interface Props {
  book: Book
  position: string
  /**
   * While the comic flies from the shelf, the card waits; as it lands, only the cover is still missing.
   * The first card also takes no room yet: the buttons move aside when it appears.
   */
  arrival?: 'waiting first' | 'waiting' | 'landing'
  onPrevious?: () => void
  onNext?: () => void
  onClose: () => void
}

type Fact = [name: string, value: ReactNode]

function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl>
      {facts.map(([name, value]) =>
        value ? (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ) : null,
      )}
    </dl>
  )
}

function Rating({ book }: { book: BookInfo }) {
  if (book.rating === null) return null
  const count = (n: number | null, word: string) =>
    n === null ? null : `${n.toLocaleString('en')} ${word}${n === 1 ? '' : 's'}`
  const counts = [count(book.ratings, 'rating'), count(book.reviews, 'review')].filter(Boolean)
  return (
    <p className="rating">
      <span className="stars" aria-hidden="true" style={{ '--part': `${book.rating * 20}%` }}>
        ★★★★★
      </span>{' '}
      <strong>{book.rating.toFixed(2)}</strong>{' '}
      <small>{counts.join(' · ')}</small>
    </p>
  )
}

/** Everything we know about one comic, laid out like its Goodreads page. */
export function BookDetails({ book, spine }: { book: BookInfo; spine: boolean }) {
  const numbered = book.allSeries.map(({ name, number }) => (number ? `${name} (#${number})` : name))
  const [main] = book.allSeries
  const edition = editionOf(book)
  // the key starts each comic at the top of its text
  return (
    <div className="text" key={book.id} tabIndex={0} role="region" aria-label="Details">
      <header>
        {/* the spine only stands in while there is no cover */}
        {(book.cover || spine) && (
          <img
            className="cover"
            src={book.cover ? coverUrl(book) : spineUrl(book)}
            alt={book.cover ? `Cover of ${book.title}` : `Spine of ${book.title}`}
          />
        )}
        <div>
          {main && (
            <p className="series">
              {main.name} {main.number && `#${main.number}`}
            </p>
          )}
          <h2>{book.title}</h2>
          {credits(book).map(({ role, names }, i, all) => (
            <p className="people" key={role}>
              {names}
              {role !== 'Author' && <span> ({role})</span>}
              {i < all.length - 1 && ','}
            </p>
          ))}
          <Rating book={book} />
          {book.status && <p className="status">{book.status}</p>}
        </div>
      </header>
      {book.description && <p className="story">{book.description}</p>}
      <Facts
        facts={[
          ['First published', longDate(book.firstPublished)],
          ['Original title', book.originalTitle],
          ['Original publisher', originalPublishers(book.id).join(', ')],
          ['Series', numbered.join(', ')],
        ]}
      />
      <h3>This edition</h3>
      <Facts
        facts={[
          ['Format', [book.pages && `${book.pages} pages`, book.binding?.toLowerCase()].filter(Boolean).join(', ')],
          ['Published', [longDate(book.published) ?? book.year, book.publisher && `by ${book.publisher}`].filter(Boolean).join(' ')],
          ['Edition', edition && [edition.name, edition.number].filter(Boolean).join(' ')],
          ['Size', book.size],
          ['ISBN', book.isbn && <>{book.isbn}{book.isbn10 && <span> (ISBN10: {book.isbn10})</span>}</>],
          ['ASIN', book.asin !== book.isbn10 && book.asin],
          ['Language', book.language],
        ]}
      />
    </div>
  )
}

/** The card of the comic selected on a shelf. */
export function BookCard({ book, position, arrival, onPrevious, onNext, onClose }: Props) {
  return (
    <section className={arrival ? `card ${arrival}` : 'card'} aria-label="Selected comic">
      <BookDetails book={book} spine={book.photo} />
      <footer>
        <button type="button" aria-label="Previous comic" disabled={!onPrevious} onClick={onPrevious}>
          ←
        </button>
        <span>{position}</span>
        <button type="button" aria-label="Next comic" disabled={!onNext} onClick={onNext}>
          →
        </button>
      </footer>
      <button type="button" className="close" aria-label="Close" onClick={onClose}>
        ✕
      </button>
    </section>
  )
}
