// The «Health» block of the Data tab: one look at how Fioca is doing.
export const health = {
  title: 'Salute di Fioca',
  note: 'Una schermata sola per capire perché qualcosa non va. Solo numeri e interruttori: niente testi delle chat.',
  show: 'Mostra',
  report: 'Copia e segnala un problema',
  copy: 'Copia come testo',
  copied: 'Copiato.',
  version: 'Versione',
  system: 'Sistema',
  model: 'Modello',
  modelOn: 'Risponde',
  modelOff: 'Non risponde',
  memory: 'Memoria dei modelli',
  loaded: 'Caricato',
  none: 'Nessuno',
  chats: 'Chat',
  space: 'Spazio dei dati',
  lastError: 'Ultimo errore',
  noError: 'Nessuno da quando Fioca è aperta',
  on: 'Acceso',
  off: 'Spento',
  switches: {
    telegram: 'Bot Telegram',
    calendar: 'Calendario',
    reminders: 'Promemoria',
    code: 'Programmi Python',
    files: 'Modifiche ai file',
    mcp: 'Strumenti esterni',
    homeNetwork: 'Rete di casa'
  },
  /** @param platform The system name. */
  systemName: (platform: string) => (platform === 'darwin' ? 'Mac' : platform === 'win32' ? 'Windows' : 'Linux')
}
