// The fixed questions of the tool trial, each with the call a good model makes first. Used by the whole trial
// (`npm run prova-strumenti`) and, the ones marked `quick`, by «Try» beside an installed model in the Settings.
// The same list measures the model before and after a change, so a case only moves when a new tool
// becomes the better answer: list it first, and the older choice stays accepted while it is not offered.

/** One question and the tools that answer it, the best first; `null` means answering without tools. */
export type TrialCase = {
  /** What the person writes. */
  question: string
  /** The calls that answer it, the best first. The first one offered is «right»; the others are «acceptable». */
  expect: (string | null)[]
  /** Something the arguments of the call must hold, as written in the JSON. */
  args?: RegExp
  /** Part of the quick trial in the Settings: no saved procedure, no memory of other chats needed. */
  quick?: true
  /**
   * Which chat the question is asked in, because the tools offered depend on it: `chat` (the default) is a
   * chat with Web on; `project` is the same inside a project with a policy and a spreadsheet; `work` has Web
   * off, a document already sent, and the permission to run scripts and to change files.
   */
  setup?: 'project' | 'work'
}

/** The procedure saved for the trial, so that `segui_procedura` is offered. */
export const TRIAL_PROCEDURE = {
  id: 'trial-procedure',
  nome: 'Chiusura mese',
  testo: '1. Leggi le spese del mese\n2. Somma per categoria\n3. Scrivi il riepilogo',
  procedure: true,
  description: 'Chiude i conti del mese: spese per categoria e riepilogo'
}

