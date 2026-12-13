// The lock of the window with Touch ID: the screen that covers it and its place in Settings.
export const lock = {
  screen: {
    title: 'Fioca è bloccata',
    text: 'Le chat restano nascoste finché non ti riconosci.',
    unlock: 'Sblocca con Touch ID',
    failed: 'Non è riuscito. Riprova.'
  },
  settings: {
    title: 'Blocco con Touch ID',
    note: 'Nasconde la finestra di Fioca finché non usi Touch ID o la password del Mac. Il telefono e gli altri computer non c’entrano: li protegge il codice d’accesso.',
    unavailable: 'Questo computer non ha Touch ID: il blocco non è disponibile.',
    onlyOnMac: 'Il blocco si sceglie dal computer con Fioca aperta, su un Mac con Touch ID.',
    after: 'Blocca dopo',
    afterNote: 'Il tempo senza toccare tastiera e mouse.',
    atStart: 'Solo all’apertura',
    minutes: (minutes: number) => (minutes === 60 ? '1 ora' : minutes === 1 ? '1 minuto' : `${minutes} minuti`),
    sleep: 'Blocca anche quando il Mac va in stop',
    sleepNote: 'E quando lo schermo si blocca, per esempio chiudendo il coperchio. Spento di partenza.',
    now: 'Blocca ora',
    nowNote: 'Dal menu Conversazione, anche con ⌥⌘L.'
  }
}
