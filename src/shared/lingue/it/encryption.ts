// Encryption of the chats: Settings › Data, the sheet of the recovery phrase and the locked screen.
export const encryption = {
  title: 'Cifra le chat',
  note: 'Chi prende il disco o il computer spento non può leggere le chat né le loro copie. Non protegge da chi usa questo computer acceso con la tua sessione aperta.',
  onNote:
    'Le chat e le copie sono cifrate. La chiave è custodita dal sistema di questo computer (sul Mac, nel Portachiavi).',
  phoneNote: 'Il telefono continua come prima: parla con il computer, che apre le chat.',
  unavailable: 'Su questo computer non c’è un posto sicuro per la chiave: la cifratura non si può accendere.',
  onlyComputer: 'Si accende e si spegne solo dal computer che tiene le chat.',
  turnOn: 'Cifra le chat…',
  turnOff: 'Togli la cifratura',
  turnOffConfirm: 'Le chat e le loro copie tornano in chiaro sul disco. Continuare?',
  showPhrase: 'Mostra la frase',
  havePhrase: 'Ho già una frase',
  hidePhrase: 'Nascondi',
  cancel: 'Annulla',
  stepOf: (step: number) => `Passo ${step} di 3`,
  phraseTitle: 'La tua frase di recupero',
  phraseNote:
    'Scrivila su carta e tienila al sicuro. Con queste 12 parole riapri le chat e le copie su un altro computer: chi le ha può leggerle.',
  copy: 'Copia',
  copied: 'Copiata',
  print: 'Stampa',
  savePasswords: 'Salva in Password',
  savePasswordsOther: 'Copia per il gestore di password',
  savedMac:
    'Copiata. In Password crea una voce nuova chiamata «Fioca» e incolla la frase come password: iCloud la tiene anche sugli altri tuoi dispositivi.',
  savedOther: 'Copiata. Incollala nel tuo gestore di password, in una voce chiamata «Fioca».',
  next: 'Avanti',
  back: 'Indietro',
  checkTitle: 'Riscrivi due parole',
  checkNote: 'Così siamo sicuri che la frase sia salvata.',
  /** @param place The place of the word in the phrase, from 1. */
  wordAt: (place: number) => `Parola ${place}`,
  wrongWords: 'Le parole non corrispondono. Guarda la frase e riprova.',
  readyTitle: 'Pronti a cifrare',
  readyNote:
    'Se perdi la frase e anche questo computer, le chat e le copie cifrate non si aprono più. Nessuno può recuperarle, nemmeno Fioca.',
  confirm: 'Ho salvato la frase: cifra ora',
  working: 'Cifro…',
  done: 'Le chat sono cifrate.',
  undone: 'Le chat sono di nuovo in chiaro.',
  useTitle: 'Usa una frase che hai già',
  useNote:
    'Per riaprire su questo computer chat o copie cifrate altrove. Scrivi le 12 parole, separate da spazi. Da qui in poi anche le chat di questo computer si cifrano con la stessa frase.',
  usePhrase: 'Usa la frase',
  lockedTitle: 'Le chat sono cifrate',
  lockedNote:
    'Questo computer non ha la chiave per aprirle: succede se la cartella delle chat arriva da un altro computer o da un altro utente. Scrivi la frase di recupero.',
  open: 'Apri le chat',
  errors: {
    unavailable: 'Su questo computer la cifratura non si può accendere.',
    alreadyOn: 'La cifratura è già accesa.',
    notOn: 'La cifratura è già spenta.',
    noPhrase: 'Chiedi prima una frase nuova.',
    /** @param count How many words were written. */
    count: (count: number) => `Servono 12 parole: ne ho trovate ${count}.`,
    /** @param place The place of the unknown word, from 1. */
    word: (place: number) => `La parola ${place} non è tra quelle della frase.`,
    check: 'Una parola è sbagliata: controlla la frase.',
    otherPhrase: 'Questa frase non apre queste chat.',
    failedOn: 'Non sono riuscito a cifrare: le chat sono rimaste come prima.',
    failedOff: 'Non sono riuscito a togliere la cifratura: le chat restano cifrate.',
    backupNoKey: 'Questa copia è cifrata. Scrivi prima la sua frase in Impostazioni › Dati › «Ho già una frase».',
    backupOtherKey:
      'Questa copia è cifrata con un’altra frase. Scrivi quella in Impostazioni › Dati › «Ho già una frase».',
    backupBroken: 'Questa copia cifrata è danneggiata.'
  }
}
