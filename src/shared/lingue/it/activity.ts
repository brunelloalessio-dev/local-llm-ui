// What the computer is doing, and the steps that stay above an answer.
// ! «Scrivo…» is not here: screens recognise it and say it in their own language.
export const activity = {
  /** @param model Name of the model. */
  loading: (model: string) => `Il modello «${model}» non è in memoria. Lo carico adesso: può volerci un minuto.`,
  /**
   * @param round Current round of tools.
   * @param total Most rounds allowed.
   */
  round: (round: number, total: number) => `Passaggio ${round} di ${total}…`,
  maths: 'Faccio i conti…',
  converted: 'Conversione',
  dated: 'Calcolo con le date',
  checked: 'Controllo del formato',
  solved: 'Matematica',
  delegating: 'Un aiuto sta cercando e leggendo…',
  delegated: 'Ricerca affidata a un aiuto',
  /** @param name Name of the procedure the model opened. */
  followsProcedure: (name: string) => `Segue la procedura «${name}»`,
  searchingMemory: 'Cerco nelle chat passate…',
  readingPhotoText: 'Il modello non vede le foto: ne leggo il testo…',
  /** @param count Pieces found in the part of this chat a summary replaced. */
  thisChatEarlier: (count: number) => `Questa chat, prima del riassunto · ${count}`,
  /** @param query What was searched in the past chats. */
  searchedMemory: (query: string) => `Ho cercato nelle chat: ${query}`,
  mendingCard: 'Sistemo la scheda…',
  readingContract: 'Leggo il contratto…',
  preparing: 'Preparo tutto…',
  hints: 'Preparo gli indizi…',
  readingMinutes: 'Leggo la riunione…',
  readingPaper: 'Leggo la carta…',
  unknownTool: 'Strumento sconosciuto…',
  /** @param query What is being searched. */
  searching: (query: string) => `Cerco: ${query}`,
  /** @param site Name of the site. */
  reading: (site: string) => `Leggo ${site}…`,
  thePage: 'la pagina',
  askingAgain: 'Il modello non ha ancora scritto: gli chiedo la risposta finale…',
  /**
   * @param part Part being read.
   * @param total How many parts.
   */
  documentPart: (part: number, total: number) => `Leggo il documento: parte ${part} di ${total}…`,
  /**
   * @param part Part being summarised.
   * @param total How many parts.
   */
  summaryPart: (part: number, total: number) => `Riassumo la chat: parte ${part} di ${total}…`,
  search: 'ricerca',
  page: 'pagina',
  /** @param subject What was searched. */
  searchFailed: (subject: string) => `Ricerca non riuscita: ${subject}`,
  /** @param subject Address of the page. */
  readFailed: (subject: string) => `Lettura non riuscita: ${subject}`,
  untitled: 'Senza titolo',
  noResults: 'Nessun risultato.',
  emptyQuery: 'query vuota',
  /** @param query What was searched. */
  searched: (query: string) => `Ho cercato: ${query}`,
  /** @param title Title of the page, or its site. */
  read: (title: string) => `Ho letto: ${title}`,
  /** @param sum The expression. */
  wrongSum: (sum: string) => `Conto da rifare: ${sum}`,
  /** @param sum The expression. */
  calculated: (sum: string) => `Ho calcolato: ${sum}`,
  /** @param what The column and the words of the rows. */
  compared: 'Ho confrontato i due fogli',
  comparedTexts: 'Ho confrontato i due testi',
  /** @param count How many charges come back. */
  recurring: (count: number) =>
    count === 1 ? 'Ho trovato una spesa che torna' : `Ho trovato ${count} spese che tornano`,
  columns: (what: string) => `Ho fatto i conti sulla colonna: ${what}`,
  /** @param place Where the weather is for. */
  weather: (place: string) => `Meteo: ${place}`,
  exchangeRates: 'Guardo il cambio della BCE…',
  /** @param asked Amount and currencies. */
  exchanged: (asked: string) => `Cambio: ${asked}`,
  /** @param query What is searched on Wikipedia. */
  wikipedia: (query: string) => `Wikipedia: ${query}`,
  /** @param what What could not be read. */
  onlineFailed: (what: string) => `Non riuscito: ${what}`
}
