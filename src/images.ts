/** A phone gets the small copies made by tools/make-small.py: it can't show more, and the full ones slow it down. */
const PHONE = Math.min(window.screen.width, window.screen.height) <= 500 && matchMedia('(pointer: coarse)').matches

/** Address of a picture that has a small copy, e.g. "spines/123.webp". */
export const imageUrl = (path: string) => `${import.meta.env.BASE_URL}${PHONE ? 'small/' : ''}${path}`
