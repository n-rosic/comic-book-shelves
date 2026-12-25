import { useState } from 'react'
import { pickComic, type Comic } from '../pick'
import type { View } from '../useCamera'
import { BurstBack } from './Burst'
import { ComicDialog } from './ComicDialog'

const CAPTIONS = [
  'Meanwhile, in the unread pile…',
  'The dice have spoken!',
  'This one has been staring at you.',
  'Your unread pile sends its champion!',
  'No excuses, hero!',
  'Suddenly, a wild comic appears!',
]

/** The "What to read?" button and the random unread comic it opens in the middle of the screen. */
export function WhatToRead({ onShow }: { onShow: (view: View) => void }) {
  const [comic, setComic] = useState<Comic | null>(null)
  const [turn, setTurn] = useState(() => Math.floor(Math.random() * CAPTIONS.length))
  const pick = () => {
    setComic(pickComic(comic))
    setTurn(turn + 1)
  }
  return (
    <>
      <button type="button" className="pick" onClick={pick}>
        <BurstBack />
        What to read?
      </button>
      <ComicDialog comic={comic} label="What to read" caption={CAPTIONS[turn % CAPTIONS.length]} onClose={() => setComic(null)} onShow={onShow}>
        <button type="button" className="main" onClick={pick}>
          Another one
        </button>
      </ComicDialog>
    </>
  )
}
