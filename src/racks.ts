// Real sizes in cm: posts 250 x 4 with 62 slots in one column,
// boards 80/100/80 wide with a 3 cm edge. The drawing uses CM units per cm.
export const CM = 6.032
export const POST_HEIGHT = 250 * CM
export const POST_WIDTH = 4 * CM
export const LIP = 3 * CM
export const HOLES = 62
/** y of the top and the foot of every post */
export const HEAD = 577
export const FOOT = HEAD + POST_HEIGHT

const GAP = 3
const LEFT_EDGE = 40
/** room for things standing on top of a rack */
export const TOP_SPACE = 190

export const holeY = (n: number) => HEAD + (POST_HEIGHT / HOLES) * (n + 0.5)

export interface Rack {
  id: string
  name: string
  /** outer left and right edges */
  x0: number
  x1: number
  /** y of each board's surface, top board first */
  boards: number[]
}

// holes = which slot (0 at the top) each board is bolted into, counted from the photo
const SPECS = [
  { id: 'left', name: 'Left', cm: 80, holes: [0, 7, 17, 24, 34, 43, 50, 60] },
  { id: 'middle', name: 'Middle', cm: 100, holes: [0, 7, 17, 24, 32, 42, 50, 60] },
  { id: 'right', name: 'Right', cm: 80, holes: [0, 8, 16, 24, 33, 43, 51, 60] },
]

export const RACKS: Rack[] = SPECS.map(({ id, name, cm, holes }, i) => {
  const before = SPECS.slice(0, i).reduce((sum, s) => sum + s.cm * CM + GAP, 0)
  const x0 = LEFT_EDGE + before
  return { id, name, x0, x1: x0 + cm * CM, boards: holes.map((n) => holeY(n) - LIP / 2) }
})

/** Level 0 is the top of the rack, 1 to 7 are the shelves below it. */
export const LAST_LEVEL = 7

export const levelLabel = (rack: Rack, level: number) =>
  `${rack.name.toLowerCase()} rack, ${level ? `level ${level} of ${LAST_LEVEL}` : 'top'}`

/** The open space above a board. */
export function levelBox(rack: Rack, level: number) {
  const bottom = rack.boards[level]
  const inset = level ? POST_WIDTH : 0
  const y = level ? rack.boards[level - 1] + LIP : bottom - TOP_SPACE
  return {
    x: rack.x0 + inset,
    y,
    width: rack.x1 - rack.x0 - 2 * inset,
    height: bottom - y,
  }
}

// Perspective: rear edges shrink towards the viewer's eye point.
export const EYE = { x: 826, y: 1080 }
export const DEPTH = 0.92
export const backX = (x: number) => EYE.x + (x - EYE.x) * DEPTH
export const backY = (y: number) => EYE.y + (y - EYE.y) * DEPTH
