import { useEffect, useState } from 'react'
import { LevelStepper, RackPicker } from './components/Controls'
import { Defs } from './components/Defs'
import { RackBack, RackFront } from './components/Rack'
import { Room } from './components/Room'
import { LAST_LEVEL, RACKS } from './racks'
import { useCamera, type View } from './useCamera'

const EVERYTHING: View = { rack: null, level: null }

const STEPS: Record<string, [rack: number, level: number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

export default function App() {
  const [view, setView] = useState(EVERYTHING)
  const svg = useCamera(view)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setView(EVERYTHING)
      const step = STEPS[e.key]
      if (!step || view.rack === null || view.level === null) return
      e.preventDefault()
      const rack = view.rack + step[0]
      const level = view.level + step[1]
      if (rack in RACKS && level >= 0 && level <= LAST_LEVEL) setView({ rack, level })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [view])

  const open = (rack: number, level: number) =>
    setView(view.rack === rack && view.level === level ? EVERYTHING : { rack, level })

  return (
    <>
      <svg
        ref={svg}
        preserveAspectRatio={view.level === null ? 'xMidYMax meet' : 'xMidYMid meet'}
        role="group"
        aria-label="Three steel shelving racks"
        onClick={() => view.rack !== null && setView(EVERYTHING)}
      >
        <Defs />
        <Room />
        {/* every rack's back is painted before any rack's front */}
        {RACKS.map((rack, i) => (
          <RackBack key={rack.id} rack={rack} onOpen={(level) => open(i, level)} />
        ))}
        {RACKS.map((rack) => (
          <RackFront key={rack.id} rack={rack} />
        ))}
      </svg>
      <h1 className={view.rack === null ? undefined : 'hidden'}>My comic shelves</h1>
      <RackPicker view={view} onChange={setView} />
      <LevelStepper view={view} onChange={setView} />
    </>
  )
}
