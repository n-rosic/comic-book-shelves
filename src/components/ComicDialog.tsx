import { useEffect, useRef, type ReactNode } from 'react'
import { findBook } from '../books'
import { infoOf, type Comic } from '../pick'
import type { View } from '../useCamera'
import { BookDetails } from './BookCard'

interface Props {
  /** The comic to show; null keeps the dialog closed. */
  comic: Comic | null
  label: string
  /** A line in the yellow box above the details. */
  caption?: string
  onClose: () => void
  onShow: (view: View) => void
  /** Extra buttons under the details. */
  children?: ReactNode
}

/** A comic in the middle of the screen, whether or not it is on a shelf yet. */
export function ComicDialog({ comic, label, caption, onClose, onShow, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const place = comic && findBook(comic.id)

  useEffect(() => {
    if (comic && !dialog.current?.open) dialog.current?.showModal()
  }, [comic])

  const close = () => dialog.current?.close()

  return (
    <dialog
      ref={dialog}
      className="suggestion"
      aria-label={label}
      onClose={onClose}
      // a click on the backdrop lands on the dialog itself
      onClick={(e) => e.target === e.currentTarget && close()}
      // keep Escape and the arrows from also moving the shelves
      onKeyDown={(e) => e.stopPropagation()}
    >
      {comic && (
        <div>
          {caption && <p className="caption">{caption}</p>}
          <BookDetails book={infoOf(comic)} spine={Boolean(place?.book.photo)} />
          {(children || place) && (
            <footer>
              {children}
              {place && (
                <button
                  type="button"
                  onClick={() => {
                    close()
                    onShow(place.view)
                  }}
                >
                  Show on shelf
                </button>
              )}
            </footer>
          )}
          <button type="button" className="close" aria-label="Close" onClick={close}>
            ✕
          </button>
        </div>
      )}
    </dialog>
  )
}
