// I testi in italiano. Sono il modello: ogni altra lingua deve avere le stesse voci.
export const it = {
  nome: 'Italiano',
  chiEntra: {
    aperta: { titolo: 'Chiunque sulla mia Wi-Fi', testo: 'Apre Fioca senza chiedere niente, chat comprese.' },
    codice: { titolo: 'Solo con il mio link', testo: 'Meglio se la rete non è solo tua.' },
    nessuno: { titolo: 'Nessuno', testo: 'Fioca si usa solo da questo computer.' }
  },
  primeScelte: {
    passo: (numero: number, totale: number) => `${numero} di ${totale}`,
    chiPuoEntrare: 'Chi può entrare?',
    entraConLink: 'Entra solo chi apre il link che dai tu.',
    quantoRestano: 'Quanto restano le chat?',
    sempre: { titolo: 'Per sempre', testo: 'Restano finché non le elimini tu.' },
    mese: {
      titolo: '30 giorni',
      testo: 'Quelle ferme da più di 30 giorni si cancellano quando Fioca si riapre, tranne le due che puoi fissare in cima.'
    },
    cambiaIdea: 'Puoi cambiare idea nelle Impostazioni.',
    avanti: 'Avanti'
  },
  lavoro: {
    pensa: 'Ci penso…',
    ragionamento: 'Ragionamento',
    ragionato: (secondi: number) => `Ragionato ${secondi} s`
  },
  impostazioni: { generali: 'Generali', modello: 'Modello', memoria: 'Memoria', telefono: 'Telefono', dati: 'Dati' },
  lingua: {
    automatica: 'Automatica',
    spiegazione: 'Automatica segue il dispositivo. In inglese per ora: primo avvio, barra a lato e casella.'
  },
  barra: {
    chiudi: 'Chiudi',
    nuovaChat: 'Nuova chat',
    automazioni: 'Automazioni',
    cerca: 'Cerca',
    cercaDove: 'Cerca titolo e messaggi',
    elenco: 'Conversazioni',
    gruppi: { fissate: 'Fissate', oggi: 'Oggi', ieri: 'Ieri', settimana: 'Ultimi 7 giorni', prima: 'Precedenti' },
    nuovoTitolo: 'Nuovo titolo',
    fissata: (titolo: string) => `${titolo}, fissata`,
    inGenerazione: 'In generazione',
    azioni: 'Azioni conversazione',
    togli: 'Togli dalla cima',
    giaDue: 'Già due in cima',
    fissa: 'Fissa in cima',
    rinomina: 'Rinomina',
    sposta: 'Sposta in',
    fuori: 'Fuori dai progetti',
    elimina: 'Elimina',
    progetti: 'Progetti',
    nuovoProgetto: 'Nuovo progetto',
    troppiProgetti: (massimo: number) => `Al massimo ${massimo} progetti`,
    cosEUnProgetto: 'Una cartella di chat con le sue istruzioni.',
    azioniProgetto: (nome: string) => `Azioni del progetto ${nome}`,
    istruzioni: 'Istruzioni',
    nuovaChatIn: (nome: string) => `Nuova chat in ${nome}`,
    nuovaChatQui: 'Nuova chat in questo progetto',
    premiPiu: 'Premi + per iniziare.',
    vuoto: 'Le chat restano sul tuo computer.',
    nessunRisultato: 'Nessuna chat con questo nome.',
    controllo: 'Controllo…',
    ollamaSpento: 'Ollama non attivo',
    serverSpento: 'Server non attivo',
    serverAcceso: 'Server attivo',
    ollamaAcceso: 'Ollama attivo',
    nonCaricato: 'Modello non caricato',
    nonInMemoria: (modello: string) => `«${modello}» non è in memoria. La prima risposta lo carica.`,
    memoriaAltrove: 'Con questo server la memoria non si libera da qui.',
    liberaSpiegazione: 'Toglie il modello dalla memoria. La prossima risposta lo ricarica.',
    libero: 'Libero la memoria…',
    libera: 'Libera la memoria',
    primeProve: 'Prime prove',
    impostazioni: 'Impostazioni',
    installa: 'Installa l’app'
  },
  casella: {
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
  },
  allegati: {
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
  },
  dettatura: {
    /** Il codice con cui il browser ascolta. */
    codice: 'it-IT',
    assente: 'La dettatura non è disponibile in questo browser.',
    bloccato: 'Il microfono è bloccato. Consenti l’uso nelle impostazioni del browser.',
    usaWindows: 'Qui il microfono non funziona: usa la dettatura di Windows (tasto Windows + H).',
    usaMac: 'Qui il microfono non funziona: usa la dettatura di macOS (Impostazioni di Sistema › Tastiera › Dettatura).',
    nonPartita: 'La dettatura non è partita.'
  }
}

export type Testi = typeof it
