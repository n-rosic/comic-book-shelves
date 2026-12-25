import { useState, type ReactNode } from 'react'
import comics from '../../data/comics.json'
import { findBook, type Book } from '../books'
import {
  BEST, CATEGORIES, NO_FILTERS, PAGES, RATED, RATINGS, TOTAL, highestRated, isFiltering, isPageRange, isRatingRange,
  optionsFor, ratingOf, searchKey, type Category, type Filters, type Range,
} from '../filters'
import type { Comic } from '../pick'
import { RACKS, levelLabel } from '../racks'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'

interface Props {
  filters: Filters
  /** The comics the filters leave. */
  found: Comic[]
  /** The comics on the zoomed-in level. */
  books: Book[]
  open: boolean
  onToggle: (open: boolean) => void
  onChange: (filters: Filters) => void
  onShow: (view: View) => void
}

interface SectionProps {
  name: string
  note?: string | number | false
  open: boolean
  onToggle: () => void
  children: ReactNode
}

export function Section({ name, note, open, onToggle, children }: SectionProps) {
  return (
    <section>
      <button type="button" aria-expanded={open} onClick={onToggle}>
        <span>{name}</span>
        {note ? <b>{note}</b> : null}
      </button>
      {open && children}
    </section>
  )
}

/** Lists longer than this get a search box. */
const LONG = 12

function Options({ category, filters, onChange }: { category: Category } & Pick<Props, 'filters' | 'onChange'>) {
  const [search, setSearch] = useState('')
  const options = optionsFor(category, filters)
  const picked = filters.picked[category] ?? []
  const shown = options.filter(({ value }) => searchKey(value).includes(searchKey(search.trim())))
  const toggle = (value: string) => {
    const next = picked.includes(value) ? picked.filter((v) => v !== value) : [...picked, value]
    onChange({ ...filters, picked: { ...filters.picked, [category]: next } })
  }
  return (
    <>
      {(options.length > LONG || search) && (
        <input
          type="search"
          placeholder={`Search ${options.length} names`}
          aria-label="Search this list"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      <ul data-category={category}>
        {shown.map(({ value, count }) => (
          <li key={value}>
            <label>
              <input type="checkbox" checked={picked.includes(value)} onChange={() => toggle(value)} />
              <span>{value}</span>
              <small>{count}</small>
            </label>
          </li>
        ))}
        {!shown.length && <li className="none">Nothing found</li>}
      </ul>
    </>
  )
}

/** The sliders open at the end of the menu, below the visible part on a low screen. */
const showWhole = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'nearest' })

interface SliderProps {
  min: number
  max: number
  step?: number
  value: Range
  /** What the two handles set, for screen readers. */
  labels: [from: string, to: string]
  onChange: (value: Range) => void
}

/** One slider with two handles: the lowest and the highest value. */
function RangeSlider({ min, max, step = 1, value: [from, to], labels, onChange }: SliderProps) {
  const limits = { min, max, step }
  const share = (value: number) => (value - min) / (max - min)
  return (
    <div className="range" style={{ '--f': share(from), '--t': share(to) }}>
      <input
        type="range"
        aria-label={labels[0]}
        {...limits}
        value={from}
        // when both handles are at the right end, only this one can still move
        style={{ zIndex: from > (min + max) / 2 ? 1 : 0 }}
        onChange={(e) => onChange([Math.min(+e.target.value, to), to])}
      />
      <input
        type="range"
        aria-label={labels[1]}
        {...limits}
        value={to}
        onChange={(e) => onChange([from, Math.max(+e.target.value, from)])}
      />
    </div>
  )
}

const stars = (comic: { id: string }) => `★ ${ratingOf(comic)?.toFixed(2)}`

/** The highest rated comic of a shelf or of the whole collection. */
function Best({ name, comics, onOpen }: { name: string; comics: { id: string; title: string }[]; onOpen: (id: string) => void }) {
  return comics.map(({ id, title }) => (
    <li key={id}>
      <button type="button" onClick={() => onOpen(id)}>
        <small>
          {name}: {stars({ id })}
        </small>
        {title}
      </button>
    </li>
  ))
}

