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

/** Prices above the spines of the zoomed-in level. Painted over the board above, as tall books leave little room. */
export function PriceTags({ rack, level, matches, shown }: Props) {
  const phone = window.innerWidth <= 640
  return (
    <g className="prices" pointerEvents="none">
      {placeBooks(rack, level).map(({ book, place }) => {
        if (book.rsd === null || (shown && !shown.has(book.id)) || (matches && !matches.has(book.id))) return null
        // a thin spine gets its price standing up, and so does every spine on a phone, to make it larger
        const turned = phone || place.width < LENGTH - 1
        const scale = turned ? Math.min(phone ? 2 : 1, (place.width + 1) / HEIGHT) : 1
        const lift = 1 + ((turned ? LENGTH : HEIGHT) * scale) / 2
        return (
          <g key={book.id} transform={`translate(${place.x + place.width / 2} ${place.y - lift}) rotate(${turned ? -90 : 0}) scale(${scale})`}>
            <path className="sticker" d={STICKER} />
            <path className="lines" d={LINES} />
            <text dominantBaseline="central">{priceTag(book.rsd)}</text>
          </g>
        )
      })}
    </g>
  )
}
