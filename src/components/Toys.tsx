import { memo } from 'react'
import { imageUrl } from '../images'
import { TOYS } from '../toys'

/** The toys. One may stand across two racks, so they are painted after all racks. */
export const Toys = memo(function Toys() {
  return (
    <g pointerEvents="none">
      {/* their shadows on the metal edge */}
      {TOYS.map(({ id, place }) => (
        <rect key={id} x={place.x + place.width * 0.03} y={place.y + place.height - 0.5} width={place.width * 0.94} height={5} fill="url(#drop)" />
      ))}
      {TOYS.map(({ id, name, place }) => (
        <image key={id} {...place} href={imageUrl(`toys/${id}.webp`)} role="img" aria-label={name} />
      ))}
    </g>
  )
})
