import { baseNotebook } from '../../shared/notebooks'
import type { EsitoDigest } from '../../shared/digest'
import {
  automazioneDalDigest,
  daSalvare,
  ID_DIGEST,
  MAX_AUTOMAZIONI,
  normalizzaAutomazione,
  oraDelDigest,
  type Automazione
} from '../../shared/automazioni'
import { data } from './state'
import { persist } from './disk'

/**
 * The morning digest expressed as an automation.
 *
 * @param ora - its time, `HH:MM`
 * @param ultimo - result of its last run, if any
 * @returns the automation, aware of whether the base project has sources
 */
function digestNuovo(ora: string, ultimo?: EsitoDigest): Automazione {
  const conFonti = Boolean(baseNotebook(data.settings.quaderni).fonti?.trim())
  return automazioneDalDigest(ora, ultimo, conFonti)
}

/**
 * ! The only place that changes the automations, so `digestOra` always mirrors the digest.
 * Does not write to disk.
 *
 * @param automazioni - the new list
 */
function mettiAutomazioni(automazioni: Automazione[]): void {
  data.automazioni = automazioni
  data.settings = { ...data.settings, digestOra: oraDelDigest(automazioni) }
}

/**
 * Prepares the automations after loading. The move from the old morning digest happens only
 * once, when the field is missing: an empty list stays empty.
 *
 * @returns true if there is something to save
 */
export function sistemaAutomazioni(): boolean {
  const { digestOra } = data.settings
  const daPassare = data.automazioni === undefined
  mettiAutomazioni(data.automazioni ?? [digestNuovo(digestOra, data.digest)])
  return daPassare || data.settings.digestOra !== digestOra
}

/**
 * Turns the digest on, moves it or turns it off. When off, it keeps its previous time.
 *
 * @param digestOra - new time, or empty to turn it off
 * @param adesso - the current moment
 */
export function cambiaDigest(digestOra: string, adesso: Date): void {
  const prima = getAutomazioni().find((automazione) => automazione.id === ID_DIGEST) ?? digestNuovo('')
  mettiAutomazione({ ...prima, attiva: Boolean(digestOra), ora: digestOra || prima.ora }, adesso)
}

/**
 * The saved automations.
 *
 * @returns the list, empty if there are none
 */
export function getAutomazioni(): Automazione[] {
  return data.automazioni ?? []
}

/**
 * Adds or updates one automation in memory.
 *
 * @param value - the automation as received
 * @param adesso - the current moment
 * @returns what was stored, or null if invalid or over `MAX_AUTOMAZIONI`
 */
function mettiAutomazione(value: unknown, adesso: Date): Automazione | null {
  const nuova = normalizzaAutomazione(value)
  const elenco = getAutomazioni()
  const prima = elenco.find((automazione) => automazione.id === nuova?.id)
  const salvata = nuova && (prima || elenco.length < MAX_AUTOMAZIONI) ? daSalvare(nuova, prima, adesso) : null
  // Even when nothing is saved: `digestOra` goes back to saying how things really are.
  mettiAutomazioni(
    !salvata ? elenco : prima ? elenco.map((item) => (item === prima ? salvata : item)) : [...elenco, salvata]
  )
  return salvata
}

/**
 * Creates or changes an automation and saves to disk. The id is already chosen.
 *
 * @param value - the automation as received
 * @param adesso - the current moment
 * @returns the saved automation; null means something is missing or there are too many,
 *   and the user must be told
 */
export function salvaAutomazione(value: unknown, adesso = new Date()): Automazione | null {
  const salvata = mettiAutomazione(value, adesso)
  if (salvata) persist()
  return salvata
}

/**
 * Removes an automation.
 *
 * @param id - which one
 */
export function eliminaAutomazione(id: string): void {
  mettiAutomazioni(getAutomazioni().filter((item) => item.id !== id))
  persist()
}

/**
 * Records the result of a run.
 *
 * @param id - which automation
 * @param esito - how it went
 */
export function segnaEsito(id: string, esito: EsitoDigest): void {
  mettiAutomazioni(getAutomazioni().map((item) => (item.id === id ? { ...item, esito } : item)))
  persist()
}
