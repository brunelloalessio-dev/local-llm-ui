import { quadernoBase } from '../../shared/quaderni'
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

function digestNuovo(ora: string, ultimo?: EsitoDigest): Automazione {
  const conFonti = Boolean(quadernoBase(data.settings.quaderni).fonti?.trim())
  return automazioneDalDigest(ora, ultimo, conFonti)
}

/** L'unico punto che le cambia, così `digestOra` dice sempre com'è il digest. Non scrive su disco. */
function mettiAutomazioni(automazioni: Automazione[]): void {
  data.automazioni = automazioni
  data.settings = { ...data.settings, digestOra: oraDelDigest(automazioni) }
}

/**
 * Il passaggio dal digest del mattino si fa una volta sola, quando il campo non c'è:
 * un elenco vuoto resta vuoto. Torna true se c'è qualcosa da salvare.
 */
export function sistemaAutomazioni(): boolean {
  const { digestOra } = data.settings
  const daPassare = data.automazioni === undefined
  mettiAutomazioni(data.automazioni ?? [digestNuovo(digestOra, data.digest)])
  return daPassare || data.settings.digestOra !== digestOra
}

/** `digestOra` accende, sposta o spegne il digest. Da spento l'ora resta quella di prima. */
export function cambiaDigest(digestOra: string, adesso: Date): void {
  const prima = getAutomazioni().find((automazione) => automazione.id === ID_DIGEST) ?? digestNuovo('')
  mettiAutomazione({ ...prima, attiva: Boolean(digestOra), ora: digestOra || prima.ora }, adesso)
}

export function getAutomazioni(): Automazione[] {
  return data.automazioni ?? []
}

function mettiAutomazione(value: unknown, adesso: Date): Automazione | null {
  const nuova = normalizzaAutomazione(value)
  const elenco = getAutomazioni()
  const prima = elenco.find((automazione) => automazione.id === nuova?.id)
  const salvata = nuova && (prima || elenco.length < MAX_AUTOMAZIONI) ? daSalvare(nuova, prima, adesso) : null
  // Anche quando non si salva: `digestOra` torna a dire com'è davvero.
  mettiAutomazioni(
    !salvata ? elenco : prima ? elenco.map((item) => (item === prima ? salvata : item)) : [...elenco, salvata]
  )
  return salvata
}

/** Crea o cambia, con l'id già scelto. `null`: manca qualcosa o sono già troppe, e va detto. */
export function salvaAutomazione(value: unknown, adesso = new Date()): Automazione | null {
  const salvata = mettiAutomazione(value, adesso)
  if (salvata) persist()
  return salvata
}

export function eliminaAutomazione(id: string): void {
  mettiAutomazioni(getAutomazioni().filter((item) => item.id !== id))
  persist()
}

export function segnaEsito(id: string, esito: EsitoDigest): void {
  mettiAutomazioni(getAutomazioni().map((item) => (item.id === id ? { ...item, esito } : item)))
  persist()
}
