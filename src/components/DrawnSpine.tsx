import type { Book } from '../books'

const [WHITE, INK] = ['#f6f2ea', '#1b1a1a']
/** Colors of the spine, its title and its printed band, like those on the owner's shelves: many are black or white. */
const COLORS = [
  ['#191819', WHITE, '#c3262b'],
  ['#1d1c1f', '#e9c24a', '#e9c24a'],
  ['#ece7dc', INK, '#c3262b'],
  ['#a3211f', WHITE, INK],
  ['#17181b', WHITE, '#3f7fb5'],
  ['#1f3d66', WHITE, '#e8e2d6'],
  ['#222021', '#e06a3a', '#e06a3a'],
  ['#e3b32f', INK, INK],
  ['#f1eee7', INK, INK],
  ['#141415', '#d9d5cc', '#7d7a74'],
  ['#2d5a4a', WHITE, '#e3b32f'],
  ['#d8632b', WHITE, INK],
  ['#1a191b', WHITE, '#f1eee7'],
  ['#6fa3b8', INK, WHITE],
  ['#4b2c4f', WHITE, '#e3b32f'],
]

/** Room a letter takes, as a part of its size. */
const LETTER = 0.42

/** Stands in for a comic until its spine is photographed: a plain color with the title. */
export function DrawnSpine({ book, place }: { book: Book; place: { x: number; y: number; width: number; height: number } }) {
  const { x, y, width, height } = place
  const [color, ink, accent] = COLORS[Number(book.id) % COLORS.length]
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
