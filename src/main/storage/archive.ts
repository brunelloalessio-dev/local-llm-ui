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

export function esportaArchivio(): ArchivioFile {
  return {
    lume: 1,
    esportato: Date.now(),
    quaderni: data.settings.quaderni,
    quadernoId: data.settings.quadernoId,
    conversations: data.conversations
  }
}

const PRIMA_DI_RIMETTERE = /^prima-di-rimettere-[\d-]+\.json$/
const PRIMA_TENUTE = 3

/**
 * La copia del giorno è di stamattina: quello fatto dopo andrebbe perso.
 * Si scrive nel formato di «Scarica una copia», così si può rimettere da Fioca.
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
  // Quelle oltre i giorni di conservazione non tornano: va detto.
  const piene = () => data.conversations.filter((conversation) => conversation.messages.length > 0).length
  const prima = piene()
  sistemaArchivio()
  const scadute = prima - piene()
  try {
    scriviQuaderni(data.settings.quaderni)
  } catch {
    /* la copia è già nello stato: i file si riallineano al prossimo avvio */
  }
  persist()
  return { ok: true, scartate: letto.scartate, scadute }
}
