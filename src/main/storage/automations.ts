import { withEventDone } from '../../shared/eventAutomation'
import { baseNotebook } from '../../shared/notebooks'
import type { RunOutcome } from '../../shared/digest'
import {
  automationFromDigest,
  readyToSave,
  DIGEST_ID,
  normalizeAutomation,
  digestTimeOf,
  type Automation
} from '../../shared/automations'
import { withRun, type RunRecord } from '../../shared/automationLog'
import { data } from './state'
import { persist } from './disk'
import { MAX_AUTOMATIONS } from '../../shared/limits'

/**
 * The morning digest expressed as an automation.
 *
 * @param time - its time, `HH:MM`
 * @param lastOutcome - result of its last run, if any
 * @returns the automation, aware of whether the base project has sources
 */
function newDigest(time: string, lastOutcome?: RunOutcome): Automation {
  const withSources = Boolean(baseNotebook(data.settings.quaderni).fonti?.trim())
  return automationFromDigest(time, lastOutcome, withSources)
}

/**
 * ! The only place that changes the automations, so `digestTime` always mirrors the digest.
 * Does not write to disk.
 *
 * @param automations - the new list
 */
function setAutomations(automations: Automation[]): void {
  data.automazioni = automations
  data.settings = { ...data.settings, digestOra: digestTimeOf(automations) }
}

/**
 * Prepares the automations after loading. The move from the old morning digest happens only
 * once, when the field is missing: an empty list stays empty.
 *
 * @returns true if there is something to save
 */
export function tidyAutomations(): boolean {
  const { digestOra } = data.settings
  const needsMigration = data.automazioni === undefined
  setAutomations(data.automazioni ?? [newDigest(digestOra, data.digest)])
  return needsMigration || data.settings.digestOra !== digestOra
}

/**
 * Turns the digest on, moves it or turns it off. When off, it keeps its previous time.
 *
 * @param digestTime - new time, or empty to turn it off
 * @param now - the current moment
 */
export function changeDigest(digestOra: string, now: Date): void {
  const previous = getAutomations().find((automation) => automation.id === DIGEST_ID) ?? newDigest('')
  putAutomation({ ...previous, attiva: Boolean(digestOra), ora: digestOra || previous.ora }, now)
}

/**
 * The saved automations.
 *
 * @returns the list, empty if there are none
 */
export function getAutomations(): Automation[] {
  return data.automazioni ?? []
}

/**
 * Adds or updates one automation in memory.
 *
 * @param value - the automation as received
 * @param now - the current moment
 * @returns what was stored, or null if invalid or over `MAX_AUTOMATIONS`
 */
function putAutomation(value: unknown, now: Date): Automation | null {
  const incoming = normalizeAutomation(value)
  const list = getAutomations()
  const previous = list.find((automation) => automation.id === incoming?.id)
  const saved = incoming && (previous || list.length < MAX_AUTOMATIONS) ? readyToSave(incoming, previous, now) : null
  // Even when nothing is saved: `digestTime` goes back to saying how things really are.
  setAutomations(!saved ? list : previous ? list.map((item) => (item === previous ? saved : item)) : [...list, saved])
  return saved
}

/**
 * Creates or changes an automation and saves to disk. The id is already chosen.
 *
 * @param value - the automation as received
 * @param now - the current moment
 * @returns the saved automation; null means something is missing or there are too many,
 *   and the user must be told
 */
export function saveAutomation(value: unknown, now = new Date()): Automation | null {
  const saved = putAutomation(value, now)
  if (saved) persist()
  return saved
}

/**
 * Removes an automation.
 *
 * @param id - which one
 */
export function deleteAutomation(id: string): void {
  setAutomations(getAutomations().filter((item) => item.id !== id))
  persist()
}

/**
 * Adds one attempt to the history of an automation.
 *
 * @param id - which automation
 * @param record - the attempt that just ended
 */
export function recordRun(id: string, record: RunRecord): void {
  setAutomations(getAutomations().map((item) => (item.id === id ? { ...item, log: withRun(item.log, record) } : item)))
  persist()
}

/**
 * Writes down how far the files of the watched folder were read.
 *
 * @param id - which automation
 * @param seen - the moment of the run, in milliseconds
 */
export function recordFolderSeen(id: string, seen: number): void {
  setAutomations(getAutomations().map((item) => (item.id === id ? { ...item, folderSeen: seen } : item)))
  persist()
}

/**
 * Remembers the fingerprint of the last answer of an automation.
 *
 * @param id - which automation
 * @param signature - the fingerprint
 */
export function recordSignature(id: string, signature: string): void {
  setAutomations(getAutomations().map((item) => (item.id === id ? { ...item, answerSignature: signature } : item)))
  persist()
}

/**
 * Rewrites the notes of an automation, keeping the previous text one step back.
 *
 * @param id - which automation
 * @param notes - the new notes, already checked
 * @returns false if the automation is gone
 */
export function recordNotes(id: string, notes: string): boolean {
  const found = getAutomations().find((item) => item.id === id)
  if (!found) return false
  const { notes: before = '' } = found
  const next: Automation = { ...found, notes, ...(before && before !== notes ? { notesBefore: before } : {}) }
  setAutomations(getAutomations().map((item) => (item === found ? next : item)))
  persist()
  return true
}

/**
 * Marks an automation as put off for the charger, or clears the mark. Writes only when it changes.
 *
 * @param id - which automation
 * @param waiting - true while it waits for the charger
 */
export function recordWaiting(id: string, waiting: boolean): void {
  const current = getAutomations().find((item) => item.id === id)
  if (!current || Boolean(current.waitingCharger) === waiting) return
  setAutomations(
    getAutomations().map((item) => {
      if (item.id !== id) return item
      const { waitingCharger: _was, ...rest } = item
      return waiting ? { ...rest, waitingCharger: true } : rest
    })
  )
  persist()
}

/**
 * Records how a run went.
 *
 * @param id - which automation
 * @param outcome - how it went
 */
export function recordOutcome(id: string, outcome: RunOutcome): void {
  setAutomations(getAutomations().map((item) => (item.id === id ? { ...item, esito: outcome } : item)))
  persist()
}

/**
 * Writes down that the card for an event was started, so it is not made again for the same one.
 *
 * @param id - which automation
 * @param key - the event, from `eventKey`
 */
export function recordEventDone(id: string, key: string): void {
  setAutomations(
    getAutomations().map((item) =>
      item.id === id ? { ...item, eventsDone: withEventDone(item.eventsDone, key) } : item
    )
  )
  persist()
}

/**
 * Says whether the last run of an automation waits to be looked at.
 *
 * @param id - which automation
 * @param unseen - true after a run, false once the person has opened it
 * @returns whether something changed
 */
export function recordUnseen(id: string, unseen: boolean): boolean {
  const found = getAutomations().find((item) => item.id === id)
  if (!found || Boolean(found.unseen) === unseen) return false
  const { unseen: _was, ...rest } = found
  setAutomations(getAutomations().map((item) => (item === found ? { ...rest, ...(unseen && { unseen: true }) } : item)))
  persist()
  return true
}
