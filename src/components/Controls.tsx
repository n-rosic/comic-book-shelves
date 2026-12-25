import { booksOn, priceLabel } from '../books'
import { COST } from '../lists'
import { toysOn } from '../toys'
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
          onClick={() => onChange({ rack, level: null, book: null })}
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
  const count = booksOn(RACKS[rack], level).length
  const toys = toysOn(RACKS[rack], level).length
  return (
    <nav className="step" aria-label="Step between levels">
      <button
        type="button"
        aria-label="Level above"
        disabled={level === 0}
        onClick={() => onChange({ rack, level: level - 1, book: null })}
      >
        ↑
      </button>
      <output aria-live="polite">
        {levelLabel(RACKS[rack], level)}
        <small>{count ? `${count} comics` : toys ? `${toys} toys` : 'No comics yet'}</small>
      </output>
      <button
        type="button"
        aria-label="Level below"
        disabled={level === LAST_LEVEL}
        onClick={() => onChange({ rack, level: level + 1, book: null })}
      >
        ↓
      </button>
    </nav>
  )
}

/** What the collection cost, in the bottom right corner. */
export function Cost() {
  return (
    <p className="cost">
      Cost: <strong>{priceLabel(COST)}</strong>
      <small>
        {COST.known} of {COST.total} prices known
      </small>
    </p>
  )
}
