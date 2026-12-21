/**
 * Lists to tick: shopping, things to do. They stay in the data file, with copies and encryption like the
 * chats, and can be ticked from the phone. The model only proposes items with a card «Add to the list»:
 * they go in with the click. Logic only, with no Electron and no DOM.
 */
import { TICK_ITEM_MAX, TICK_ITEMS_MAX, TICK_LIST_NAME_MAX, TICK_LISTS_MAX, TICK_PROPOSAL_MAX } from './limits'
import { fold } from './memorySearch'
import { isObject, oneLine } from './validate'

/** The name of the tool the model calls. */
export const LIST_TOOL = 'proponi_lista'

/** One thing on a list. ! Stored on disk: the names do not change. */
export type TickItem = { id: string; text: string; done: boolean; addedAt: number }

/** A list with its name. ! Stored on disk: the names do not change. */
export type TickList = { id: string; name: string; items: TickItem[] }

/** What a card under an answer proposes, and what became of it. ! Stored with the message. */
export type ListProposal = { list: string; items: string[]; state: 'proposed' | 'added' | 'dropped' }

/**
 * Items written by the model or by a person, one line each, without empty or repeated ones.
 *
 * @param value - a list of texts, not trusted
 * @param max - how many to keep
 * @returns the clean texts
 */
function cleanTexts(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value) {
    const text = oneLine(item, TICK_ITEM_MAX)
    if (text && !out.some((known) => fold(known) === fold(text))) out.push(text)
    if (out.length === max) break
  }
  return out
}

/**
 * The lists read from disk or a copy, keeping only the well-formed ones.
 *
 * @param value - what was stored, not trusted
 * @returns at most `TICK_LISTS_MAX` lists
 */
export function readTickLists(value: unknown): TickList[] {
  if (!Array.isArray(value)) return []
  const out: TickList[] = []
  for (const raw of value) {
    if (!isObject(raw)) continue
    const id = oneLine(raw.id, 80)
    const name = oneLine(raw.name, TICK_LIST_NAME_MAX)
    if (!id || !name || out.some((list) => list.id === id)) continue
    const items = (Array.isArray(raw.items) ? raw.items : [])
      .filter(isObject)
      .map((item) => ({
        id: oneLine(item.id, 80),
        text: oneLine(item.text, TICK_ITEM_MAX),
        done: item.done === true,
        addedAt: Number.isFinite(item.addedAt) ? Number(item.addedAt) : 0
      }))
      .filter((item) => item.id && item.text)
      .slice(0, TICK_ITEMS_MAX)
    out.push({ id, name, items })
    if (out.length === TICK_LISTS_MAX) break
  }
  return out
}

/**
 * What the model proposes, or what is wrong with it, said so the model can fix it.
 *
 * @param args - the arguments of the call, not trusted
 * @returns the proposal, or an error in Italian for the model
 * @example listFromArgs({ lista: 'Spesa', cose: ['latte', 'pane'] }) // { list: 'Spesa', items: ['latte', 'pane'], state: 'proposed' }
 */
export function listFromArgs(args: Record<string, unknown>): ListProposal | { error: string } {
  const list = oneLine(args.lista, TICK_LIST_NAME_MAX)
  const items = cleanTexts(args.cose, TICK_PROPOSAL_MAX)
  if (!list) return { error: 'manca il nome della lista (per esempio «Spesa»).' }
  if (!items.length) return { error: 'mancano le cose da aggiungere.' }
  return { list, items, state: 'proposed' }
}

/**
 * The proposal saved on a message, only when well formed: it comes from disk or a copy.
 *
 * @param value - what was stored, not trusted
 * @returns the proposal, or nothing
 */
export function listProposalFrom(value: unknown): ListProposal | undefined {
  if (!isObject(value)) return undefined
  const list = oneLine(value.list, TICK_LIST_NAME_MAX)
  const items = cleanTexts(value.items, TICK_PROPOSAL_MAX)
  const state = value.state === 'added' || value.state === 'dropped' ? value.state : 'proposed'
  return list && items.length ? { list, items, state } : undefined
}

/**
 * Adds things to a list, making the list when there is none with that name (case and accents ignored).
 * A thing already there and not ticked is not added twice; one already ticked comes back unticked.
 *
 * @param lists - the lists now
 * @param name - the name of the list
 * @param texts - the things to add
 * @param newId - makes an id
 * @returns the new lists, or null when there is no room for a new list
 */
export function addToList(lists: TickList[], name: string, texts: string[], newId: () => string): TickList[] | null {
  const clean = cleanTexts(texts, TICK_PROPOSAL_MAX)
  const listName = oneLine(name, TICK_LIST_NAME_MAX)
  if (!listName || !clean.length) return lists
  const found = lists.find((list) => fold(list.name) === fold(listName))
  if (!found && lists.length >= TICK_LISTS_MAX) return null
  const list = found ?? { id: newId(), name: listName, items: [] }
  let items = [...list.items]
  for (const text of clean) {
    const same = items.find((item) => fold(item.text) === fold(text))
    if (same) items = items.map((item) => (item === same ? { ...item, done: false } : item))
    else if (items.length < TICK_ITEMS_MAX) items.push({ id: newId(), text, done: false, addedAt: Date.now() })
  }
  const next = { ...list, items }
  return found ? lists.map((item) => (item === found ? next : item)) : [...lists, next]
}

/**
 * Ticks or unticks one thing.
 *
 * @param lists - the lists now
 * @param listId - the list
 * @param itemId - the thing
 * @param done - true to tick it
 * @returns the new lists
 */
export const tickItem = (lists: TickList[], listId: string, itemId: string, done: boolean): TickList[] =>
  lists.map((list) =>
    list.id === listId
      ? { ...list, items: list.items.map((item) => (item.id === itemId ? { ...item, done } : item)) }
      : list
  )

/**
 * Puts every thing of a list back to do, for one that is used again: the suitcase, the cleaning.
 *
 * @param lists - the lists
 * @param listId - which one
 * @returns the new lists
 */
export const untickAll = (lists: TickList[], listId: string): TickList[] =>
  lists.map((list) =>
    list.id === listId ? { ...list, items: list.items.map((item) => ({ ...item, done: false })) } : list
  )

/**
 * Takes away the ticked things of a list; a list left empty goes too.
 *
 * @param lists - the lists now
 * @param listId - the list
 * @returns the new lists
 */
export const clearTicked = (lists: TickList[], listId: string): TickList[] =>
  lists
    .map((list) => (list.id === listId ? { ...list, items: list.items.filter((item) => !item.done) } : list))
    .filter((list) => list.id !== listId || list.items.length > 0)
