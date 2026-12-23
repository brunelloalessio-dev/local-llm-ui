export const impostazioni = {
  titolo: 'Impostazioni',
  sezione: 'Sezione',
  chiudi: 'Chiudi',
  salva: 'Salva',
  nonSalvato: 'Impostazione non salvata. Riprova.',
  nonSalvatiTitolo: 'Salvare le modifiche?',
  nonSalvatiTesto: 'Hai scritto in dei campi e non li hai salvati.',
  nonSalvatiTorna: 'Torna indietro',
  nonSalvatiScarta: 'Scarta',
  schede: {
    generali: 'Generali',
    modello: 'Modello',
    memoria: 'Memoria',
    telefono: 'Telefono',
    dati: 'Dati',
    sicurezza: 'Sicurezza',
    strumenti: 'Strumenti'
  },
  cerca: {
    campo: 'Cerca nelle impostazioni',
    segnaposto: 'Cerca nelle impostazioni',
    nessuno: 'Nessuna impostazione trovata.'
  },
  titoli: {
    tutto: 'Cosa sa Fioca di te',
    memoriaModello: 'Memoria del modello',
    lingua: 'Lingua e avvio',
    mattino: 'Ogni mattina',
    primiPassi: 'Primi passi',
    aspetto: 'Aspetto di questo dispositivo',
    novita: 'Novità e controlli',
    server: 'Server del modello',
    modelli: 'Modelli installati',
    risposte: 'Modello e risposte',
    web: 'Ricerca web e Python',
    note: 'Note e istruzioni',
    pulizia: 'Pulizia della memoria',
    fileNote: 'File delle note',
    calendario: 'Calendario',
    programmi: 'Programmi e file',
    telegram: 'Telegram',
    esterni: 'Programmi esterni',
    accesso: 'Chi può entrare',
    altriComputer: 'Altri computer',
    conservazione: 'Conservazione delle chat',
    copie: 'Copie delle chat',
    esporta: 'Esportare e curare i dati',
    stato: 'Stato e registro degli errori',
    blocco: 'Blocco con Touch ID',
    cifratura: 'Cifratura delle chat'
  },
  caricatore: {
    nome: 'Aspetta il caricatore',
    nota: 'Con la batteria sotto il 30%, il digest, la chiusura del mese e le cartelle controllate aspettano il caricatore: non saltano, partono appena lo colleghi. Un computer senza batteria non aspetta mai.'
  },
  avvio: {
    nome: 'Apri Fioca all’accensione',
    nota: 'Dopo un riavvio il telefono la trova e il digest parte senza aprirla a mano.'
  },
  scorciatoia: {
    nome: 'Scorciatoia della finestra rapida',
    nota: 'I tasti che aprono la barra per chiedere da qualsiasi app. Se non succede niente, li tiene già un’altra app: scegline altri.',
    nessuna: 'Nessuna'
  },
  servizio: {
    nome: 'Chiedi a Fioca nel menu Servizi',
    nota: 'Seleziona un testo in qualsiasi app, tasto destro › Servizi › «Chiedi a Fioca»: si apre con il testo scritto, da inviare.'
  },
  ragiona: {
    nome: 'Ragiona prima di rispondere',
    nota: 'Risposte più curate ma più lente. È lo stesso tasto «Ragiona» sotto il messaggio.'
  },
  digest: {
    nome: 'Digest del mattino',
    nota: 'Una rassegna di notizie pronta ogni giorno, con i siti scritti in Memoria. Fioca deve essere aperta: se il computer dorme, la prepara al risveglio, entro otto ore.',
    aCheOra: 'A che ora',
    ora: 'Ora del digest',
    chiuso: 'Si cambia dal computer, o da qui con il codice d’accesso acceso.'
  },
  prove: {
    nome: 'Prime prove nella barra',
    nota: 'La voce in basso con le sei cose da provare. Sparisce da sola quando le hai fatte tutte.',
    apri: 'Apri le Prime prove',
    apriNota: 'Cosa hai già provato e cosa no.'
  },
  aspetto: {
    testo: 'Misura del testo',
    nota: 'Vale solo per questo dispositivo: il telefono può averla diversa dal computer.',
    piccolo: 'Piccola',
    normale: 'Normale',
    grande: 'Grande',
    tema: 'Tema',
    scuro: 'Scuro',
    chiaro: 'Chiaro',
    carta: 'Carta',
    contrasto: 'Contrasto alto',
    automatico: 'Come il sistema',
    movimento: 'Movimento',
    movimentoNota: '«Meno» spegne le animazioni, anche se il sistema non lo chiede.',
    delSistema: 'Come il sistema',
    meno: 'Meno',
    suono: 'Suono a risposta finita',
    suonoNota: 'Un tocco breve su questo dispositivo, con la pagina aperta.',
    spento: 'Spento',
    acceso: 'Acceso',
    carattere: 'Carattere',
    carattereNota:
      '«Facile da leggere» usa lettere più semplici con più spazio tra lettere e parole: aiuta con la dislessia e con gli occhi stanchi.',
    facile: 'Facile da leggere'
  },
  controlla: {
    nome: 'Controlla che sia tutto a posto',
    nota: 'Ollama, modello, ricerca web e telefono. Se qualcosa non va, la prima riga dice perché.'
  },
  server: {
    nome: 'Server del modello',
    nota: 'Se non sai cosa scegliere, lascia Ollama. Formato OpenAI: LM Studio, Jan, llama.cpp, vLLM.',
    trovati: 'Trovati su questo computer',
    usa: (nome: string, modelli: number) => `Usa ${nome} (${modelli === 1 ? '1 modello' : `${modelli} modelli`})`,
    formatoOpenAI: 'Formato OpenAI',
    indirizzo: 'Indirizzo del server',
    indirizzoNota: 'Per LM Studio di solito è http://127.0.0.1:1234/v1.',
    chiave: 'Chiave API',
    chiaveNota: 'Serve solo ai servizi online. Resta su questo computer, cifrata.',
    intestazioni: 'Intestazioni in più',
    intestazioniNota:
      'Per proxy e server che le chiedono: una per riga, come «Nome: valore». Restano su questo computer, cifrate.',
    chiaveVuota: 'Vuota se il server è su questo computer',
    /** From a paired computer, which never reads what is already saved. */
    keepsSecret: 'Vuota: resta quella salvata, se l’indirizzo non cambia',
    esce: 'Questo indirizzo non è il tuo computer: le chat escono da qui.',
    ollama: 'Indirizzo di Ollama',
    ollamaNota: 'Lascialo com’è se Ollama è su questo computer.',
    searxng: 'Indirizzo di SearXNG',
    searxngStorto: 'Non sembra un indirizzo: deve cominciare con http:// o https://. Così non viene salvato.',
    searxngNota:
      'Facoltativo: un tuo server SearXNG (con il formato JSON acceso) al posto di DuckDuckGo. Se non risponde, si usa DuckDuckGo.',
    soloComputer: 'Indirizzo del modello, chiave e Python si cambiano solo sul computer.'
  },
  stato: {
    risponde: 'Ollama risponde',
    nonRisponde: 'Ollama non risponde',
    /**
     * @param models Names of the models in memory.
     * @param used Memory they take.
     * @param total Memory of the computer.
     */
    inMemoria: (models: string, used: string, total: string) => `In memoria: ${models} (${used} di ${total})`,
    /** @param total Memory of the computer. */
    nessuno: (total: string) => `Nessun modello in memoria. Il computer ha ${total}.`,
    libera: 'Libera la memoria',
    libero: 'Libero la memoria…'
  },
  modelli: {
    titolo: 'Modelli su questo computer',
    spazio: (totale: string, libero: string | null) =>
      `Occupano ${totale}.${libero ? ` Liberi sul disco: ${libero}.` : ''}`,
    nuvola: 'online',
    nonEliminato: 'Non è stato possibile eliminarlo.',
    inUso: 'in uso',
    entra: 'Entra',
    alLimite: 'Al limite',
    troppoGrande: 'Troppo grande',
    usa: 'Usa',
    elimina: 'Elimina',
    prova: 'Prova',
    /** Tooltip of «Prova». */
    provaNota: 'Dieci domande fisse: guarda se il modello sceglie lo strumento giusto. Lo carica in memoria.',
    provando: 'Provo dodici domande, ci vuole un paio di minuti…',
    /** @param data Day and month of the last trial. The outcome is in «Come vanno i modelli». */
    provatoIl: (data: string) => `provato il ${data}`,
    /**
     * @param giusti scelte giuste @param totale domande @param accettabili scelte accettabili @param secondi media
     */
    provaEsito: (giusti: number, totale: number, accettabili: number, secondi: string) =>
      `Strumento giusto ${giusti} volte su ${totale}${accettabili ? `, accettabile ${accettabili}` : ''} · ${secondi} s a domanda`,
    eliminare: 'Eliminare?',
    si: 'Sì',
    no: 'No'
  },
  modello: {
    nuove: 'Modello delle chat nuove',
    nuoveNota:
      'Il nome scritto come in Ollama. Con 8 GB di memoria: gemma4:e2b-it-qat. Con 16 GB: gemma4:12b-it-qat. Con 24 GB o più: gemma4:26b-a4b-it-qat.',
    contesto: 'Memoria della chat (token)',
    contestoNota:
      'Quanto testo il modello tiene a mente. 8192 con 8 GB di memoria, 16384 da 16 GB in su. Se non carica, abbassala.',
    contestoOpenAI: 'Con un server in formato OpenAI il limite lo decide il server: questo valore non viene inviato.',
    riassunto: 'Riassumi da sola le chat lunghe',
    riassuntoNota:
      'Quando una chat riempie quasi tutto il contesto, finita la risposta Fioca riassume la parte vecchia e tiene intatti gli ultimi scambi. I messaggi restano tutti sullo schermo.',
    acceso: 'Quanto resta acceso',
    accesoNota:
      'Dopo l’ultima risposta Ollama scarica il modello e il computer si raffredda. La prossima risposta lo ricarica. Con un server OpenAI non si usa.',
    acceso5: '5 minuti',
    acceso30: '30 minuti',
    accesoSempre: 'Finché non liberi la memoria',
    fantasia: 'Fantasia',
    fantasiaNota: 'Da 0 (preciso e ripetibile) a 2 (molto libero). 0,4 va bene quasi sempre.',
    risultati: 'Risultati per ricerca web',
    approfondita: 'Ricerca web approfondita',
    approfonditaNota: 'Il modello fa più ricerche e legge più pagine prima di rispondere. Più completa, più lenta.',
    risultatiNota: 'Da 1 a 8. Con più risultati la risposta è più documentata, ma più lenta.',
    python: 'Python per la ricerca web',
    sfoglia: 'Sfoglia',
    pythonNome: 'Il file deve chiamarsi python o python3 (su Windows python.exe).',
    pythonNota: 'Serve solo per cercare in rete. Come si prepara, passo per passo, è nella guida di Fioca.'
  },
  memoria: {
    tutto: 'Tutto quello che Fioca ricorda, progetto per progetto. Le modifiche valgono quando premi Salva.',
    tuttoNiente: 'Fioca non ricorda ancora niente di te.',
    tuttoSoloLettura: 'Dal telefono si legge soltanto: correggi dal computer.',
    correggi: 'Correggi',
    togliRiga: 'Togli',
    fatto: 'Fatto',
    annulla: 'Annulla',
    togliTutto: 'Togli tutto',
    togliTuttoConferma:
      'Togliere tutto quello che Fioca ricorda, in ogni progetto? Le istruzioni restano. Diventa definitivo quando premi Salva.',
    dove: 'Per le chat fuori dai progetti. I progetti, con le loro istruzioni, si creano dalla barra a sinistra.',
    ricorda: 'Cose da ricordare',
    pulisci: 'Riordina le note',
    pulisciNota:
      'Il modello propone di unire le righe doppie e togliere quelle superate. Decidi tu, voce per voce, poi salvi come sempre.',
    pulisciAttesa: 'Leggo le note…',
    pulisciNiente: 'Niente da riordinare.',
    unisci: 'Unisci in:',
    togli: 'Togli:',
    accetta: 'Accetta',
    rifiuta: 'No',
    nonPiuQui: 'Questa riga è cambiata, la proposta non vale più.',
    ricordaEsempio: 'Per esempio: abito a Torino, ho due figli, lavoro in cucina.',
    rispondi: 'Come rispondere',
    rispondiEsempio: 'Per esempio: breve, in italiano, senza preamboli.',
    siti: 'Siti da leggere per il digest',
    sitiEsempio: 'Un sito o un feed per riga. Il digest li legge prima di cercare il resto.',
    apri: 'Apri la nota come file',
    nonSiApre: 'Il file non si apre.',
    file: 'La nota è anche un file in Documenti › llm-locale › quaderni: se lo cambi lì, Fioca lo rilegge.'
  },
  rete: {
    soloQui: 'Solo questo computer',
    codice: 'Codice per gli altri dispositivi',
    chiusa: 'Telefono e altri computer non trovano Fioca finché questa voce è accesa.',
    link: 'Link di accesso',
    copia: 'Copia link',
    copiato: 'Link copiato',
    senzaRete: 'Nessun indirizzo di rete trovato. Il computer deve essere collegato alla rete di casa.',
    linkSulComputer: 'Il link da copiare sta nelle Impostazioni sul computer.',
    aperta:
      'Con tutte e due spente, chiunque sia sulla tua Wi-Fi può aprire Fioca e leggere le chat. Dal telefono: lume.local:8787. Su una rete non tua, accendi una delle due.'
  },
  dati: {
    errori: 'Registro degli errori',
    erroriNota:
      'Gli ultimi 50 errori del modello, della ricerca e delle automazioni, anche dopo un riavvio. Restano su questo computer, senza indirizzi, percorsi o chiavi.',
    erroriMostra: 'Mostra',
    erroriVuoto: 'Nessun errore registrato.',
    erroriCopia: 'Copia',
    erroriSalva: 'Salva',
    erroriCopiato: 'Copiato.',
    erroriSalvato: 'Salvato.',
    erroriSvuota: 'Svuota',
    erroriSvuotato: 'Registro svuotato.',
    erroriFonti: {
      modello: 'Modello',
      ricerca: 'Ricerca',
      automazione: 'Automazione',
      strumento: 'Strumento',
      telegram: 'Telegram'
    },
    giorni: 'Per quanti giorni tenere le chat',
    giorniNota:
      'All’avvio si cancellano quelle più vecchie e quelle vuote. 0 le tiene per sempre. Le chat fissate in cima (al massimo due) restano.',
    giorniSulComputer: 'Si cambia sul computer.',
    tieniVocali: 'Riascolta i vocali',
    tieniVocaliNota:
      'Il suono dei vocali che alleghi qui resta 30 giorni, cifrato con le chat e fuori dalle copie: un clic su una frase la fa risentire. È la voce di un’altra persona. Solo sul Mac.',
    copia: 'Copia dello storico',
    copiaNota: 'Salva chat e quaderni in un file, per tenerli al sicuro o portarli su un altro computer.',
    rimettiSulComputer: 'Per rimetterla serve il computer.',
    scarica: 'Scarica una copia',
    rimetti: 'Rimetti una copia',
    salvata: 'Copia salvata.',
    pronta: 'Copia pronta.',
    nonCopia: 'Non riesco a fare la copia.',
    illeggibile: 'Questo file non si legge.',
    conferma:
      'Questa copia sostituisce le chat e i quaderni che hai adesso. Le impostazioni del modello restano.\n\nPrima Fioca salva quelli di adesso nella cartella delle copie.',
    automatica: 'Copia ogni settimana',
    automaticaNota:
      'Fioca salva da sola le chat e i quaderni in una cartella che scegli, una volta a settimana. Restano le ultime 4. Scegli una cartella fuori da Fioca, per esempio su un disco esterno.',
    automaticaScegli: 'Scegli la cartella',
    automaticaIcloud: 'Usa iCloud Drive',
    automaticaIcloudNo: 'iCloud Drive non è attivo su questo Mac.',
    automaticaIcloudAvviso:
      'Senza «Cifra le chat» accesa, in iCloud Drive la copia è in chiaro: chi entra nel tuo account Apple può leggere le chat.',
    automaticaCambia: 'Cambia cartella',
    automaticaTogli: 'Spegni',
    automaticaSulComputer: 'Si sceglie sul computer.',
    /** @param dove The folder chosen. */
    automaticaIn: (dove: string) => `Cartella: ${dove}`,
    automaticaNessuna: 'Ancora nessuna copia in questa cartella.',
    /** @param quando The day of the newest copy. */
    automaticaUltima: (quando: string) => `Ultima copia: ${quando}.`,
    automaticaDentro: (chat: number) =>
      chat === 1 ? 'Riaperta: dentro c’è 1 chat.' : `Riaperta: dentro ci sono ${chat} chat.`,
    automaticaNonSiApre: 'L’ultima copia non si apre. Controlla il disco, o scarica una copia.',
    automaticaMancaCartella: 'Non trovo la cartella. Se è su un disco esterno, collegalo.',
    automaticaNonScrive: 'Non riesco a scrivere nella cartella.',
    copie: 'Copie su questo computer',
    copieNota:
      'Una al giorno, le ultime sette, e una prima di ogni versione nuova. Ripristinare sostituisce chat e progetti; prima ne faccio una di quelle di adesso. Le schede già proposte e il collegamento con le chat di Telegram non tornano.',
    copiePrima: (version: string) => `Prima della ${version}`,
    copieRipristina: 'Ripristina',
    copieConferma: (name: string) =>
      `Rimettere le chat di «${name}»? Quelle di adesso vengono sostituite, dopo una copia.`,
    copieFatto: 'Fatto: le chat sono quelle della copia.',
    nonRimessa: 'Non riesco a rimettere la copia.',
    /**
     * After restoring a backup: chats too old to come back.
     * @param giorni Retention setting.
     * @param quante How many.
     */
    scadute: (giorni: number, quante: number) =>
      `Chat più vecchie di ${giorni} giorni, non tornate: ${quante}. Per tenerle, metti 0 in «Per quanti giorni tenere le chat», salva e rimetti la copia.`,
    /**
     * After restoring a backup: chats that could not be read.
     * @param quante How many.
     */
    scartate: (quante: number) => `Chat che non si leggono, non tornate: ${quante}.`
  },
  crediti: {
    creata: 'Fioca · creata da Alessio Brunello',
    licenzaBreve:
      '© 2026 · Software libero (AGPL-3.0), senza garanzia: puoi ridistribuirla alle condizioni della licenza.',
    licenza: 'Licenza',
    condizioni: 'Condizioni',
    sorgente: 'Codice sorgente'
  }
}
