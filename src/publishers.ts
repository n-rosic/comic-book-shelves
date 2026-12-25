import typedIn from '../data/original-publishers.json'

const ORIGINAL: Record<string, string> = typedIn

/**
 * Who published a comic first, before the edition on the shelf: Marvel, DC, Vertigo, Glénat...
 * Two names when they made it together. Goodreads doesn't have this, so it is kept by comic id
 * in data/original-publishers.json; a comic that is not there is not known yet.
 */
export const originalPublishers = (id: string) => ORIGINAL[id]?.split(' / ') ?? []
