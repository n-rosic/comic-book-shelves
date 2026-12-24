const FLOOR = 1965
// Wall and floor reach far past the racks so they fill any screen shape.
const wide = { x: -6000, width: 14000 }

function plankLines() {
  let d = ''
  for (let y = FLOOR + 16, gap = 22; y < 4000; y += gap, gap *= 1.28) d += `M-6000 ${y}H8000`
  return d
}

/** Wall, skirting board, floor and the shadows the racks cast on them. */
export function Room() {
  return (
    <>
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="var(--wall)" />
      <rect {...wide} y={-6000} height={FLOOR + 6000} fill="url(#lamp)" />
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
