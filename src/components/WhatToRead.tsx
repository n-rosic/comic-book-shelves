import { useState } from 'react'
import type { OnShelf } from '../filters'
import { pickComic, readyOn, type Comic } from '../pick'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'

interface Props {
  /** The comics on the zoomed-in shelf, to choose only from them. */
  on: OnShelf
  onShow: (view: View) => void
}

/** The "What to read?" button and the random unread comic it opens in the middle of the screen. */
export function WhatToRead({ on, onShow }: Props) {
  const [comic, setComic] = useState<Comic | null>(null)
  const ready = readyOn(on)
  const pick = () => setComic(pickComic(ready, comic))
  return (
    <>
      <button type="button" className="pick" title="What to read?" disabled={!ready.length} onClick={pick}>
        <img src={`${import.meta.env.BASE_URL}what-to-read.webp`} alt="" />
        <span>{ready.length ? 'what to read?' : 'nothing to read here'}</span>
      </button>
      <ComicDialog
        comic={comic}
        label="What to read"
        caption={on ? 'Random unread comic from this shelf' : 'Random unread comic'}
        onClose={() => setComic(null)}
        onShow={onShow}
      >
        <button type="button" className="main" disabled={ready.length < 2} onClick={pick}>
          Another one
        </button>
      </ComicDialog>
    </>
  )
}
