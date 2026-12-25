import { HALFTONE } from './halftone'

const FLOOR = 1965
// Wall and floor reach far past the racks so they fill any screen shape.
const wide = { x: -6000, width: 14000 }

function plankLines() {
  let d = ''
  for (let y = FLOOR + 16, gap = 22; y < 4000; y += gap, gap *= 1.28) d += `M-6000 ${y}H8000`
  return d
}

/** Rays from behind the racks, as on a comic cover. */
const RAYS = Array.from({ length: 18 }, (_, i) => {
  const [a, b] = [i + 0.25, i + 0.75].map((n) => (n * Math.PI) / 9)
  return `M836 1150L${836 + 8000 * Math.cos(a)} ${1150 + 8000 * Math.sin(a)}L${836 + 8000 * Math.cos(b)} ${1150 + 8000 * Math.sin(b)}Z`
}).join('')

/** The title painted on the wall, above the toys on top of the racks. */
function Masthead({ visible }: { visible: boolean }) {
  return (
    <g className="masthead" opacity={visible ? 1 : 0} aria-hidden="true">
      <text x={837} y={377} className="shadow">My comic shelves</text>
      <text x={830} y={370}>My comic shelves</text>
    </g>
  )
}

/** Wall, skirting board, floor and the shadows the racks cast on them. */
export function Room({ masthead }: { masthead: boolean }) {
  return (
    <>
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="var(--wall)" />
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="url(#lamp)" />
      <path d={RAYS} fill="var(--ray)" />
      <rect {...wide} y={HALFTONE.y} height={HALFTONE.height} fill="url(#halftone)" />
      <Masthead visible={masthead} />
      <rect x={66} y={600} width={1572} height={1330} fill="#1a0f08" opacity=".3" filter="url(#soft)" />
      <rect {...wide} y={1905} height={60} fill="var(--base)" />
      <rect {...wide} y={1905} height={3} fill="#fff" opacity=".4" />
      <rect {...wide} y={FLOOR - 5} height={5} fill="#000" opacity=".3" />
      <rect {...wide} y={FLOOR} height={4000} fill="var(--floor)" />
      <rect {...wide} y={FLOOR} height={330} fill="url(#plank)" />
      <path d={plankLines()} stroke="var(--floor2)" strokeWidth="2.5" opacity=".75" />
      <rect x={30} y={2030} width={1596} height={66} fill="#120802" opacity=".5" filter="url(#soft)" />
    </>
  )
}
