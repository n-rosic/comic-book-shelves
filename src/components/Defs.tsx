import { DOTS, HALFTONE } from './halftone'

type Stop = [offset: number, color: string, opacity?: number]

function Gradient({ id, across = false, stops }: { id: string; across?: boolean; stops: Stop[] }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={across ? 1 : 0} y2={across ? 0 : 1}>
      {stops.map(([offset, color, opacity = 1]) => (
        <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
      ))}
    </linearGradient>
  )
}

/** Steel, wood and light used by the rest of the drawing. */
export function Defs() {
  return (
    <defs>
      <Gradient id="lip" stops={[[0, '#dfe3e4'], [0.3, '#b4babd'], [0.75, '#8d9497'], [1, '#666c70']]} />
      <Gradient id="post" across stops={[[0, '#d3d8da'], [0.18, '#aeb4b7'], [0.7, '#9aa1a4'], [1, '#6f7579']]} />
      <Gradient id="rear" across stops={[[0, '#7f8588'], [1, '#575c5f']]} />
      <Gradient id="under" stops={[[0, '#3f4447'], [1, '#777e81']]} />
      <Gradient id="deck" stops={[[0, '#7d8487'], [1, '#c3c9cb']]} />
      <Gradient id="shade" stops={[[0, '#120d0a', 0.5], [0.4, '#120d0a', 0.22], [1, '#120d0a', 0.1]]} />
      <Gradient id="drop" stops={[[0, '#000', 0.45], [1, '#000', 0]]} />
      <Gradient id="round" across stops={[[0, '#000', 0.35], [0.12, '#fff', 0.07], [0.8, '#000', 0], [1, '#000', 0.4]]} />
      <Gradient id="contact" stops={[[0, '#000', 0], [1, '#000', 0.5]]} />
      <Gradient id="plank" stops={[[0, 'var(--floor2)'], [0.35, 'var(--floor)'], [1, 'var(--floor)']]} />
      <radialGradient id="lamp" gradientUnits="userSpaceOnUse" cx="836" cy="250" r="1500">
        <stop offset="0" stopColor="var(--glow)" />
        <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="bolt" cx=".35" cy=".3">
        <stop offset="0" stopColor="#f7f9f9" />
        <stop offset="1" stopColor="#82898c" />
      </radialGradient>
      <pattern id="halftone" y={HALFTONE.y} width={HALFTONE.width} height={HALFTONE.height} patternUnits="userSpaceOnUse">
        {DOTS.map(({ x, y, r }) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill="var(--dot)" />
        ))}
      </pattern>
      <pattern id="zinc" width="58" height="46" patternUnits="userSpaceOnUse">
        <path d="M0 0l17 5 8 14-15 9L0 20zM30 24l19-8 9 12-12 16-14-5z" fill="#fff" opacity=".08" />
        <path d="M25 0l20 3 4 11-19 8zM4 30l15-4 9 12-12 8H0z" fill="#20282c" opacity=".05" />
      </pattern>
      <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="16" />
      </filter>
    </defs>
  )
}
