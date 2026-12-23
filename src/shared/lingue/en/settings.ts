import type { Testi } from '../it'

export const impostazioni: Testi['impostazioni'] = {
  titolo: 'Settings',
  sezione: 'Section',
  chiudi: 'Close',
  salva: 'Save',
  nonSalvato: 'Could not save this setting. Try again.',
  nonSalvatiTitolo: 'Save your changes?',
  nonSalvatiTesto: 'You typed in some fields and did not save them.',
  nonSalvatiTorna: 'Go back',
  nonSalvatiScarta: 'Discard',
  schede: {
    generali: 'General',
    modello: 'Model',
    memoria: 'Memory',
    telefono: 'Phone',
    dati: 'Data',
    sicurezza: 'Security',
    strumenti: 'Tools'
  },
  cerca: {
    campo: 'Search settings',
    segnaposto: 'Search settings',
    nessuno: 'No settings found.'
  },
  titoli: {
    tutto: 'What Fioca knows about you',
    memoriaModello: 'Model memory',
    lingua: 'Language and startup',
    mattino: 'Every morning',
    primiPassi: 'First steps',
    aspetto: 'Look of this device',
    novita: 'What is new and checks',
    server: 'Model server',
    modelli: 'Installed models',
    risposte: 'Model and answers',
    web: 'Web search and Python',
    note: 'Notes and instructions',
    pulizia: 'Memory cleanup',
    fileNote: 'Notes file',
    calendario: 'Calendar',
    programmi: 'Programs and files',
    telegram: 'Telegram',
    esterni: 'External programs',
    accesso: 'Who can get in',
    altriComputer: 'Other computers',
    conservazione: 'Keeping chats',
    copie: 'Chat copies',
    esporta: 'Export and care of data',
    stato: 'Status and error log',
    blocco: 'Lock with Touch ID',
    cifratura: 'Chat encryption'
  },
  caricatore: {
    nome: 'Wait for the charger',
    nota: 'With the battery under 30%, the digest, the month close and watched folders wait for the charger: they are not skipped, they start as soon as you plug it in. A computer without a battery never waits.'
  },
  avvio: {
    nome: 'Open Fioca at startup',
    nota: 'After a restart your phone finds it and the digest starts without opening it by hand.'
  },
  scorciatoia: {
    nome: 'Quick window shortcut',
    nota: 'The keys that open the bar to ask from any app. If nothing happens, another app already owns them: pick others.',
    nessuna: 'None'
  },
  servizio: {
    nome: '“Ask Fioca” in the Services menu',
    nota: 'Select text in any app, right-click › Services › “Chiedi a Fioca”: Fioca opens with the text written, ready to send.'
  },
  ragiona: {
    nome: 'Think before answering',
    nota: 'More careful but slower answers. It is the same “Think” button under the message.'
  },
  digest: {
    nome: 'Morning digest',
    nota: 'A round-up of the news ready every day, using the sites written in Memory. Fioca must be open: if the computer is asleep, it prepares it on waking, within eight hours.',
    aCheOra: 'What time',
    ora: 'Digest time',
    chiuso: 'Change it on the computer, or from here with the access code on.'
  },
  prove: {
    nome: 'First tries on the bar',
    nota: 'The entry at the bottom with six things to try. It goes by itself once you have done them all.',
    apri: 'Open First tries',
    apriNota: 'What you have tried and what you have not.'
  },
  aspetto: {
    testo: 'Text size',
    nota: 'Only for this device: the phone can differ from the computer.',
    piccolo: 'Small',
    normale: 'Normal',
    grande: 'Large',
    tema: 'Theme',
    scuro: 'Dark',
    chiaro: 'Light',
    carta: 'Paper',
    contrasto: 'High contrast',
    automatico: 'Like the system',
    movimento: 'Movement',
    movimentoNota: '“Less” turns animations off, even if the system does not ask for it.',
    delSistema: 'Like the system',
    meno: 'Less',
    carattere: 'Typeface',
    suono: 'Sound when a reply is done',
    suonoNota: 'A short chime on this device, while the page is open.',
    spento: 'Off',
    acceso: 'On',
    carattereNota:
      '“Easy to read” uses plainer letters with more space between letters and words: it helps with dyslexia and tired eyes.',
    facile: 'Easy to read'
  },
  controlla: {
    nome: 'Check that everything works',
    nota: 'Ollama, model, web search and phone. If something is wrong, the first row says why.'
  },
  server: {
    nome: 'Model server',
    nota: 'If you don’t know what to pick, keep Ollama. OpenAI format: LM Studio, Jan, llama.cpp, vLLM.',
    trovati: 'Found on this computer',
    usa: (nome: string, modelli: number) => `Use ${nome} (${modelli === 1 ? '1 model' : `${modelli} models`})`,
    formatoOpenAI: 'OpenAI format',
    indirizzo: 'Server address',
    indirizzoNota: 'For LM Studio it is usually http://127.0.0.1:1234/v1.',
    chiave: 'API key',
    chiaveNota: 'Only online services need it. It stays on this computer, encrypted.',
    intestazioni: 'Extra headers',
    intestazioniNota:
      'For proxies and servers that ask for them: one per line, as “Name: value”. They stay on this computer, encrypted.',
    chiaveVuota: 'Empty if the server is on this computer',
    keepsSecret: 'Empty: the saved one stays, if the address does not change',
    esce: 'This address is not your computer: your chats leave from here.',
    ollama: 'Ollama address',
    ollamaNota: 'Leave it as it is if Ollama is on this computer.',
    searxng: 'SearXNG address',
    searxngStorto: 'This does not look like an address: it must start with http:// or https://. It will not be saved.',
    searxngNota:
      'Optional: your own SearXNG server (with the JSON format on) instead of DuckDuckGo. If it does not answer, DuckDuckGo is used.',
    soloComputer: 'Model address, key and Python can only be changed on the computer.'
  },
  stato: {
    risponde: 'Ollama is answering',
    nonRisponde: 'Ollama is not answering',
    inMemoria: (models, used, total) => `In memory: ${models} (${used} of ${total})`,
    nessuno: (total) => `No model in memory. The computer has ${total}.`,
    libera: 'Free the memory',
    libero: 'Freeing the memory…'
  },
  modelli: {
    titolo: 'Models on this computer',
    spazio: (totale: string, libero: string | null) =>
      `They take ${totale}.${libero ? ` Free on the disk: ${libero}.` : ''}`,
    nuvola: 'online',
    nonEliminato: 'It could not be deleted.',
    inUso: 'in use',
    entra: 'Fits',
    alLimite: 'Tight',
    troppoGrande: 'Too big',
    usa: 'Use',
    elimina: 'Delete',
    prova: 'Try',
    provaNota: 'Ten fixed questions: checks whether the model picks the right tool. It loads the model into memory.',
    provando: 'Trying twelve questions, it takes a couple of minutes…',
    provatoIl: (data: string) => `tried on ${data}`,
    provaEsito: (giusti, totale, accettabili, secondi) =>
      `Right tool ${giusti} times out of ${totale}${accettabili ? `, acceptable ${accettabili}` : ''} · ${secondi} s per question`,
    eliminare: 'Delete?',
    si: 'Yes',
    no: 'No'
  },
  modello: {
    nuove: 'Model for new chats',
    nuoveNota:
      'The name as written in Ollama. With 8 GB of memory: gemma4:e2b-it-qat. With 16 GB: gemma4:12b-it-qat. With 24 GB or more: gemma4:26b-a4b-it-qat.',
    contesto: 'Chat memory (tokens)',
    contestoNota:
      'How much text the model keeps in mind. 8192 with 8 GB of memory, 16384 from 16 GB up. If it doesn’t load, lower it.',
    contestoOpenAI: 'With an OpenAI-format server the server sets the limit: this value is not sent.',
    riassunto: 'Summarise long chats by itself',
    riassuntoNota:
      'When a chat fills almost all the context, after the answer Fioca summarises the old part and keeps the latest exchanges whole. Every message stays on screen.',
    acceso: 'How long it stays loaded',
    accesoNota:
      'After the last answer Ollama unloads the model and the computer cools down. The next answer loads it again. Not used with an OpenAI server.',
    acceso5: '5 minutes',
    acceso30: '30 minutes',
    accesoSempre: 'Until you free the memory',
    fantasia: 'Creativity',
    fantasiaNota: 'From 0 (precise and repeatable) to 2 (very free). 0.4 is almost always fine.',
    risultati: 'Results per web search',
    approfondita: 'Deeper web search',
    approfonditaNota: 'The model searches more and reads more pages before answering. More complete, slower.',
    risultatiNota: 'From 1 to 8. More results give a better documented but slower answer.',
    python: 'Python for web search',
    sfoglia: 'Browse',
    pythonNome: 'The file must be called python or python3 (on Windows python.exe).',
    pythonNota: 'Only needed to search the web. Fioca’s guide explains how to set it up, step by step.'
  },
  memoria: {
    tutto: 'Everything Fioca remembers, project by project. Changes count when you press Save.',
    tuttoNiente: 'Fioca does not remember anything about you yet.',
    tuttoSoloLettura: 'From the phone you can only read: correct it from the computer.',
    correggi: 'Correct',
    togliRiga: 'Remove',
    fatto: 'Done',
    annulla: 'Cancel',
    togliTutto: 'Remove all',
    togliTuttoConferma:
      'Remove everything Fioca remembers, in every project? Instructions stay. It becomes final when you press Save.',
    dove: 'For chats outside projects. Projects, with their own instructions, are created from the sidebar.',
    ricorda: 'Things to remember',
    pulisci: 'Tidy the notes',
    pulisciNota:
      'The model suggests merging repeated lines and dropping outdated ones. You decide, one by one, then save as usual.',
    pulisciAttesa: 'Reading the notes…',
    pulisciNiente: 'Nothing to tidy.',
    unisci: 'Merge into:',
    togli: 'Remove:',
    accetta: 'Accept',
    rifiuta: 'No',
    nonPiuQui: 'This line has changed, the suggestion no longer applies.',
    ricordaEsempio: 'For example: I live in Turin, I have two children, I work in a kitchen.',
    rispondi: 'How to answer',
    rispondiEsempio: 'For example: short, in English, no preamble.',
    siti: 'Sites to read for the digest',
    sitiEsempio: 'One site or feed per line. The digest reads them before searching for the rest.',
    apri: 'Open the note as a file',
    nonSiApre: 'The file does not open.',
    file: 'The note is also a file in Documents › llm-locale › quaderni: if you change it there, Fioca reads it again.'
  },
  rete: {
    soloQui: 'This computer only',
    codice: 'Code for other devices',
    chiusa: 'Phones and other computers can’t find Fioca while this is on.',
    link: 'Access link',
    copia: 'Copy link',
    copiato: 'Link copied',
    senzaRete: 'No network address found. The computer must be connected to your home network.',
    linkSulComputer: 'The link to copy is in Settings on the computer.',
    aperta:
      'With both off, anyone on your Wi-Fi can open Fioca and read your chats. From your phone: lume.local:8787. On a network that isn’t yours, turn one of them on.'
  },
  dati: {
    errori: 'Error log',
    erroriNota:
      'The latest 50 errors from the model, the search and the automations, kept after a restart. They stay on this computer, with no addresses, paths or keys.',
    erroriMostra: 'Show',
    erroriVuoto: 'No errors recorded.',
    erroriCopia: 'Copy',
    erroriSalva: 'Save',
    erroriCopiato: 'Copied.',
    erroriSalvato: 'Saved.',
    erroriSvuota: 'Clear',
    erroriSvuotato: 'Log cleared.',
    erroriFonti: {
      modello: 'Model',
      ricerca: 'Search',
      automazione: 'Automation',
      strumento: 'Tool',
      telegram: 'Telegram'
    },
    giorni: 'How many days to keep chats',
    giorniNota:
      'At startup older and empty chats are deleted. 0 keeps them forever. Chats pinned to the top (two at most) stay.',
    giorniSulComputer: 'Change it on the computer.',
    tieniVocali: 'Hear voice notes again',
    tieniVocaliNota:
      'The sound of the voice notes you attach here is kept for 30 days, encrypted with the chats and left out of copies: a click on a sentence plays it. It is another person’s voice. Mac only.',
    copia: 'Copy of your history',
    copiaNota: 'Saves chats and notebooks to a file, to keep them safe or move them to another computer.',
    rimettiSulComputer: 'Restoring it needs the computer.',
    scarica: 'Download a copy',
    rimetti: 'Restore a copy',
    salvata: 'Copy saved.',
    pronta: 'Copy ready.',
    nonCopia: 'Could not make the copy.',
    illeggibile: 'This file can’t be read.',
    conferma:
      'This copy replaces the chats and notebooks you have now. Model settings stay.\n\nFirst Fioca saves the current ones in the copies folder.',
    automatica: 'Copy every week',
    automaticaNota:
      'Fioca saves chats and notebooks by itself to a folder you choose, once a week. The last 4 stay. Pick a folder outside Fioca, for example on an external drive.',
    automaticaScegli: 'Choose the folder',
    automaticaIcloud: 'Use iCloud Drive',
    automaticaIcloudNo: 'iCloud Drive is not on for this Mac.',
    automaticaIcloudAvviso:
      'Unless “Encrypt the chats” is on, the copy in iCloud Drive is plain text: anyone who gets into your Apple account can read the chats.',
    automaticaCambia: 'Change folder',
    automaticaTogli: 'Turn off',
    automaticaSulComputer: 'It is chosen on the computer.',
    automaticaIn: (dove: string) => `Folder: ${dove}`,
    automaticaNessuna: 'No copy in this folder yet.',
    automaticaUltima: (quando: string) => `Last copy: ${quando}.`,
    automaticaDentro: (chat: number) =>
      chat === 1 ? 'Opened again: 1 chat inside.' : `Opened again: ${chat} chats inside.`,
    automaticaNonSiApre: 'The last copy does not open. Check the disk, or download a copy.',
    automaticaMancaCartella: 'I cannot find the folder. If it is on an external drive, plug it in.',
    automaticaNonScrive: 'I cannot write to the folder.',
    copie: 'Copies on this computer',
    copieNota:
      'One a day, the last seven, and one before every new version. Restoring replaces chats and projects; first I copy the ones there are now. Cards already proposed and the link with Telegram chats do not come back.',
    copiePrima: (version: string) => `Before ${version}`,
    copieRipristina: 'Restore',
    copieConferma: (name: string) => `Put back the chats of “${name}”? The current ones are replaced, after a copy.`,
    copieFatto: 'Done: the chats are those of the copy.',
    nonRimessa: 'Could not restore the copy.',
    /**
     * After restoring a backup: chats too old to come back.
     * @param giorni Retention setting.
     * @param quante How many.
     */
    scadute: (giorni: number, quante: number) =>
      `Chats older than ${giorni} days, not restored: ${quante}. To keep them, set “How many days to keep chats” to 0, save and restore the copy again.`,
    /**
     * After restoring a backup: chats that could not be read.
     * @param quante How many.
     */
    scartate: (quante: number) => `Unreadable chats, not restored: ${quante}.`
  },
  crediti: {
    creata: 'Fioca · created by Alessio Brunello',
    licenzaBreve:
      '© 2026 · Free software (AGPL-3.0), without warranty: you may redistribute it under the terms of the license.',
    licenza: 'License',
    condizioni: 'Terms',
    sorgente: 'Source code'
  }
}
