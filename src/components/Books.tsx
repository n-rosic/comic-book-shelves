import { placeBooks, spineUrl } from '../books'
import { CM, type Rack } from '../racks'
import { DrawnSpine } from './DrawnSpine'

interface Props {
  rack: Rack
  level: number
  /** Single books can only be picked once their level is zoomed in. */
  active: boolean
  /** ids of the comics the filters leave, or null without filters */
  matches: ReadonlySet<string> | null
  /** ids of the comics in the chosen list; the others are taken off the shelf. Null shows all. */
  shown: ReadonlySet<string> | null
  /** id of the comic to light up */
  lit: string | null
  selected: number | null
  onSelect: (book: number) => void
}

export function Books({ rack, level, active, matches, shown, lit, selected, onSelect }: Props) {
  const books = placeBooks(rack, level)
  if (!books.length) return null
  const first = books[0].place
  const last = books[books.length - 1].place
  const right = last.x + last.width
  const lowest = Math.max(...books.map(({ place }) => place.y))
  return (
    <>
      {/* the dark gaps between the books */}
      {!shown && <rect
        x={first.x}
        y={lowest + 4}
        width={right - first.x}
        height={first.y + first.height - lowest - 4}
        fill="#0d0a08"
      />}
      {books.map(({ book, place }, i) => shown && !shown.has(book.id) && selected !== i ? null : (
        <g
          key={book.id}
          className={`book${selected === i ? ' selected' : selected === null && lit === book.id ? ' lit' : ''}${(selected !== null ? selected !== i : lit !== null && lit !== book.id) ? ' dimmed' : ''}${matches && !matches.has(book.id) && selected !== i ? ' out' : ''}`}
          {...(active && {
            role: 'button',
            tabIndex: 0,
            'aria-label': book.title,
            onClick: (e) => {
              e.stopPropagation()
              onSelect(i)
            },
            onKeyDown: (e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              e.stopPropagation()
              onSelect(i)
            },
          })}
        >
          {active && <title>{book.title}</title>}
          <rect {...place} fill="#0d0a08" />
          {/* dimming fades only this, so the dark behind it shows and not the pale wall */}
          <g className="spine">
            {book.photo ? <image {...place} href={spineUrl(book)} preserveAspectRatio="none" /> : <DrawnSpine book={book} place={place} />}
            <rect {...place} fill="url(#round)" />
          </g>
          {/* from further away the lift is too small to find the comic */}
          {!active && lit === book.id && <rect {...place} className="outline" />}
        </g>
      ))}
      {!shown && <rect x={first.x} y={first.y + first.height - 0.5 * CM} width={right - first.x} height={0.5 * CM} fill="url(#contact)" pointerEvents="none" />}
    </>
  )
}
