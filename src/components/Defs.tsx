import { memo } from 'react'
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
export const Defs = memo(function Defs() {
  return (
    <defs>
      <Gradient id="rear" across stops={[[0, '#a2a8aa'], [0.5, '#858b8d'], [1, '#64696b']]} />
      <Gradient id="under" stops={[[0, '#2c2f31'], [0.6, '#54595b'], [1, '#7d8486']]} />
      <Gradient id="deck" stops={[[0, '#6f7577'], [0.5, '#a5abad'], [1, '#d0d5d6']]} />
      <Gradient id="shade" stops={[[0, '#17120e', 0.52], [0.3, '#17120e', 0.22], [1, '#17120e', 0.1]]} />
      <Gradient id="drop" stops={[[0, '#000', 0.45], [1, '#000', 0]]} />
      <Gradient id="round" across stops={[[0, '#000', 0.35], [0.12, '#fff', 0.07], [0.8, '#000', 0], [1, '#000', 0.4]]} />
      <Gradient id="contact" stops={[[0, '#000', 0], [1, '#000', 0.5]]} />
      <Gradient id="skirting" stops={[[0, 'var(--base)'], [0.05, '#fff'], [0.1, 'var(--base)'], [0.2, 'var(--base)'], [0.23, 'var(--base2)'], [0.28, 'var(--base)'], [0.92, 'var(--base)'], [1, 'var(--base2)']]} />
      <Gradient id="fold" across stops={[[0, '#fff', 0.55], [0.05, '#fff', 0.12], [0.12, '#fff', 0], [0.86, '#000', 0], [0.95, '#000', 0.14], [1, '#000', 0.42]]} />
      <Gradient id="edge" stops={[[0, '#fff', 0.85], [0.08, '#fff', 0.25], [0.16, '#fff', 0], [0.78, '#000', 0], [0.92, '#000', 0.2], [1, '#000', 0.5]]} />
      <Gradient id="side" across stops={[[0, '#000', 0.4], [1, '#000', 0]]} />
      <Gradient id="mirror" stops={[[0, '#d9dde0', 0.35], [1, '#d9dde0', 0]]} />
      <radialGradient id="lamp" gradientUnits="userSpaceOnUse" cx="836" cy="250" r="1500">
        <stop offset="0" stopColor="var(--glow)" />
        <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="bolt-shadow">
        <stop offset=".55" stopColor="#15181a" stopOpacity=".6" />
        <stop offset="1" stopColor="#15181a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="bolt-face" x1=".2" y1="0" x2=".8" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".2" />
        <stop offset="1" stopColor="#000" stopOpacity=".14" />
      </linearGradient>
      {/* the steel of the posts, for the bolts; from the middle of the picture, so it doesn't line up with the post behind */}
      <pattern id="zinc" width="16" height="16" x="-8" y="-8" patternUnits="userSpaceOnUse">
        <image href={`${import.meta.env.BASE_URL}room/post.webp`} x="-4" y="-160" width="24.128" height="377" preserveAspectRatio="none" />
      </pattern>
      <pattern id="plaster" width="640" height="640" patternUnits="userSpaceOnUse">
        <image href={`${import.meta.env.BASE_URL}room/wall.webp`} width="640" height="640" />
      </pattern>
      <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="16" />
      </filter>
    </defs>
  )
})
