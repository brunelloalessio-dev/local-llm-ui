/**
 * The PDF card: joining, dividing, taking out and turning pages, filling the form of attached PDFs, signing and
 * numbering them. Attached photos can be pages too. The model
 * only draws the card; a copy is saved with the click, in the window, and the original never changes.
 * Logic only: the file itself is opened by `main/pdfWork.ts`.
 */
import { PDF_CARD_PAGES_MAX, PDF_FIELD_TEXT_MAX, PDF_FIELDS_MAX, PDF_PARTS_MAX } from './limits'
import { fold } from './memorySearch'
import type { PdfStamps } from './pdfStamps'
import { isObject, isText, oneLine } from './validate'

/** The name of the tool the model calls. */
export const PDF_TOOL = 'lavora_pdf'

/** What can be done to a PDF. */
export const PDF_OPERATIONS = ['unisci', 'estrai', 'ruota', 'dividi', 'compila', 'firma', 'numera'] as const
export type PdfOperation = (typeof PDF_OPERATIONS)[number]

/** How far a page is turned to the right. */
export type PdfTurn = 0 | 90 | 180 | 270

/** An attached PDF, or photo, of the chat. ! Named by its place in the chat, never by a path. */
export type PdfSource = {
  name: string
  messageId: string
  index: number
  pages: number
  /** It carries a digital signature, which a copy loses. */
  signed?: true
  /** It has a form to fill, which only a copy of the whole file keeps. */
  form?: true
  /** It is a photo: its number among those of the chat, from 1. Its `index` is the place among those of the message. */
  photo?: number
}

/** Something of the chat a card can be made from: a PDF, or a photo sent in the latest message with photos or before. */
export type PdfCandidate = { name: string; photo?: 'latest' | 'earlier' }

/** One page of the result: where it comes from, how it is turned, which file it goes into. */
export type PdfPage = { source: number; page: number; turn: PdfTurn; part: number }

/** One field of a form. A ticked box has the value `on`. */
export type PdfField = {
  name: string
  kind: 'text' | 'check' | 'choice'
  value: string
  options?: string[]
  /** The model wrote this one: the card shows it first. */
  proposed?: true
}

/** The card as it is saved on the answer. ! Stored on disk: the names do not change. */
export type PdfOnMessage = {
  operation: PdfOperation
  sources: PdfSource[]
  pages: PdfPage[]
  fields?: PdfField[]
  state: 'proposed' | 'saved' | 'dropped'
  /** The name of the file, or of the folder, it was saved as. */
  savedAs?: string
}

/** A PDF of the chat once opened: its card data and the fields of its form. */
export type PdfOpened = { source: PdfSource; fields: PdfField[] }

/** What the model asked, read but not yet matched with the files. */
export type PdfRequest = {
  operation: PdfOperation
  files: string[]
  pages: string
  turn: PdfTurn
  fields: [string, string][]
}

/** What the person changed on the card, and what is drawn on its pages. */
export type PdfEdit = { pages?: PdfPage[]; fields?: PdfField[] } & PdfStamps

/** From `first` to `last`, in either direction. */
const span = (first: number, last: number): number[] =>
  Array.from({ length: Math.abs(last - first) + 1 }, (_, step) => first + (last < first ? -step : step))

/**
 * Reads pages as people and models write them.
 *
 * @param text - the pages; empty means all of them
 * @param count - how many pages the file has
 * @returns the numbers in the order asked, or an error in Italian for the model
 * @example pageList('1-3, 5', 10) // [1, 2, 3, 5]
 */
