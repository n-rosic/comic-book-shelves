import { useState } from 'react'
import { findBook } from '../books'
import type { OnShelf } from '../filters'
import { LISTS } from '../lists'
import type { Comic } from '../pick'
import { RACKS, levelLabel } from '../racks'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'
import { Section } from './FilterMenu'

interface Props {
  open: boolean
  onToggle: (open: boolean) => void
  /** The comics the lists are about: those on the zoomed-in shelf, or on all shelves. */
  on: OnShelf
  /** Name of the chosen list; only its comics stay on the shelves. */
  list: string | null
  onList: (list: string | null) => void
  /** id of the comic lit up on the shelf */
  lit: string | null
  onLight: (id: string) => void
  onShow: (view: View) => void
}

/** The menu on the right: read and unread comics by name. */
export function ListMenu({ open, onToggle, on, list, onList, lit, onLight, onShow }: Props) {
  const [comic, setComic] = useState<Comic | null>(null)
  const lists = on ? LISTS.map((l) => ({ ...l, comics: l.comics.filter(({ id }) => on.has(id)) })) : LISTS
  return (
    <aside
      className="lists"
      aria-label="My comics"
      // keep the arrows from also moving the shelves
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape') onToggle(false)
      }}
    >
      <button type="button" className="toggle" aria-expanded={open} onClick={() => onToggle(!open)}>
        My comics
      </button>
      {open && (
        <div className="menu">
          {lists.map((l) => (
            <Section
              key={l.name}
              name={`${l.name} (${l.comics.length})`}
              open={list === l.name}
              onToggle={() => onList(list === l.name ? null : l.name)}
            >
              <ul>
                {l.comics.map((c) => {
                  const place = findBook(c.id)
                  return (
                    // every row keeps its height when chosen, so a double click can't land on another comic
                    <li key={c.id} className={lit === c.id ? 'lit' : undefined}>
                      <button
                        type="button"
                        aria-pressed={lit === c.id}
                        onClick={() => onLight(c.id)}
                        onDoubleClick={() => setComic(c)}
                      >
                        {c.title}
                        <small>
                          {place ? levelLabel(RACKS[place.view.rack], place.view.level) : 'Not on the shelves yet'}
                        </small>
                      </button>
                      {/* the same as a double click, for touch and keyboard */}
                      {lit === c.id && (
                        <button type="button" className="info" aria-label={`About ${c.title}`} onClick={() => setComic(c)}>
                          i
                        </button>
                      )}
                    </li>
                  )
                })}
                {!l.comics.length && <li className="none">No comics here</li>}
              </ul>
            </Section>
          ))}
        </div>
      )}
      <ComicDialog comic={comic} label="Comic" onClose={() => setComic(null)} onShow={onShow} />
    </aside>
  )
}
