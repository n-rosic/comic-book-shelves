const [WHITE, INK] = ['#f6f2ea', '#1b1a1a']
/** Colors of the spine, its title and its printed band, like those on the owner's shelves: many are black or white. */
const COLORS = [
  ['#191819', WHITE, '#c3262b'],
  ['#1d1c1f', '#e9c24a', '#e9c24a'],
  ['#ece7dc', INK, '#c3262b'],
  ['#a3211f', WHITE, INK],
  ['#17181b', WHITE, '#3f7fb5'],
  ['#1f3d66', WHITE, '#e8e2d6'],
  ['#222021', '#e06a3a', '#e06a3a'],
  ['#e3b32f', INK, INK],
  ['#f1eee7', INK, INK],
  ['#141415', '#d9d5cc', '#7d7a74'],
  ['#2d5a4a', WHITE, '#e3b32f'],
  ['#d8632b', WHITE, INK],
  ['#1a191b', WHITE, '#f1eee7'],
  ['#6fa3b8', INK, WHITE],
  ['#4b2c4f', WHITE, '#e3b32f'],
]

/** Colors of a comic without a photo: of the spine, its title and its printed band. */
export const colorsOf = ({ id }: { id: string }) => COLORS[Number(id) % COLORS.length]
