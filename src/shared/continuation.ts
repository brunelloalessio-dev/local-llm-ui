/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
// «Continue from here»: reading the origin of a continued chat that comes from outside (a copy, a file).
import { CONTINUATION_SUMMARY_MAX } from './limits'
import type { ContinuedFrom } from './types'
import { boundedText, cutText, isObject } from './validate'

/**
 * Checks the origin of a continued chat.
 *
 * @param value - what was read
 * @returns the origin, or undefined without a chat id and a summary
 * @example savedContinuation({ id: 'a', title: 'T', summary: 'S' }) // { id: 'a', title: 'T', summary: 'S' }
 */
export function savedContinuation(value: unknown): ContinuedFrom | undefined {
  if (!isObject(value)) return undefined
  const id = boundedText(value.id, 80)
  const summary = cutText(value.summary, CONTINUATION_SUMMARY_MAX).trim()
  if (!id || !summary) return undefined
  return { id, title: cutText(value.title, 80).trim() || 'Chat', summary }
}
