import { placeBooks, priceTag } from '../books'
import type { Rack } from '../racks'
import { useTurned } from '../turned'

interface Props {
  rack: Rack
  level: number
  /** ids of the comics the filters leave, or null without filters */
  matches: ReadonlySet<string> | null
  /** ids of the comics in the chosen list, or null for all */
  shown: ReadonlySet<string> | null
}

/** Tag height and the length of a price such as "€12.33", in drawing units. */
const HEIGHT = 9
const LENGTH = 18

const [X, Y] = [LENGTH / 2, HEIGHT / 2]
/** A shop's price sticker: a small round notch in the middle of the top and the bottom edge. */
const STICKER = `M${-X} ${-Y}H-1A1 1 0 0 0 1 ${-Y}H${X}V${Y}H1A1 1 0 0 0 -1 ${Y}H${-X}Z`
const LINES = `M${1 - X} ${1.2 - Y}H${X - 1}M${1 - X} ${Y - 1.2}H${X - 1}`

/** Room between two tags. */
const GAP = 0.8
/** The smallest size at which a price can still be read, and the largest. */
const SIZES = { phone: [1, 2], turned: [0.55, 1.4], computer: [0.5, 1] }
/** How far a tag may stand from the middle of its spine before all tags get smaller. */
const SHIFT = 1.5

/** Places for tags of one width side by side, each as near as possible to its spine. */
function sideBySide(xs: number[], width: number) {
  // tags that would touch form a group, centered over its spines
  const groups: { sum: number; count: number }[] = []
  xs.forEach((x, i) => {
    let group = { sum: x - i * width, count: 1 }
    for (let last = groups.at(-1); last && last.sum / last.count > group.sum / group.count; last = groups.at(-1)) {
      group = { sum: last.sum + group.sum, count: last.count + group.count }
      groups.pop()
    }
    groups.push(group)
  })
  return groups.flatMap(({ sum, count }) => Array<number>(count).fill(sum / count)).map((x, i) => x + i * width)
}

/** Prices above the spines of the zoomed-in level. Painted over the board above, as tall books leave little room. */
export function PriceTags({ rack, level, matches, shown }: Props) {
  // an upright phone shows the shelf so small that every price stands up there, to make it larger
  const turned = useTurned()
  const phone = !turned && window.innerWidth <= 640
  const priced = placeBooks(rack, level).flatMap(({ book, place }) =>
    book.rsd === null || (shown && !shown.has(book.id)) || (matches && !matches.has(book.id)) ? [] : [{ id: book.id, rsd: book.rsd, place, x: place.x + place.width / 2 }],
  )
  const [across, tall] = phone ? [HEIGHT, LENGTH] : [LENGTH, HEIGHT]
  const [smallest, largest] = phone ? SIZES.phone : turned ? SIZES.turned : SIZES.computer
  // all tags of a level have one size and stand in one line, over its tallest comic
  const spines = priced.map(({ x }) => x)
  const placed = (size: number) => sideBySide(spines, across * size + GAP)
  let size = largest
  while (size > smallest && placed(size).some((x, i) => Math.abs(x - spines[i]) > SHIFT)) size = Math.max(smallest, size - 0.01)
  const xs = placed(size)
  const y = Math.min(...priced.map(({ place }) => place.y)) - 1 - (tall * size) / 2
  return (
    <g className="prices" pointerEvents="none">
      {priced.map(({ id, rsd }, i) => (
        <g key={id} transform={`translate(${xs[i]} ${y}) rotate(${phone ? -90 : 0}) scale(${size})`}>
          <path className="sticker" d={STICKER} />
          <path className="lines" d={LINES} />
          <text dominantBaseline="central">{priceTag(rsd)}</text>
        </g>
      ))}
    </g>
  )
}
