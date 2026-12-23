/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
// What the interface asks of the computer for the list of chats and for the housekeeping of the disk.
// Part of `LumeApi`.
import type { TranslateApi } from './translate/api'
import type { MarkedCopy, PdfMark } from './pdfMarks'
import type { PdfPasswordApi } from './pdfPassword'
import type { OrderKind } from './reorder'
import type { AutomationResult, PersistedState, PromptResult } from './types'

/** What `cancellaChat` returns: the new state and how many copies were cleaned or could not be opened. */
export type EraseResult = { state: PersistedState; cleaned: number; skipped: number }

/** Chats continued from a summary, projects of the list, and the two chores of Settings › Data. */
export type ListApi = {
  /** Summarises the chat up to one message and opens a new chat that starts from that summary. */
  continuaDaQui: (id: string, messageId: string) => Promise<PromptResult>
  /** Adds the chat `sourceId` at the end of `id`; the added one goes to the bin. */
  unisciChat: (id: string, sourceId: string) => Promise<PersistedState>
  /**
   * Erases a chat everywhere: the list, the bin, the index of the search by meaning and the copies kept on this
   * computer. Nothing can be restored afterwards.
   */
  cancellaChat: (id: string) => Promise<EraseResult>
  /**
   * Saves an order put by hand, from any device. `ids` are separated by commas; `listId` is the list, when the
   * things of a list are moved.
   */
  riordina: (kind: OrderKind, ids: string, listId?: string) => Promise<AutomationResult>
  /** Renames a project (a folder of the list). */
  rinominaProgetto: (id: string, name: string) => Promise<PersistedState>
  /** Deletes a project; with `withChats` its chats go to the bin too, otherwise they stay, outside it. */
  eliminaProgetto: (id: string, withChats: boolean) => Promise<PersistedState>
  /** Only the window: a whole document translated. */
  translate?: TranslateApi
  /** Only the window: the password of a PDF that the main process opens for a project. */
  pdfPassword?: PdfPasswordApi
  /** Only the window: the files the attachments came from, still where they were. */
  originals?: {
    /** The path of a file picked or dropped, empty if it has none. */
    pathOf: (file: File) => string
    /** The bytes of an attached PDF; null if the file is gone. */
    read: (conversationId: string, messageId: string, index: number) => Promise<Uint8Array | null>
    /** Shows the file in the Finder or in its folder; false if it is gone. */
    show: (conversationId: string, messageId: string, index: number) => Promise<boolean>
    /** Saves a copy of an attached PDF with the marks put on it, where the person says. */
    markedCopy: (conversationId: string, messageId: string, index: number, marks: PdfMark[]) => Promise<MarkedCopy>
  }
  /** Only the window: what Fioca left in the temporary folder, and removing it. */
  cleanTemp?: {
    scan: () => Promise<{ files: number; bytes: number }>
    clean: () => Promise<{ files: number; bytes: number }>
  }
  /** Only the window: free space on the disk of the chats and their copies, and whether it is low. */
  diskSpace?: () => Promise<{ free: number | null; low: boolean }>
  /** Only the window: forgets the search-by-meaning numbers, so they are made again at the next search. */
  rebuildSearchIndex?: () => Promise<boolean>
}

/** How the other devices reach this computer. */
export type RemoteInfo = {
  role: 'host' | 'client'
  lanLink: string | null
  /** Why the server for the other devices did not start. */
  errore?: string | null
  /** Addresses to open on the phone, without the code. */
  indirizzo?: string | null
  nome?: string | null
  /** Another device has connected since Fioca was opened. */
  visto?: boolean
}

/** What the message already has attached, so it is not added twice. */
export type AlreadyAttached = { documenti: string[]; foto: boolean }

/** Outcome of reading the files written in a message. */
export type InspectedFiles =
  | { esito: 'niente' | 'annulla' }
  | { esito: 'errore'; errore: string }
  | { esito: 'letti'; elementi: { nome: string; mime: string; dati: Uint8Array; originalPath?: string }[] }
