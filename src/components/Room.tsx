import { memo } from 'react'
const FLOOR = 1965
const SKIRTING = 1899
// Wall and floor reach far past the racks so they fill any screen shape.
const wide = { x: -6000, width: 14000 }

const texture = (name: string) => `${import.meta.env.BASE_URL}room/${name}.webp`

/** The floor texture repeats sideways; this is the size of one piece. */
const BOARDS = { width: 3500, height: 1025 }

/** White plaster wall, skirting board and pine floor like the owner's, and the shadows the racks cast on them. */
export const Room = memo(function Room() {
  return (
    <>
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="var(--wall)" />
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="url(#plaster)" className="plaster" />
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="url(#lamp)" />
      {/* the light comes from the upper left, so the racks darken the wall to their right */}
      <rect x={70} y={612} width={1592} height={1330} fill="#2a211a" opacity=".3" filter="url(#soft)" />
      <rect {...wide} y={SKIRTING - 10} height={12} fill="url(#contact)" opacity=".25" />
      <rect {...wide} y={SKIRTING} height={FLOOR - SKIRTING} fill="url(#skirting)" />
      <rect {...wide} y={FLOOR - 4} height={4} fill="#2b1708" opacity=".65" />
      <rect {...wide} y={FLOOR + BOARDS.height - 1} height={3000} fill="#b87a3d" />
      {[-2, -1, 0, 1].map((n) => (
        // a hair wider than its place, so no line shows between two pieces
        <image key={n} href={texture('floor')} x={-640 + n * BOARDS.width} y={FLOOR} width={BOARDS.width + 1} height={BOARDS.height} preserveAspectRatio="none" />
      ))}
      <rect {...wide} y={FLOOR} height={4000} fill="var(--night)" />
      <rect {...wide} y={FLOOR} height={70} fill="url(#drop)" opacity=".55" />
      <rect x={24} y={2006} width={1636} height={74} fill="#1d0d03" opacity=".62" filter="url(#soft)" />
      {/* the varnish mirrors a little of the racks */}
      <rect x={44} y={2088} width={1570} height={120} fill="url(#mirror)" opacity=".35" />
    </>
  )
})
