// «Send to Fioca» from the share sheet of an iPhone: what the phone shows, and the chat that stays on the computer.
export const sent = {
  /** The person's line in the chat of a voice note. */
  voice: 'Vocale mandato dal telefono',
  /** The same for a photo or a document. */
  file: 'File mandato dal telefono',
  /** @param at When it arrived, in milliseconds. */
  voiceTitle: (at: number) =>
    [
      'Vocale',
      new Date(at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }),
      new Date(at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
    ].join(', '),
  /** @param extension Such as `pdf`. */
  documentName: (extension: string) => `Dal telefono.${extension}`,
  askDocument: 'Riassumi questo documento.',
  later: 'Ci sto lavorando: tra poco trovi la risposta in Fioca.',
  laterVoice: 'Lo sto ancora ascoltando: tra poco trovi le parole in Fioca.',
  empty: 'Non è arrivato nessun file.',
  unknown: 'Questo tipo di file non lo so leggere: foto, vocali, PDF, Word, Excel o testo.',
  tooBig: 'Il file è troppo grande.',
  noText: 'In quel file non ho trovato testo da leggere.',
  badPhoto: 'Questa foto non si apre.',
  heic: 'Su Windows le foto dell’iPhone vanno prima convertite: nel comando aggiungi «Converti immagine» in JPEG.',
  silence: 'In questo vocale non ho sentito parole.',
  notHere: 'Il modello scelto non resta sul computer: per non mandare altrove le tue cose, qui non rispondo.',
  voiceProblems: {
    unsupported: 'Questo computer non sa ancora trascrivere i vocali.',
    'model-missing': 'Manca la lingua per la dettatura: scaricala nelle impostazioni del Mac.',
    failed: 'Non sono riuscito a leggere questo vocale.',
    busy: 'Sto già leggendo un altro vocale. Riprova tra poco.'
  }
}
