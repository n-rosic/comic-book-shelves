import {
  DEPTH, EYE, FOOT, HEAD, HOLES, LIP, POST_HEIGHT, POST_WIDTH, backX, backY, holeY,
  type Rack,
} from '../racks'
import type { View } from '../useCamera'
import { Books } from './Books'
import { Level } from './Level'

const holes = Array.from({ length: HOLES }, (_, n) => holeY(n))

/** One column of rounded, slightly slanted slots. */
function Slots({ x, width, color, rear = false }: { x: number; width: number; color: string; rear?: boolean }) {
  const k = rear ? DEPTH : 1
  const c = x + width * 0.48
  const d = holes
    .map((hole) => (rear ? backY(hole) : hole))
    .map((y) => `M${c - 0.7 * k} ${y - 5 * k}L${c + 0.7 * k} ${y + 5 * k}`)
    .join('')
  return <path d={d} stroke={color} strokeWidth={5 * k} strokeLinecap="round" fill="none" />
}

const hexagon = (x: number, y: number, r: number) =>
  `M${[0, 1, 2, 3, 4, 5]
    .map((i) => (i * Math.PI) / 3 + 0.3)
    .map((a) => `${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`)
    .join('L')}Z`

function Bolt({ x, y }: { x: number; y: number }) {
  return (
    <>
      <path d={hexagon(x + 0.8, y + 1.2, 5.6)} fill="#2b2f32" opacity=".6" />
      <path d={hexagon(x, y, 5.2)} fill="url(#bolt)" stroke="#6b7174" strokeWidth=".6" />
    </>
  )
}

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
          <Slots x={backX(x)} width={width} color="#0009" rear />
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

function BoardLip({ rack, y }: { rack: Rack; y: number }) {
  const left = rack.x0 + POST_WIDTH
  const right = rack.x1 - POST_WIDTH
  const edge = { x: left - 3, width: right - left + 6 }
  const hole = '#24272a'
  return (
    <>
      <rect {...edge} y={y + LIP} height={9} fill="url(#drop)" />
      <rect {...edge} y={y} height={LIP} fill="url(#lip)" />
      <rect {...edge} y={y} height={LIP} fill="url(#zinc)" />
      <rect {...edge} y={y} height={1.6} fill="#fff" opacity=".75" />
      <rect x={left - 1} y={y + LIP / 2 - 2.3} width={8} height={4.6} rx="2.3" fill={hole} />
      <circle cx={left + 21} cy={y + LIP / 2} r="2.4" fill={hole} />
      <rect x={right - 7} y={y + LIP / 2 - 2.3} width={8} height={4.6} rx="2.3" fill={hole} />
      <circle cx={right - 21} cy={y + LIP / 2} r="2.4" fill={hole} />
    </>
  )
}

function FrontPost({ x, side, boards }: { x: number; side: 'left' | 'right'; boards: number[] }) {
  const face = { x, y: HEAD, width: POST_WIDTH, height: POST_HEIGHT }
  return (
    <>
      <rect {...face} fill="url(#post)" />
      <rect {...face} fill="url(#zinc)" />
      <Slots x={x} width={POST_WIDTH} color="#6d7376" />
      <g transform="translate(.5 .7)">
        <Slots x={x} width={POST_WIDTH} color="#1f2225" />
      </g>
      <rect
        x={side === 'left' ? x : x + POST_WIDTH - 1.5}
        y={HEAD}
        width={1.5}
        height={POST_HEIGHT}
        fill="#fff"
        opacity=".55"
      />
      <rect x={x - 1.5} y={FOOT - 7} width={POST_WIDTH + 3} height={9} rx="1.5" fill="#25272a" />
      {boards.map((y) => (
        <Bolt key={y} x={x + POST_WIDTH * 0.48} y={y + LIP / 2 + 1.5} />
      ))}
    </>
  )
}

/** Board edges and front posts, painted over everything standing in the rack. */
export function RackFront({ rack }: { rack: Rack }) {
  return (
    <g>
      {rack.boards.map((y) => (
        <BoardLip key={y} rack={rack} y={y} />
      ))}
      <FrontPost x={rack.x0} side="left" boards={rack.boards} />
      <FrontPost x={rack.x1 - POST_WIDTH} side="right" boards={rack.boards} />
    </g>
  )
}
