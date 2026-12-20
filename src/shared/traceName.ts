// The names a step above an answer can have: one per tool that shows its step.

/** Which tool a step comes from. `mcp` is a function of an external program. */
export type TraceName =
  | 'web_search'
  | 'fetch_page'
  | 'calcola'
  | 'converti'
  | 'calcola_data'
  | 'controlla_formato'
  | 'leggi_calendario'
  | 'leggi_promemoria'
  | 'mcp'
  | 'delega'
  | 'coding'
  | 'segui_procedura'
  | 'cerca_ricordi'
  | 'cerca_documenti'
  | 'somma_colonne'
  | 'confronta_fogli'
  | 'confronta_testi'
  | 'meteo'
  | 'cambio_valuta'
  | 'wikipedia'
