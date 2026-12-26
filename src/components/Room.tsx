import { memo } from 'react'
import { imageUrl } from '../images'

const FLOOR = 1965
const SKIRTING = 1899
// Wall and floor reach far past the racks so they fill any screen shape.
const wide = { x: -6000, width: 14000 }

const texture = (name: string) => `${import.meta.env.BASE_URL}room/${name}.webp`

/** The floor texture repeats sideways; this is the size of one piece. */
const BOARDS = { width: 3500, height: 1025 }

/** The plaster in pieces, as far as a very wide or a very tall screen shows. Plain pictures draw faster than a pattern. */
const PIECE = 640
const PLASTER = Array.from({ length: 11 * 9 }, (_, i) => [((i % 11) - 4) * PIECE, (Math.floor(i / 11) - 5) * PIECE])

/** White plaster wall, skirting board and pine floor like the owner's, and the shadows the racks cast on them. */
export const Room = memo(function Room() {
  return (
    <>
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="var(--wall)" />
      {PLASTER.map(([x, y]) => (
        // a hair wider than its place, so no line shows between two pieces
        <image key={`${x} ${y}`} href={texture('wall')} x={x} y={y} width={PIECE + 1} height={PIECE + 1} />
      ))}
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="url(#lamp)" />
      {/* the light comes from the upper left, so the racks darken the wall to their right */}
      <image href={texture('shadow-wall')} x={6} y={548} width={1720} height={1458} preserveAspectRatio="none" />
      <rect {...wide} y={SKIRTING - 10} height={12} fill="url(#contact)" opacity=".25" />
      <rect {...wide} y={SKIRTING} height={FLOOR - SKIRTING} fill="url(#skirting)" />
      <rect {...wide} y={FLOOR - 4} height={4} fill="#2b1708" opacity=".65" />
      <rect {...wide} y={FLOOR + BOARDS.height - 1} height={3000} fill="#b87a3d" />
      {[-2, -1, 0, 1].map((n) => (
        // a hair wider than its place, so no line shows between two pieces
        <image key={n} href={imageUrl('room/floor.webp')} x={-640 + n * BOARDS.width} y={FLOOR} width={BOARDS.width + 1} height={BOARDS.height} preserveAspectRatio="none" />
      ))}
      <rect {...wide} y={FLOOR} height={4000} fill="var(--night)" />
      <rect {...wide} y={FLOOR} height={70} fill="url(#drop)" opacity=".55" />
      <image href={texture('shadow-floor')} x={-40} y={1998.6} width={1764} height={88.8} preserveAspectRatio="none" />
      {/* the varnish mirrors a little of the racks */}
      <rect x={44} y={2088} width={1570} height={120} fill="url(#mirror)" opacity=".35" />
    </>
  )
})
