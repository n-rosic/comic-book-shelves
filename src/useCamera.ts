import { useEffect, useRef } from 'react'
import { FOOT, RACKS, levelBox } from './racks'

/** What the viewer is looking at: everything, one rack, one level of a rack, or one book on it. */
export interface View {
  rack: number | null
  level: number | null
  /** position on the level, 0 is the leftmost */
  book: number | null
}

type Box = [x: number, y: number, width: number, height: number]

/** Space the comic card takes from the shelf. Matches the .card sizes in index.css. */
function cardSpace() {
  const { innerWidth, innerHeight } = window
  if (innerWidth > 1000) return { top: 24, side: 548 }
  if (innerWidth > 640) return { top: 386, side: 0 }
  return { top: Math.min(400, Math.max(240, innerHeight - 400)) + 78, side: 0 }
}

/** Space the open right menu takes. Matches .menu in index.css; on narrow screens it lies over the shelf. */
const menuSpace = () => (window.innerWidth > 1000 ? 292 : 0)

/** Fits a level into the part of the screen that the buttons and the card leave free. */
function fitLevel(x: number, y: number, width: number, height: number, card: boolean, menu: boolean): Box {
  const { innerWidth, innerHeight } = window
  const { top, side } = card ? cardSpace() : { top: 24, side: menu ? menuSpace() : 0 }
  const roomX = innerWidth - side
  const roomY = Math.max(120, innerHeight - top - 140)
  const scale = Math.min(roomX / width, roomY / height)
  return [
    x + width / 2 - roomX / 2 / scale,
    y + height / 2 - (top + roomY / 2) / scale,
    innerWidth / scale,
    innerHeight / scale,
  ]
}

function boxFor({ rack, level, book }: View, menu: boolean): Box {
  // The full view leaves floor below the racks for the buttons, however narrow the screen.
  if (rack === null) {
    // on a narrow screen "What to read?" and the cost stand in a second row
    const buttons = window.innerWidth > 760 ? 76 : 138
    return [0, 340, 1659, Math.max(1925, FOOT - 320 + (buttons * 1659) / window.innerWidth)]
  }
  const r = RACKS[rack]
  if (level === null) return [r.x0 - 30, 350, r.x1 - r.x0 + 60, 1905]
  const top = level ? r.boards[level - 1] : levelBox(r, 0).y
  return fitLevel(r.x0 - 14, top - 8, r.x1 - r.x0 + 28, r.boards[level] - top + 36, book !== null, menu)
}

/** Moves the SVG's viewBox to the current view. It bypasses React state so a zoom renders nothing. */
export function useCamera(view: View, menu: boolean) {
  const svg = useRef<SVGSVGElement>(null)
  const box = useRef<Box | null>(null)

  useEffect(() => {
    let frame = 0
    const place = (next: Box) => {
      box.current = next
      svg.current?.setAttribute('viewBox', next.join(' '))
    }
    const from = box.current
    const to = boxFor(view, menu)
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(to)
    } else {
      const start = performance.now()
      const tick = (now: number) => {
        const k = Math.min(1, Math.max(0, (now - start) / 480))
        const eased = 1 - (1 - k) ** 3
        place(from.map((v, i) => v + (to[i] - v) * eased) as Box)
        if (k < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    const onResize = () => {
      cancelAnimationFrame(frame)
      place(boxFor(view, menu))
    }
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
    }
  }, [view, menu])

  return svg
}
