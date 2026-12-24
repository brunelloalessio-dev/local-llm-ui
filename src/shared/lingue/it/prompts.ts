import type { CommandText } from '../../slashCommands'

export const prompts = {
  title: 'Le mie istruzioni',
  subtitle: 'Testi pronti e procedure che usi spesso. Scrivi «/» nel messaggio per ritrovarli.',
  none: 'Nessuna istruzione, per ora',
  noneHint: 'Salva la prima: un testo che scrivi spesso, o una procedura con i suoi passi.',
  newPrompt: 'Nuovo testo pronto',
  newTitle: 'Nuovo testo pronto',
  all: 'Tutti',
  name: 'Nome',
  namePlaceholder: 'Per esempio: Riassunto breve',
  text: 'Testo',
  textPlaceholder: 'Per esempio: Riassumi in 5 punti il testo che segue. Scrivi {nome} per uno spazio da riempire.',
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
  /** The built-in «/» commands: they act on the chat and never go to the model. */
  commandBadge: 'Comando',
  commands: [
    { id: 'new', name: 'nuova', hint: 'Apre una chat nuova' },
    { id: 'web', name: 'web', hint: 'Accende o spegne la ricerca sul Web per questa chat' },
    { id: 'think', name: 'ragiona', hint: 'Accende o spegne il ragionamento per questa chat' },
    { id: 'plan', name: 'piano', hint: 'Accende o spegne «Piano»: prima un piano, poi il tuo Vai' },
    { id: 'compact', name: 'riassumi-chat', hint: 'Riassume la chat per liberare contesto' },
    { id: 'model', name: 'modello', hint: 'Cambia il modello di questa chat: /modello e il nome' }
  ] as CommandText[],
  slashKeys: '↑↓ per scegliere · Invio per usare · Esc per chiudere · /esempi per idee',
  /** The small form of a saved request with blanks such as {cliente}. */
  fieldsNote: 'Riempi gli spazi: la richiesta parte con questi valori.',
  fieldsSend: 'Manda',
  fieldsCancel: 'Annulla',
  examplesLabel: 'Esempi di richieste',
  examplesNote: 'Un modello piccolo va meglio con richieste strette. Scegline una e cambia le parti tra parentesi.',
  /** Requests that work well with a small model: one thing, with the shape of the answer. */
  examples: [
    {
      id: 'riassumi',
      nome: 'Riassumere un testo',
      testo: 'Riassumi il testo che segue in cinque punti, uno per riga:\n\n[incolla qui il testo]'
    },
    {
      id: 'traduci',
      nome: 'Tradurre',
      testo: 'Traduci in inglese, con tono formale, il testo che segue. Rispondi solo con la traduzione:\n\n[testo]'
    },
    {
      id: 'dati',
      nome: 'Estrarre dei dati',
      testo:
        'Dal testo che segue ricava nome, data e importo e scrivili in una tabella con tre colonne:\n\n[incolla qui il testo]'
    },
    {
      id: 'correggi',
      nome: 'Correggere un testo',
      testo: 'Correggi errori e punteggiatura del testo che segue senza cambiarne il senso:\n\n[testo]'
    },
    {
      id: 'mail',
      nome: 'Scrivere una mail',
      testo: 'Scrivi una mail di cinque righe a [chi] per [motivo], con tono cordiale e senza frasi di circostanza.'
    },
    {
      id: 'spiega',
      nome: 'Spiegare una cosa',
      testo: 'Spiegami [argomento] in cinque righe, come a una persona che non lo conosce.'
    },
    {
      id: 'confronta',
      nome: 'Confrontare due cose',
      testo: 'Confronta [prima cosa] e [seconda cosa] in una tabella con tre colonne: criterio, prima, seconda.'
    },
    {
      id: 'codice',
      nome: 'Scrivere del codice',
      testo:
        'Scrivi in [linguaggio] una funzione che [cosa deve fare]. Dammi solo il codice, con un commento per ogni passo.'
    }
  ],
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
