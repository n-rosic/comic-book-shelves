/** Points of a jagged comic burst around 0,0. Every other point is pulled in; the reach varies so it looks hand drawn. */
function burst(spikes: number, rx: number, ry: number) {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const angle = (i * Math.PI) / spikes
    const reach = i % 2 ? 0.74 : 0.9 + 0.1 * Math.cos(i * 2.4)
    return `${(rx * reach * Math.cos(angle)).toFixed(1)},${(ry * reach * Math.sin(angle)).toFixed(1)}`
  }).join(' ')
}

const WIDE = burst(17, 100, 100)
const SOUND = burst(12, 46, 30)

/** The burst behind a button; it stretches to the button's shape. */
export function BurstBack() {
  return (
    <svg className="burst" viewBox="-100 -100 200 200" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={WIDE} />
    </svg>
  )
}

const SOUNDS = ['POW!', 'BAM!', 'ZAP!', 'WHAM!', 'KRAK!', 'BOOM!', 'THWACK!', 'KAPOW!']

/** The sound a comic makes when it is pulled off the shelf. It fades by itself. */
export function SoundEffect({ x, y, n }: { x: number; y: number; n: number }) {
  const word = SOUNDS[n % SOUNDS.length]
  return (
    <g transform={`translate(${x} ${y}) rotate(${n % 2 ? 7 : -9})`} pointerEvents="none" aria-hidden="true">
      <g className="sound">
        <polygon points={SOUND} />
        <text textAnchor="middle" dominantBaseline="central" fontSize={word.length > 5 ? 16 : 20}>
          {word}
        </text>
      </g>
    </g>
  )
}
