import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAdded } from './added'
import { booksOn, findBook, shelvedIds, type Book } from './books'
import { AskAi } from './components/AskAi'
import { BookCard } from './components/BookCard'
import { Cost, LevelStepper, RackPicker } from './components/Controls'
import { Defs } from './components/Defs'
import { FilterMenu } from './components/FilterMenu'
import { ListMenu } from './components/ListMenu'
import { PriceTags } from './components/PriceTags'
import { RackBack, RackFront } from './components/Rack'
import { Room } from './components/Room'
import { Search } from './components/Search'
import { Toys } from './components/Toys'
import { TakeOut } from './components/TakeOut'
import { ShelfLabels } from './components/ShelfLabels'
import { ShelfPanel, type Panel } from './components/ShelfPanel'
import { NO_FILTERS, findComics, isFiltering } from './filters'
import { WhatToRead } from './components/WhatToRead'
import { useKept } from './kept'
import { LISTS } from './lists'
import { LAST_LEVEL, RACKS } from './racks'
import { useCamera, type View } from './useCamera'

const NO_BOOKS: Book[] = []

/** On a phone the two menus don't fit side by side, so opening one closes the other. */
const oneMenu = () => window.innerWidth <= 640

/** A comic on its way from the shelf to its card, and where its spine was on the screen. */
interface Taken {
  id: string
  from: DOMRect
  landing: boolean
}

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
  useKept()
  const [filters, setFilters] = useState(NO_FILTERS)
  // the shelves in the room keep showing every match, also those beside the zoomed-in one
  const matches = useMemo(
    () => (isFiltering(filters) ? new Set(findComics(filters).map(({ id }) => id)) : null),
    [filters],
  )
  const [listsOpen, setListsOpen] = useState(window.innerWidth > 1200)
  const [list, setList] = useState<string | null>(null)
  const [lit, setLit] = useState<string | null>(null)
  const [askOpen, setAskOpen] = useState(false)
  /** what Ask AI recommended; while there is something, it counts instead of the chosen list */
  const [advised, setAdvised] = useState<string[] | null>(null)
  const shown = useMemo(() => {
    if (advised) return new Set(advised)
    const chosen = list === 'All' ? null : LISTS.find(({ name }) => name === list)
    return chosen ? new Set(chosen.comics.map(({ id }) => id)) : null
  }, [list, advised])
  const { rack, level, book } = view
  const books = rack === null || level === null ? NO_BOOKS : booksOn(RACKS[rack], level)
  const [taken, setTaken] = useState<Taken | null>(null)
  // closing the card or going to another comic also ends the flight
  if (taken && (book === null || books[book]?.id !== taken.id)) setTaken(null)
  // the shelf stays where it is until the comic is out, and only then makes room for the card
  const [cardRoom, setCardRoom] = useState(false)
  const makeRoom = book !== null && (cardRoom || !taken || taken.landing)
  if (makeRoom !== cardRoom) setCardRoom(makeRoom)
  const shot = useMemo(() => (makeRoom ? view : { ...view, book: null }), [view, makeRoom])
  const near = level !== null
  // zoomed in on a shelf, the menus, "What to read?" and the cost are only about its comics
  const on = useMemo(() => (near ? new Set(books.map(({ id }) => id)) : null), [near, books])
  // the filters and My comics leave out comics without a place, as their information is not complete yet
  const filterable = on ?? shelvedIds()
  const found = useMemo(() => findComics(filters, filterable), [filters, filterable])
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
  const svg = useCamera(shot, panel || askOpen ? 'panel' : filtersOpen ? 'filters' : null, listsOpen)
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
    if (!advised?.includes(id)) setAdvised(null)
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
    setAskOpen(false)
    if (oneMenu()) setListsOpen(false)
    setWasNear(true)
    setView({ rack: toRack, level: toLevel, book: null })
  }

  // These two never change, so a rack is drawn again only when something on it does.
  const open = useCallback((toRack: number, toLevel: number) => {
    setView((now) => {
      if (now.rack !== toRack || now.level !== toLevel) return { rack: toRack, level: toLevel, book: null }
      return now.book !== null ? { ...now, book: null } : EVERYTHING
    })
  }, [])
  const pick = useCallback((toRack: number, toLevel: number, next: number, from: DOMRect) => {
    setLit(null)
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    setTaken(still ? null : { id: booksOn(RACKS[toRack], toLevel)[next].id, from, landing: false })
    setView((now) => ({ rack: toRack, level: toLevel, book: now.book === next ? null : next }))
  }, [])

  return (
    <>
      <svg
        ref={svg}
        role="group"
        aria-label="Three steel shelving racks"
        onClick={() => rack !== null && setView(EVERYTHING)}
      >
        <Defs />
        <Room />
        {/* every rack's back is painted before any rack's front */}
        {RACKS.map((r, i) => (
          <RackBack
            key={r.id}
            index={i}
            view={rack === i ? view : null}
            matches={matches}
            shown={shown}
            lit={lit}
            taken={taken?.id ?? null}
            onOpen={open}
            onSelect={pick}
          />
        ))}
        {RACKS.map((r) => (
          <RackFront key={r.id} rack={r} />
        ))}
        <Toys view={view} />
        {rack !== null && level !== null && <PriceTags rack={RACKS[rack]} level={level} matches={matches} shown={shown} />}
        <ShelfLabels view={view} panel={panel} onOpen={openPanel} />
      </svg>
      <FilterMenu
        // zooming in or out also closes its sections
        key={near ? 'near' : 'far'}
        filters={filters}
        found={found}
        on={filterable}
        near={near}
        open={filtersOpen}
        onToggle={(next) => {
          setFiltersOpen(next)
          if (next) {
            setPanel(null)
            setAskOpen(false)
          }
          if (next && oneMenu()) setListsOpen(false)
        }}
        onChange={setFilters}
        onShow={setView}
      />
      <ListMenu
        open={listsOpen}
        onToggle={(next) => {
          setListsOpen(next)
          if (next && oneMenu()) {
            setFiltersOpen(false)
            setAskOpen(false)
            setPanel(null)
          }
        }}
        on={filterable}
        list={list}
        onList={(next) => {
          setLit(null)
          setAdvised(null)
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
          arrival={taken ? (taken.landing ? 'landing' : makeRoom ? 'waiting' : 'waiting first') : undefined}
          position={`${step + 1} of ${steps.length}`}
          onPrevious={step > 0 ? () => select(steps[step - 1]) : undefined}
          onNext={step < steps.length - 1 ? () => select(steps[step + 1]) : undefined}
          onClose={() => select(null)}
        />
      )}
      {taken && book !== null && books[book] && (
        <TakeOut
          key={taken.id}
          book={books[book]}
          from={taken.from}
          onLanding={() => setTaken({ ...taken, landing: true })}
          onLanded={() => setTaken(null)}
        />
      )}
      <Search
        onShow={(next) => {
          setLit(null)
          setPanel(null)
          setView(next)
        }}
      />
      <div className="picks">
        <WhatToRead on={on} onShow={setView} />
        <AskAi
          on={on}
          open={askOpen}
          onToggle={(next) => {
            setAskOpen(next)
            if (!next) return
            setFiltersOpen(false)
            setPanel(null)
            if (oneMenu()) setListsOpen(false)
          }}
          only={advised !== null}
          onOnly={(ids, stay) => {
            setLit(null)
            setAdvised(ids)
            // from far away all of them are in sight; an answer about one shelf stays there
            if (ids && !stay) setView(EVERYTHING)
          }}
          onShow={(next) => {
            // there the comic's card takes the place of the chat
            if (window.innerWidth <= 1000) setAskOpen(false)
            setLit(null)
            setPanel(null)
            setView(next)
          }}
        />
      </div>
      <Cost shelf={near ? books : null} />
      <RackPicker view={view} onChange={setView} />
      <LevelStepper view={view} onChange={setView} />
    </>
  )
}
