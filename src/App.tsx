import { useEffect, useMemo, useState } from 'react'
import { useAdded } from './added'
import { booksOn, findBook, placeBooks, type Book } from './books'
import { BookCard } from './components/BookCard'
import { SoundEffect } from './components/Burst'
import { Cost, LevelStepper, RackPicker } from './components/Controls'
import { Defs } from './components/Defs'
import { EmptyShelf } from './components/EmptyShelf'
import { FilterMenu } from './components/FilterMenu'
import { ListMenu } from './components/ListMenu'
import { PriceTags } from './components/PriceTags'
import { RackBack, RackFront } from './components/Rack'
import { Room } from './components/Room'
import { Toys } from './components/Toys'
import { ShelfLabels } from './components/ShelfLabels'
import { ShelfPanel, type Panel } from './components/ShelfPanel'
import { NO_FILTERS, findComics, isFiltering } from './filters'
import { WhatToRead } from './components/WhatToRead'
import type { List } from './lists'
import { LAST_LEVEL, RACKS } from './racks'
import { toysOn } from './toys'
import { useCamera, type View } from './useCamera'

const NO_BOOKS: Book[] = []

const EVERYTHING: View = { rack: null, level: null, book: null }

const STEPS: Record<string, [rack: number, level: number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

export default function App() {
  const [view, setView] = useState(EVERYTHING)
  useAdded()
  const [filters, setFilters] = useState(NO_FILTERS)
  const found = useMemo(() => findComics(filters), [filters])
  const matches = useMemo(() => (isFiltering(filters) ? new Set(found.map(({ id }) => id)) : null), [filters, found])
  const [listsOpen, setListsOpen] = useState(window.innerWidth > 1200)
  const [list, setList] = useState<List | null>(null)
  const [lit, setLit] = useState<string | null>(null)
  const shown = useMemo(() => (list && list.name !== 'All' ? new Set(list.comics.map(({ id }) => id)) : null), [list])
  const { rack, level, book } = view
  const books = rack === null || level === null ? NO_BOOKS : booksOn(RACKS[rack], level)
  const pulled = rack === null || level === null || book === null ? undefined : placeBooks(RACKS[rack], level)[book]
  const near = level !== null
  const [panel, setPanel] = useState<Panel | null>(null)
  // the panel belongs to one level, so it closes when the view moves to another
  const place = `${rack}-${level}`
  const [panelPlace, setPanelPlace] = useState(place)
  if (place !== panelPlace) {
    setPanelPlace(place)
    setPanel(null)
  }
  const [wasNear, setWasNear] = useState(near)
  const [filtersOpen, setFiltersOpen] = useState(window.innerWidth > 1200)
  // zooming in or out puts the left menu back to how it starts
  if (near !== wasNear) {
    setWasNear(near)
    setFiltersOpen(!near && window.innerWidth > 1200)
  }
  const svg = useCamera(view, panel ? 'panel' : filtersOpen ? 'filters' : null, listsOpen)
  // The card steps through the comics the chosen list leaves on the shelf.
  const steps = useMemo(() => {
    if (view.rack === null || view.level === null) return []
    return books.flatMap(({ id }, i) => (!shown || shown.has(id) || i === view.book ? [i] : []))
  }, [view, shown, books])
  const step = book === null ? -1 : steps.indexOf(book)
  const select = (next: number | null) => setView({ rack, level, book: next })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLit(null)
        if (panel) return setPanel(null)
        return setView(view.book === null ? EVERYTHING : { ...view, book: null })
      }
      const move = STEPS[e.key]
      if (!move || view.rack === null || view.level === null) return
      e.preventDefault()
      // With a book selected, left and right go to the next book.
      if (view.book !== null && move[0]) {
        const next = steps[steps.indexOf(view.book) + move[0]]
        if (next !== undefined) setView({ ...view, book: next })
        return
      }
      const rack = view.rack + move[0]
      const level = view.level + move[1]
      if (rack in RACKS && level >= 0 && level <= LAST_LEVEL) setView({ rack, level, book: null })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [view, steps, panel])

  const light = (id: string) => {
    setLit(id)
    const place = findBook(id)?.view
    if (!place) return
    // From far away the whole room stays in sight; a zoomed-in view moves to the comic's own level.
    if (level !== null) setView({ ...place, book: null })
    else if (rack !== null && rack !== place.rack) setView(EVERYTHING)
  }

  const openPanel = (toRack: number, toLevel: number) => {
    const same = rack === toRack && level === toLevel
    setPanelPlace(`${toRack}-${toLevel}`)
    setPanel(same && panel ? null : 'notes')
    setFiltersOpen(false)
    setWasNear(true)
    setView({ rack: toRack, level: toLevel, book: null })
  }

  const open = (toRack: number, toLevel: number) => {
    if (rack !== toRack || level !== toLevel) setView({ rack: toRack, level: toLevel, book: null })
    else if (book !== null) select(null)
    else setView(EVERYTHING)
  }

  return (
    <>
      <svg
        ref={svg}
        preserveAspectRatio={level === null ? 'xMidYMax meet' : 'xMidYMid meet'}
        role="group"
        aria-label="Three steel shelving racks"
        onClick={() => rack !== null && setView(EVERYTHING)}
      >
        <Defs />
        <Room masthead={rack === null} />
        {/* every rack's back is painted before any rack's front */}
        {RACKS.map((r, i) => (
          <RackBack
            key={r.id}
            rack={r}
            view={rack === i ? view : null}
            matches={matches}
            shown={shown}
            lit={lit}
            onOpen={(toLevel) => open(i, toLevel)}
            onSelect={(toLevel, next) => {
              setLit(null)
              setView({ rack: i, level: toLevel, book: view.book === next ? null : next })
            }}
          />
        ))}
        {RACKS.map((r) => (
          <RackFront key={r.id} rack={r} />
        ))}
        <Toys />
        {rack !== null && level !== null && <PriceTags rack={RACKS[rack]} level={level} matches={matches} shown={shown} />}
        <ShelfLabels view={view} panel={panel} onOpen={openPanel} />
        {rack !== null && level !== null && !books.length && !toysOn(RACKS[rack], level).length && <EmptyShelf rack={RACKS[rack]} level={level} line={rack * 3 + level} />}
        {pulled && book !== null && <SoundEffect key={pulled.book.id} n={book} x={pulled.place.x + pulled.place.width / 2} y={pulled.place.y + 26} />}
      </svg>
      <FilterMenu
        // zooming in or out also closes its sections
        key={near ? 'near' : 'far'}
        filters={filters}
        found={found}
        books={books}
        open={filtersOpen}
        onToggle={(next) => {
          setFiltersOpen(next)
          if (next) setPanel(null)
        }}
        onChange={setFilters}
        onShow={setView}
      />
      <ListMenu
        open={listsOpen}
        onToggle={setListsOpen}
        list={list}
        onList={(next) => {
          setLit(null)
          setList(next)
        }}
        lit={lit}
        onLight={light}
        onShow={setView}
      />
      {panel && rack !== null && level !== null && (
        <ShelfPanel
          key={`${place}-${panel}`}
          panel={panel}
          rack={rack}
          level={level}
          onSelect={(next) => {
            setPanel(null)
            select(next)
          }}
          onPanel={setPanel}
          onClose={() => setPanel(null)}
        />
      )}
      {book !== null && books[book] && (
        <BookCard
          book={books[book]}
          position={`${step + 1} of ${steps.length}`}
          onPrevious={step > 0 ? () => select(steps[step - 1]) : undefined}
          onNext={step < steps.length - 1 ? () => select(steps[step + 1]) : undefined}
          onClose={() => select(null)}
        />
      )}
      <WhatToRead onShow={setView} />
      <Cost />
      <RackPicker view={view} onChange={setView} />
      <LevelStepper view={view} onChange={setView} />
    </>
  )
}
