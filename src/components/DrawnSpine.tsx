import type { Book } from '../books'

const COLORS = ['#8f1d21', '#1f3a5f', '#2f4a36', '#5b2a4e', '#2b2b2e', '#7a4a1e', '#1d5560', '#4a3b6b']

/** Room a letter takes, as a part of its size. */
const LETTER = 0.42

/** Stands in for a comic until its spine is photographed: a plain color with the title. */
export function DrawnSpine({ book, place }: { book: Book; place: { x: number; y: number; width: number; height: number } }) {
  const { x, y, width, height } = place
  const size = Math.min(8, width * 0.72)
  const room = Math.floor((height - 10) / (size * LETTER))
  const title = book.title.length > room ? `${book.title.slice(0, room - 1).trimEnd()}…` : book.title
  return (
    <>
      <rect {...place} fill={COLORS[Number(book.id) % COLORS.length]} stroke="#0d0a08" strokeWidth="0.4" />
      <text className="drawn" fontSize={size} dominantBaseline="central" transform={`translate(${x + width / 2} ${y + 5}) rotate(90)`}>
        {title}
      </text>
    </>
  )
}
