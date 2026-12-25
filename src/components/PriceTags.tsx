import { placeBooks, priceTag } from '../books'
import type { Rack } from '../racks'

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

/** Room between two tags, and the smallest size at which a price can still be read. */
const GAP = 0.8
const SMALLEST = 0.7

/** Prices above the spines of the zoomed-in level. Painted over the board above, as tall books leave little room. */
export function PriceTags({ rack, level, matches, shown }: Props) {
  // a phone shows the shelf so small that every price stands up there, to make it larger
  const phone = window.innerWidth <= 640
  const priced = placeBooks(rack, level).flatMap(({ book, place }) =>
    book.rsd === null || (shown && !shown.has(book.id)) || (matches && !matches.has(book.id)) ? [] : [{ id: book.id, rsd: book.rsd, place, x: place.x + place.width / 2 }],
  )
  // all tags of a level have one size: the largest at which neighbors don't touch
  const nearest = Math.min(...priced.slice(1).map(({ x }, i) => x - priced[i].x))
  const size = Math.max(SMALLEST, Math.min(1, (nearest - GAP) / LENGTH))
  // where many thin spines stand together, a tag without room goes one row higher
  const ends = [-Infinity, -Infinity]
  return (
    <g className="prices" pointerEvents="none">
      {priced.map(({ id, rsd, place, x }) => {
        const scale = phone ? Math.min(2, (place.width + 1) / HEIGHT) : size
        const half = (LENGTH * size) / 2
        const row = !phone && x - half < ends[0] ? 1 : 0
        ends[row] = x + half
        const lift = 1 + ((phone ? LENGTH : HEIGHT) * scale) / 2 + row * (HEIGHT * scale + GAP)
        return (
          <g key={id} transform={`translate(${x} ${place.y - lift}) rotate(${phone ? -90 : 0}) scale(${scale})`}>
            <path className="sticker" d={STICKER} />
            <path className="lines" d={LINES} />
            <text dominantBaseline="central">{priceTag(rsd)}</text>
          </g>
        )
      })}
    </g>
  )
}
