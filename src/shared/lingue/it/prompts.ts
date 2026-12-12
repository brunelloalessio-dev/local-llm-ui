export const prompts = {
  title: 'Le mie istruzioni',
  subtitle: 'Testi pronti e procedure che usi spesso. Scrivi «/» nel messaggio per ritrovarli.',
  none: 'Nessuna istruzione, per ora. Salva la prima.',
  newPrompt: 'Nuovo testo pronto',
  newTitle: 'Nuovo testo pronto',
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
  paletteWord: 'Testo pronto',
  slashLabel: 'Le tue istruzioni',
  slashNone: 'Nessuna istruzione con queste parole.',
  slashEmpty: 'Nessuna istruzione salvata.',
  slashManage: 'Gestisci le istruzioni…',
  slashKeys: '↑↓ per scegliere · Invio per usare · Esc per chiudere',
  /** Word before the name of a procedure in the quick jump. */
  procedureWord: 'Procedura',
  /** Small tag next to a procedure in the lists. */
  procedureBadge: 'procedura',
  newProcedure: 'Nuova procedura',
  newProcedureTitle: 'Nuova procedura',
  asProcedure: 'È una procedura',
  procedureHint: 'Non si incolla nel messaggio: Fioca la segue per rispondere. Scrivi un passo per riga.',
  notebook: 'Tiene un taccuino',
  notebookPlaceholder: 'Vuoto: lo scrive il modello dopo un uso, se serve.',
  notebookHelp: 'Ciò che la procedura si ricorda da un uso all’altro. Puoi leggerlo e cambiarlo.',
  description: 'A cosa serve',
  descriptionPlaceholder: 'Per esempio: Prepara la chiusura del mese dai documenti allegati',
  procedureTextPlaceholder:
    'Per esempio:\n1. Leggi i documenti allegati.\n2. Elenca le scadenze.\n3. Scrivi un riassunto di cinque righe.',
  /**
   * The chosen procedure, above the message box and under a sent message.
   * @param name Name of the procedure.
   */
  chosen: (name: string) => `Procedura: ${name}`,
  removeProcedure: 'Togli la procedura',
  importFile: 'Importa un file',
  importEmpty: 'Il file è vuoto.',
  importLong: 'Il file è troppo lungo.',
  importDone: 'Procedura importata.',
  exportFile: 'Esporta'
}
