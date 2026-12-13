/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */

/** How old a leftover must be before it is cleaned: a program that is running right now is never touched. */
export const TEMP_MIN_AGE_MS = 10 * 60_000

/** The names Fioca gives to what it leaves in the system's temporary folder. */
const LEFTOVERS = [
  /^fioca-(code|scan|audio|pdf|ocr)-/, // folders of a Python program, a scan, a recording, a PDF, a text read from a photo
  /^lume-aggiorna\.sh$/, // the script of an update
  /^Fioca-[\d.]+.*\.(dmg|exe|zip)$/i, // an installer downloaded to update the app
  /^Fioca Setup .*\.exe$/i
]

/**
 * Whether a name in the temporary folder is one of Fioca's leftovers.
 *
 * @param name - the file or folder name, not the whole path
 * @returns true when Fioca made it
 * @example isFiocaLeftover('fioca-code-a1b2') // true
 * @example isFiocaLeftover('com.apple.something') // false
 */
export function isFiocaLeftover(name: string): boolean {
  return LEFTOVERS.some((pattern) => pattern.test(name))
}

/** What the cleaning found, or freed. */
export type TempReport = { files: number; bytes: number }
