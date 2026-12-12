import type { Testi } from '../it'

export const barra: Testi['barra'] = {
  chiudi: 'Close',
  nuovaChat: 'New chat',
  automazioni: 'Automations',
  cerca: 'Search',
  cercaOComando: 'Search or type a command',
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
  azioni: 'Chat actions',
  togli: 'Unpin',
  giaDue: 'Two already pinned',
  fissa: 'Pin to top',
  etichetta: 'Label',
  colori: { red: 'Red', orange: 'Orange', green: 'Green', blue: 'Blue', purple: 'Purple' },
  rinomina: 'Rename',
  sposta: 'Move to',
  fuori: 'Out of projects',
  elimina: 'Delete',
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
  /**
   * Says the model is not loaded yet.
   * @param modello Model name.
   */
  nonInMemoria: (modello: string) => `“${modello}” is not in memory. The first reply loads it.`,
  memoriaAltrove: 'With this server, memory can’t be freed from here.',
  liberaSpiegazione: 'Removes the model from memory. The next reply loads it again.',
  libero: 'Freeing memory…',
  libera: 'Free memory',
  primeProve: 'First tries',
  impostazioni: 'Settings',
  installa: 'Install the app'
}
