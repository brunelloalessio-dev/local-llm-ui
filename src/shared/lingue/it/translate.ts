import type { TranslateProblem } from '../../translate/api'
import type { TranslationDoubt } from '../../translate/units'

/** The sheet that translates a whole document. */
export const translate = {
  item: 'Traduci un documento…',
  title: 'Traduci un documento',
  subtitle: 'Un Word o un PDF, tutto intero. Resta su questo computer.',
  pick: 'Scegli il file…',
  another: 'Un altro file…',
  pickTitle: 'Quale documento traduco?',
  pickFilter: 'Word e PDF',
  saveTitle: 'Salva la traduzione',
  into: 'Traduci in',
  start: 'Traduci',
  again: 'Continua',
  stop: 'Ferma',
  save: 'Salva Word…',
  saved: 'Salvato. L’originale non è cambiato.',
  notSaved: 'Non sono riuscito a salvarlo. Prova con un altro nome o un’altra cartella.',
  /** @param count How many paragraphs. */
  ready: (count: number) => `${count === 1 ? '1 paragrafo' : `${count} paragrafi`} da tradurre.`,
  progress: (done: number, total: number) => `${done} di ${total} paragrafi`,
  halfway: 'Si riprende da qui, anche dopo aver chiuso Fioca.',
  background: 'Puoi chiudere questa finestrella: va avanti da sola, e le risposte della chat passano davanti.',
  fine: 'Numeri, date e nomi tornano, e non manca nessun paragrafo.',
  doubtful: (count: number) => (count === 1 ? '1 paragrafo da controllare' : `${count} paragrafi da controllare`),
  /** @param count Pages that are only a picture. */
  unread: (count: number) =>
    count === 1
      ? 'Una pagina è solo un’immagine e non si legge: nella traduzione non c’è.'
      : `${count} pagine sono solo immagini e non si leggono: nella traduzione non ci sono.`,
  /** How many more there are than those shown. */
  more: (count: number) => `E altri ${count}.`,
  why: {
    missing: 'Non tradotto: resta l’originale',
    same: 'Rimasto com’era',
    numbers: 'Numeri o date diversi',
    names: 'Un nome è cambiato'
  } as Record<TranslationDoubt, string>,
  pdfNote: 'Di un PDF Fioca ricostruisce titoli, elenchi e tabelle; immagini e impaginazione non passano.',
  problems: {
    unreadable: 'Questo file non si apre.',
    noText: 'Non trovo testo da tradurre.',
    tooLong: 'È troppo lungo: dividilo in più file.',
    locked: 'Il PDF ha una password: senza, non posso leggerlo.',
    online: 'Il modello di adesso è online: per i documenti serve un modello che resta su questo computer.',
    model: 'Il modello non risponde. Quello che è già tradotto resta: premi Continua.'
  } as Record<TranslateProblem, string>
}
