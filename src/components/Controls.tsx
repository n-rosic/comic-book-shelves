import { LAST_LEVEL, RACKS, levelLabel } from '../racks'
import type { View } from '../useCamera'

interface Props {
  view: View
  onChange: (view: View) => void
}

export function RackPicker({ view, onChange }: Props) {
  const options = [
    { name: 'All', rack: null },
    ...RACKS.map(({ name }, rack) => ({ name, rack })),
  ]
  return (
    <nav aria-label="Choose a rack">
      {options.map(({ name, rack }) => (
        <button
          key={name}
          type="button"
          aria-pressed={view.rack === rack}
          onClick={() => onChange({ rack, level: null })}
        >
          {name}
        </button>
      ))}
    </nav>
  )
}

export function LevelStepper({ view, onChange }: Props) {
  const { rack, level } = view
  if (rack === null || level === null) return null
  return (
    <nav className="step" aria-label="Step between levels">
      <button
        type="button"
        aria-label="Level above"
        disabled={level === 0}
        onClick={() => onChange({ rack, level: level - 1 })}
      >
        ↑
      </button>
      <output aria-live="polite">{levelLabel(RACKS[rack], level)}</output>
      <button
        type="button"
        aria-label="Level below"
        disabled={level === LAST_LEVEL}
        onClick={() => onChange({ rack, level: level + 1 })}
      >
        ↓
      </button>
    </nav>
  )
}
