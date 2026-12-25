import {
  DEPTH, EYE, FOOT, HEAD, HOLES, LIP, POST_HEIGHT, POST_WIDTH, backX, backY, holeY,
  type Rack,
} from '../racks'
import type { View } from '../useCamera'
import { Books } from './Books'
import { Level } from './Level'

const holes = Array.from({ length: HOLES }, (_, n) => holeY(n))

/** Half the length and the lean of a slot, and its width; the photo shows them long and wide. */
const SLOT = { half: 4.6, lean: 1, width: 6.2 }

/** The slots lean left and right in turn, from the top down. */
const slot = (c: number, y: number, n: number, k = 1) => {
  const lean = (n % 2 ? -SLOT.lean : SLOT.lean) * k
  return `M${c + lean} ${y - SLOT.half * k}L${c - lean} ${y + SLOT.half * k}`
}

/** One column of slots, cut through the steel. */
function Slots({ x, rear = false }: { x: number; rear?: boolean }) {
  const k = rear ? DEPTH : 1
  const c = x + POST_WIDTH * k * 0.48
  const d = holes.map((hole, n) => slot(c, rear ? backY(hole) : hole, n, k)).join('')
  const line = { d, strokeWidth: SLOT.width * k, strokeLinecap: 'round', fill: 'none' } as const
  if (rear) return <path {...line} stroke="#1d1f20" opacity=".8" />
  return (
    <>
      {/* the cut edge catches the light below and to the right */}
      <path {...line} stroke="#f4f7f7" transform="translate(.55 .8)" />
      <path {...line} stroke="#5c6264" transform="translate(-.35 -.45)" />
      <path {...line} stroke="#7b8183" strokeWidth={SLOT.width - 0.5} />
      <path {...line} stroke="#1c1e1f" strokeWidth={SLOT.width - 1.5} transform="translate(-.35 -.4)" />
    </>
  )
}

