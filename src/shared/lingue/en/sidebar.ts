import type { Testi } from '../it'

export const barra: Testi['barra'] = {
  chiudi: 'Close',
  nuovaChat: 'New chat',
  automazioni: 'Automations',
  more: 'More',
  chooseTop: 'Choose what stays on top',
  cerca: 'Search',
  cercaOComando: 'Search or type a command',
  mostraBarra: 'Show the left bar',
  cercaDove: 'Search titles and messages',
  elenco: 'Conversations',
  gruppi: { fissate: 'Pinned', oggi: 'Today', ieri: 'Yesterday', settimana: 'Last 7 days', prima: 'Older' },
  nuovoTitolo: 'New title',
  /**
   * Accessible name of a pinned chat.
   * @param titolo Chat title.
   */
  fissata: (titolo: string) => `${titolo}, pinned`,
  inGenerazione: 'Replying',
  bozza: 'Unsent draft',
  azioni: 'Chat actions',
  togli: 'Unpin',
  giaDue: 'Two already pinned',
  fissa: 'Pin to top',
  etichetta: 'Label',
  colori: { red: 'Red', orange: 'Orange', green: 'Green', blue: 'Blue', purple: 'Purple' },
  nomiColori: 'Name the colours…',
  nomiTitolo: 'Names of the colours',
  nomiNota: 'For example “Work” or “Home”. They are the same for every chat and on every device.',
  nomiSalva: 'Save',
  filtraColore: 'Show only one colour',
  rinomina: 'Rename',
  aLato: 'Open to the side',
  sposta: 'Move to',
  unisci: 'Add a chat here',
  unisciNota: 'The chat you pick goes at the end of this one, then to the bin.',
  unisciNiente: 'No other chat to add.',
  fuori: 'Out of projects',
  elimina: 'Delete',
  eliminata: 'Chat deleted',
  annullaElimina: 'Undo',
  cancellaTutto: 'Erase everything…',
  cancellaNota:
    'The chat goes at once and for good: from the list, the bin, the search by meaning and the copies on this computer. The copies you downloaded and those Fioca cannot open stay.',
  cancellaVai: 'Erase everything, no way back',
  progetti: 'Projects',
  nuovoProgetto: 'New project',
  /**
   * Shown when no more projects fit.
   * @param massimo The limit.
   */
  troppiProgetti: (massimo: number) => `${massimo} projects at most`,
  cosEUnProgetto: 'A folder of chats with its own instructions.',
  /**
   * Accessible name of a project menu.
   * @param nome Project name.
   */
  azioniProgetto: (nome: string) => `Actions for project ${nome}`,
  istruzioni: 'Instructions',
  eliminaConChat: 'Delete with its chats…',
  nuovoNomeProgetto: 'New name of the project',
  confermaEliminaConChat: (nome, chat) =>
    `Delete the project “${nome}” and its chats? The chats go to the Bin for 7 days. The project’s instructions and notes are lost at once.${chat ? ` Chats inside: ${chat}.` : ''}`,
  /**
   * Button starting a chat in a project.
   * @param nome Project name.
   */
  nuovaChatIn: (nome: string) => `New chat in ${nome}`,
  nuovaChatQui: 'New chat in this project',
  premiPiu: 'Press + to start.',
  vuoto: 'Your chats stay on your computer.',
  perSignificato: 'By meaning',
  nessunRisultato: 'No chat matches.',
  controllo: 'Checking…',
  ollamaSpento: 'Ollama is not running',
  serverSpento: 'Server is not running',
  serverAcceso: 'Server running',
  ollamaAcceso: 'Ollama running',
  nonCaricato: 'Model not loaded',
  nonInstallato: 'Model not installed',
  manca: (modello: string) => `“${modello}” is not installed: pick another one in the selector or download it.`,
  /**
   * Says the model is not loaded yet.
   * @param modello Model name.
   */
  nonInMemoria: (modello: string) => `“${modello}” is not in memory. The first reply loads it.`,
  memoriaAltrove: 'With this server, memory can’t be freed from here.',
  liberaSpiegazione: 'Removes the model from memory. The next reply loads it again.',
  libero: 'Freeing memory…',
  libera: 'Free memory',
  chatTemporanea: 'New temporary chat',
  trash: {
    title: 'Bin',
    /** @param count Chats in the bin. */
    entry: (count: number) => `Bin (${count})`,
    note: 'Deleted chats stay here for 7 days, then they are gone for good.',
    empty: 'The bin is empty.',
    restore: 'Restore',
    erase: 'Delete now',
    eraseAll: 'Empty the bin',
    sure: 'Sure? There is no going back.',
    /** @param days Days left. */
    daysLeft: (days: number) => (days === 1 ? 'Last day' : `${days} days left`),
    /** @param count Messages in the chat. */
    messages: (count: number) => (count === 1 ? '1 message' : `${count} messages`)
  },
  primeProve: 'First tries',
  nascondiProve: 'Hide from the bar',
  impostazioni: 'Settings',
  installa: 'Install the app'
}
