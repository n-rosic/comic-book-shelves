import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { coverUrl, loadCover, spineUrl, type Book } from '../books'
import { colorsOf } from '../drawn'
import { CM } from '../racks'
import { DrawnSpine } from './DrawnSpine'

interface Props {
  book: Book
  /** where its spine stands on the screen */
  from: DOMRect
  /** The comic starts to fly to its card, so the card can appear. */
  onLanding: () => void
  onLanded: () => void
}

/** Times in ms: how long to wait for the cover, taking the comic out and turning it, putting it on the card. */
const WAIT = 600
const TAKE = 1250
const LAND = 420
/** Width of a cover for its height, for a comic without one. */
const SHAPE = 0.68

/** A comic taken off the shelf by its spine, turned to show its cover, and laid on its card. */
export function TakeOut({ book, from, onLanding, onLanded }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const landing = useEffectEvent(onLanding)
  const landed = useEffectEvent(onLanded)

  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    const { innerWidth, innerHeight } = window
    // the card is already in its place, only not visible yet
    const card = document.querySelector('.card')?.getBoundingClientRect()
    const room = card && card.left > innerWidth / 3 ? card.left : innerWidth
    const height = Math.min(innerHeight * 0.66, 620, (room * 0.8) / SHAPE)
    const depth = (from.width * height) / from.height
    let width = height * SHAPE
    const measure = () => {
      element.style.setProperty('--width', `${width}px`)
      element.style.setProperty('--height', `${height}px`)
      element.style.setProperty('--depth', `${depth}px`)
    }
    /** At 90 degrees the comic shows its spine, at 0 its cover. The side that is seen has its true size. */
    const pose = (x: number, y: number, scale: number, turn: number) => {
      const angle = (turn * Math.PI) / 180
      const near = ((width * Math.sin(angle) + depth * Math.cos(angle)) / 2) * scale
      return `translate(${x}px, ${y}px) perspective(1600px) translateZ(${-near}px) rotateY(${turn}deg) scale3d(${scale}, ${scale}, ${scale})`
    }
    const small = from.height / height
    const [x, y] = [from.x + from.width / 2, from.y + from.height / 2]
    const [middleX, middleY] = [room / 2, innerHeight * 0.47]
    measure()
    element.style.transform = pose(x, y, small, 90)

    let stopped = false
    const fly = async () => {
      if (book.cover) {
        const late = new Promise<null>((done) => setTimeout(done, WAIT, null))
        const cover = await Promise.race([loadCover(book).catch(() => null), late])
        if (stopped) return
        if (cover) width = (height * cover.naturalWidth) / cover.naturalHeight
        measure()
      }
      await element.animate(
        [
          { transform: pose(x, y, small, 90), easing: 'ease-out' },
          { transform: pose(x, y - from.height * 0.06, small * 1.18, 90), offset: 0.24, easing: 'cubic-bezier(.5, 0, .2, 1)' },
          { transform: pose(middleX, middleY, 1, 14), offset: 0.8, easing: 'ease-out' },
          { transform: pose(middleX, middleY, 1, 8) },
        ],
        { duration: TAKE, fill: 'forwards' },
      ).finished
      if (stopped) return
      landing()
      const place = document.querySelector('.card .cover')?.getBoundingClientRect()
      const timing: KeyframeAnimationOptions = { duration: LAND, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' }
      if (book.cover && place?.height) {
        const end = pose(place.x + place.width / 2, place.y + place.height / 2, place.height / height, 0)
        await element.animate([{ transform: pose(middleX, middleY, 1, 8) }, { transform: end }], timing).finished
      } else {
        // The card has no cover to land on. The sides fade, as a see-through box would lose its depth.
        await Promise.all([...element.children].map((side) => side.animate([{ opacity: 1 }, { opacity: 0 }], timing).finished))
      }
      if (!stopped) landed()
    }
    // a cancelled animation rejects; that only means the comic went back
    fly().catch(() => {})
    return () => {
      stopped = true
      for (const animation of element.getAnimations({ subtree: true })) animation.cancel()
    }
  }, [book, from])

  // in the units of the room, as a drawn spine sizes its title by them
  const place = { x: 0, y: 0, width: book.width * CM, height: book.height * CM }
  const [color, ink] = colorsOf(book)
  return (
    <div className="flight" ref={box} aria-hidden="true">
      <div className="side">
        <svg viewBox={`0 0 ${place.width} ${place.height}`} preserveAspectRatio="none">
          {book.photo ? <image {...place} href={spineUrl(book)} preserveAspectRatio="none" /> : <DrawnSpine book={book} place={place} />}
          <rect {...place} fill="url(#round)" />
        </svg>
      </div>
      <div className="front" style={{ background: color, color: ink }}>
        {book.cover ? <img src={coverUrl(book)} alt="" /> : <p>{book.title}</p>}
      </div>
    </div>
  )
}
