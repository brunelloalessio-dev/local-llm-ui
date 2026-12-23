// What the computer itself shows: menu, notification area, dialogs.
export const computer = {
  // What is asked to the model when a photo or a document is sent without a word.
  onYourBehalf: { photo: 'Guarda questa foto.', document: 'Dimmi cosa contiene.' },
  // Title of a chat that starts with a photo and no words.
  photoTitle: 'Foto',
  // Notification when a long answer is ready and the window is not in front.
  replyReady: 'La risposta è pronta.',
  /** Why a timer started by hand did not start. */
  timerProblems: {
    busy: 'Aspetta che finisca la risposta, poi riprova.',
    full: 'Ci sono già troppi timer in corso.',
    wrong: 'Questo timer non si può avviare.'
  },
  /** @param minutes How long. @param text What it is for. */
  timerSet: (minutes: number, text: string) =>
    `⏱ Timer di ${minutes === 1 ? '1 minuto' : `${minutes} minuti`}${text ? `: ${text}` : '.'}`,
  timerRang: (text: string) => (text ? `⏰ Timer scaduto: ${text}` : '⏰ Il timer è scaduto.'),
  copyUnreadable: 'L’ultima copia delle chat non si apre. Guarda in Impostazioni › Dati.',
  diskLow: 'Il disco è quasi pieno: chat e copie rischiano di non salvarsi. Guarda in Impostazioni › Dati.',
  // Notification when the keys chosen for the quick window belong to another app.
  shortcutTaken: (keys: string) => `Le scorciatoie ${keys} sono già usate da un’altra app: resta quella di prima.`,
  menu: {
    updates: 'Cerca aggiornamenti…',
    quit: 'Esci da Fioca',
    about: 'Informazioni su Fioca',
    hide: 'Nascondi Fioca',
    hideOthers: 'Nascondi le altre',
    showAll: 'Mostra tutto',
    edit: 'Modifica',
    undo: 'Annulla',
    redo: 'Ripeti',
    cut: 'Taglia',
    copy: 'Copia',
    paste: 'Incolla',
    selectAll: 'Seleziona tutto',
    view: 'Vista',
    zoomIn: 'Testo più grande',
    zoomOut: 'Testo più piccolo',
    zoomReset: 'Dimensione normale',
    sidebar: 'Mostra o nascondi la barra',
    chat: 'Conversazione',
    newChat: 'Nuova chat',
    retry: 'Rifai l’ultima risposta',
    copyLast: 'Copia l’ultima risposta',
    web: 'Accendi o spegni Web',
    settings: 'Impostazioni',
    lock: 'Blocca Fioca',
    window: 'Finestra',
    minimize: 'Contrai',
    zoom: 'Zoom',
    close: 'Chiudi'
  },
  /** The reason the system dialog gives, after «Fioca wants to…». */
  lock: { reason: 'sbloccare Fioca' },
  tray: { running: 'Fioca è accesa', open: 'Apri Fioca', quit: 'Esci', ask: 'Chiedi a Fioca', newChat: 'Nuova chat' },
  save: {
    shareTitle: 'Copia di Fioca',
    pythonPrompt: 'Percorso di Python sul computer',
    reply: 'Esporta la risposta',
    replyFile: 'risposta',
    chat: 'Esporta la chat',
    writing: 'Salva il testo',
    chatFile: 'chat',
    pdfFailed: 'Non riesco a creare il PDF.',
    pdfCut: 'La chat è più lunga: il PDF si ferma qui.',
    imageFailed: 'Non riesco a creare l’immagine.',
    imageCut: 'La risposta è più lunga: l’immagine si ferma qui.',
    copy: 'Salva la copia',
    copyFolderTitle: 'Scegli la cartella per le copie',
    watchedFolderTitle: 'Scegli la cartella che l’automazione può leggere',
    pythonTitle: 'Scegli il Python del kit',
    /**
     * Line of the dialog that picks Python.
     * @param usual Where it usually is.
     */
    pythonMessage: (usual: string) => `Seleziona il Python della ricerca, di solito ${usual}.`
  },
  files: {
    several: 'Far guardare a Fioca questi file?',
    folder: 'Far guardare a Fioca questa cartella?',
    one: 'Far leggere a Fioca questo file?',
    folderScope:
      'Di una cartella legge i file di questo livello (testo, PDF, Word, Excel). Le sottocartelle restano nomi.',
    /**
     * Warning that the content leaves the computer.
     * @param where Name of the external service.
     */
    goesOut: (where: string) => `Il modello è su ${where}: il contenuto uscirà da questo computer.`,
    allow: 'Consenti',
    sendWithout: 'Invia senza leggere',
    cancel: 'Annulla',
    // What the reading gives back: errors, and the list of a folder.
    /** @param name Name of the folder. */
    listingName: (name: string) => `Elenco di ${name}.txt`,
    /** @param path Path of the folder. */
    listingOf: (path: string) => `Cartella: ${path}`,
    newFilesOf: (path: string) => `File nuovi nella cartella: ${path}`,
    noNewFiles: (path: string) => `Nessun file nuovo nella cartella: ${path}`,
    listingNote:
      'I file di testo, PDF, Word ed Excel di questo livello sono riportati sotto. Le sottocartelle sono solo nomi.',
    /** @param count Files whose text was left out. */
    filesLeft: (count: number) => `Altri ${count} file non sono stati letti.`,
    /** @param name Name of the file. */
    fileCut: (name: string) => `«${name}» è stato accorciato.`,
    /** @param name Name of the file. */
    fileUnread: (name: string) => `«${name}» non si legge.`,
    /** @param count Entries left out. */
    more: (count: number) => `…e altri ${count} elementi.`,
    empty: '(vuota)',
    decimal: ',',
    /** @param name Name of the file. */
    tooBig: (name: string) => `«${name}» è troppo pesante.`,
    /** @param name Name of the file. */
    unreadable: (name: string) =>
      `«${name}» non lo so leggere: servono un PDF, un file .docx o .xlsx, un testo o una foto.`,
    /** @param name Name of the file. */
    notAllowed: (name: string) => `Il computer non lascia aprire «${name}».`,
    macPrivacy: 'Controlla in Impostazioni di Sistema, Privacy e sicurezza, File e cartelle.',
    cannotRead: 'Non riesco a leggere quel file.'
  },
  update: {
    onlyInstalled: "Il controllo degli aggiornamenti è nell'app installata.",
    checkFailed: 'Non riesco a cercare aggiornamenti.',
    /**
     * @param version Installed version.
     */
    upToDate: (version: string) => `Fioca ${version} è aggiornato.`,
    /**
     * @param version Version found.
     */
    ready: (version: string) => `È pronta la versione ${version}`,
    readyDetail: "Fioca scarica l'aggiornamento, si chiude e si riapre. Le chat restano su questo computer.",
    install: 'Installa e riapri',
    later: 'Più tardi',
    downloadFailed: 'Download non riuscito.',
    swapFailed: "Non riesco a sostituire l'app da solo.",
    /**
     * @param reason What went wrong.
     */
    swapDetail: (reason: string) => `${reason} Apro il disco: trascina Fioca in Applicazioni.`,
    /**
     * @param status HTTP status.
     */
    githubAnswered: (status: number) => `GitHub ha risposto ${status}`,
    /**
     * @param status HTTP status.
     */
    downloadStatus: (status: number) => `Download non riuscito (${status})`,
    wrongFile: 'Il file scaricato non corrisponde alla release.',
    noDisk: "Non riesco ad aprire il disco dell'aggiornamento.",
    noVolume: "Il disco dell'aggiornamento non ha un volume."
  }
}
