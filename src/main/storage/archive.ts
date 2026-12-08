import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { compattaPagine, conservaChat, confrontaChat } from '../../shared/archivio'
import { leggiCopia } from '../../shared/copia'
import { scriviQuaderni } from '../quaderniFile'
import { notaQuaderno, quadernoBase } from '../../shared/quaderni'
import type { ArchivioFile } from '../../shared/types'
import { clampSettings } from './settings'
import { data } from './state'
import { cartellaCopie, giorno, persist } from './disk'
import { sortedConversations } from './conversations'

/**
 * Tidies the chats in memory: shortens saved web pages, moves orphan chats to the base
 * project, keeps at most two pinned and drops the expired ones. Does not write to disk.
 *
 * @returns true if something changed and needs saving
 */
export function sistemaArchivio(): boolean {
  let changed = false
  for (const conversation of data.conversations) {
    if (compattaPagine(conversation.transcript)) changed = true
  }
  for (const conversation of data.conversations) {
    const id = conversation.quadernoId
    if (!id || !data.settings.quaderni.some((quaderno) => quaderno.id === id)) {
      conversation.quadernoId = quadernoBase(data.settings.quaderni).id
      changed = true
    }
  }
  const fissate = data.conversations.filter((conversation) => conversation.fissata).sort(confrontaChat)
  for (const extra of fissate.slice(2)) {
    extra.fissata = false
    changed = true
  }
  const prima = data.conversations.length
  const attivo = data.activeId
  const tenuto = conservaChat(data.conversations, data.activeId, data.settings.retentionDays)
  data.conversations = tenuto.conversations
  data.activeId = tenuto.activeId
  if (data.conversations.length !== prima || data.activeId !== attivo) changed = true
  return changed
}

/**
 * Everything a backup file holds: projects and chats, without the settings.
 *
 * @returns the content of «Scarica una copia»
 */
export function esportaArchivio(): ArchivioFile {
  return {
    lume: 1,
    esportato: Date.now(),
    quaderni: data.settings.quaderni,
    quadernoId: data.settings.quadernoId,
    conversations: data.conversations
  }
}

/** Names of the safety copies made before a restore, and how many of them are kept. */
const PRIMA_DI_RIMETTERE = /^prima-di-rimettere-[\d-]+\.json$/
const PRIMA_TENUTE = 3

/**
 * Saves the current chats before a restore replaces them: the daily copy dates from this
 * morning, so anything done since would be lost. Written in the «Scarica una copia» format,
 * so it can be restored from Fioca.
 *
 * @throws if the file cannot be written
 */
function copiaPrimaDiRimettere(): void {
  const cartella = cartellaCopie()
  mkdirSync(cartella, { recursive: true })
  const ora = new Date()
  const secondi = [ora.getHours(), ora.getMinutes(), ora.getSeconds()].map((n) => String(n).padStart(2, '0')).join('')
  const nome = `prima-di-rimettere-${giorno(ora)}-${secondi}-${String(ora.getMilliseconds()).padStart(3, '0')}.json`
  writeFileSync(join(cartella, nome), JSON.stringify(esportaArchivio()), 'utf8')
  const vecchie = readdirSync(cartella).filter((file) => PRIMA_DI_RIMETTERE.test(file)).sort()
  for (const vecchia of vecchie.slice(0, -PRIMA_TENUTE)) unlinkSync(join(cartella, vecchia))
}

/**
 * Replaces chats and projects with those of a backup file, after saving the current ones.
 *
 * @param raw - the parsed file, not yet trusted
 * @returns how many chats were rejected as invalid and how many had already expired,
 *   or why nothing was touched
 */
export function importaArchivio(
  raw: unknown
): { ok: true; scartate: number; scadute: number } | { ok: false; errore: string } {
  const letto = leggiCopia(raw)
  if (!letto.ok) return letto
  try {
    copiaPrimaDiRimettere()
  } catch (error) {
    console.error('Copia prima di rimettere non riuscita:', error instanceof Error ? error.message : error)
    return { ok: false, errore: 'Non riesco a salvare le chat di adesso, quindi non le sostituisco.' }
  }
  data.settings = clampSettings({
    ...data.settings,
    quaderni: letto.file.quaderni,
    quadernoId: letto.file.quadernoId,
    nota: notaQuaderno(
      { quaderni: letto.file.quaderni, quadernoId: letto.file.quadernoId, nota: '' },
      letto.file.quadernoId
    )
  })
  data.conversations = letto.file.conversations
  data.activeId = sortedConversations()[0]?.id ?? null
  // Chats older than the retention period do not come back: the user has to be told.
  const piene = () => data.conversations.filter((conversation) => conversation.messages.length > 0).length
  const prima = piene()
  sistemaArchivio()
  const scadute = prima - piene()
  try {
    scriviQuaderni(data.settings.quaderni)
  } catch {
    /* the backup is already in the state: the files realign at the next start */
  }
  persist()
  return { ok: true, scartate: letto.scartate, scadute }
}
