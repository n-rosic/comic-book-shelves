import { useEffect, useRef } from 'react'
import { FOOT, RACKS, levelBox } from './racks'

/** What the viewer is looking at: everything, one rack, or one level of a rack. */
export interface View {
  rack: number | null
  level: number | null
}

type Box = [x: number, y: number, width: number, height: number]

function boxFor({ rack, level }: View): Box {
  // The full view leaves floor below the racks for the buttons, however narrow the screen.
  if (rack === null) return [0, 340, 1659, Math.max(1925, FOOT - 320 + (76 * 1659) / window.innerWidth)]
  const r = RACKS[rack]
  if (level === null) return [r.x0 - 30, 350, r.x1 - r.x0 + 60, 1905]
  const top = level ? r.boards[level - 1] : levelBox(r, 0).y
  return [r.x0 - 14, top - 20, r.x1 - r.x0 + 28, r.boards[level] - top + 70]
}

/** Moves the SVG's viewBox to the current view. It bypasses React state so a zoom renders nothing. */
export function useCamera(view: View) {
  const svg = useRef<SVGSVGElement>(null)
  const box = useRef<Box | null>(null)

  useEffect(() => {
    let frame = 0
    const place = (next: Box) => {
      box.current = next
      svg.current?.setAttribute('viewBox', next.join(' '))
    }
    const from = box.current
    const to = boxFor(view)
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(to)
    } else {
      const start = performance.now()
      const tick = (now: number) => {
        const k = Math.min(1, Math.max(0, (now - start) / 480))
        const eased = 1 - (1 - k) ** 3
        place(from.map((v, i) => v + (to[i] - v) * eased) as Box)
        if (k < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    const onResize = () => {
      cancelAnimationFrame(frame)
      place(boxFor(view))
    }
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
    }
  }, [view])

  return svg
}
