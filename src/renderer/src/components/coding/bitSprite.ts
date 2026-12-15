// Bit, the pixel ghost of the Coding mode: how one frame is drawn from what is happening around it.
// Pure functions on a grid of colour letters, so the drawing can be tested without a screen.

/** Width and height of the canvas, in pixels of the drawing (Bit sits in the middle, the rest is for particles). */
export const BIT_W = 34
export const BIT_H = 30

/** A grid of colour letters; `.` is empty. */
export type Grid = string[][]

/** What Bit reacts to in one frame. */
export type BitState = {
  /** Frame number, about ten per second. */
  f: number
  /** Where the pointer is, one step per axis. */
  look: { dx: -1 | 0 | 1; dy: -1 | 0 | 1 }
  /** The pointer is close. */
  near: boolean
  /** The pointer is on Bit. */
  over: boolean
  /** The pointer moved fast nearby: Bit gets scared. */
  fast: boolean
  /** Nothing happened for a while: Bit sleeps. */
  sleep: boolean
  /** Something is being written in the message box. */
  typing: boolean
  /** Frames since the last click on Bit. */
  age: number
  blink: boolean
}

/** A pixel or a small drawing that flies away and fades. */
export type Particle = { x: number; y: number; kind: string; vx: number; vy: number; life: number }

/** Adds a particle at a place of the canvas. */
export type Spawn = (x: number, y: number, kind: string, vx: number, vy: number, life: number) => void

/** The still frame: what «Less motion» shows. */
export const STILL: BitState = {
  f: 0,
  look: { dx: 0, dy: 0 },
  near: false,
  over: false,
  fast: false,
  sleep: false,
  typing: false,
  age: 99,
  blink: false
}

/** The small drawings particles can be. */
const GLYPH: Record<string, string[]> = {
  Z: ['ssss', '..s.', '.s..', 'ssss'],
  heart: ['m.m', 'mmm', '.m.'],
  star: ['.y.', 'yyy', '.y.'],
  note: ['.yy', '.y.', 'yy.']
}

const GHOST = [
  '......kkkk......',
  '....kkwwwwkk....',
  '...kwwwwwwwwk...',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..'
]
const HEM = [
  ['..kwwkkwwkkwwk..', '..kkk..kk..kkk..'],
  ['..kwkkwwkkwwkk..', '..kk..kk..kk....']
]

/**
 * An empty grid.
 *
 * @param w - width
 * @param h - height
 * @returns the grid
 */
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill('.'))

/**
 * Colours one pixel, if it is inside the grid.
 *
 * @param g - the grid
 * @param x - column
 * @param y - row
 * @param c - the colour letter
 */
function put(g: Grid, x: number, y: number, c: string): void {
  const col = Math.round(x)
  const row = Math.round(y)
  if (row >= 0 && row < g.length && col >= 0 && col < g[0].length) g[row][col] = c
}

/**
 * Draws rows of letters at a place; `.` leaves what is under it.
 *
 * @param g - the grid
 * @param x - left column
 * @param y - top row
 * @param rows - the drawing
 */
function stamp(g: Grid, x: number, y: number, rows: string[]): void {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== '.') put(g, x + i, y + j, row[i])
  })
}

/**
 * Colours a rectangle.
 *
 * @param g - the grid
 * @param x - left column
 * @param y - top row
 * @param w - width
 * @param h - height
 * @param c - the colour letter
 */
function fill(g: Grid, x: number, y: number, w: number, h: number, c: string): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c)
}

/**
 * Where Bit's body is this frame: it floats, comes towards the pointer, flees when scared, jumps when clicked.
 *
 * @param st - the frame
 * @returns the top-left corner of the body
 */
function placeOf(st: BitState): { ox: number; oy: number } {
  let ox = 9
  let oy = 11
  if (st.f > 0) oy += st.sleep ? 2 : [0, 0, -1, -1][Math.floor(st.f / 3) % 4]
  if (st.fast) ox += (st.f % 2 ? 1 : -1) - st.look.dx * 2
  else if (st.near && !st.sleep) ox += st.look.dx
  if (st.age < 6) oy += [-1, -2, -3, -3, -2, -1][st.age]
  return { ox, oy }
}

/**
 * The eyes, the cheeks, the microphone and the mouth, as the frame asks.
 *
 * @param g - the grid
 * @param st - the frame
 * @param at - draws one pixel relative to the body
 * @param view - which side Bit shows while spinning
 */
function face(g: Grid, st: BitState, at: (x: number, y: number, c: string) => void, view: string): void {
  const shift = view === 'right' ? 2 : view === 'left' ? -2 : 0
  const front = view === 'front'
  for (const ex of front ? [5, 9] : view === 'right' ? [9] : [5]) {
    const x = ex + shift + (front && !st.fast ? st.look.dx : 0)
    const y = 3 + (front && !st.fast ? st.look.dy : 0)
    if (st.sleep || st.blink) {
      at(x, y + 2, 'K')
      at(x + 1, y + 2, 'K')
    } else if (st.over || st.age < 10) {
      at(x, y + 1, 'K')
      at(x + 1, y + 1, 'K')
      at(ex === 5 ? x - 1 : x + 2, y + 2, 'K')
    } else {
      for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) at(x + i, y + j, 'K')
      if (st.fast) {
        at(x, y + 1, 'w')
        at(x + 1, y + 1, 'w')
      } else at(x, y, 'w')
    }
  }
  if (!front) return
  at(3, 7, 'k')
  at(4, 7, 'r')
  at(4, 6, 'm')
  at(11, 6, 'm')
  if (st.over || st.age < 10)
    for (const [x, y, c] of [
      [7, 6, 'K'],
      [8, 6, 'K'],
      [7, 7, 'r'],
      [8, 7, 'r']
    ] as const)
      at(x, y, c)
  else if (st.fast)
    for (const [x, y] of [
      [6, 7],
      [7, 6],
      [8, 7],
      [9, 6]
    ])
      at(x, y, 'K')
  else if (!st.sleep) {
    at(7, 7, 'K')
    at(8, 7, 'K')
  }
}

