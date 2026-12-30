import { useLayoutEffect, useRef } from 'react'
import { FOOT, HEAD, RACKS, TOP_SPACE, levelBox } from './racks'
import { toysOn } from './toys'
import { isTurned } from './turned'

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
  if (innerWidth > 1000) return { top: 24, side: 468 }
  if (innerWidth > 640) return { top: 386, side: 0 }
  return { top: Math.min(400, Math.max(240, innerHeight - 400)) + 78, side: 0 }
}

/** What is open on the left: the filters, or the panel of a shelf. */
export type LeftMenu = 'filters' | 'panel' | null

/** Space an open menu and a shelf's panel take. Matches .menu, .filters, .lists and .notes in index.css. */
const MENU = 252
const PANEL = 316
/** With less room than this for the shelf, the left menu lies over it. */
const MIN_SHELF = 400

/** On a phone held sideways the buttons stand in a column on each side, and the card on the right. */
const COLUMN = 66
const SIDE_CARD = 336

/** Fits a level into the part of the screen that the buttons and the card leave free. */
function fitLevel(x: number, y: number, width: number, height: number, card: boolean, leftMenu: LeftMenu, rightMenu: boolean): Box {
  const { innerWidth, innerHeight } = window
  if (isTurned()) {
    const roomX = innerWidth - COLUMN - (card ? SIDE_CARD : COLUMN)
    const scale = Math.min(roomX / width, innerHeight / height)
    return [x + width / 2 - (COLUMN + roomX / 2) / scale, y + height / 2 - innerHeight / 2 / scale, innerWidth / scale, innerHeight / scale]
  }
  // on narrow screens the menus lie over the shelf
  const wide = innerWidth > 1000
  const { top, side } = card ? cardSpace() : { top: 24, side: wide && rightMenu ? MENU : 0 }
  const menu = wide && leftMenu ? (leftMenu === 'panel' ? PANEL : MENU) : 0
  const left = innerWidth - side - menu >= MIN_SHELF ? menu : 0
  const roomX = innerWidth - side - left
  const roomY = Math.max(120, innerHeight - top - 140)
  const scale = Math.min(roomX / width, roomY / height)
  return [
    x + width / 2 - (left + roomX / 2) / scale,
    y + height / 2 - (top + roomY / 2) / scale,
    innerWidth / scale,
    innerHeight / scale,
  ]
}

/** All three racks, in the middle between the buttons at the top and those at the bottom, however tall the screen. */
function fitRoom(): Box {
  const { innerWidth, innerHeight } = window
  // on a narrow screen the buttons at the bottom stand in two rows
  const narrow = innerWidth > 900 ? 76 : 138
  const scale = Math.min(innerWidth / 1659, innerHeight / Math.max(2040, FOOT - 205 + (narrow * 1659) / innerWidth))
  const [above, below] = [60, innerWidth > 900 ? 84 : 140]
  const middle = (above + innerHeight - below) / 2
  // the toys on top stay clear of the buttons
  const y = Math.min((HEAD + FOOT) / 2 - middle / scale, HEAD - TOP_SPACE - (above - 4) / scale)
  return [(1659 - innerWidth / scale) / 2, y, innerWidth / scale, innerHeight / scale]
}

function boxFor({ rack, level, book }: View, leftMenu: LeftMenu, rightMenu: boolean): Box {
  if (rack === null) {
    // no buttons below the racks there, so they get the whole height
    if (isTurned()) return [0, 375, 1659, FOOT + 25 - 375]
    return fitRoom()
  }
  const r = RACKS[rack]
  if (level === null && isTurned()) return [r.x0 - 30, 375, r.x1 - r.x0 + 60, FOOT + 25 - 375]
  if (level === null) return [r.x0 - 30, 350, r.x1 - r.x0 + 60, 1905]
  const top = level ? r.boards[level - 1] : levelBox(r, 0).y
  // a toy may stick out past its rack
  const right = Math.max(r.x1, ...toysOn(r, level).map(({ place }) => place.x + place.width))
  return fitLevel(r.x0 - 14, top - 8, right - r.x0 + 28, r.boards[level] - top + 36, book !== null, leftMenu, rightMenu)
}

/** The part of the drawing the whole screen shows for a box: centered, and from far away standing on the lower edge. */
function fillScreen([x, y, width, height]: Box, far: boolean): Box {
  const { innerWidth, innerHeight } = window
  const scale = Math.min(innerWidth / width, innerHeight / height)
  const [w, h] = [innerWidth / scale, innerHeight / scale]
  return [x + (width - w) / 2, y + (height - h) * (far ? 1 : 0.5), w, h]
}

/** The smallest box in the shape of the screen that holds both. */
function around(a: Box, b: Box): Box {
  const x = Math.min(a[0], b[0])
  const y = Math.min(a[1], b[1])
  const width = Math.max(a[0] + a[2], b[0] + b[2]) - x
  const height = Math.max(a[1] + a[3], b[1] + b[3]) - y
  return fillScreen([x, y, width, height], false)
}

/** The CSS transform that makes a drawing of `drawn` show only `box`. */
const showing = (drawn: Box, box: Box) => {
  const scale = window.innerWidth / box[2]
  return `translate(${(drawn[0] - box[0]) * scale}px, ${(drawn[1] - box[1]) * scale}px) scale(${drawn[2] / box[2]})`
}

/**
 * Moves the SVG to the current view. Drawing the room takes a phone too long to do for every frame, so it is
 * drawn once with both the old and the new view in it, moved as a picture, and drawn sharp again at the end.
 * It bypasses React state so a zoom renders nothing.
 */
export function useCamera(view: View, leftMenu: LeftMenu, rightMenu: boolean) {
  const svg = useRef<SVGSVGElement>(null)
  const drawn = useRef<Box | null>(null)
  const motion = useRef<Animation | null>(null)

  useLayoutEffect(() => {
    const element = svg.current
    if (!element) return
    const target = () => fillScreen(boxFor(view, leftMenu, rightMenu), view.level === null)
    const draw = (next: Box) => {
      drawn.current = next
      element.setAttribute('viewBox', next.join(' '))
    }
    /** What the screen shows now, also in the middle of a move. */
    const current = (): Box | null => {
      if (!drawn.current || !motion.current) return drawn.current
      const [x, y, width, height] = drawn.current
      const { a, e, f } = new DOMMatrix(getComputedStyle(element).transform)
      const unit = width / window.innerWidth
      return [x - (e / a) * unit, y - (f / a) * unit, width / a, height / a]
    }
    const stop = () => {
      motion.current?.cancel()
      motion.current = null
    }
    const settle = () => {
      stop()
      draw(target())
    }

    const from = current()
    const to = target()
    const still = from?.every((v, i) => Math.abs(v - to[i]) < 0.01)
    if (!from || still || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settle()
    } else {
      stop()
      const both = around(from, to)
      draw(both)
      const move = element.animate([{ transform: showing(both, from) }, { transform: showing(both, to) }], {
        duration: 480,
        easing: 'cubic-bezier(.33, 1, .68, 1)',
        // holds the last frame until the sharp drawing takes over
        fill: 'forwards',
      })
      move.onfinish = settle
      motion.current = move
    }
    window.addEventListener('resize', settle)
    return () => {
      if (motion.current) motion.current.onfinish = null
      window.removeEventListener('resize', settle)
    }
  }, [view, leftMenu, rightMenu])

  return svg
}
