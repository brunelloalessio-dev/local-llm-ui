// One example call for each of the tools used most, added at the end of its description: small
// models imitate an example better than they follow a rule. Logic only, with no Electron and no DOM.
// ! The examples are fixed texts, with fixed dates: a description that changes makes Ollama reread the chat.
// ! They must not repeat the questions of the tool trial (`src/shared/toolTrial/cases.ts`), or it measures nothing.
// ! Never write a call as `meteo({...})`: gemma4 copies the bracket into its own call, names the tool
// ! «meteo(» and Ollama refuses it (17/12/2026: 12 broken calls out of 12; written «chiama meteo con», 12 right).

/** The example of each tool, as the model reads it: the request, then the call. */
export const TOOL_EXAMPLES: Record<string, string> = {
  calcola:
    '«Sconto del 30% su 89,90 euro» → chiama calcola con {"espressione": "89.90*0.70"}. ' +
    'Altro esempio: «Rata di un prestito di 20.000 euro al 5% in 8 anni» → chiama calcola con {"espressione": "rata(20000; 5; 8)"}',
  risolvi: '«Risolvi x² − 5x + 6 = 0» → chiama risolvi con {"operazione": "equazione", "espressione": "x^2-5*x+6=0"}',
  converti: '«5 piedi in metri» → chiama converti con {"valore": 5, "da": "piedi", "a": "m"}',
  calcola_data:
    '«Che giorno è il 15 agosto 2027?» → chiama calcola_data con {"operazione": "giorno", "data": "2027-08-15"}. ' +
    'Altri esempi: «Che ora è adesso a Londra?» → chiama calcola_data con {"operazione": "fuso", "a_fuso": "Londra"}; «Se a Tokyo sono le 9, qui che ora è?» → chiama calcola_data con {"operazione": "fuso", "ora": "09:00", "da_fuso": "Asia/Tokyo"}; ' +
    '«Ho lavorato dalle 7:30 alle 16 con mezz’ora di pausa» → chiama calcola_data con {"operazione": "ore", "da": "7:30", "a": "16:00", "pausa_minuti": 30}; «Che data è martedì prossimo alle 15?» → chiama calcola_data con {"operazione": "interpreta", "testo": "martedì prossimo alle 15"}',
  controlla_formato:
    '«Va bene questo CSV? a;b / 1;2;3» → chiama controlla_formato con {"tipo": "csv", "testo": "a;b\\n1;2;3"}. ' +
    'Altro esempio: «Scrivimi 480 euro in lettere» → chiama controlla_formato con {"tipo": "numero_in_lettere", "testo": "480", "euro": true}',
  leggi_calendario: '«Cosa ho oggi?» → chiama leggi_calendario con {"da_giorno": 0, "a_giorno": 0}',
  leggi_promemoria: '«Cosa è in ritardo?» → chiama leggi_promemoria con {"quando": "in_ritardo"}',
  proponi_evento:
    '«Mettimi il dentista lunedì 11 gennaio alle 9:30» → chiama proponi_evento con {"titolo": "Dentista", "inizio": "2027-01-11 09:30"}',
  proponi_promemoria:
    '«Ricordami di chiamare Luca il 20 gennaio alle 15» → chiama proponi_promemoria con {"titolo": "Chiamare Luca", "quando": "2027-01-20 15:00"}',
  chiedi_scelta:
    '«Traducimi questo menù: …» → chiama chiedi_scelta con {"domanda": "In che lingua?", "scelte": ["Inglese", "Francese", "Tedesco"]}',
  proponi_lista:
    '«Segnami di comprare il caffè e le pile» → chiama proponi_lista con {"lista": "Spesa", "cose": ["Caffè", "Pile"]}',
  imposta_timer: '«Avvisami tra mezz’ora di uscire» → chiama imposta_timer con {"minuti": 30, "testo": "Uscire"}',
  proponi_memoria: '«Ricordati che ho due gatti» → chiama proponi_memoria con {"aggiungi": ["Ha due gatti"]}',
  proponi_automazione:
    '«Ogni sera alle 21 proponimi una ricetta» → chiama proponi_automazione con {"richiesta": "Proponimi una ricetta per domani", "ora": "21:00"}',
  web_search: '«Prezzo del gasolio oggi» → chiama web_search con {"query": "prezzo gasolio oggi", "timelimit": "d"}',
  fetch_page: '«Riassumi https://esempio.it/articolo» → chiama fetch_page con {"url": "https://esempio.it/articolo"}',
  meteo: '«Nevica a Cortina nel weekend?» → chiama meteo con {"luogo": "Cortina d’Ampezzo", "giorni": 7}',
  cambio_valuta: '«Quanti franchi sono 250 euro?» → chiama cambio_valuta con {"importo": 250, "da": "EUR", "a": "CHF"}',
  wikipedia: '«Chi ha scritto I promessi sposi?» → chiama wikipedia con {"voce": "I promessi sposi"}',
  cerca_ricordi: '«Che regalo avevamo scelto per Anna?» → chiama cerca_ricordi con {"query": "regalo Anna"}',
  cerca_documenti: '«Quanto è la franchigia per il furto?» → chiama cerca_documenti con {"query": "franchigia furto"}',
  somma_colonne:
    '«Quanto ho speso di gasolio?» → chiama somma_colonne con {"colonna": "Importo", "operazione": "somma", "contiene": "gasolio"}; «Grafico per categoria?» → {"colonna": "Importo", "operazione": "somma", "per": "Categoria", "grafico": "barre"}',
  confronta_fogli:
    '«Cosa è cambiato tra questi due Excel?» → chiama confronta_fogli con {"prima": "Spese ottobre.xlsx", "dopo": "Spese novembre.xlsx"}',
  proponi_revisione:
    '«Rendi più formale questa mail: ciao Marco, ti scrivo per la fattura» → chiama proponi_revisione con {"testo": "Gentile Marco, le scrivo in merito alla fattura."}',
  proponi_modifiche:
    '«Nel file prezzi.js il totale sbaglia: return a - b» → chiama proponi_modifiche con {"modifiche": [{"file": "prezzi.js", "trova": "return a - b", "sostituisci": "return a + b"}]}',
  lavora_pdf:
    '«Compila il modulo, sono Luca Neri» → chiama lavora_pdf con {"operazione": "compila", "file": ["modulo.pdf"]}, poi con i campi che ti dice. «Tieni solo le prime due pagine e l’ultima di bolletta.pdf» → {"operazione": "estrai", "file": ["bolletta.pdf"], "pagine": "1-2, ultima"}. «Fai un PDF di queste foto» → {"operazione": "foto_in_pdf"}',
  delega:
    '«Confronta i piani dati dei quattro operatori» → chiama delega con {"compito": "Confronta prezzi e giga dei piani dati dei quattro principali operatori italiani"}',
  schede_di_studio:
    '«Fammi un quiz sul capitolo allegato» → chiama schede_di_studio con {"schede": [{"domanda": "Chi firmò?", "risposta": "Il re."}, {"domanda": "Dove?", "risposta": "A Münster."}]}',
  esegui_codice:
    "«Mettimi in ordine di lunghezza queste 40 parole» → chiama esegui_codice con {\"codice\": \"print(sorted(['casa', 'sole', 'albero'], key=len))\"}",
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
 * @example withExample('calcola', 'Fa un calcolo.') // 'Fa un calcolo. Esempio: «Sconto del 30%…» → chiama calcola con {…}'
 */
export function withExample(name: string, description: string): string {
  const note = TOOL_NOTES[name]
  const example = TOOL_EXAMPLES[name]
  return [description, note, example ? `Esempio: ${example}` : ''].filter(Boolean).join(' ')
}