export function pageList(text: string, count: number): number[] | string {
  const clean = fold(text).trim()
  if (!clean || /^(tutt[ei]|all)$/.test(clean)) return span(1, count)
  const found: number[] = []
  for (const piece of clean.split(/[,;]|\s+e\s+/)) {
    const part = piece.replace(/ultima|last/g, String(count)).replace(/\b(pagin[ae]|pp?\.?|da)\s*/g, '')
    const match = /^\s*(\d{1,5})\s*(?:(?:-|–|a)\s*(\d{1,5})?)?\s*$/.exec(part)
    if (!match) return `«${piece.trim()}» non si capisce: scrivi le pagine così: 1-3, 5.`
    const first = Number(match[1])
    const last = match[2] ? Number(match[2]) : /[-–a]\s*$/.test(part) ? count : first
    for (const page of [first, last])
      if (page < 1 || page > count) return `La pagina ${page} non c’è: il file ha ${count} pagine.`
    found.push(...span(first, last))
  }
  return found
}

/**
 * Reads «Codice fiscale = X», one field per line, or split by «;» when it is all on one line.
 *
 * @param text - what the model wrote
 * @returns name and value of each field
 */
function fieldLines(text: string): [string, string][] {
  const lines = text.split(/\n/).filter((line) => line.trim())
  return (lines.length > 1 ? lines : text.split(';')).flatMap((line): [string, string][] => {
    const at = line.includes('=') && !/^[^=]*:\s/.test(line) ? line.indexOf('=') : line.indexOf(':')
    return at > 0 ? [[line.slice(0, at), line.slice(at + 1)]] : []
  })
}

/**
 * Values the model wrote for the fields: as text (`fieldLines`), as `{ Nome: 'Ada' }` or as a list of `{ nome, valore }`.
 */
function fieldValues(value: unknown): [string, string][] {
  const text = (item: unknown): string =>
    item === true ? 'on' : item === false || item == null ? '' : String(item).trim().slice(0, PDF_FIELD_TEXT_MAX)
  const pairs: [unknown, unknown][] = Array.isArray(value)
    ? value.filter(isObject).map((item) => [item.nome, item.valore])
    : isObject(value)
      ? Object.entries(value)
      : isText(value)
        ? fieldLines(value)
        : []
  return pairs
    .map(([name, item]): [string, string] => [oneLine(name, 200), text(item)])
    .filter(([name]) => name)
    .slice(0, PDF_FIELDS_MAX)
}

/**
 * Reads what the model asked for, which is not trusted.
 *
 * @param args - the arguments of the call
 * @returns the request, or an error in Italian for the model
 */
export function pdfRequest(args: Record<string, unknown>): PdfRequest | { error: string } {
  const operation = PDF_OPERATIONS.find((known) => known === args.operazione)
  if (!operation) return { error: `operazione deve essere una di: ${PDF_OPERATIONS.join(', ')}.` }
  const degrees = args.gradi === undefined ? 90 : Number(args.gradi)
  const turn = ((degrees % 360) + 360) % 360
  if (operation === 'ruota' && turn !== 90 && turn !== 180 && turn !== 270)
    return { error: 'gradi deve essere 90, 180 o 270 (verso destra).' }
  return {
    operation,
    files: (Array.isArray(args.file) ? args.file : [args.file]).map((name) => oneLine(name, 200)).filter(Boolean),
    pages: Array.isArray(args.pagine) ? args.pagine.join(',') : oneLine(String(args.pagine ?? ''), 500),
    turn: operation === 'ruota' ? (turn as PdfTurn) : 0,
    fields: fieldValues(args.campi)
  }
}

/**
 * The files meant when none is named: joining takes every PDF and the photos of the latest message, anything else the
 * latest PDF, or the latest photo when there is no PDF.
 */
function unnamed(files: PdfCandidate[], operation: PdfOperation): number[] {
  const places = files.map((_, index) => index)
  if (operation === 'unisci') return places.filter((index) => files[index].photo !== 'earlier')
  return (places.some((index) => !files[index].photo) ? places.filter((index) => !files[index].photo) : places).slice(
    -1
  )
}

