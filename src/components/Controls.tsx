import { booksOn, priceLabel, type Book } from '../books'
import { COST, costOf } from '../lists'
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

/** What the comics on the zoomed-in shelf cost, or the whole collection, in the bottom right corner. */
export function Cost({ shelf }: { shelf: Book[] | null }) {
  return (
    <p className="cost">
      Cost: <strong>{priceLabel(shelf ? costOf(shelf) : COST) ?? 'not known yet'}</strong>
    </p>
  )
}
