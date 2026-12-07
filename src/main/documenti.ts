import { dividi, grandezzaParte } from '../shared/documenti'
import type { Documento, Settings } from '../shared/types'
import { askOnce } from './ollama'

const APPUNTI = `Stai leggendo un documento lungo, una parte alla volta.
Scrivi in italiano appunti fedeli su questa parte: fatti, nomi, numeri, date e decisioni, prima di tutto quelli utili alla richiesta dell'utente.
Niente preamboli e niente commenti. Non aggiungere cose che nel testo non ci sono. Se la parte non dice niente di utile, scrivi solo «niente».`

/**
 * Un documento che non entra nel contesto si legge a parti: per ognuna il modello
 * prende appunti sulla richiesta, e la risposta finale parte da quelli.
 */
export async function leggiAParti(
  settings: Settings,
  model: string,
  richiesta: string,
  documenti: Documento[],
  spazio: number,
  signal: AbortSignal,
  avanzamento: (testo: string) => void
): Promise<string> {
  // Un documento breve accanto a uno lungo resta intero.
  const intero = (doc: Documento) => documenti.length > 1 && doc.testo.length <= spazio * 0.3
  const lavori = documenti.map((doc) => ({
    doc,
    parti: intero(doc) ? [] : dividi(doc.testo, grandezzaParte(spazio))
  }))
  const totale = lavori.reduce((n, lavoro) => n + lavoro.parti.length, 0)
  const perParte = Math.max(500, Math.min(3000, Math.floor((spazio * 0.7) / Math.max(1, totale))))
  const blocchi: string[] = []
  let letta = 0

  for (const { doc, parti } of lavori) {
    if (!parti.length) {
      blocchi.push(`Documento «${doc.nome}»:\n${doc.testo}`)
      continue
    }
    const appunti: string[] = []
    for (const [indice, parte] of parti.entries()) {
      signal.throwIfAborted()
      letta += 1
      avanzamento(`Leggo il documento: parte ${letta} di ${totale}…`)
      const nota = await askOnce(
        settings,
        model,
        `${APPUNTI}\nMassimo ${perParte} caratteri.`,
        `Richiesta dell'utente: ${richiesta.slice(0, 1000)}\n\nParte ${indice + 1} di ${parti.length} di «${doc.nome}»:\n${parte}`,
        signal
      )
      if (!nota.trim()) throw new Error('Non riesco a leggere il documento a parti. Controlla che il modello risponda e riprova.')
      appunti.push(`[Parte ${indice + 1}]\n${nota.trim().slice(0, perParte)}`)
    }
    const coda = doc.tagliato ? '\nIl documento continuava ancora: la fine non è stata letta.' : ''
    blocchi.push(
      `Il documento «${doc.nome}» è lungo ed è stato letto in ${parti.length} parti. Questi sono gli appunti: rispondi usando solo questi, e se manca un dettaglio dillo.${coda}\n\n${appunti.join('\n\n')}`
    )
  }
  return [richiesta, ...blocchi].join('\n\n')
}
