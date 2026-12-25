import { LIP, levelBox, type Rack } from '../racks'

const LINES = [
  ['Vacancy!', 'Heroes welcome.'],
  ['I live here.', 'The rent is great.'],
  ['Invisible comics.', 'Extremely rare.'],
  ['The villain', 'took everything!'],
  ['To be', 'continued…'],
  ['Mind the gap.', "It's a plot hole."],
  ['Dust: issue #1.', 'Mint condition.'],
  ['Reserved for', 'the sequel.'],
]

const LEGS = [-1, 1]
  .flatMap((side) =>
    [-9, -3, 3, 9].map((y) => `M${side * 9} ${y * 0.6}Q${side * 20} ${y * 1.6 - 9} ${side * 24} ${y * 1.7 + 5}`),
  )
  .join('')

/** A spider with an opinion, on a zoomed-in level without comics. */
export function EmptyShelf({ rack, level, line }: { rack: Rack; level: number; line: number }) {
  const box = levelBox(rack, level)
  const x = box.x + 82
  // it hangs from the board above; on top of the rack there is none, so there it stands
  const y = level ? box.y + box.height * 0.52 : box.y + box.height - 21
  const bubble = { x: x + 48, y: y - 42, width: 214, height: 66 }
  const [first, second] = LINES[line % LINES.length]
  return (
    <g className="spider" pointerEvents="none">
      <g className={level ? 'swing' : undefined} style={{ transformOrigin: `${x}px ${box.y}px` }}>
        {level > 0 && <path d={`M${x} ${box.y - LIP * 0.2}V${y}`} stroke="#fff" strokeWidth="1.2" />}
        <g transform={`translate(${x} ${y})`}>
          <path d={LEGS} fill="none" stroke="#14100d" strokeWidth="2.6" strokeLinecap="round" />
          <circle r="14" fill="#14100d" />
          {[-5.5, 5.5].map((eye) => (
            <g key={eye}>
              <circle cx={eye} cy="-3" r="5" fill="#fff" />
              <circle cx={eye + 1.6} cy="-2.4" r="2.1" fill="#14100d" />
            </g>
          ))}
          <path d="M-4.5 6Q0 10 4.5 6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </g>
      <path
        d={`M${bubble.x + 14} ${bubble.y}h${bubble.width - 28}q14 0 14 14v${bubble.height - 28}q0 14 -14 14h${28 - bubble.width}q-14 0 -14 -14v-4l-16 -6l16 -10v${48 - bubble.height}q0 -14 14 -14z`}
        fill="#fff"
        stroke="#14100d"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <text x={bubble.x + bubble.width / 2} y={bubble.y + 28} textAnchor="middle">
        {first}
        <tspan x={bubble.x + bubble.width / 2} dy="23">
          {second}
        </tspan>
      </text>
    </g>
  )
}
