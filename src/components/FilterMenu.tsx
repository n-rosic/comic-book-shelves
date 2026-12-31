import { useMemo, useState, type ReactNode } from 'react'
import comics from '../../data/comics.json'
import { findBook } from '../books'
import {
  CATEGORIES, NO_FILTERS, PAGES, RATINGS, UNKNOWN, isFiltering, isPageRange, isRatingRange, optionsFor, ratingOf, searchKey,
  summaryOf, type Category, type Filters, type OnShelf, type Range,
} from '../filters'
import type { Comic } from '../pick'
import { RACKS, levelLabel } from '../racks'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'

interface Props {
  filters: Filters
  /** The comics the filters leave. */
  found: Comic[]
  /** The comics on the zoomed-in shelf: the menu is then only about them. */
  on: OnShelf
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

function Options({ category, filters, on, onChange }: { category: Category } & Pick<Props, 'filters' | 'on' | 'onChange'>) {
  const [search, setSearch] = useState('')
  const options = optionsFor(category, filters, on)
  // "Not known yet" is in the list, but it is not a publisher
  const names = options.filter(({ value }) => value !== UNKNOWN).length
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
          placeholder={`Search ${names} ${category === 'original' ? 'publishers' : 'names'}`}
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
  const share = (value: number) => (max > min ? (value - min) / (max - min) : 0)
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

interface Limits {
  min: number
  max: number
}

/** The ends of a slider that were not moved, shown as the shortest and longest (or lowest and highest) on this shelf. */
const within = ([from, to]: Range, all: Limits, here: Limits): Range => [
  from === all.min ? here.min : from,
  to === all.max ? here.max : to,
]

interface ShelfSliderProps extends Omit<SliderProps, 'min' | 'max'> {
  /** The ends for the whole collection, which mean "no filter", and for the comics the menu is about. */
  all: Limits
  here: Limits
}

/** A slider from the lowest to the highest value on the shelf. A handle at its end filters nothing on other shelves either. */
function ShelfSlider({ all, here, value, onChange, ...rest }: ShelfSliderProps) {
  const clamp = (v: number) => Math.min(here.max, Math.max(here.min, v))
  const [from, to] = within(value, all, here).map(clamp)
  return (
    <RangeSlider
      {...here}
      {...rest}
      value={[from, to]}
      onChange={([nextFrom, nextTo]) =>
        onChange([
          nextFrom === from ? value[0] : nextFrom === here.min ? all.min : nextFrom,
          nextTo === to ? value[1] : nextTo === here.max ? all.max : nextTo,
        ])
      }
    />
  )
}

const stars = (comic: { id: string }) => `★ ${ratingOf(comic)?.toFixed(2)}`

/** The highest rated comic of a shelf. */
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
export function FilterMenu({ filters, found, on, open, onToggle, onChange, onShow }: Props) {
  const [section, setSection] = useState<Category | 'pages' | 'rating' | 'found' | null>(null)
  const [comic, setComic] = useState<Comic | null>(null)
  const active = isFiltering(filters)
  const { total, rated, originals, best, pages, ratings } = useMemo(() => summaryOf(on), [on])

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
        {id === 'original' && (
          <ul>
            <li className="none">
              <small>
                {originals} of {total} comics known
              </small>
            </li>
          </ul>
        )}
        <Options category={id} filters={filters} on={on} onChange={onChange} />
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
            <span aria-live="polite">{active ? `${found.length} of ${total} comics` : `${total} comics`}</span>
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
          {/* the comic as it was first made */}
          <div className="group">
            {lists('authors', 'illustrators', 'original')}
          </div>
          {/* the edition on the shelf */}
          <div className="group">
            {lists('publisher', 'edition', 'year', 'language', 'cover')}
            <Section name="Pages" note={(section === 'pages' || isPageRange(filters.pages)) && within(filters.pages, PAGES, pages).join(' to ')} {...sectionProps('pages')}>
              <div ref={showWhole}>
                <ShelfSlider
                  all={PAGES}
                  here={pages}
                  value={filters.pages}
                  labels={['Fewest pages', 'Most pages']}
                  onChange={(pages) => onChange({ ...filters, pages })}
                />
              </div>
            </Section>
          </div>
          <div className="group">
            <Section
              name="Rating"
              note={(section === 'rating' || isRatingRange(filters.rating)) && within(filters.rating, RATINGS, ratings).map((r) => r.toFixed(1)).join(' to ')}
              {...sectionProps('rating')}
            >
              <div ref={showWhole}>
                <ShelfSlider
                  all={RATINGS}
                  here={ratings}
                  step={0.1}
                  value={filters.rating}
                  labels={['Lowest rating', 'Highest rating']}
                  onChange={(rating) => onChange({ ...filters, rating })}
                />
                <ul>
                  {on && <Best name="Best on this shelf" comics={best} onOpen={openId} />}
                  <li className="none">
                    <small>
                      {rated} of {total} ratings known
                    </small>
                  </li>
                </ul>
              </div>
            </Section>
          </div>
        </div>
      )}
      <ComicDialog comic={comic} label="Comic" onClose={() => setComic(null)} onShow={onShow} />
    </aside>
  )
}
