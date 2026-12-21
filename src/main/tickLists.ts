/**
 * The lists to tick, on disk with the chats (`dati.json`, so in the copies and encrypted with them).
 * Every change comes from a click: the model only proposes, with the card «Add to the list».
 */
import { randomUUID } from 'crypto'
import { addToList, clearTicked, tickItem, untickAll, type TickList } from '../shared/tickList'
import { TICK_ITEM_MAX, TICK_ITEMS_MAX, TICK_LIST_NAME_MAX, TICK_PROPOSAL_MAX } from '../shared/limits'
import { fold } from '../shared/memorySearch'
import { reordered } from '../shared/reorder'
import { oneLine } from '../shared/validate'
import { persist } from './storage/disk'
import { data } from './storage/state'
import { getConversation, saveConversation } from './store'

/**
 * The lists.
 *
 * @returns them, empty when there are none
 */
export const getLists = (): TickList[] => data.lists ?? []

/**
 * Saves the lists.
 *
 * @param lists - the new lists
 */
function setLists(lists: TickList[]): void {
  data.lists = lists
  persist()
}

/**
 * Answers the card «Add to the list» of an answer: adds the things it proposed, or drops it.
 * ! The things come from the message, never from the page: a phone cannot add other ones this way.
 *
 * @param conversationId - the chat
 * @param messageId - the answer with the card
 * @param add - true to add, false to drop
 * @returns true when done; `full` when there is no room for a new list; false when there is no open card
 */
export function decideList(conversationId: string, messageId: string, add: boolean): true | false | 'full' {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  const proposal = message?.listProposal
  if (!conversation || !message || proposal?.state !== 'proposed') return false
  if (add) {
    const next = addToList(getLists(), proposal.list, proposal.items, randomUUID)
    if (!next) return 'full'
    setLists(next)
  }
  message.listProposal = { ...proposal, state: add ? 'added' : 'dropped' }
  saveConversation(conversation)
  return true
}

/**
 * Ticks or unticks one thing.
 *
 * @param listId - the list, not trusted
 * @param itemId - the thing, not trusted
 * @param done - true to tick it
 */
export const tickListItem = (listId: unknown, itemId: unknown, done: boolean): void =>
  setLists(tickItem(getLists(), oneLine(listId, 80), oneLine(itemId, 80), done))

/**
 * Adds one thing written by hand, making the list if needed.
 *
 * @param name - the name of the list, not trusted
 * @param text - the thing, not trusted
 * @returns false when there is no room for a new list
 */
export function addListItem(name: unknown, text: unknown): boolean {
  const next = addToList(getLists(), oneLine(name, TICK_LIST_NAME_MAX), [oneLine(text, TICK_ITEM_MAX)], randomUUID)
  if (!next) return false
  setLists(next)
  return true
}

/**
 * Adds several things at once, such as the ingredients of a recipe, making the list if needed.
 *
 * @param name - the name of the list, not trusted
 * @param texts - the things, not trusted
 * @param instead - things these take the place of, when they are still to do: the amounts for fewer people
 * @returns false when there is no room for a new list, or nothing to add
 */
export function addListItems(name: unknown, texts: unknown, instead: unknown = []): boolean {
  const all = (Array.isArray(texts) ? texts : []).map((text) => oneLine(text, TICK_ITEM_MAX)).filter(Boolean)
  const listName = oneLine(name, TICK_LIST_NAME_MAX)
  if (!all.length || !listName) return false
  const old = new Set(Array.isArray(instead) ? instead : [])
  let lists: TickList[] | null = getLists().map((list) =>
    old.size && fold(list.name) === fold(listName)
      ? { ...list, items: list.items.filter((item) => item.done || !old.has(item.text)) }
      : list
  )
  // A list takes `TICK_PROPOSAL_MAX` things at a time.
  for (let from = 0; lists && from < Math.min(all.length, TICK_ITEMS_MAX); from += TICK_PROPOSAL_MAX)
    lists = addToList(lists, listName, all.slice(from, from + TICK_PROPOSAL_MAX), randomUUID)
  if (!lists) return false
  setLists(lists)
  return true
}

/**
 * Takes away the ticked things of a list.
 *
 * @param listId - the list, not trusted
 */
export const clearListTicked = (listId: unknown): void => setLists(clearTicked(getLists(), oneLine(listId, 80)))

/**
 * Puts the things of a list in the order given.
 *
 * @param listId - the list, not trusted
 * @param order - the ids of the things
 */
export const orderListItems = (listId: unknown, order: string[]): void =>
  setLists(
    getLists().map((list) =>
      list.id === oneLine(listId, 80) ? { ...list, items: reordered(list.items, order) } : list
    )
  )

/**
 * Puts the lists themselves in the order given.
 *
 * @param order - the ids of the lists
 */
export const orderLists = (order: string[]): void => setLists(reordered(getLists(), order))

/**
 * Puts every thing of a list back to do.
 *
 * @param listId - the list, not trusted
 */
export const restartList = (listId: unknown): void => setLists(untickAll(getLists(), oneLine(listId, 80)))
