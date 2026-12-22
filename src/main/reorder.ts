/**
 * Saves an order put by hand on lists, projects or pinned chats.
 */
import { projectsOf } from '../shared/notebooks'
import { orderFrom, reordered } from '../shared/reorder'
import { compareChats } from '../shared/retention'
import { persist } from './storage/disk'
import { data } from './storage/state'
import { getSettings, updateSettings } from './store'
import { orderListItems, orderLists } from './tickLists'

/**
 * Gives the pinned chats their places.
 *
 * @param order - their ids, first one on top
 */
function orderPinned(order: string[]): void {
  for (const chat of data.conversations) {
    const place = order.indexOf(chat.id)
    if (chat.fissata && place >= 0) chat.pinOrder = place
  }
  data.conversations.sort(compareChats)
  persist()
}

/**
 * Puts things in the order given. Nothing is added or taken away: unknown ids are ignored.
 *
 * @param kind - what: `items` (of the list `listId`), `lists`, `projects` or `pinned`; anything else does nothing
 * @param ids - the ids in the new order, separated by commas, not trusted
 * @param listId - the list, for `items`
 */
export function putInOrder(kind: unknown, ids: unknown, listId?: unknown): void {
  const order = orderFrom(ids)
  if (kind === 'items') orderListItems(listId, order)
  else if (kind === 'lists') orderLists(order)
  else if (kind === 'pinned') orderPinned(order)
  else if (kind === 'projects') {
    const { quaderni: notebooks } = getSettings()
    // ! The base project is not among the folders: without `personale` it is the first of the list, so it stays put.
    const folders = new Set(projectsOf(notebooks).map((project) => project.id))
    updateSettings({
      quaderni: reordered(
        notebooks,
        order.filter((id) => folders.has(id))
      )
    })
  }
}
