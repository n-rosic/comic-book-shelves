import { useState, type ReactNode } from 'react'
import { findBook } from '../books'
import {
  CATEGORIES, NO_FILTERS, PAGES, TOTAL, isFiltering, isPageRange, optionsFor, searchKey,
  type Category, type Filters,
} from '../filters'
import type { Comic } from '../pick'
import { RACKS, levelLabel } from '../racks'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'

interface Props {
  filters: Filters
  /** The comics the filters leave. */
  found: Comic[]
  /** Start open; a zoomed-in shelf needs the space itself. */
  startOpen: boolean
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
      <ul>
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

/** The slider opens at the end of the menu, below the visible part on a low screen. */
const showWhole = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'nearest' })

/** One slider with two handles: the fewest and the most pages. */
function PageSlider({ filters, onChange }: Pick<Props, 'filters' | 'onChange'>) {
  const [from, to] = filters.pages
  const set = (pages: Filters['pages']) => onChange({ ...filters, pages })
  const share = (pages: number) => (pages - PAGES.min) / (PAGES.max - PAGES.min)
  return (
    <div ref={showWhole} className="pages" style={{ '--f': share(from), '--t': share(to) }}>
      <input
        type="range"
        aria-label="Fewest pages"
        {...PAGES}
        value={from}
        // when both handles are at the right end, only this one can still move
        style={{ zIndex: from > (PAGES.min + PAGES.max) / 2 ? 1 : 0 }}
        onChange={(e) => set([Math.min(+e.target.value, to), to])}
      />
      <input
        type="range"
        aria-label="Most pages"
        {...PAGES}
        value={to}
        onChange={(e) => set([from, Math.max(+e.target.value, from)])}
      />
    </div>
  )
}

function Results({ found, onOpen }: { found: Comic[]; onOpen: (comic: Comic) => void }) {
  return (
    <ul>
      {found.map((comic) => {
        const place = findBook(comic.id)
        return (
          <li key={comic.id}>
            <button type="button" onClick={() => onOpen(comic)}>
              {comic.title}
              <small>{place ? levelLabel(RACKS[place.view.rack], place.view.level) : 'Not on the shelves yet'}</small>
            </button>
          </li>
        )
      })}
      {!found.length && <li className="none">No comics match all of this</li>}
    </ul>
  )
}

/** The menu on the left: pick authors, illustrators, pages... and see which comics are left. */
export function FilterMenu({ filters, found, startOpen, onChange, onShow }: Props) {
  const [open, setOpen] = useState(startOpen)
  const [section, setSection] = useState<Category | 'pages' | 'found' | null>(null)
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

  return (
    <aside
      className="filters"
      aria-label="Filters"
      // keep the arrows from also moving the shelves
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      <button type="button" className="toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">☰</span> <span className="word">Filters</span>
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
          {/* always there: appearing with the first filter would push the page slider away under the mouse */}
          <Section name="Comics found" note={active && String(found.length)} {...sectionProps('found')}>
            <Results found={found} onOpen={openComic} />
          </Section>
          {CATEGORIES.map(({ id, name }) => (
            <Section key={id} name={name} note={filters.picked[id]?.length} {...sectionProps(id)}>
              <Options category={id} filters={filters} onChange={onChange} />
            </Section>
          ))}
          <Section name="Pages" note={(section === 'pages' || isPageRange(filters.pages)) && filters.pages.join(' to ')} {...sectionProps('pages')}>
            <PageSlider filters={filters} onChange={onChange} />
          </Section>
        </div>
      )}
      <ComicDialog comic={comic} label="Comic" onClose={() => setComic(null)} onShow={onShow} />
    </aside>
  )
}
