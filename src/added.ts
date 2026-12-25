import { useSyncExternalStore } from 'react'

/** A comic put on a shelf by hand, on the website. */
export interface Added {
  id: string
  /** level it stands on, e.g. "left-1" */
  shelf: string
  /** the comic to its left, or null for the first place */
  after: string | null
}

// GitHub Pages can't save anything, so these stay in the browser until they are
// written into data/shelf-order.json.
const KEY = 'added-comics'

const isAdded = (a: Partial<Added> | null): a is Added =>
  typeof a?.id === 'string' && typeof a.shelf === 'string' && (a.after === null || typeof a.after === 'string')

function load(): readonly Added[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter(isAdded) : []
  } catch {
    return []
  }
}

let added = load()
const listeners = new Set<() => void>()

export const addedComics = () => added

/** Returns false when the browser did not let us save; the comic then stays until the page closes. */
function save(next: readonly Added[]) {
  added = next
  listeners.forEach((listener) => listener())
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

export const addComic = (comic: Added) => save([...added, comic])

/** Takes a comic off again; one that stood after it moves to the comic before it. */
export function removeComic(id: string) {
  const gone = added.find((comic) => comic.id === id)
  if (!gone) return
  save(added.filter((comic) => comic !== gone).map((comic) => (comic.after === id ? { ...comic, after: gone.after } : comic)))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Renders again whenever a comic is added or removed. */
export const useAdded = () => useSyncExternalStore(subscribe, addedComics)
