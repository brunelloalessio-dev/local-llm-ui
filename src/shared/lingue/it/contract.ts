import type { ContractKind } from '../../contract'

/** The card of a contract that was checked. */
export const contract = {
  title: 'Controllo del contratto',
  /** What Fioca answers above the card. @param found Whether it found anything. */
  answer: (found: boolean): string =>
    found
      ? 'Ecco cosa dice il contratto, con le sue parole.'
      : 'In questo documento non ho trovato niente di quello che si controlla in un contratto.',
  kinds: {
    length: 'Durata',
    renewal: 'Rinnovo',
    cancel: 'Disdetta',
    penalty: 'Penali',
    hidden: 'Altri costi'
  } as Record<ContractKind, string>,
  missing: 'non c’è',
  /** Said instead when only a part of the document was read. */
  missingSoFar: 'non trovato nella parte letta',
  page: (page: number) => `pag. ${page}`,
  /** For a document without pages, such as a Word file. */
  open: 'apri',
  /** @param quote The words of the contract. */
  openAt: (quote: string) => `Apri il documento dove dice «${quote}»`,
  notSure: 'Non ritrovo queste parole nel documento: controlla.',
  /** @param day The last day, in words. */
  cancelBy: (day: string) => `Ultimo giorno per disdire: ${day}.`,
  partial: 'Il documento è lungo: ne ho letto solo la prima parte.',
  note: 'Fioca dice cosa c’è scritto. Non dà pareri legali.'
}
