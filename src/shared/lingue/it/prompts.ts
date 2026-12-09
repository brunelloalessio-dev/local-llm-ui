export const prompts = {
  title: 'I miei prompt',
  subtitle: 'Testi che usi spesso. Scrivi «/» nel messaggio per ritrovarli.',
  none: 'Nessun prompt, per ora. Salva il primo.',
  newPrompt: 'Nuovo prompt',
  newTitle: 'Nuovo prompt',
  all: 'Tutti',
  name: 'Nome',
  namePlaceholder: 'Per esempio: Riassunto breve',
  text: 'Testo',
  textPlaceholder: 'Per esempio: Riassumi in 5 punti il testo che segue.',
  save: 'Salva',
  use: 'Usa',
  edit: 'Modifica',
  remove: 'Elimina',
  /**
   * Question before deleting.
   * @param name Name of the prompt.
   */
  confirmRemove: (name: string) => `Eliminare «${name}»?`,
  missing: 'Serve il testo.',
  failed: 'Non è riuscito.',
  unreachable: 'Non raggiungo il computer.',
  /** Word before the name of a prompt in the quick jump. */
  paletteWord: 'Prompt',
  slashLabel: 'I tuoi prompt',
  slashNone: 'Nessun prompt con queste parole.',
  slashEmpty: 'Nessun prompt salvato.',
  slashManage: 'Gestisci i prompt…',
  slashKeys: '↑↓ per scegliere · Invio per usare · Esc per chiudere'
}
