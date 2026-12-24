import type { KeyboardEvent, ReactNode } from 'react'
import { levelBox, levelLabel, type Rack } from '../racks'

interface Props {
  rack: Rack
  level: number
  onOpen: () => void
  /** What stands on this level. */
  children?: ReactNode
}

/** One clickable level of a rack. */
export function Level({ rack, level, onOpen, children }: Props) {
  const box = levelBox(rack, level)
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    onOpen()
  }
  return (
    <>
      {level > 0 && <rect {...box} fill="url(#shade)" />}
      <g
        className="bay"
        id={`${rack.id}-${level}`}
        tabIndex={0}
        role="button"
        aria-label={levelLabel(rack, level)}
        onClick={(e) => {
          e.stopPropagation()
          onOpen()
        }}
        onKeyDown={onKeyDown}
      >
        {children}
        <rect {...box} className="hit" />
      </g>
    </>
  )
}
