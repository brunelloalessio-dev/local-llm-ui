import type { ChatEvent } from '../shared/types'

/**
 * Reply events go to everyone: the window receives them at once, the other devices ask for
 * them starting from the last number they saw.
 */

/** How many events are kept for those who ask later. */
const TENUTI = 500

let numero = 0
const registro: { n: number; event: ChatEvent }[] = []
const ascoltatori = new Set<(event: ChatEvent) => void>()

/**
 * Sends an event to the listeners and records it.
 *
 * @param event - what happened
 */
export function pubblica(event: ChatEvent): void {
  registro.push({ n: ++numero, event })
  if (registro.length > TENUTI) registro.splice(0, registro.length - TENUTI)
  for (const ascoltatore of ascoltatori) ascoltatore(event)
}

/**
 * Subscribes to new events.
 *
 * @param ascoltatore - called for each event
 * @returns call it to unsubscribe
 */
export function ascolta(ascoltatore: (event: ChatEvent) => void): () => void {
  ascoltatori.add(ascoltatore)
  return () => ascoltatori.delete(ascoltatore)
}

/**
 * The number of the latest event.
 *
 * @returns 0 if nothing was published yet
 */
export function ultimoNumero(): number {
  return numero
}

/**
 * The events after a given number.
 *
 * @param dopo - last number seen; negative returns only the starting point
 * @returns the events, the latest number and `primo`, the oldest kept, which tells the caller
 *   whether it missed some
 */
export function leggiDa(dopo: number): { items: { n: number; event: ChatEvent }[]; ultimo: number; primo: number } {
  return {
    items: dopo < 0 ? [] : registro.filter((voce) => voce.n > dopo),
    ultimo: numero,
    primo: registro[0]?.n ?? numero + 1
  }
}