const hexagon = (x: number, y: number, r: number) =>
  `M${[0, 1, 2, 3, 4, 5]
    .map((i) => (i * Math.PI) / 3 + 0.3)
    .map((a) => `${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`)
    .join('L')}Z`

function Bolt({ x, y }: { x: number; y: number }) {
  return (
    <>
      <path d={hexagon(x + 1.2, y + 1.9, 5.8)} fill="#1c1e1f" opacity=".5" />
      <path d={hexagon(x, y, 5.5)} fill="#7d8486" stroke="#4d5355" strokeWidth=".5" />
      <path d={hexagon(x - 0.3, y - 0.4, 4.7)} fill="url(#bolt)" />
      <circle cx={x - 0.3} cy={y - 0.4} r="3.4" fill="none" stroke="#8f9698" strokeWidth=".45" />
    </>
  )
}

const steel = (name: string) => `${import.meta.env.BASE_URL}room/${name}.webp`

/** The visible face of a board: its top below eye level, its underside above it. */
function BoardFace({ rack, y }: { rack: Rack; y: number }) {
  const under = y + LIP < EYE.y
  const front = under ? y + LIP : y
  const { x0, x1 } = rack
  return (
    <path
      d={`M${x0 + 4} ${front}H${x1 - 4}L${backX(x1)} ${backY(front)}H${backX(x0)}Z`}
      fill={under ? 'url(#under)' : 'url(#deck)'}
    />
  )
}

interface BackProps {
  rack: Rack
  /** The current view, if it is on this rack. */
  view: View | null
  /** ids of the comics the filters leave, or null without filters */
  matches: ReadonlySet<string> | null
  /** ids of the comics in the chosen list, or null for all */
  shown: ReadonlySet<string> | null
  /** id of the comic to light up */
  lit: string | null
  onOpen: (level: number) => void
  onSelect: (level: number, book: number) => void
}

/** Rear posts, boards and the levels with their contents. */
export function RackBack({ rack, view, matches, shown, lit, onOpen, onSelect }: BackProps) {
  const { x0, x1, boards } = rack
  const width = POST_WIDTH * DEPTH
  return (
    <g>
      {[x0, x1 - POST_WIDTH].map((x) => (
        <g key={x}>
          <rect x={backX(x)} y={backY(HEAD)} width={width} height={backY(FOOT) - backY(HEAD)} fill="url(#rear)" />
          <Slots x={backX(x)} rear />
        </g>
      ))}
      {boards.map((y) => (
        <rect key={y} x={backX(x0)} y={backY(y)} width={backX(x1) - backX(x0)} height={LIP * DEPTH} fill="#6f7477" />
      ))}
      {boards.map((y) => (
        <BoardFace key={y} rack={rack} y={y} />
      ))}
      {boards.map((y, level) => {
        const active = view?.level === level
        return (
          <Level key={y} rack={rack} level={level} active={active} onOpen={() => onOpen(level)}>
            <Books
              rack={rack}
              level={level}
              active={active}
              matches={matches}
              shown={shown}
              lit={lit}
              selected={active ? view.book : null}
              onSelect={(book) => onSelect(level, book)}
            />
          </Level>
        )
      })}
    </g>
  )
}

/** The folded front edge of a board. `flip` turns the photo around, so that not every edge shines in the same place. */
function BoardLip({ rack, y, flip }: { rack: Rack; y: number; flip: boolean }) {
  const left = rack.x0 + POST_WIDTH
  const right = rack.x1 - POST_WIDTH
  const edge = { x: left - 3, width: right - left + 6 }
  const middle = y + LIP / 2
  return (
    <>
      <rect {...edge} y={y + LIP} height={16} fill="url(#drop)" />
      <image
        {...edge}
        y={y}
        height={LIP}
        href={steel('lip')}
        preserveAspectRatio="none"
        transform={flip ? `matrix(-1 0 0 1 ${left + right} 0)` : undefined}
      />
      <rect {...edge} y={y} height={LIP} fill="url(#edge)" />
      {[-1, 1].map((side) => {
        const end = side < 0 ? left : right
        return (
          <g key={side}>
            <g fill="#fff" opacity=".8" transform="translate(.4 .6)">
              <rect x={side < 0 ? end - 3 : end - 7} y={middle - 2.5} width={10} height={5} rx="2.5" />
              <circle cx={end - side * 21} cy={middle} r="2.6" />
            </g>
            <g fill="#17191a">
              <rect x={side < 0 ? end - 3 : end - 7} y={middle - 2.5} width={10} height={5} rx="2.5" />
              <circle cx={end - side * 21} cy={middle} r="2.6" />
            </g>
          </g>
        )
      })}
    </>
  )
}

/** The metal texture is shorter than a post, so it is laid in pieces. */
const PIECES = 4
const PIECE = POST_HEIGHT / PIECES

function FrontPost({ x, boards }: { x: number; boards: number[] }) {
  return (
    <>
      <rect x={x + POST_WIDTH} y={HEAD} width={5} height={POST_HEIGHT} fill="url(#side)" />
      {Array.from({ length: PIECES }, (_, n) => (
        <image key={n} href={steel('post')} x={x} y={HEAD + n * PIECE} width={POST_WIDTH} height={PIECE + 0.3} preserveAspectRatio="none" />
      ))}
      <rect x={x} y={HEAD} width={POST_WIDTH} height={POST_HEIGHT} fill="url(#fold)" />
      <rect x={x} y={HEAD} width={POST_WIDTH} height={1.2} fill="#fff" opacity=".7" />
      <Slots x={x} />
      {boards.map((y) => (
        <Bolt key={y} x={x + POST_WIDTH * 0.48} y={y + LIP / 2 + 2.4} />
      ))}
    </>
  )
}

/** Board edges and front posts, painted over everything standing in the rack. */
export function RackFront({ rack }: { rack: Rack }) {
  return (
    <g>
      {rack.boards.map((y, level) => (
        <BoardLip key={y} rack={rack} y={y} flip={level % 2 === 1} />
      ))}
      <FrontPost x={rack.x0} boards={rack.boards} />
      <FrontPost x={rack.x1 - POST_WIDTH} boards={rack.boards} />
    </g>
  )
}
