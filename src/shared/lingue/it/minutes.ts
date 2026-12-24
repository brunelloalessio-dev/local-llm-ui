/** What a meeting decided and left to do: the card under its summary. */
export const minutes = {
  title: 'Dalla riunione',
  /** Above the card, when the model wrote no summary. */
  answer: 'Ecco cosa ho trovato.',
  nothing: 'Non ho trovato decisioni né cose da fare.',
  count: (decisions: number, tasks: number) =>
    [
      decisions && (decisions === 1 ? '1 decisione' : `${decisions} decisioni`),
      tasks && (tasks === 1 ? '1 compito' : `${tasks} compiti`)
    ]
      .filter(Boolean)
      .join(', '),
  decided: 'Deciso',
  todo: 'Da fare',
  /** The list the tasks go in. */
  listName: 'Da fare',
  /** @param count How many ticked tasks go in. */
  toList: (count: number) => `Metti in lista (${count})`,
  /** @param count How many ticked tasks have a day to come. */
  remind: (count: number) => `Ricordamelo (${count})`,
  listed: 'in lista',
  /** @param day The day of the reminder. */
  reminded: (day: string) => `promemoria il ${day}`,
  /** Where there are no Reminders. @param day The day of the event in the file. */
  remindedFile: (day: string) => `file per il calendario, ${day}`,
  note: 'Ogni compito viene dalle parole della riunione. I promemoria sono per quelli con un giorno.',
  failed: 'Non sono riuscito ad aggiungerli.'
}
