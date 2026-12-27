import type { Book } from '../books'
import { colorsOf } from '../drawn'

/** Room a letter takes, as a part of its size. */
const LETTER = 0.42

/** Stands in for a comic until its spine is photographed: a plain color with the title. */
export function DrawnSpine({ book, place }: { book: Book; place: { x: number; y: number; width: number; height: number } }) {
  const { x, y, width, height } = place
  const [color, ink, accent] = colorsOf(book)
  const look = Number(book.id) % 4
  const start = look === 1 ? 15 : 5
  const size = Math.min(8, width * 0.72)
  const room = Math.floor((height - start - 12) / (size * LETTER))
  const title = book.title.length > room ? `${book.title.slice(0, room - 1).trimEnd()}…` : book.title
  return (
    <>
      <rect {...place} fill={color} stroke="#0d0a08" strokeWidth="0.4" />
      {look === 1 && <rect x={x} y={y} width={width} height={11} fill={accent} />}
      {look === 2 && <rect x={x} y={y + height - 9} width={width} height={1.6} fill={accent} />}
      {look === 3 && <circle cx={x + width / 2} cy={y + height - 6} r={Math.min(2.6, width * 0.28)} fill={accent} />}
      <text className="drawn" fill={ink} fontSize={size} dominantBaseline="central" transform={`translate(${x + width / 2} ${y + start}) rotate(90)`}>
        {title}
      </text>
    </>
  )
}
