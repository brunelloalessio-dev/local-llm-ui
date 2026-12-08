import { baseNotebook } from '../../shared/notebooks'
import type { RunOutcome } from '../../shared/digest'
import {
  automationFromDigest,
  readyToSave,
  DIGEST_ID,
  MAX_AUTOMATIONS,
  normalizeAutomation,
  digestTimeOf,
  type Automation
} from '../../shared/automations'
import { data } from './state'
import { persist } from './disk'

/**
 * The morning digest expressed as an automation.
 *
 * @param ora - its time, `HH:MM`
 * @param ultimo - result of its last run, if any
 * @returns the automation, aware of whether the base project has sources
 */
function digestNuovo(ora: string, ultimo?: RunOutcome): Automation {
  const conFonti = Boolean(baseNotebook(data.settings.quaderni).fonti?.trim())
  return automationFromDigest(ora, ultimo, conFonti)
}

/**
 * ! The only place that changes the automations, so `digestTime` always mirrors the digest.
 * Does not write to disk.
 *
 * @param automazioni - the new list
 */
function mettiAutomazioni(automazioni: Automation[]): void {
  data.automazioni = automazioni
  data.settings = { ...data.settings, digestOra: digestTimeOf(automazioni) }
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
 * @param digestTime - new time, or empty to turn it off
 * @param adesso - the current moment
 */
export function cambiaDigest(digestOra: string, adesso: Date): void {
  const prima = getAutomazioni().find((automazione) => automazione.id === DIGEST_ID) ?? digestNuovo('')
  mettiAutomazione({ ...prima, attiva: Boolean(digestOra), ora: digestOra || prima.ora }, adesso)
}

/**
 * The saved automations.
 *
 * @returns the list, empty if there are none
 */
export function getAutomazioni(): Automation[] {
  return data.automazioni ?? []
}

/**
 * Adds or updates one automation in memory.
 *
 * @param value - the automation as received
 * @param adesso - the current moment
 * @returns what was stored, or null if invalid or over `MAX_AUTOMATIONS`
 */
function mettiAutomazione(value: unknown, adesso: Date): Automation | null {
  const nuova = normalizeAutomation(value)
  const elenco = getAutomazioni()
  const prima = elenco.find((automazione) => automazione.id === nuova?.id)
  const salvata = nuova && (prima || elenco.length < MAX_AUTOMATIONS) ? readyToSave(nuova, prima, adesso) : null
  // Even when nothing is saved: `digestTime` goes back to saying how things really are.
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
export function salvaAutomazione(value: unknown, adesso = new Date()): Automation | null {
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
export function segnaEsito(id: string, esito: RunOutcome): void {
  mettiAutomazioni(getAutomazioni().map((item) => (item.id === id ? { ...item, esito } : item)))
  persist()
}
