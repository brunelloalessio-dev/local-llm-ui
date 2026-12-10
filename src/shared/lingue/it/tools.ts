// External tools (MCP): Settings, the confirmation card and the steps above an answer.
export const tools = {
  title: 'Strumenti esterni',
  intro:
    'Programmi di questo computer che parlano MCP: Fioca può usarli nelle risposte. Chiede sempre il permesso prima di usarli. Un programma aggiunto qui viene eseguito sul computer: aggiungi solo quelli di cui ti fidi. Se uno va in rete, quello che gli passi può uscire.',
  rules: 'Non si usano con la ricerca web accesa, né con un modello online, né dal telefono.',
  name: 'Nome',
  namePlaceholder: 'Note',
  command: 'Comando',
  add: 'Aggiungi',
  remove: 'Togli',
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
