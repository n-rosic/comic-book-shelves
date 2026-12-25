import type { KeyboardEvent } from 'react'
import { booksOn, shelfName } from '../books'
import type { Panel } from './ShelfPanel'
import { LAST_LEVEL, LIP, POST_WIDTH, RACKS, levelLabel, type Rack } from '../racks'
import type { View } from '../useCamera'

/** Size of a label, in drawing units; it fits on the metal edge of a board. */
const HEIGHT = 13
const LETTER = 5.3
const SPACE = 4
/** Past the slot and the hole at the left end of the edge. */
const START = 30

interface LabelProps {
  x: number
  text: string
  className: string
  /** what a press does; a label without it is only a sign */
  name?: string
  focusable?: boolean
  pressed?: boolean
  onPress?: () => void
}

const widthOf = (text: string) => Math.max(HEIGHT, text.length * LETTER + 8)

function Label({ x, text, className, name, focusable, pressed, onPress }: LabelProps) {
  const width = widthOf(text)
  return (
    <g
      className={`label ${className}`}
      transform={`translate(${x} 0)`}
      {...(onPress && {
        role: 'button',
        tabIndex: focusable ? 0 : -1,
        'aria-label': name,
        'aria-expanded': pressed,
        onClick: (e) => {
          e.stopPropagation()
          onPress()
        },
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          e.stopPropagation()
          onPress()
        },
      })}
    >
      {onPress && <title>{name}</title>}
      {/* a larger area to press */}
      {onPress && <rect x={-SPACE / 2} y={-HEIGHT} width={width + SPACE} height={HEIGHT * 2} fill="transparent" />}
      <rect className="plate" y={-HEIGHT / 2} width={width} height={HEIGHT} rx="2" />
      <text x={width / 2} y="0.6" dominantBaseline="central" textLength={text.length > 1 ? text.length * LETTER : undefined}>
        {text}
      </text>
    </g>
  )
}

interface Props {
  view: View
  panel: Panel | null
  onOpen: (rack: number, level: number, panel: Panel) => void
}

function LevelLabels({ rack, level, active, panel, onOpen }: {
  rack: Rack
  level: number
  active: boolean
  panel: Panel | null
  onOpen: (panel: Panel) => void
}) {
  const name = shelfName(rack, level)
  const count = booksOn(rack, level).length
  const number = `${count} +`
  const place = levelLabel(rack, level)
  // on a phone a zoomed-in shelf is still small
  const scale = active && window.innerWidth <= 640 ? 2 : 1
  const second = name ? widthOf(name) + SPACE : 0
  return (
    <g transform={`translate(${rack.x0 + POST_WIDTH + START} ${rack.boards[level - 1] + LIP / 2}) scale(${scale})`}>
      {name && <Label x={0} text={name} className="collection" />}
      <Label
        x={second}
        text={number}
        className="count"
        name={`${count} comics, add a comic: ${place}`}
        focusable={active}
        pressed={active && panel === 'add'}
        onPress={() => onOpen('add')}
      />
      <Label
        x={second + widthOf(number) + SPACE}
        text="n"
        className="n"
        name={`Notes, all comics in order: ${place}`}
        focusable={active}
        pressed={active && panel === 'notes'}
        onPress={() => onOpen('notes')}
      />
    </g>
  )
}

/** On the metal edge above every level: its collection, the number of comics, and "n" for the notes. */
export function ShelfLabels({ view, panel, onOpen }: Props) {
  return RACKS.map((rack, r) =>
    Array.from({ length: LAST_LEVEL }, (_, i) => i + 1).map((level) => (
      <LevelLabels
        key={`${rack.id}-${level}`}
        rack={rack}
        level={level}
        active={view.rack === r && view.level === level}
        panel={panel}
        onOpen={(next) => onOpen(r, level, next)}
      />
    )),
  )
}
