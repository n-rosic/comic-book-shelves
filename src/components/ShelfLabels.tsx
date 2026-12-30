import type { KeyboardEvent } from 'react'
import { booksOn } from '../books'
import type { Panel } from './ShelfPanel'
import { LAST_LEVEL, LIP, POST_WIDTH, RACKS, levelLabel, type Rack } from '../racks'
import { useTurned } from '../turned'
import type { View } from '../useCamera'

/** Size of a label, in drawing units; it fits on the metal edge of a board. */
const SIZE = 13
const WIDTH = 28
/** How far around a label a press still counts. */
const AROUND = 6
/** On a phone it counts further down too, where no comics stand. */
const BELOW = 20
/** Past the slot and the hole at the left end of the edge. */
const START = 30

interface Props {
  view: View
  panel: Panel | null
  onOpen: (rack: number, level: number) => void
}

function ListLabel({ rack, level, active, open, onOpen }: {
  rack: Rack
  level: number
  active: boolean
  open: boolean
  onOpen: () => void
}) {
  const name = `All comics in order: ${levelLabel(rack, level)}`
  // on an upright phone the shelves are small; every label has the same size, zoomed in or not
  const turned = useTurned()
  const phone = !turned && window.innerWidth <= 640
  const scale = phone ? 1.5 : 1
  return (
    <g
      className="label"
      transform={`translate(${rack.x0 + POST_WIDTH + START} ${rack.boards[level] + LIP / 2}) scale(${scale})`}
      role="button"
      tabIndex={active ? 0 : -1}
      aria-label={name}
      aria-expanded={open}
      onClick={(e) => {
        e.stopPropagation()
        onOpen()
      }}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        e.stopPropagation()
        onOpen()
      }}
    >
      <title>{name}</title>
      <rect x={-AROUND} y={-SIZE / 2 - AROUND} width={WIDTH + 2 * AROUND} height={SIZE + 2 * AROUND + (phone ? BELOW : 0)} fill="transparent" />
      <rect className="plate" y={-SIZE / 2} width={WIDTH} height={SIZE} rx="2" />
      <text x={WIDTH / 2} y="0.6" dominantBaseline="central">
        list
      </text>
    </g>
  )
}

/**
 * "list" on the metal edge that the comics of every level stand on: it opens the list of its comics.
 * The prices of a zoomed-in level reach over the edge above it, so the label up there makes room if there are any.
 */
export function ShelfLabels({ view, panel, onOpen }: Props) {
  return RACKS.map((rack, r) =>
    Array.from({ length: LAST_LEVEL }, (_, i) => i + 1).map((level) => {
      if (view.rack === r && view.level === level + 1 && booksOn(rack, level + 1).some(({ rsd }) => rsd !== null)) return null
      const active = view.rack === r && view.level === level
      return (
        <ListLabel
          key={`${rack.id}-${level}`}
          rack={rack}
          level={level}
          active={active}
          open={active && panel !== null}
          onOpen={() => onOpen(r, level)}
        />
      )
    }),
  )
}
