import { memo } from 'react'
import { useAdded } from '../added'
import { useKept } from '../kept'
import {
  DEPTH, EYE, FOOT, HEAD, HOLES, LIP, POST_HEIGHT, POST_WIDTH, RACKS, backX, backY, holeY,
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

const BOLT = 5.6
/** Place of the bolts' steel, made by tools/make-shadows.py. */
const STEEL = { x: -8, y: -8, width: 16, height: 16 }

/** Corners of a hexagon; every bolt stopped turning at its own angle. */
const corners = (turn: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 + turn
    return [BOLT * Math.cos(a), BOLT * Math.sin(a)]
  })

/** A flat zinc bolt head like the owner's: a round face, bevelled corners and a thin side, in the steel of the posts. */
function Bolt({ x, y, turn }: { x: number; y: number; turn: number }) {
  const points = corners(turn)
  const head = `M${points.map((p) => p.join(' ')).join('L')}Z`
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="1.3" cy="2" r="8" fill="url(#bolt-shadow)" />
      {/* the side of the head, seen a little from above */}
      <path d={head} fill="#565c5e" stroke="#565c5e" strokeWidth=".5" strokeLinejoin="round" transform="translate(.5 1)" />
      <image {...STEEL} href={steel('bolt-head')} transform={`rotate(${(turn * 180) / Math.PI})`} />
      <path d={head} fill="none" stroke="#6d7375" strokeWidth=".3" strokeLinejoin="round" />
      {points.map(([px, py], i) => {
        const [qx, qy] = points[(i + 1) % 6]
        // the light comes from the upper left: 1 faces it, -1 faces away
        const light = -((px + qx) * 0.55 + (py + qy) * 0.83) / (BOLT * 1.74)
        return <path key={i} d={`M0 0L${px} ${py}L${qx} ${qy}Z`} fill={light > 0 ? '#fff' : '#000'} opacity={Math.abs(light) * (light > 0 ? 0.55 : 0.42)} />
      })}
      <image {...STEEL} href={steel('bolt-face')} />
      <circle r={BOLT * 0.84} fill="url(#bolt-face)" stroke="#5c6264" strokeOpacity=".45" strokeWidth=".3" />
    </g>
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
  /** which rack, 0 is the left one */
  index: number
  /** The current view, if it is on this rack. */
  view: View | null
  /** ids of the comics the filters leave, or null without filters */
  matches: ReadonlySet<string> | null
  /** ids of the comics in the chosen list, or null for all */
  shown: ReadonlySet<string> | null
  /** id of the comic to light up */
  lit: string | null
  onOpen: (rack: number, level: number) => void
  /** id of the comic that is off the shelf, on its way to the card */
  taken: string | null
  /** `from` is where its spine is on the screen */
  onSelect: (rack: number, level: number, book: number, from: DOMRect) => void
}

/** Rear posts, boards and the levels with their contents. */
export const RackBack = memo(function RackBack({ index, view, matches, shown, lit, taken, onOpen, onSelect }: BackProps) {
  // comics added by hand appear at once
  useAdded()
  useKept()
  const rack = RACKS[index]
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
          <Level key={y} rack={rack} level={level} active={active} onOpen={() => onOpen(index, level)}>
            <Books
              rack={rack}
              level={level}
              active={active}
              matches={matches}
              shown={shown}
              lit={lit}
              taken={taken}
              selected={active ? view.book : null}
              onSelect={(book, from) => onSelect(index, level, book, from)}
            />
          </Level>
        )
      })}
    </g>
  )
})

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
      {boards.map((y, n) => (
        <Bolt key={y} x={x + POST_WIDTH * 0.48} y={y + LIP / 2 + 2.4} turn={(x * 0.37 + n * 0.61) % (Math.PI / 3)} />
      ))}
    </>
  )
}

/** Board edges and front posts, painted over everything standing in the rack. */
export const RackFront = memo(function RackFront({ rack }: { rack: Rack }) {
  return (
    <g>
      {rack.boards.map((y, level) => (
        <BoardLip key={y} rack={rack} y={y} flip={level % 2 === 1} />
      ))}
      <FrontPost x={rack.x0} boards={rack.boards} />
      <FrontPost x={rack.x1 - POST_WIDTH} boards={rack.boards} />
    </g>
  )
})
