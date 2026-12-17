// «Importa chat»: the block in Settings › Data that brings in the chats exported from ChatGPT or Claude.
export const chatImport = {
  title: 'Importa le tue chat',
  note: 'Hai esportato le chat da ChatGPT o da Claude? Scegli lo zip (o il file conversations.json): le chat entrano nel progetto «Importate», dove le cerchi come le altre. Si legge tutto su questo computer e le chat già importate non si ripetono.',
  button: 'Importa…',
  working: 'Leggo le chat…',
  pick: 'Scegli lo zip dell’esportazione',
  filter: 'Esportazione di chat',
  project: 'Importate',
  /** @param name Name of the service. */
  source: (name: 'chatgpt' | 'claude') => (name === 'chatgpt' ? 'ChatGPT' : 'Claude'),
  /**
   * The result line.
   * @param service Name of the service.
   * @param added Chats added.
   */
  done: (service: string, added: number) =>
    added === 0
      ? `Da ${service} non c’è niente di nuovo.`
      : `Da ${service}: ${added === 1 ? 'aggiunta 1 chat' : `aggiunte ${added} chat`} nel progetto «Importate».`,
  /** @param count Chats already there from an earlier import. */
  already: (count: number) => `${count === 1 ? '1 era già stata importata' : `${count} erano già state importate`}.`,
  /** @param days Days Fioca keeps chats. */
  expired: (count: number, days: number) =>
    `${count === 1 ? '1 chat è rimasta fuori' : `${count} chat sono rimaste fuori`}: più vecchie dei ${days} giorni in cui Fioca tiene le chat (Impostazioni › Dati).`,
  unknown: 'Questo file non sembra un’esportazione di ChatGPT o di Claude: cerco un conversations.json.',
  unreadable: 'Non sono riuscito a leggere il file: è troppo grande o rovinato.',
  locked: 'Le chat sono chiuse: apri prima con la frase.',
  failed: 'Non sono riuscito a importare le chat.'
}
