import { useState } from 'react'
import { pickComic, type Comic } from '../pick'
import type { View } from '../useCamera'
import { ComicDialog } from './ComicDialog'

/** The "What to read?" button and the random unread comic it opens in the middle of the screen. */
export function WhatToRead({ onShow }: { onShow: (view: View) => void }) {
  const [comic, setComic] = useState<Comic | null>(null)
  const pick = () => setComic(pickComic(comic))
  return (
    <>
      <button type="button" className="pick" onClick={pick}>
        <img src={`${import.meta.env.BASE_URL}what-to-read.webp`} alt="" />
        what to read?
      </button>
      <ComicDialog comic={comic} label="What to read" caption="Random unread comic" onClose={() => setComic(null)} onShow={onShow}>
        <button type="button" className="main" onClick={pick}>
          Another one
        </button>
      </ComicDialog>
    </>
  )
}
