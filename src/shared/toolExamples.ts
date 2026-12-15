// One example call for each of the tools used most, added at the end of its description: small
// models imitate an example better than they follow a rule. Logic only, with no Electron and no DOM.
// ! The examples are fixed texts, with fixed dates: a description that changes makes Ollama reread the chat.
// ! They must not repeat the questions of the tool trial (`test/toolTrial/cases.ts`), or it measures nothing.

/** The example of each tool, as the model reads it: the request, then the call. */
export const TOOL_EXAMPLES: Record<string, string> = {
  calcola: '«Sconto del 30% su 89,90 euro» → calcola({"espressione": "89.90*0.70"})',
  converti: '«5 piedi in metri» → converti({"valore": 5, "da": "piedi", "a": "m"})',
  calcola_data: '«Che giorno è il 15 agosto 2027?» → calcola_data({"operazione": "giorno", "data": "2027-08-15"})',
  controlla_formato: '«Va bene questo CSV? a;b / 1;2;3» → controlla_formato({"tipo": "csv", "testo": "a;b\\n1;2;3"})',
  leggi_calendario: '«Cosa ho oggi?» → leggi_calendario({"da_giorno": 0, "a_giorno": 0})',
  leggi_promemoria: '«Cosa è in ritardo?» → leggi_promemoria({"quando": "in_ritardo"})',
  proponi_evento:
    '«Mettimi il dentista lunedì 11 gennaio alle 9:30» → proponi_evento({"titolo": "Dentista", "inizio": "2027-01-11 09:30"})',
  proponi_promemoria:
    '«Ricordami di chiamare Luca il 20 gennaio alle 15» → proponi_promemoria({"titolo": "Chiamare Luca", "quando": "2027-01-20 15:00"})',
  imposta_timer: '«Avvisami tra mezz’ora di uscire» → imposta_timer({"minuti": 30, "testo": "Uscire"})',
  proponi_memoria: '«Ricordati che ho due gatti» → proponi_memoria({"aggiungi": ["Ha due gatti"]})',
  proponi_automazione:
    '«Ogni sera alle 21 proponimi una ricetta» → proponi_automazione({"richiesta": "Proponimi una ricetta per domani", "ora": "21:00"})',
  web_search: '«Prezzo del gasolio oggi» → web_search({"query": "prezzo gasolio oggi", "timelimit": "d"})',
  fetch_page: '«Riassumi https://esempio.it/articolo» → fetch_page({"url": "https://esempio.it/articolo"})',
  meteo: '«Nevica a Cortina nel weekend?» → meteo({"luogo": "Cortina d’Ampezzo", "giorni": 7})',
  cambio_valuta: '«Quanti franchi sono 250 euro?» → cambio_valuta({"importo": 250, "da": "EUR", "a": "CHF"})',
  wikipedia: '«Chi ha scritto I promessi sposi?» → wikipedia({"voce": "I promessi sposi"})',
  cerca_ricordi: '«Che regalo avevamo scelto per Anna?» → cerca_ricordi({"query": "regalo Anna"})',
  cerca_documenti: '«Quanto è la franchigia per il furto?» → cerca_documenti({"query": "franchigia furto"})',
  somma_colonne:
    '«Quanto ho speso di gasolio?» → somma_colonne({"colonna": "Importo", "operazione": "somma", "contiene": "gasolio"})',
  segui_procedura:
    'una richiesta con parole diverse dal nome vale lo stesso: «sistemiamo le fatture» corrisponde a una procedura «Registro fatture».'
}

/** A warning for the tools a small model pretends to use: after the trial, it said «done» without the call. */
const CARD_NOTE = 'La scheda è la conferma: non chiedere conferma a parole, chiama lo strumento.'
const TOOL_NOTES: Record<string, string> = {
  imposta_timer:
    'Senza questa chiamata il timer non esiste: non scrivere mai di averlo impostato se non l’hai chiamata.',
  proponi_promemoria: CARD_NOTE,
  proponi_evento: CARD_NOTE
}

/**
 * The description of a tool with its warning and its example at the end, when it has them.
 *
 * @param name - the tool
 * @param description - its description
 * @returns the description to hand to the model
 * @example withExample('calcola', 'Fa un calcolo.') // 'Fa un calcolo. Esempio: «Sconto del 30%…» → calcola(…)'
 */
export function withExample(name: string, description: string): string {
  const note = TOOL_NOTES[name]
  const example = TOOL_EXAMPLES[name]
  return [description, note, example ? `Esempio: ${example}` : ''].filter(Boolean).join(' ')
}
