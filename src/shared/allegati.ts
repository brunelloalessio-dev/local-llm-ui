import type { Documento } from './types'

/** How many documents a single message can carry. */
export const MAX_DOCUMENTI = 2

/**
 * The documents attached to a message, from either the old single field or the list.
 *
 * @param input A message, or what is about to become one.
 * @returns At most `MAX_DOCUMENTI` documents that have both a name and a text.
 */
export function documentiDi(
  input: { documento?: Documento | null; documenti?: Documento[] | null } | null | undefined
): Documento[] {
  if (!input) return []
  const lista = input.documenti?.length ? input.documenti : input.documento ? [input.documento] : []
  return lista.filter((doc) => doc && doc.nome && doc.testo).slice(0, MAX_DOCUMENTI)
}

/**
 * The two fields to store on a message for these documents.
 * * The first one also stays in the single field, for chats saved earlier.
 *
 * @param lista The documents to attach; the extra ones are dropped.
 * @returns `documento` and `documenti`, or an empty object when there are none.
 */
export function conDocumenti(lista: Documento[]): { documento?: Documento; documenti?: Documento[] } {
  const documenti = lista.slice(0, MAX_DOCUMENTI)
  if (!documenti.length) return {}
  return { documento: documenti[0], documenti }
}
