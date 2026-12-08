export const casella = {
  messaggio: 'Messaggio',
  chiedi: 'Chiedi qualcosa',
  modelloMuto: 'Il modello non risponde',
  fotoAllegata: 'Foto allegata',
  togliFoto: 'Togli la foto',
  togli: (nome: string) => `Togli ${nome}`,
  accorciato: 'accorciato',
  aParti: 'lo leggo a parti',
  allega: 'Allega',
  foto: 'Foto',
  documento: 'Documento',
  modalita: 'Modalità',
  modi: {
    chat: { nome: 'Chat', corto: 'Chat', aiuto: 'Domande e risposte' },
    digest: { nome: 'Digest notizie', corto: 'Digest', aiuto: 'Rassegna di notizie' },
    recap: { nome: 'Recap', corto: 'Recap', aiuto: 'Riassunto di un periodo' },
    analisi: { nome: 'Analisi', corto: 'Analisi', aiuto: 'Confronto tra fonti' }
  },
  modello: 'Modello',
  nessuno: 'Nessuno',
  nessunModello: 'Nessun modello',
  web: { nome: 'Ricerca web', corto: 'Web', aiuto: 'Cerca sul web e legge le pagine utili' },
  ragiona: { nome: 'Ragionamento', corto: 'Ragiona', aiuto: 'Il modello ragiona prima di rispondere. È più lento' },
  detta: { nome: 'Detta', aiuto: 'Scrive quello che dici, in italiano' },
  ferma: { nome: 'Ferma dettatura', aiuto: 'Tocca per fermare' },
  interrompi: 'Interrompi',
  invia: 'Invia',
  restaQui: 'Resta su questo computer',
  restaACasa: 'Resta sul computer di casa',
  vaOnline: (dove: string) => `Va online: ${dove}`,
  ricercheEscono: 'le ricerche web escono',
  contesto: (percento: number) => `contesto ${percento}%`,
  comeSiScrive: 'le ricerche web escono su internet · Invio invia, Maiusc+Invio va a capo'
}

export const allegati = {
  soloDue: 'Puoi allegare due documenti.',
  unaFoto: 'Puoi allegare una foto per volta.',
  documentoIlleggibile: 'Questo documento non si legge.',
  documentoPesante: 'Il documento è troppo pesante.',
  senzaTesto: 'In questo file non c’è testo da leggere.',
  pdfIlleggibile: 'Questo PDF non si legge. Se è una scansione, serve una foto della pagina.',
  soloTesto: 'Usa un PDF o un file di testo.',
  scegliFoto: 'Scegli una foto.',
  fotoPesante: 'La foto è troppo pesante.',
  fotoIlleggibile: 'Questa foto non si legge.'
}

export const dettatura = {
  /** Il codice con cui il browser ascolta. */
  codice: 'it-IT',
  assente: 'La dettatura non è disponibile in questo browser.',
  bloccato: 'Il microfono è bloccato. Consenti l’uso nelle impostazioni del browser.',
  usaWindows: 'Qui il microfono non funziona: usa la dettatura di Windows (tasto Windows + H).',
  usaMac: 'Qui il microfono non funziona: usa la dettatura di macOS (Impostazioni di Sistema › Tastiera › Dettatura).',
  nonPartita: 'La dettatura non è partita.'
}
