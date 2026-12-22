/**
 * An order put by hand, by dragging: the things of a list, the lists, the projects, the pinned chats.
 */
import { TICK_ITEMS_MAX } from './limits'
import { isText } from './validate'

/** What can be put in order. */
export const ORDER_KINDS = ['items', 'lists', 'projects', 'pinned'] as const
export type OrderKind = (typeof ORDER_KINDS)[number]

/**
 * Puts some things in a new order among the places they already have. What is not named stays where it is: a thing
 * added meanwhile from another screen, or one that does not move, is never lost.
 *
 * @param items - the things now
 * @param order - the ids in the new order, not trusted
 * @returns the same things, in the new order
 * @example reordered([{ id: 'a' }, { id: 'b' }, { id: 'c' }], ['c', 'a']) // c, b, a
 */
export function reordered<Item extends { id: string }>(items: Item[], order: string[]): Item[] {
  const moving = [...new Set(order)].flatMap((id) => items.find((item) => item.id === id) ?? [])
  const places = new Set(moving.map((item) => item.id))
  let next = 0
  return items.map((item) => (places.has(item.id) ? moving[next++] : item))
}

/**
 * Reads the order of a request: ids separated by commas.
 *
 * @param value - what the request says
 * @returns the ids, none when it is not a text
 */
export const orderFrom = (value: unknown): string[] =>
  isText(value) ? value.split(',').filter(Boolean).slice(0, TICK_ITEMS_MAX) : []
