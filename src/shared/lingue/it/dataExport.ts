// «Esporta i miei dati»: the button in Settings › Data and the words of the folder it writes.
export const dataExport = {
  title: 'Esporta i miei dati',
  note: 'Una cartella che si apre anche senza Fioca: una pagina per chat, progetti, istruzioni, automazioni e impostazioni, senza chiavi né token. È in chiaro, anche con le chat cifrate. Non serve per rimettere le chat: per quello c’è la copia qui sopra.',
  button: 'Esporta…',
  pick: 'Scegli dove mettere la cartella',
  /** @param path Where the folder was written. */
  done: (path: string) => `Fatto: ${path}`,
  failed: 'Non sono riuscito a scrivere la cartella.',
  folder: 'Fioca - i miei dati',
  files: {
    you: 'Tu',
    readme:
      '# I miei dati di Fioca\n\nQuesta cartella è stata scritta da Fioca. Ogni chat è una pagina Markdown nella cartella «chat»; i progetti con le loro note in «progetti», e accanto il testo dei loro documenti; le istruzioni salvate in «istruzioni»; le automazioni e le impostazioni nei file qui accanto. Chiavi API e token non ci sono.\n',
    instructions: 'Istruzioni',
    note: 'Nota',
    automationsTitle: 'Automazioni',
    /**
     * @param time Hour of the automation.
     * @param days Days, already written.
     */
    when: (time: string, days: string) => `Alle ${time}, ${days}`,
    on: 'accesa',
    off: 'spenta',
    days: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'],
    names: {
      readme: 'LEGGIMI',
      chats: 'chat',
      projects: 'progetti',
      prompts: 'istruzioni',
      automations: 'automazioni',
      settings: 'impostazioni',
      documents: 'documenti'
    }
  }
}
