import type { FillProblem } from '../../fillTemplate'

/** A Word template filled with the rows of a sheet. */
export const fill = {
  item: 'Riempi un modello Word…',
  title: 'Riempi un modello Word',
  subtitle: 'Un Word con i campi tra parentesi, come [Nome] o {{Nome}}, e un Excel o un CSV: una lettera per riga.',
  pickWord: 'Scegli il Word',
  pickSheet: 'Scegli l’Excel o il CSV',
  another: 'Cambia',
  /** Titles of the dialogs of the system. */
  pickWordTitle: 'Il Word con i campi da riempire',
  pickSheetTitle: 'Il foglio con una riga per lettera',
  folderTitle: 'Dove metto le lettere',
  saveTitle: 'Salva le lettere',
  /** The word added to the name of the file with all the letters. */
  all: 'tutte',
  /** A column without a name. @param number Which one, from 1. */
  column: (number: number) => `Colonna ${number}`,
  inWord: 'Nel Word',
  inSheet: 'Nel foglio',
  /** @param field The field of the Word file. */
  choose: (field: string) => `Da dove viene ${field}`,
  none: 'Scegli una colonna',
  same: 'Un testo uguale per tutte',
  /** @param field The field of the Word file. */
  sameText: (field: string) => `Testo per ${field}`,
  /** @param rows How many rows. */
  rows: (rows: number) => (rows === 1 ? '1 riga' : `${rows} righe`),
  /** The rows with a hole. @param count How many. @param list Their numbers as in the sheet, already written. */
  holes: (count: number, list: string) =>
    count === 1 ? `1 incompleta: riga ${list}` : `${count} incomplete: righe ${list}`,
  /** @param count Rows hidden or filtered away in the sheet. */
  hidden: (count: number) =>
    count === 1
      ? '1 riga nascosta nel foglio: non ha una lettera.'
      : `${count} righe nascoste nel foglio: non hanno una lettera.`,
  holesNote: 'Dove manca un valore il campo resta scritto nella lettera, così si vede.',
  unpaired: 'Un campo senza colonna resta com’è nella lettera.',
  skip: 'Salta le righe incomplete',
  together: 'Un Word solo, una lettera per pagina',
  notTogether:
    'Un Word per riga: questo modello ha campi nell’intestazione, note o una prima pagina diversa, che in un file solo non tornerebbero.',
  /** @param count How many letters. */
  create: (count: number) => (count === 1 ? 'Crea 1 lettera' : `Crea ${count} lettere`),
  creating: 'Creo le lettere…',
  preview: 'Vedi la prima',
  hidePreview: 'Nascondi',
  previewNote: 'Solo il testo: nel Word restano stile, tabelle e immagini.',
  /** @param count How many letters. @param where The folder or the file. */
  made: (count: number, where: string) =>
    count === 1 ? `Creata 1 lettera in «${where}».` : `Create ${count} lettere in «${where}».`,
  /** @param count How many letters were made before it stopped. */
  failed: (count: number) =>
    count
      ? `Mi sono fermata dopo ${count === 1 ? '1 lettera' : `${count} lettere`}: controlla lo spazio sul disco.`
      : 'Non riesco a creare le lettere.',
  problems: {
    unreadable: 'Non riesco ad aprire questo file.',
    noFields: 'In questo Word non trovo campi. Scrivili tra parentesi: [Nome] o {{Nome}}.',
    noRows: 'In questo foglio non trovo righe sotto i nomi delle colonne.',
    tooBig: 'Il file è troppo grande: al massimo 20 MB e 1.000 righe.'
  } as Record<FillProblem, string>
}