function Results({ found, rated, onOpen }: { found: Comic[]; rated: boolean; onOpen: (comic: Comic) => void }) {
  return (
    <ul>
      {found.map((comic) => {
        const place = findBook(comic.id)
        return (
          <li key={comic.id}>
            <button type="button" onClick={() => onOpen(comic)}>
              {comic.title}
              {rated && <small>{stars(comic)}</small>}
              <small>{place ? levelLabel(RACKS[place.view.rack], place.view.level) : 'Not on the shelves yet'}</small>
            </button>
          </li>
        )
      })}
      {!found.length && <li className="none">No match. Try fewer filters.</li>}
    </ul>
  )
}

/** The menu on the left: pick authors, illustrators, pages... and see which comics are left. */
export function FilterMenu({ filters, found, books, open, onToggle, onChange, onShow }: Props) {
  const [section, setSection] = useState<Category | 'pages' | 'rating' | 'found' | null>(null)
  const [comic, setComic] = useState<Comic | null>(null)
  const active = isFiltering(filters)

  const sectionProps = (id: NonNullable<typeof section>) => ({
    open: section === id,
    onToggle: () => setSection(section === id ? null : id),
  })
  const openComic = (next: Comic) => {
    const place = findBook(next.id)
    if (place) onShow(place.view)
    else setComic(next)
  }
  const openId = (id: string) => {
    const next = comics.find((c) => c.id === id)
    if (next) openComic(next)
  }

  const lists = (...ids: Category[]) =>
    ids.map((id) => (
      <Section key={id} name={CATEGORIES.find((c) => c.id === id)!.name} note={filters.picked[id]?.length} {...sectionProps(id)}>
        <Options category={id} filters={filters} onChange={onChange} />
      </Section>
    ))

  return (
    <aside
      className="filters"
      aria-label="Filters"
      // keep the arrows from also moving the shelves
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') onToggle(false)
      }}
    >
      <button type="button" className="toggle" aria-expanded={open} onClick={() => onToggle(!open)}>
        Filters
        {active && <b>{found.length}</b>}
      </button>
      {open && (
        <div className="menu">
          <header>
            <span aria-live="polite">{active ? `${found.length} of ${TOTAL} comics` : `${TOTAL} comics`}</span>
            {active && (
              <button type="button" onClick={() => onChange(NO_FILTERS)}>
                Clear
              </button>
            )}
          </header>
          <div className="group">
            {/* always there: appearing with the first filter would push the page slider away under the mouse */}
            <Section name="Show comics" note={active && String(found.length)} {...sectionProps('found')}>
              <Results found={found} rated={isRatingRange(filters.rating)} onOpen={openComic} />
            </Section>
          </div>
          <div className="group">
            {lists('authors', 'illustrators')}
            <Section
              name="Rating"
              note={(section === 'rating' || isRatingRange(filters.rating)) && filters.rating.map((r) => r.toFixed(1)).join(' to ')}
              {...sectionProps('rating')}
            >
              <div ref={showWhole}>
                <RangeSlider
                  {...RATINGS}
                  step={0.1}
                  value={filters.rating}
                  labels={['Lowest rating', 'Highest rating']}
                  onChange={(rating) => onChange({ ...filters, rating })}
                />
                <ul>
                  <Best name="Best on this shelf" comics={highestRated(books)} onOpen={openId} />
                  <Best name="Best of all" comics={BEST} onOpen={openId} />
                  <li className="none">
                    <small>
                      {RATED} of {TOTAL} ratings known
                    </small>
                  </li>
                </ul>
              </div>
            </Section>
            {lists('original', 'publisher', 'edition', 'language', 'year')}
            <Section name="Pages" note={(section === 'pages' || isPageRange(filters.pages)) && filters.pages.join(' to ')} {...sectionProps('pages')}>
              <div ref={showWhole}>
                <RangeSlider
                  {...PAGES}
                  value={filters.pages}
                  labels={['Fewest pages', 'Most pages']}
                  onChange={(pages) => onChange({ ...filters, pages })}
                />
              </div>
            </Section>
            {lists('cover')}
          </div>
        </div>
      )}
      <ComicDialog comic={comic} label="Comic" onClose={() => setComic(null)} onShow={onShow} />
    </aside>
  )
}
