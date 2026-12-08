import type { Attachment } from './types'

/** How many documents a single message can carry. */
export const MAX_ATTACHMENTS = 2

/**
 * The documents attached to a message, from either the old single field or the list.
 *
 * @param input A message, or what is about to become one.
 * @returns At most `MAX_ATTACHMENTS` documents that have both a name and a text.
 */
export function attachmentsOf(
  input: { documento?: Attachment | null; documenti?: Attachment[] | null } | null | undefined
): Attachment[] {
  if (!input) return []
  const list = input.documenti?.length ? input.documenti : input.documento ? [input.documento] : []
  return list.filter((doc) => doc && doc.nome && doc.testo).slice(0, MAX_ATTACHMENTS)
}

/**
 * The two fields to store on a message for these documents.
 * * The first one also stays in the single field, for chats saved earlier.
 *
 * @param list The documents to attach; the extra ones are dropped.
 * @returns `documento` and `documenti`, or an empty object when there are none.
 */
export function withAttachments(list: Attachment[]): { documento?: Attachment; documenti?: Attachment[] } {
  const attachments = list.slice(0, MAX_ATTACHMENTS)
  if (!attachments.length) return {}
  return { documento: attachments[0], documenti: attachments }
}