/**
 * Which of the PDFs and photos of the chat the model means.
 *
 * @param files - those of the chat, oldest first
 * @param asked - the names the model wrote; none means `unnamed`
 * @param operation - what is being done
 * @returns their places in `files`, or an error in Italian for the model
 */
export function pickSources(files: PdfCandidate[], asked: string[], operation: PdfOperation): number[] | string {
  if (!files.length)
    return 'in questa chat non c’è nessun PDF ancora sul computer: chiedi all’utente di allegarlo di nuovo.'
  if (!asked.length) return unnamed(files, operation)
  const names = files.map((file) => file.name)
  const bare = (name: string) => fold(name).replace(/\.pdf$/, '')
  const bareNames = names.map(bare)
  const found: number[] = []
  for (const name of asked) {
    // The latest file wins when two have the same name.
    const same = bareNames.lastIndexOf(bare(name))
    const near = same >= 0 ? same : bareNames.map((item) => item.includes(bare(name))).lastIndexOf(true)
    if (near < 0) return `«${name}» non è tra i PDF allegati, che sono: ${names.join(', ')}.`
    found.push(near)
  }
  return operation === 'unisci' ? found : found.slice(0, 1)
}

/** The fields with the values of the model in them, or what is wrong. */
function filled(fields: PdfField[], values: [string, string][]): PdfField[] | string {
  if (!fields.length) return 'questo PDF non ha campi da compilare: non è un modulo.'
  const names = fields
    .map((field) => `${field.name}${field.options ? ` (${field.options.join(', ')})` : ''}`)
    .join('; ')
  if (!values.length) return `scrivi i valori in campi. I campi del modulo sono: ${names}.`
  const next = fields.map((field) => ({ ...field }))
  for (const [name, value] of values) {
    const field = next.find((item) => fold(item.name) === fold(name))
    if (!field) return `il campo «${name}» non c’è. I campi del modulo sono: ${names}.`
    const checked = fieldValue(field, value)
    if (checked === null) return `«${value}» non va bene per «${field.name}»: scegli tra ${field.options?.join(', ')}.`
    field.value = checked
    field.proposed = true
  }
  return next
}

/**
 * A value as a field can hold it.
 *
 * @param field - the field
 * @param value - what was written
 * @returns the value, or null when a choice does not have it
 */
function fieldValue(field: PdfField, value: string): string | null {
  if (field.kind === 'check') return /^(|no|false|off|0)$/.test(fold(value).trim()) ? '' : 'on'
  if (field.kind === 'text' || !value) return value
  return field.options?.find((option) => fold(option) === fold(value)) ?? null
}

/** The pages of the result for each operation, or what is wrong. */
function pagesFor(request: PdfRequest, files: PdfOpened[]): PdfPage[] | string {
  const [first] = files
  const count = first.source.pages
  const page = (number: number, more: Partial<PdfPage> = {}): PdfPage => ({
    source: 0,
    page: number,
    turn: 0,
    part: 0,
    ...more
  })
  if (request.operation === 'unisci') {
    if (files.length < 2 && !first.source.photo) return 'per unire servono almeno due PDF allegati.'
    return files.flatMap((file, source) => span(1, file.source.pages).map((number) => page(number, { source })))
  }
  if (['compila', 'firma', 'numera'].includes(request.operation)) return span(1, count).map((number) => page(number))
  if (request.operation === 'dividi') {
    const groups = request.pages ? request.pages.split(';').filter((group) => group.trim()) : span(1, count).map(String)
    if (groups.length < 2) return 'per dividere servono più parti, separate da ; per esempio: 1-3; 4-6.'
    if (groups.length > PDF_PARTS_MAX) return `le parti sono al massimo ${PDF_PARTS_MAX}.`
    const all: PdfPage[] = []
    for (const [part, group] of groups.entries()) {
      const pages = pageList(group, count)
      if (isText(pages)) return pages
      all.push(...pages.map((number) => page(number, { part })))
    }
    return all
  }
  if (request.operation === 'estrai' && !request.pages) return 'scrivi in pagine quali tenere, per esempio 1-3, 5.'
  const pages = pageList(request.pages, count)
  if (isText(pages)) return pages
  if (request.operation === 'estrai') return pages.map((number) => page(number))
  return span(1, count).map((number) => page(number, pages.includes(number) ? { turn: request.turn } : {}))
}

