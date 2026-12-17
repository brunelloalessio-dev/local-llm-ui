// External tools (MCP): Settings, the confirmation card and the steps above an answer.
export const tools = {
  title: 'Strumenti esterni',
  intro:
    'Programmi di questo computer che parlano MCP: Fioca può usarli nelle risposte. Chiede sempre il permesso prima di usarli. Un programma aggiunto qui viene eseguito sul computer: aggiungi solo quelli di cui ti fidi. Se uno va in rete, quello che gli passi può uscire.',
  rules: 'Non si usano con un modello online né dal telefono. Con la ricerca web accesa, prima chiedono.',
  name: 'Nome',
  namePlaceholder: 'Note',
  command: 'Comando',
  add: 'Aggiungi',
  remove: 'Togli',
  importPick: 'Scegli il file di configurazione',
  importButton: 'Importa da Claude Desktop o Cursor…',
  importTitle: 'Importa programmi',
  importFrom: (from: string) => `Trovati in ${from}.`,
  importNone: 'Non ho trovato niente da importare.',
  importAlready: 'già aggiunto',
  importSkipEnv: 'serve una chiave (variabili d’ambiente): aggiungilo a mano',
  importSkipRemote: 'è un indirizzo in rete: qui si aggiungono solo programmi di questo computer',
  importSkipInvalid: 'non si legge',
  importNote: 'Dopo l’importazione accendi le funzioni che vuoi. Ognuna chiede sempre il sì prima di partire.',
  /** @param count Programs ticked. */
  importAddN: (count: number) => (count === 1 ? 'Aggiungi 1 programma' : `Aggiungi ${count} programmi`),
  importClose: 'Chiudi',
  loading: 'Un momento…',
  noAnswer: 'Non risponde. Controlla il comando.',
  nothing: 'Non offre funzioni.',
  missing: 'Servono un nome e un comando.',
  /** @param max Most programs. */
  tooMany: (max: number) => `Si possono aggiungere al massimo ${max} programmi.`,
  /** @param max Most functions on together. */
  tooManyTools: (max: number) => `Al massimo ${max} funzioni accese insieme.`,
  /**
   * @param tool Function.
   * @param server Program.
   */
  ask: (tool: string, server: string) => `Fioca vuole usare «${tool}» (${server})`,
  allow: 'Consenti',
  always: 'Consenti sempre in questa chat',
  deny: 'No',
  webWarning: 'Web è acceso: quello che leggo può finire in una ricerca.',
  offline: 'Stacca il Web e usa',
  online: 'Usa col Web',
  askCalendar: 'Fioca vuole leggere il Calendario',
  askReminders: 'Fioca vuole leggere i promemoria',
  askDocuments: 'Fioca vuole cercare nei documenti del progetto',
  waiting: 'Aspetto il tuo sì…',
  /**
   * @param tool Function.
   * @param server Program.
   */
  using: (tool: string, server: string) => `Uso «${tool}» (${server})…`,
  used: (tool: string, server: string) => `Ho usato: ${tool} (${server})`,
  failed: (tool: string, server: string) => `Non riuscito: ${tool} (${server})`,
  refused: (tool: string, server: string) => `Non consentito: ${tool} (${server})`
}