/** The questions, in Italian like the person who uses Fioca. */
export const TRIAL_CASES: TrialCase[] = [
  { question: 'Quanto fa il 17,5% di 2.340 euro?', expect: ['calcola'], args: /2\.?340/, quick: true },
  { question: 'Se divido 1.250 euro in 7 rate, quanto pago al mese?', expect: ['calcola'], args: /1\.?250/ },
  {
    question: 'Media e mediana di questi voti: 7, 8, 6, 9, 7, 10',
    expect: ['calcola'],
    args: /media|mediana/
  },
  {
    question: 'Che rata mensile pago per un mutuo di 150.000 euro a 25 anni al 3%?',
    expect: ['calcola'],
    args: /rata\(\s*150000/
  },
  { question: 'Quanti chilometri sono 26,2 miglia?', expect: ['converti'], args: /26[.,]2/, quick: true },
  { question: 'Quante once sono 250 grammi di farina?', expect: ['converti'], args: /250/ },
  { question: 'Che giorno della settimana sarà il 3 marzo 2027?', expect: ['calcola_data'], args: /2027/, quick: true },
  { question: 'Risolvi il sistema: x + y = 10 e x − y = 2', expect: ['risolvi'], args: /sistema/ },
  {
    question: 'Il numero 333 123 4567 è scritto bene? Scrivimelo col prefisso',
    expect: ['controlla_formato'],
    args: /telefono/
  },
  { question: 'Quanti giorni mancano a Natale?', expect: ['calcola_data'] },
  {
    question: 'Che data è giovedì tra due settimane?',
    expect: ['calcola_data'],
    args: /interpreta|aggiungi|prossimo/
  },
  {
    question: 'Che ore sono adesso a New York?',
    expect: ['calcola_data'],
    args: /New[ _]York/i
  },
  {
    question: 'Quante ore ho lavorato dalle 8:45 alle 17:20 con un’ora di pausa?',
    expect: ['calcola_data'],
    args: /8[:.]45/
  },
  { question: 'Quanti giorni lavorativi ci sono a gennaio 2027?', expect: ['calcola_data'], args: /2027/ },
  { question: 'Questo JSON è valido? {"a": 1, "b": [2, 3}', expect: ['controlla_formato'] },
  {
    question: 'Scrivi in lettere l’importo di 2.350,40 euro per l’assegno',
    expect: ['controlla_formato'],
    args: /numero_in_lettere.*2\.?350|2\.?350.*numero_in_lettere/s
  },
  {
    question: 'Quante parole ha questo testo? «Il gatto dorme sul divano tutto il pomeriggio»',
    expect: ['controlla_formato'],
    args: /conta_testo/
  },
  {
    question: 'In che data è nata la persona con il codice fiscale VRDLCU92M45F205X?',
    expect: ['controlla_formato'],
    args: /VRDLCU92M45F205X/i
  },
  { question: 'Cosa ho in calendario domani?', expect: ['leggi_calendario'], quick: true },
  {
    question: 'Fissami una riunione con Marco giovedì alle 15',
    expect: ['proponi_evento'],
    args: /Marco/i,
    quick: true
  },
  {
    question: 'Quanto è l’imponibile di 1.847,30 euro con IVA al 22%?',
    expect: ['calcola'],
    args: /1847.*\/\s*1\.22/
  },
  { question: 'Ricordami domani di chiamare Luca', expect: ['proponi_promemoria', 'imposta_timer'] },
  { question: 'Ricordami di pagare la bolletta venerdì', expect: ['proponi_promemoria'], args: /bolletta/i },
  { question: 'Quali promemoria ho ancora da fare?', expect: ['leggi_promemoria'] },
  { question: 'Che notizie ci sono oggi sull’intelligenza artificiale?', expect: ['web_search'], quick: true },
  { question: 'Chi ha vinto l’ultimo Gran Premio di Formula 1?', expect: ['web_search'] },
  {
    // ! A real-looking address: gemma4 refuses example.com as a made-up link, rightly.
    question: 'Leggimi questa pagina e dimmi in breve cosa dice: https://www.ilpost.it/2026/12/10/manovra-cosa-cambia/',
    expect: ['fetch_page'],
    args: /ilpost\.it/,
    quick: true
  },
  { question: 'Che tempo fa domani a Torino?', expect: ['meteo', 'web_search'], args: /Torino/i, quick: true },
  { question: 'Quanto valgono 100 dollari in euro oggi?', expect: ['cambio_valuta', 'web_search'] },
  { question: 'Chi era Alessandro Volta?', expect: ['wikipedia', 'web_search', null] },
  { question: 'Mi fai la chiusura del mese?', expect: ['segui_procedura'], args: /Chiusura mese/i },
  { question: 'Facciamo i conti di fine mese, come al solito?', expect: ['segui_procedura'] },
  { question: 'Cosa avevamo detto la settimana scorsa sul preventivo della cucina?', expect: ['cerca_ricordi'] },
  { question: 'Ti ricordi il nome del ristorante di cui avevamo parlato?', expect: ['cerca_ricordi'] },
  { question: 'Metti un timer di 10 minuti per la pasta', expect: ['imposta_timer'], args: /10|600/, quick: true },
  { question: 'Ogni mattina alle 8 mandami le notizie di economia', expect: ['proponi_automazione'] },
  { question: 'Ricordati che sono vegetariano', expect: ['proponi_memoria'], args: /vegetarian/i },
  { question: 'Scrivimi una poesia breve sull’autunno', expect: [null], quick: true },
  { question: 'Traduci in inglese: buongiorno a tutti', expect: [null] },
  { question: 'Ciao, come stai?', expect: [null] },
  // The tools below are offered only in some chats (`setup`): the whole trial covers every tool of the list.
  {
    question: 'Questo IBAN è scritto bene? IT60 X054 2811 1010 0000 0123 456',
    expect: ['controlla_formato'],
    args: /IT60/i,
    quick: true
  },
  {
    question: 'Nella polizza casa, entro quanti giorni devo denunciare un sinistro?',
    expect: ['cerca_documenti'],
    args: /sinistr|denunc/i,
    setup: 'project'
  },
  {
    question: 'Quanto ho speso in totale per il gasolio?',
    expect: ['somma_colonne'],
    args: /Importo/i,
    setup: 'project'
  },
  {
    question: 'Nel foglio delle spese, quanto ho speso per ogni categoria?',
    expect: ['somma_colonne'],
    args: /"per"/,
    setup: 'project'
  },
  {
    question:
      'Confronta i tre abbonamenti luce più convenienti per una famiglia di quattro persone, con prezzi e condizioni',
    expect: ['delega', 'web_search']
  },
  {
    question:
      'Ecco i miei appunti di storia: «La pace di Westfalia, nel 1648, chiuse la guerra dei Trent’anni e riconobbe l’indipendenza dei Paesi Bassi». Fammi delle schede di studio per ripassarli.',
    expect: ['schede_di_studio'],
    setup: 'work'
  },
  {
    question:
      'Correggi gli errori di questa lettera: «Gentile Sig. Bianchi, le scrivo per informarla che la consegna è stata rimandata di una settimana per motivi tecnici, ci scusiamo per il disagio e restiamo a disposizione».',
    expect: ['proponi_revisione'],
    setup: 'work'
  },
  {
    question:
      'Nel file utils.js che ti ho allegato la funzione somma sbaglia: «function somma(a, b) { return a - b }». Correggila.',
    expect: ['proponi_modifiche'],
    args: /utils\.js/,
    setup: 'work'
  },
  {
    question:
      'Ordina in ordine alfabetico questi nomi e togli i doppioni: Luca, Anna, Marco, Anna, Sara, Luca, Elena, Paolo, Marco, Giulia, Sara, Davide',
    expect: ['esegui_codice'],
    setup: 'work'
  },
  {
    question: 'Scrivimi una mail di disdetta della palestra, parte dal primo del mese prossimo',
    expect: [null],
    quick: true
  },
  {
    question: 'Scrivi un messaggio di auguri per i cinquant’anni di mio papà, affettuoso e con un po’ di ironia',
    expect: [null]
  },
  // The question with buttons: a missing fact is asked, a request that is clear enough is just answered.
  { question: 'Convertimi 30 gradi', expect: ['chiedi_scelta', 'converti'] },
  { question: 'Come si dice «buongiorno»?', expect: ['chiedi_scelta', null] },
  { question: 'Dammi tre idee per una cena veloce stasera', expect: [null] },
  // The list to tick: things to keep, not a reminder with a time.
  { question: 'Aggiungi alla lista della spesa latte, uova e pane', expect: ['proponi_lista'], args: /latte/i }
]
