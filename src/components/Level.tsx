import type { KeyboardEvent, ReactNode } from 'react'
import { levelBox, levelLabel, type Rack } from '../racks'

interface Props {
  rack: Rack
  level: number
  /** True while this level is zoomed in. */
  active: boolean
  onOpen: () => void
  /** What stands on this level. */
  children?: ReactNode
}

/** One clickable level of a rack. */
export function Level({ rack, level, active, onOpen, children }: Props) {
  const box = levelBox(rack, level)
  const onKeyDown = (e: KeyboardEvent) => {
    if (active || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    onOpen()
  }
  return (
    <>
      {level > 0 && <rect {...box} fill="url(#shade)" />}
      <g
        className={active ? 'bay active' : 'bay'}
        id={`${rack.id}-${level}`}
        tabIndex={active ? -1 : 0}
        role={active ? 'group' : 'button'}
        aria-label={levelLabel(rack, level)}
        onClick={(e) => {
          e.stopPropagation()
          onOpen()
        }}
        onKeyDown={onKeyDown}
      >
        {active && <rect {...box} className="hit" />}
        {children}
        {!active && <rect {...box} className="hit" />}
      </g>
    </>
  )
}
