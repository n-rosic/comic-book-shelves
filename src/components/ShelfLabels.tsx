import type { KeyboardEvent } from 'react'
import type { Panel } from './ShelfPanel'
import { LIP, POST_WIDTH, RACKS, levelLabel, type Rack } from '../racks'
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

function ListLabel({ rack, level, open, onOpen }: {
  rack: Rack
  level: number
  open: boolean
  onOpen: () => void
}) {
  const name = `All comics in order: ${levelLabel(rack, level)}`
  // on an upright phone the shelves are small
  const turned = useTurned()
  const phone = !turned && window.innerWidth <= 640
  const scale = phone ? 1.5 : 1
  return (
    <g
      className="label"
      transform={`translate(${rack.x0 + POST_WIDTH + START} ${rack.boards[level] + LIP / 2}) scale(${scale})`}
      role="button"
      tabIndex={0}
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

/** "list" on the metal edge that the comics of the zoomed-in level stand on: it opens the list of its comics. */
export function ShelfLabels({ view: { rack, level }, panel, onOpen }: Props) {
  if (rack === null || !level) return null
  return <ListLabel rack={RACKS[rack]} level={level} open={panel !== null} onOpen={() => onOpen(rack, level)} />
}
