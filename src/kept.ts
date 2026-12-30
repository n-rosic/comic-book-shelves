import { useSyncExternalStore } from 'react'

/** Comics on each level, e.g. "left-1", left to right. */
export type Order = Record<string, string[]>

// Where the comics stand since a shelf was frozen in "move". Like the added comics,
// it stays in the browser: GitHub Pages can't save anything.
const KEY = 'comic-shelves-kept'

const isOrder = (order: unknown): order is Order =>
  typeof order === 'object' &&
  order !== null &&
  Object.values(order).every((ids) => Array.isArray(ids) && ids.every((id) => typeof id === 'string'))

function load(): Order | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return isOrder(saved) ? saved : null
  } catch {
    return null
  }
}

let kept = load()
const listeners = new Set<() => void>()

export const keptOrder = () => kept

/** Null puts every comic back in its first place. */
export function keepOrder(next: Order | null) {
  kept = next
  listeners.forEach((listener) => listener())
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // it lasts until the page closes
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Renders again whenever comics get a new place. */
export const useKept = () => useSyncExternalStore(subscribe, keptOrder)

/**
 * The real shelves after one is frozen: it gets exactly its comics from `moved`, and those that left it
 * go where they stand in `moved`. Moves between other shelves don't count until one of them is frozen.
 */
export function freezeShelf(real: Order, moved: Order, shelf: string): Order {
  const stays = new Set(moved[shelf])
  const left = new Set((real[shelf] ?? []).filter((id) => !stays.has(id)))
  const next = Object.fromEntries(Object.entries(real).map(([id, ids]) => [id, ids.filter((comic) => !stays.has(comic))]))
  next[shelf] = [...stays]
  for (const [id, ids] of Object.entries(moved)) {
    if (id === shelf) continue
    ids.forEach((comic, i) => {
      if (!left.has(comic)) return
      const list = (next[id] ??= [])
      const before = ids.slice(0, i).findLast((other) => list.includes(other))
      list.splice(before === undefined ? 0 : list.indexOf(before) + 1, 0, comic)
    })
  }
  return next
}