/**
 * Draws the card from the request and the files, already opened.
 *
 * @param request - what the model asked
 * @param files - the PDFs it means, at least one
 * @returns the card, or an error in Italian for the model
 */
export function pdfCard(request: PdfRequest, files: PdfOpened[]): PdfOnMessage | { error: string } {
  const pages = pagesFor(request, files)
  if (isText(pages)) return { error: pages }
  if (pages.length > PDF_CARD_PAGES_MAX) return { error: `le pagine sono al massimo ${PDF_CARD_PAGES_MAX}.` }
  const card: PdfOnMessage = {
    operation: request.operation,
    sources: files.map((file) => file.source),
    pages,
    state: 'proposed'
  }
  if (request.operation !== 'compila') return card
  const fields = filled(files[0].fields, request.fields)
  return isText(fields) ? { error: fields } : { ...card, fields }
}

/**
 * Whether the result is one file with all its pages in their order, only turned: then the file itself is changed and
 * its form stays a form. Pages moved into a new file carry the values of the form as plain text.
 *
 * @param pages - the pages of the result
 * @param counts - how many pages each source has
 * @returns true when nothing is moved
 */
export const keepsForm = (pages: PdfPage[], counts: number[]): boolean =>
  counts.length === 1 &&
  pages.length === counts[0] &&
  pages.every((page, index) => page.page === index + 1 && page.part === 0)

/** One page sent back by the card, if it is one its files have. */
function pageFrom(value: unknown, card: PdfOnMessage): PdfPage | null {
  if (!isObject(value)) return null
  const { source, page, turn, part } = value as Record<string, number>
  const file = Number.isInteger(source) ? card.sources[source] : undefined
  const good =
    file &&
    Number.isInteger(page) &&
    page >= 1 &&
    page <= file.pages &&
    [0, 90, 180, 270].includes(turn) &&
    Number.isInteger(part) &&
    part >= 0 &&
    part < PDF_PARTS_MAX
  return good ? { source, page, turn: turn as PdfTurn, part } : null
}

/**
 * The card with what the person changed on it, checked again: it comes from the page.
 *
 * @param card - the card saved on the answer
 * @param edit - the pages and the values as they are on screen, not trusted
 * @returns the card to save from, or null when something does not belong to it
 */
export function editedPdf(card: PdfOnMessage, edit: unknown): PdfOnMessage | null {
  if (!isObject(edit)) return null
  const next = { ...card }
  if (edit.pages !== undefined) {
    if (!Array.isArray(edit.pages) || !edit.pages.length || edit.pages.length > PDF_CARD_PAGES_MAX) return null
    const pages = edit.pages.map((page) => pageFrom(page, card))
    if (pages.includes(null)) return null
    next.pages = pages as PdfPage[]
  }
  if (edit.fields !== undefined) {
    if (!Array.isArray(edit.fields) || !card.fields) return null
    const sent = new Map(edit.fields.filter(isObject).map((field) => [field.name, field.value]))
    const fields = card.fields.map((field) => {
      if (!sent.has(field.name)) return field
      const text = sent.get(field.name)
      // As it already is: it may be longer, or off the list of choices, and it is not written again.
      if (text === field.value) return field
      // ! A value too long is refused, never emptied: the person would save a form without it.
      const good = isText(text) && text.length <= PDF_FIELD_TEXT_MAX
      const value = good ? fieldValue(field, text) : null
      return value === null ? null : { ...field, value }
    })
    if (fields.includes(null)) return null
    next.fields = fields as PdfField[]
  }
  return next
}
