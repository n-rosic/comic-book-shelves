import { useMemo, useRef, useState } from 'react'
import { findBook } from '../books'
import type { Comic } from '../pick'
import { RACKS, levelLabel } from '../racks'
import { searchComics } from '../search'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'

const optionId = (comic: Comic) => `search-${comic.id}`

/** The search bar at the top: finds one comic in the whole collection and opens it on its shelf. */
export function Search({ onShow }: { onShow: (view: View) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  /** position in the list of the comic that Enter opens */
  const [active, setActive] = useState(0)
  const [comic, setComic] = useState<Comic | null>(null)
  const found = useMemo(() => searchComics(text), [text])
  const listed = open && text.trim() !== ''

  const choose = (next: Comic) => {
    input.current?.blur()
    const place = findBook(next.id)
    if (place) onShow(place.view)
    else setComic(next)
  }
  const moveTo = (next: number) => {
    if (!found[next]) return
    setActive(next)
    document.getElementById(optionId(found[next]))?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <search className="search">
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Search comics"
        aria-expanded={listed}
        aria-controls="search-results"
        aria-autocomplete="list"
        aria-activedescendant={listed && found[active] ? optionId(found[active]) : undefined}
        placeholder="Search"
        autoComplete="off"
        spellCheck={false}
        value={text}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setText(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          // keep the arrows from also moving the shelves
          e.stopPropagation()
          // Enter and the arrows may belong to a word still being typed, e.g. with an accent
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape') {
            e.preventDefault()
            if (text) setText('')
            else e.currentTarget.blur()
          } else if (e.key === 'Enter') {
            if (listed && found[active]) choose(found[active])
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            moveTo(active + (e.key === 'ArrowDown' ? 1 : -1))
          }
        }}
      />
      {listed && (
        // pressing the list must not take the focus from the field, as that closes the list before the click
        <div className="results" onMouseDown={(e) => e.preventDefault()}>
          {found.length > 0 && (
            <ul key={text} id="search-results" role="listbox" aria-label="Found comics">
              {found.map((c, i) => {
                const place = findBook(c.id)
                return (
                  <li key={c.id} id={optionId(c)} role="option" aria-selected={i === active} onClick={() => choose(c)}>
                    {c.title}
                    <small>{place ? levelLabel(RACKS[place.view.rack], place.view.level) : 'Not on the shelves yet'}</small>
                  </li>
                )
              })}
            </ul>
          )}
          <p role="status">{found.length ? `${found.length} found` : 'No comics found'}</p>
        </div>
      )}
      <ComicDialog comic={comic} label="Comic" onClose={() => setComic(null)} onShow={onShow} />
    </search>
  )
}
