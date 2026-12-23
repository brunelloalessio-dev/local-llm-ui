// The Coding mode: the steps under an answer, the cards, the sidebar, the header of a coding chat.
export const coding = {
  steps: {
    /** @param where The repository or folder mapped. */
    map: (where: string) => `Guardato la mappa di ${where}`,
    /** @param where The folder listed. */
    tree: (where: string) => `Guardato i file di ${where}`,
    /** @param path The file read. */
    read: (path: string) => `Letto ${path}`,
    /** @param text What was searched. */
    search: (text: string) => `Cercato «${text}»`,
    /** @param what The git command. */
    git: (what: string) => `git ${what}`,
    /** @param path The file. */
    write: (path: string) => `Scritto ${path}`,
    /** @param path The file. */
    edit: (path: string) => `Modificato ${path}`,
    /** @param path The file. */
    delete: (path: string) => `Cancellato ${path}`,
    /** @param command The command. */
    command: (command: string) => `Lanciato ${command}`,
    /** @param what The step refused. */
    refused: (what: string) => `Non consentito: ${what}`,
    /** @param what The step that failed. */
    failed: (what: string) => `Non riuscito: ${what}`,
    waiting: 'Aspetto il tuo sì…',
    running: 'Il comando è in corso…'
  },
  card: {
    /** @param count Equal lines folded in the diff. */
    sameLines: (count: number) => (count === 1 ? '… 1 riga uguale' : `… ${count} righe uguali`),
    /** @param count Rows of the diff not shown. */
    moreRows: (count: number) => `… e altre ${count} righe`,
    write: 'Scrivere questo file?',
    edit: 'Modificare questo file?',
    delete: 'Cancellare questo file?',
    command: 'Lanciare questo comando?',
    dangerous: 'Comando che può cancellare lavoro o mandarlo fuori: guardalo bene.',
    /** @param where The repository. */
    inFolder: (where: string) => `In ${where}`,
    apply: 'Applica',
    applyRemember: 'Applica e ricorda',
    run: 'Lancia',
    runRemember: 'Lancia e ricorda',
    no: 'No',
    holdToApply: 'Tieni premuto per applicare',
    phoneOnce: 'Dal telefono vale solo per questo passo.',
    needsCode: 'Dal telefono si approva solo con il codice d’accesso acceso (Impostazioni › Telefono).'
  },
  sidebar: {
    chats: 'Chat',
    coding: 'Coding',
    addRepo: 'Aggiungi repo',
    newChat: 'Nuova chat',
    noRepos: 'Nessuna repo ancora. Aggiungi la cartella di un progetto con git.',
    noReposPhone: 'Nessuna repo ancora: si aggiungono dal computer.',
    pickFolder: 'Scegli la cartella del progetto',
    notRepo: 'Quella cartella non è dentro una repo git.',
    missing: 'Cartella non trovata',
    worktree: 'worktree',
    forget: 'Togli dall’elenco',
    removeWorktree: 'Rimuovi worktree',
    removeWorktreeConfirm: 'Rimuovere questo worktree? La cartella sparisce, il ramo resta.',
    settings: 'Note e controllo…'
  },
  repoInstructions: {
    title: 'Istruzioni della repo',
    /** @param file The file found, for example AGENTS.md. */
    found: (file: string) => `Ho trovato ${file}. Lo usiamo come note della repo? Lo leggerà ogni chat su questa repo.`,
    cut: 'Il file è più lungo: entra solo la parte qui sopra.',
    later: 'Non ora',
    use: 'Usa come note',
    /** @param file The file found, for example AGENTS.md. */
    take: (file: string) => `Prendi da ${file}`,
    failed: 'Non sono riuscito a salvare.'
  },
  repoSettings: {
    title: 'Note e controllo',
    notes: 'Note della repo',
    notesHelp:
      'Ogni chat su questa repo le legge: stile, regole, cose da ricordare. Anche una proposta del modello, se dici «Tieni», finisce qui.',
    check: 'Comando di controllo',
    checkHelp:
      'Parte dopo ogni modifica applicata, con il suo permesso, e gli errori tornano al modello. Per esempio: npx tsc --noEmit',
    save: 'Salva',
    cancel: 'Annulla',
    failed: 'Non sono riuscito a salvare.'
  },
  /** «Save the work»: a commit of the changes with a message the model proposes. Window only. */
  saveWork: {
    button: 'Salva il lavoro',
    title: 'Salva il lavoro',
    note: 'Il messaggio lo propone il modello guardando le modifiche: cambialo se vuoi. Niente push.',
    reading: 'Leggo le modifiche…',
    files: 'File nel commit',
    /** @param path A file kept out. */
    secret: (path: string) => `${path}: sembra un segreto, resta fuori`,
    message: 'Messaggio del commit',
    command: 'Comando',
    commit: 'Fai il commit',
    close: 'Chiudi',
    cancel: 'Annulla',
    done: 'Commit fatto.',
    nothing: 'Non ci sono modifiche da salvare.',
    onlySecrets: 'Sono cambiati solo file che sembrano segreti: restano fuori.',
    noRepo: 'La repo di questa chat non c’è più.',
    online: 'Il messaggio lo scrive solo un modello che resta su questo computer.',
    failed: 'Git non ha fatto il commit.',
    changed: 'Le modifiche sono cambiate: riapri «Salva il lavoro».',
    fallback: (count: number) => (count === 1 ? 'Salva 1 file' : `Salva ${count} file`)
  },
  header: {
    /** @param count Files changed. */
    changes: (count: number) => (count === 1 ? '1 modifica' : `${count} modifiche`),
    clean: 'pulito',
    branches: 'Rami',
    newBranch: 'Nuovo ramo…',
    newWorktree: 'Nuovo worktree…',
    branchName: 'Nome del nuovo ramo',
    create: 'Crea',
    cancel: 'Annulla',
    dirty: 'Ci sono modifiche non salvate: fai un commit prima di cambiare ramo.',
    badName: 'Nome del ramo non valido.',
    levels: { ask: 'Chiedo sempre', session: 'Chiedo una volta per sessione', chat: 'Fai da solo in questa chat' },
    levelsShort: { ask: 'Chiedo sempre', session: 'Per sessione', chat: 'Da solo' },
    levelNote: 'I comandi pericolosi chiedono comunque.',
    commit: 'Commit automatico',
    commitNote: 'Ogni modifica che approvi va in un commit suo, solo di quel file. Spento di partenza.',
    go: 'Vai',
    goNote: 'Il piano è pronto: «Vai» spegne il Plan e lo esegue.',
    levelPhone: 'Il livello si cambia dal computer.',
    codeButton: 'Coding'
  },
  worktree: {
    title: 'Nuovo worktree',
    from: 'Parte dal ramo',
    branch: 'Nuovo ramo',
    /** @param folder The folder that will be made. */
    folder: (folder: string) => `Nasce la cartella ${folder}`,
    exists: 'C’è già una cartella con quel nome accanto alla repo.'
  },
  empty: {
    /** @param repo The repository's name. */
    title: (repo: string) => `Cosa facciamo su ${repo}?`,
    /** `text` is on the button; `ask` is what is sent, when the short words are not enough for a good answer. */
    ideas: [
      {
        text: 'Spiegami com’è fatta questa repo',
        ask: 'Spiegami com’è fatta questa repo, a chi non l’ha mai vista. Guarda prima la mappa, l’albero e il README, poi apri i file da cui parte tutto. Dimmi in poche righe cosa fa, poi da quali file cominciare a leggere (al massimo cinque, in ordine, con il perché) e come si prova. Chiudi con un disegno mermaid delle parti principali, al massimo otto riquadri. Nomina solo file che hai visto; quello che non sai, dillo.'
      },
      { text: 'Lancia i test e dimmi cosa non va', ask: '' },
      { text: 'Proponi un piccolo miglioramento', ask: '' }
    ],
    local: 'Solo con un modello che resta su questo computer: il codice non va online.'
  },
  /** Every file the chat changed, in one sheet. */
  changes: {
    title: 'Modifiche di questa chat',
    empty: 'Nessun file cambiato da questa chat.',
    loading: 'Leggo i file…',
    undo: 'Annulla',
    /** The name of the button for the screen reader. @param path The file. */
    undoFile: (path: string) => `Annulla le modifiche a ${path}`,
    changed: 'Cambiato dopo da altri: non lo tocco.',
    gone: 'La copia di prima non c’è più.'
  },
  /** «Rileggi»: the model looks again at the changes. */
  review: {
    read: 'Rileggi',
    reading: 'Rileggo le modifiche…',
    note: 'Il modello cerca errori e li segna sotto la riga. Non cambia niente, e può sbagliare.',
    none: 'Riletto: non ho trovato errori. Può esserci lo stesso qualcosa che non vedo.',
    /** @param count How many doubts. */
    found: (count: number) => (count === 1 ? '1 dubbio' : `${count} dubbi`),
    /** @param files The files too long, or not understood. */
    unread: (files: string) => `Non riletti: ${files}`,
    fix: 'Correggi',
    fine: 'Va bene',
    /** The message «Fix» sends in the chat. */
    request: (path: string, line: number, code: string, doubt: string) =>
      `In \`${path}\`, riga ${line}:\n\n\`\`\`\n${code}\n\`\`\`\n\n${doubt}\n\nControlla se è vero e, se lo è, correggi.`,
    busy: 'Il modello sta facendo altro. Riprova tra poco.',
    online: 'Solo con un modello che resta su questo computer: il codice non va online.',
    model: 'Il modello non risponde. Controlla che sia acceso.'
  },
  log: {
    title: 'Registro delle azioni',
    empty: 'Nessuna azione ancora in questa chat.',
    undo: 'Annulla',
    back: 'Torna a qui',
    /** @param step The line of the step gone back to. */
    backTo: (step: string) => `Torno a dopo «${step}».`,
    /** @param files The files put back. */
    backFiles: (files: string) => `Tornano com’erano: ${files}`,
    /** @param commands The commands that stay done. */
    backCommands: (commands: string) => `Non si annullano: ${commands}`,
    keep: 'Lascia stare',
    holdBack: 'Tieni premuto per tornare',
    nothingLater: 'Dopo questo passo non c’è niente da rimettere.',
    /** @param at Where it stopped. @param left Files not put back. */
    stopped: (at: string, left: string[]) =>
      `Mi sono fermato a ${at}: è cambiato dopo, o la copia di prima non c’è più. Non rimessi: ${left.join(', ')}.`,
    undone: 'Annullato',
    changed: 'Il file è cambiato dopo: non lo tocco.',
    gone: 'La copia di prima non c’è più.',
    /** @param by Who said yes. */
    by: (by: 'computer' | 'phone' | 'alone') =>
      ({ computer: 'dal computer', phone: 'dal telefono', alone: 'da solo' })[by]
  },
  errors: {
    notHere: 'Il Coding funziona solo con un modello che resta su questo computer.',
    noRepo: 'La repo di questa chat non c’è più nell’elenco.',
    phoneNoCode: 'Dal telefono, senza codice d’accesso, il Coding legge soltanto.',
    path: 'Percorso non consentito: solo file dentro la repo, mai in .git.',
    notFound: 'Il testo da trovare non c’è nel file.',
    twice: 'Il testo da trovare compare più volte: copia un pezzo più lungo.',
    planMode: 'Sei in modalità Piano: non puoi cambiare niente. Scrivi il piano e fermati.',
    editArgs: 'Servono percorso, trova e sostituisci.',
    tooLong: 'Il contenuto è troppo lungo per un solo passo.'
  },
  unwritten: 'Nessun file è stato scritto in questo giro, anche se la risposta dice di sì.'
}
