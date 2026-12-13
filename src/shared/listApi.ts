/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
// What the interface asks of the computer for the list of chats and for the housekeeping of the disk.
// Part of `LumeApi`.
import type { PersistedState, PromptResult } from './types'

/** Chats continued from a summary, projects of the list, and the two chores of Settings › Data. */
export type ListApi = {
  /** Summarises the chat up to one message and opens a new chat that starts from that summary. */
  continuaDaQui: (id: string, messageId: string) => Promise<PromptResult>
  /** Renames a project (a folder of the list). */
  rinominaProgetto: (id: string, name: string) => Promise<PersistedState>
  /** Deletes a project; with `withChats` its chats go to the bin too, otherwise they stay, outside it. */
  eliminaProgetto: (id: string, withChats: boolean) => Promise<PersistedState>
  /** Only the window: what Fioca left in the temporary folder, and removing it. */
  cleanTemp?: {
    scan: () => Promise<{ files: number; bytes: number }>
    clean: () => Promise<{ files: number; bytes: number }>
  }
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
