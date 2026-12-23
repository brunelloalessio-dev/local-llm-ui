export const barra = {
  chiudi: 'Chiudi',
  nuovaChat: 'Nuova chat',
  automazioni: 'Automazioni',
  /** The row with the entries not kept in sight, and the line of its menu to choose them. */
  more: 'Altro',
  chooseTop: 'Scegli le voci in alto',
  cerca: 'Cerca',
  cercaOComando: 'Cerca o digita un comando',
  mostraBarra: 'Mostra la barra a sinistra',
  cercaDove: 'Cerca titolo e messaggi',
  elenco: 'Conversazioni',
  gruppi: { fissate: 'Fissate', oggi: 'Oggi', ieri: 'Ieri', settimana: 'Ultimi 7 giorni', prima: 'Precedenti' },
  nuovoTitolo: 'Nuovo titolo',
  /**
   * Accessible name of a pinned chat.
   * @param titolo Chat title.
   */
  fissata: (titolo: string) => `${titolo}, fissata`,
  inGenerazione: 'In generazione',
  bozza: 'Bozza non mandata',
  azioni: 'Azioni conversazione',
  togli: 'Togli dalla cima',
  giaDue: 'Già due in cima',
  fissa: 'Fissa in cima',
  rinomina: 'Rinomina',
  etichetta: 'Etichetta',
  colori: { red: 'Rosso', orange: 'Arancio', green: 'Verde', blue: 'Blu', purple: 'Viola' },
  nomiColori: 'Dai un nome ai colori…',
  nomiTitolo: 'Nomi dei colori',
  nomiNota: 'Per esempio «Lavoro» o «Casa». Valgono per tutte le chat e su ogni dispositivo.',
  nomiSalva: 'Salva',
  filtraColore: 'Mostra solo un colore',
  aLato: 'Apri a lato',
  sposta: 'Sposta in',
  fuori: 'Fuori dai progetti',
  unisci: 'Aggiungi qui una chat',
  unisciNota: 'La chat scelta va in fondo a questa, poi finisce nel cestino.',
  unisciNiente: 'Nessun’altra chat da aggiungere.',
  elimina: 'Elimina',
  /** The bar after a deletion, with its way back. */
  eliminata: 'Chat eliminata',
  annullaElimina: 'Annulla',
  cancellaTutto: 'Cancella tutto…',
  cancellaNota:
    'La chat sparisce subito e per sempre: dall’elenco, dal cestino, dalla ricerca per significato e dalle copie su questo computer. Le copie che hai scaricato tu e quelle che Fioca non riesce ad aprire restano.',
  cancellaVai: 'Cancella tutto, senza ritorno',
  progetti: 'Progetti',
  nuovoProgetto: 'Nuovo progetto',
  /**
   * Shown when no more projects fit.
   * @param massimo The limit.
   */
  troppiProgetti: (massimo: number) => `Al massimo ${massimo} progetti`,
  cosEUnProgetto: 'Una cartella di chat con le sue istruzioni.',
  /**
   * Accessible name of a project menu.
   * @param nome Project name.
   */
  azioniProgetto: (nome: string) => `Azioni del progetto ${nome}`,
  istruzioni: 'Istruzioni',
  eliminaConChat: 'Elimina con le chat…',
  nuovoNomeProgetto: 'Nuovo nome del progetto',
  /**
   * Asked before deleting a project together with its chats.
   * @param nome Project name.
   * @param chat How many chats it holds (not counting the pinned ones, shown above).
   */
  confermaEliminaConChat: (nome: string, chat: number) =>
    `Eliminare il progetto «${nome}» e le sue chat? Le chat vanno nel Cestino e ci restano 7 giorni. Istruzioni e cose da ricordare del progetto si perdono subito.${chat ? ` Chat qui dentro: ${chat}.` : ''}`,
  /**
   * Button starting a chat in a project.
   * @param nome Project name.
   */
  nuovaChatIn: (nome: string) => `Nuova chat in ${nome}`,
  nuovaChatQui: 'Nuova chat in questo progetto',
  premiPiu: 'Premi + per iniziare.',
  vuoto: 'Le chat restano sul tuo computer.',
  perSignificato: 'Per significato',
  nessunRisultato: 'Nessuna chat con questo nome.',
  controllo: 'Controllo…',
  ollamaSpento: 'Ollama non attivo',
  serverSpento: 'Server non attivo',
  serverAcceso: 'Server attivo',
  ollamaAcceso: 'Ollama attivo',
  nonCaricato: 'Modello non caricato',
  nonInstallato: 'Modello non installato',
  /**
   * Says the model of the chat is not installed, so no answer can load it.
   * @param modello Model name.
   */
  manca: (modello: string) => `«${modello}» non è installato: scegline un altro dal selettore o scaricalo.`,
  /**
   * Says the model is not loaded yet.
   * @param modello Model name.
   */
  nonInMemoria: (modello: string) => `«${modello}» non è in memoria. La prima risposta lo carica.`,
  memoriaAltrove: 'Con questo server la memoria non si libera da qui.',
  liberaSpiegazione: 'Toglie il modello dalla memoria. La prossima risposta lo ricarica.',
  libero: 'Libero la memoria…',
  libera: 'Libera la memoria',
  primeProve: 'Prime prove',
  nascondiProve: 'Nascondi dalla barra',
  chatTemporanea: 'Nuova chat temporanea',
  trash: {
    title: 'Cestino',
    /** @param count Chats in the bin. */
    entry: (count: number) => `Cestino (${count})`,
    note: 'Le chat cancellate restano qui 7 giorni, poi spariscono per sempre.',
    empty: 'Il cestino è vuoto.',
    restore: 'Ripristina',
    erase: 'Elimina ora',
    eraseAll: 'Svuota il cestino',
    sure: 'Sicuro? Non si torna indietro.',
    /** @param days Days left. */
    daysLeft: (days: number) => (days === 1 ? 'Ultimo giorno' : `Ancora ${days} giorni`),
    /** @param count Messages in the chat. */
    messages: (count: number) => (count === 1 ? '1 messaggio' : `${count} messaggi`)
  },
  impostazioni: 'Impostazioni',
  installa: 'Installa l’app'
}
