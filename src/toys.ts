import { CM, RACKS, type Rack } from './racks'
import toys from './toys.json'

// Cut from the photos, sizes in cm. Made by tools/cut-toys.py. They all stand on top of a rack.
export const TOYS = toys.map(({ id, name, rack, x, width, height }) => {
  const { x0, boards } = RACKS.find((r) => r.id === rack)!
  return {
    id,
    name,
    rack,
    place: { x: x0 + x * CM, y: boards[0] - height * CM, width: width * CM, height: height * CM },
  }
})

export const toysOn = (rack: Rack, level: number) => (level ? [] : TOYS.filter((toy) => toy.rack === rack.id))
