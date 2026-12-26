import { memo, useEffect, useState } from 'react'
import { imageUrl } from '../images'
import { TOYS } from '../toys'
import type { View } from '../useCamera'

type Toy = (typeof TOYS)[number]

/** The letters of a name on the screen, in pixels; a typewriter letter is 0.6 as wide as it is high. */
const LETTERS = 11
const LETTER_WIDTH = 0.6
/** Between the name and the toy. */
const GAP = 6

/** A name that is shown: how large a pixel is in the drawing now, and the middle of the name. */
interface Shown {
  toy: Toy
  view: View
  pixel: number
  x: number
}


/** Finds the place for the name over the toy, as large on the screen from far away as from near, and never past its sides. */
function measure(toy: Toy, view: View, element: SVGGraphicsElement): Shown {
  const { a = 1, e = 0 } = element.getScreenCTM() ?? {}
  const half = (toy.name.length * LETTERS * LETTER_WIDTH) / 2 + 8
  const middle = (toy.place.x + toy.place.width / 2) * a + e
  const x = Math.max(half, Math.min(window.innerWidth - half, middle))
  return { toy, view, pixel: 1 / a, x: (x - e) / a }
}

function Name({ toy, pixel, x }: Shown) {
  return (
    <text
      className="toy-name"
      transform={`translate(${x} ${toy.place.y}) scale(${pixel})`}
      y={-GAP}
      fontSize={LETTERS}
      aria-hidden="true"
    >
      {toy.name}
    </text>
  )
}

/** The toys; a click on one shows its name. One may stand across two racks, so they are painted after all racks. */
export const Toys = memo(function Toys({ view }: { view: View }) {
  const [shown, setShown] = useState<Shown | null>(null)
  // the name belongs to the view it was opened in
  const open = shown?.view === view ? shown : null

  // a press anywhere else closes it
  useEffect(() => {
    if (!open) return
    const close = () => setShown(null)
    const onPress = (e: PointerEvent) => {
      if (!(e.target instanceof Element && e.target.closest('.toy'))) close()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('pointerdown', onPress)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('pointerdown', onPress)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const toggle = (toy: Toy, element: SVGGraphicsElement) =>
    setShown(open?.toy === toy ? null : measure(toy, view, element))

  return (
    <g>
      {/* their shadows on the metal edge */}
      {TOYS.map(({ id, place }) => (
        <rect key={id} x={place.x + place.width * 0.03} y={place.y + place.height - 0.5} width={place.width * 0.94} height={5} fill="url(#drop)" pointerEvents="none" />
      ))}
      {TOYS.map((toy) => (
        <image
          key={toy.id}
          className="toy"
          {...toy.place}
          href={imageUrl(`toys/${toy.id}.webp`)}
          role="button"
          tabIndex={0}
          aria-label={toy.name}
          aria-expanded={open?.toy === toy}
          onClick={(e) => {
            e.stopPropagation()
            toggle(toy, e.currentTarget)
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return
            e.preventDefault()
            toggle(toy, e.currentTarget)
          }}
        />
      ))}
      {open && <Name {...open} />}
    </g>
  )
})
