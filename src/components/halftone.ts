/** Rows of printed dots on the wall that grow towards the floor. */
const STEP = 26
const ROWS = 50

export const HALFTONE = { y: 1905 - ROWS * STEP, width: STEP, height: ROWS * STEP }

export const DOTS = Array.from({ length: ROWS }, (_, row) => {
  const r = 1 + (row / ROWS) * 9.5
  const y = (row + 0.5) * STEP
  // every other row is moved by half a step, so its dot is cut by the edges of the pattern
  return (row % 2 ? [0, STEP] : [STEP / 2]).map((x) => ({ x, y, r }))
}).flat()
