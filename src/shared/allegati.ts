import type { Documento } from './types'

export const MAX_DOCUMENTI = 2

export function documentiDi(
  input: { documento?: Documento | null; documenti?: Documento[] | null } | null | undefined
): Documento[] {
  if (!input) return []
  const lista = input.documenti?.length ? input.documenti : input.documento ? [input.documento] : []
  return lista.filter((doc) => doc && doc.nome && doc.testo).slice(0, MAX_DOCUMENTI)
}

/** Il primo documento resta anche nel campo singolo, per le chat già salvate. */
export function conDocumenti(lista: Documento[]): { documento?: Documento; documenti?: Documento[] } {
  const documenti = lista.slice(0, MAX_DOCUMENTI)
  if (!documenti.length) return {}
  return { documento: documenti[0], documenti }
}
