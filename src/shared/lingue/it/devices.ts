// The computers paired with this one, and the server this one is paired with.
export const devices = {
  title: 'Computer associati',
  note: 'Un altro tuo computer può usare e gestire questa Fioca, con una chiave tutta sua.',
  /** The language of the dates. */
  locale: 'it-IT',
  since: (day: string) => `dal ${day}`,
  used: (day: string) => `usato il ${day}`,
  never: 'mai usato',
  remove: 'Togli',
  add: 'Aggiungi un computer',
  stop: 'Annulla',
  /** Under the code. */
  how: 'Sull’altro computer: Impostazioni › Telefono › «Usa la Fioca di un altro computer». Scrivi lì indirizzo e codice.',
  address: 'Indirizzo',
  code: 'Codice',
  left: (time: string) => `Vale ancora ${time}, una volta sola.`,
  mark: (mark: string) => `Segno: ${mark}. Deve essere uguale sui due schermi.`,
  problems: {
    closed: 'Prima spegni «Solo questo computer», qui sopra, e salva.',
    unsafe: 'Questo computer non può tenere la chiave al sicuro, quindi qui non si associa.',
    offline: 'Questo computer non è collegato alla rete di casa.',
    busy: 'La porta che serve per associare è occupata da un altro programma. Chiudilo, o riavvia il computer, e riprova.',
    address: 'Scrivi l’indirizzo come lo vedi sull’altro schermo, per esempio 192.168.1.20:8788.',
    code: 'Il codice non va bene o è scaduto. Fanne comparire uno nuovo sull’altro computer.',
    silent: 'A quell’indirizzo non risponde nessuno. Controlla che Fioca sia aperta e sulla stessa rete.',
    revoked: 'Quel computer ha tolto questo dall’elenco. Dimenticalo e associalo di nuovo.',
    changed:
      'Quel computer non ha più il certificato di prima, quindi non mando niente. Se lo hai reinstallato, dimenticalo e associalo di nuovo.'
  },
  permissions: 'Cosa possono cambiare da lì',
  connections: { name: 'Modello e server', note: 'Dove gira il modello, gli indirizzi e la chiave API.' },
  services: { name: 'Servizi', note: 'Telegram, attesa del caricatore, apertura all’accensione.' },
  onlyHere: 'Restano sempre qui: esegui programmi, modifica i file, giorni delle chat, copie, cifratura.',
  other: {
    title: 'Usa la Fioca di un altro computer',
    note: 'Quella che resta accesa in casa. Le sue chat restano là, si aprono in una finestra a parte.',
    pair: 'Associa',
    open: 'Apri',
    forget: 'Dimentica',
    paired: (address: string) => `Associato a ${address}`
  }
}
