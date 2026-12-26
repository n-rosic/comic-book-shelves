import { useSyncExternalStore } from 'react'

/**
 * A phone held sideways. The same condition is in index.css. The smallest width keeps out an upright phone
 * whose keyboard is open, as that also leaves a wide and low window.
 */
const query = matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:560px) and (pointer:coarse)')

export const isTurned = () => query.matches

const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Draws the component again when the phone is turned. */
export const useTurned = () => useSyncExternalStore(subscribe, isTurned)