/**
 * The game pad Bit holds; while something is written its buttons blink and it shakes.
 *
 * @param g - the grid
 * @param st - the frame
 * @param ox - left of the body
 * @param oy - top of the body
 */
function pad(g: Grid, st: BitState, ox: number, oy: number): void {
  const odd = st.f % 2 === 1
  const y = oy + 8 + (st.typing && odd ? 1 : 0) + (st.sleep ? 1 : 0)
  stamp(g, ox + 3, y, [
    '.kkkkkkkk.',
    `kGGKGGG${st.typing && !odd ? 'w' : 'y'}Gk`,
    `kGKKKG${st.typing && odd ? 'm' : 'r'}GGk`,
    'kGGKGGGGGk',
    '.kk....kk.'
  ])
}

/**
 * Draws one frame of Bit and adds the particles it gives off.
 *
 * @param st - what is happening
 * @param spawn - adds a particle
 * @returns the grid and how see-through Bit is (scared, half)
 */
export function drawBit(st: BitState, spawn: Spawn): { grid: Grid; opacity: number } {
  const g = blank(BIT_W, BIT_H)
  fill(g, 12, BIT_H - 2, 10, 1, 'h')
  const { ox, oy } = placeOf(st)
  const view = st.age < 6 ? ['right', 'back', 'left', 'front', 'right', 'front'][st.age] : 'front'
  /** Paints one pixel of the sprite, relative to its origin. */
  const at = (x: number, y: number, c: string) => put(g, ox + x, oy + y, c)
  stamp(g, ox, oy, GHOST)
  stamp(g, ox, oy + 12, HEM[Math.floor(st.f / 2) % 2])
  // Headphones: the band over the head and the two cups.
  for (let x = 5; x <= 10; x++) at(x, -1, 'p')
  for (const [x, y] of [
    [4, 0],
    [11, 0],
    [3, 1],
    [12, 1],
    [2, 2],
    [13, 2]
  ])
    at(x, y, 'p')
  fill(g, ox + 1, oy + 3, 2, 4, 'p')
  fill(g, ox + 13, oy + 3, 2, 4, 'p')
  fill(g, ox, oy + 3, 1, 4, 'k')
  fill(g, ox + 15, oy + 3, 1, 4, 'k')
  if (view !== 'back') face(g, st, at, view)
  if (view === 'front') pad(g, st, ox, oy)
  if (st.over && st.f % 6 === 0) spawn(ox + 14, oy - 2, 'heart', 0.25, -0.5, 8)
  if (st.fast && st.f % 3 === 0) spawn(ox + 14, oy + 1, 'l', 0.2, 0.6, 4)
  if (st.age === 0)
    for (const [vx, vy] of [
      [-1, -0.6],
      [1, -0.6],
      [-0.7, 0.4],
      [0.7, 0.4],
      [0, -1]
    ])
      spawn(ox + 7, oy + 5, 'star', vx, vy, 6)
  if (st.typing && st.f % 5 === 0) spawn(ox + 1, oy, 'note', -0.3, -0.5, 8)
  if (st.sleep && st.f % 14 === 0) spawn(ox + 13, oy - 1, 'Z', 0.25, -0.35, 14)
  return { grid: g, opacity: st.fast ? 0.55 : 1 }
}

/**
 * Moves the particles one step, drops the spent ones and draws the rest on the grid.
 *
 * @param g - the grid of the frame
 * @param parts - the particles, changed in place
 * @returns the particles still alive
 */
export function drawParticles(g: Grid, parts: Particle[]): Particle[] {
  const alive = parts.filter((part) => (part.life -= 1) > 0)
  for (const part of alive) {
    part.x += part.vx
    part.y += part.vy
    if (GLYPH[part.kind]) stamp(g, part.x, part.y, GLYPH[part.kind])
    else put(g, part.x, part.y, part.kind)
  }
  return alive
}

/**
 * Turns a grid into rectangles, one per run of the same colour on a row.
 *
 * @param g - the grid
 * @returns the rectangles, with the colour letter
 * @example runsOf([['k', 'k', '.']]) // [{ x: 0, y: 0, w: 2, c: 'k' }]
 */
export function runsOf(g: Grid): { x: number; y: number; w: number; c: string }[] {
  const runs: { x: number; y: number; w: number; c: string }[] = []
  g.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const c = row[x]
      let end = x + 1
      while (end < row.length && row[end] === c) end++
      if (c !== '.') runs.push({ x, y, w: end - x, c })
      x = end
    }
  })
  return runs
}
