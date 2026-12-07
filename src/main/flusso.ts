import type { ChatEvent } from '../shared/types'

/**
 * Gli eventi delle risposte vanno a tutti: la finestra del Mac li riceve subito,
 * gli altri dispositivi li chiedono a partire dall'ultimo numero che hanno visto.
 */
const TENUTI = 500

let numero = 0
const registro: { n: number; event: ChatEvent }[] = []
const ascoltatori = new Set<(event: ChatEvent) => void>()

export function pubblica(event: ChatEvent): void {
  registro.push({ n: ++numero, event })
  if (registro.length > TENUTI) registro.splice(0, registro.length - TENUTI)
  for (const ascoltatore of ascoltatori) ascoltatore(event)
}

export function ascolta(ascoltatore: (event: ChatEvent) => void): () => void {
  ascoltatori.add(ascoltatore)
  return () => ascoltatori.delete(ascoltatore)
}

export function ultimoNumero(): number {
  return numero
}

/** `primo` dice se chi chiede ha perso dei pezzi. Con `dopo` negativo si riceve solo il punto di partenza. */
export function leggiDa(dopo: number): { items: { n: number; event: ChatEvent }[]; ultimo: number; primo: number } {
  return {
    items: dopo < 0 ? [] : registro.filter((voce) => voce.n > dopo),
    ultimo: numero,
    primo: registro[0]?.n ?? numero + 1
  }
}
