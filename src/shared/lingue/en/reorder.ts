// Putting things in order by dragging, or from the keyboard.
import type { Testi } from '../it'

export const reorder: Testi['reorder'] = {
  move: (name) => `Move “${name}”`,
  instructions: 'Press space to take the row, the arrows to move it, space again to leave it, Escape to cancel.',
  taken: (place, total) => `Row taken, place ${place} of ${total}.`,
  over: (place, total) => `Place ${place} of ${total}.`,
  left: (place, total) => `Left at place ${place} of ${total}.`,
  back: 'Put back where it was.'
}
