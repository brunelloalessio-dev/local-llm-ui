// The card of a letter written by the model.
export const letter = {
  title: 'Lettera',
  sender: 'Mittente',
  senderHint: 'Nome e cognome\nVia e numero\nCAP e città',
  recipient: 'Destinatario',
  recipientHint: 'Nome o ditta\nVia e numero\nCAP e città',
  place: 'Luogo',
  date: 'Data',
  subject: 'Oggetto',
  body: 'Testo',
  closing: 'Chiusura',
  keepSender: 'Tienilo su questo computer',
  /** Another one is kept already. */
  replaceSender: 'Tieni questo al posto di quello di prima',
  notKept: 'Su questo computer non posso tenerlo al sicuro: va riscritto ogni volta.',
  noSender: 'Manca il tuo indirizzo: scrivilo tu.',
  noRecipient: 'Manca l’indirizzo: Fioca non lo inventa, scrivilo tu.',
  noNumber: 'Dove c’è ________ manca un numero, come quello del contratto: scrivilo tu.',
  unsure: 'Controlla indirizzi e numeri: non sono in quello che mi hai scritto.',
  sign: 'Metti la firma',
  unsign: 'Togli la firma',
  signed: 'Con la tua firma, sotto la chiusura.',
  savePdf: 'Salva PDF',
  saveWord: 'Salva Word',
  /** @param by The last day. @param notice «60 giorni». @param expiry When the contract ends. */
  sendBy: (by: string, notice: string, expiry: string) =>
    `Da mandare entro il ${by}: il contratto scade il ${expiry}, con ${notice} di preavviso.`,
  sendByPast: (by: string, notice: string, expiry: string) =>
    `L’ultimo giorno utile era il ${by} (scadenza ${expiry}, ${notice} di preavviso): controlla cosa succede ora.`,
  failed: 'Non sono riuscito a fare il PDF. Riprova.',
  fileName: 'lettera'
}
