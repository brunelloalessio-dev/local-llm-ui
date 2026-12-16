// The tools a coding chat offers to the model. ! The descriptions stay in Italian like the other prompts.
import type { ToolDef } from '../ollama'

/**
 * One tool definition.
 *
 * @param name - the name the model calls
 * @param description - what it does, for the model
 * @param properties - its arguments
 * @param required - the arguments it must give
 * @returns the definition
 */
function tool(name: string, description: string, properties: Record<string, unknown>, required: string[]): ToolDef {
  return { type: 'function', function: { name, description, parameters: { type: 'object', properties, required } } }
}

/** A text argument. */
const text = (description: string) => ({ type: 'string', description })
/** A number argument. */
const number = (description: string) => ({ type: 'number', description })

/** The tools that only read: they never ask. */
export const READ_TOOLS: ToolDef[] = [
  tool(
    'mappa_repo',
    'Dà la mappa della repo: i file TypeScript, JavaScript e Python con le firme di funzioni, classi ed export, le più usate per prime, in poco spazio. Usala per prima per capire dove guardare, poi leggi solo i file che servono.',
    { cartella: text('Una cartella dentro la repo, relativa. Vuoto per tutta la repo.') },
    []
  ),
  tool(
    'leggi_albero',
    'Elenca i file della repo (quelli di git, senza gli ignorati). Usala per orientarti prima di leggere.',
    { cartella: text('Una cartella dentro la repo, relativa. Vuoto per tutta la repo.') },
    []
  ),
  tool(
    'leggi_file',
    'Legge un file della repo, con i numeri di riga. Un file lungo si legge a pezzi con da_riga.',
    {
      percorso: text('Il file, relativo alla repo.'),
      da_riga: number('La prima riga da leggere, da 1.'),
      righe: number('Quante righe leggere. Ometti per leggere quanto ci sta.')
    },
    ['percorso']
  ),
  tool(
    'cerca_codice',
    'Cerca un testo esatto (non un’espressione regolare) nei file della repo e dice file e riga.',
    { testo: text('Il testo da cercare.'), cartella: text('Una cartella dove cercare. Vuoto per tutta la repo.') },
    ['testo']
  ),
  tool(
    'git_leggi',
    'Legge lo stato di git senza cambiare niente: status, diff (anche di un file), log (ultimi commit), branch, show (un commit).',
    {
      comando: { type: 'string', enum: ['status', 'diff', 'log', 'branch', 'show'], description: 'Cosa leggere.' },
      argomento: text('Per diff un file, per log quanti commit (al massimo 50), per show l’hash del commit.')
    },
    ['comando']
  )
]

/** The tools that change the repository: each may stop on a card for the user's yes. */
export const WRITE_TOOLS: ToolDef[] = [
  tool(
    'scrivi_file',
    'Crea un file nuovo o lo riscrive tutto. Per cambiare poche righe di un file esistente usa modifica_file.',
    { percorso: text('Il file, relativo alla repo.'), contenuto: text('Il testo intero del file.') },
    ['percorso', 'contenuto']
  ),
  tool(
    'modifica_file',
    'Sostituisce un pezzo di un file. Il testo da trovare va copiato identico e deve comparire una volta sola.',
    {
      percorso: text('Il file, relativo alla repo.'),
      trova: text('Il testo da cambiare, copiato identico dal file.'),
      sostituisci: text('Il testo che prende il suo posto. Può essere vuoto.')
    },
    ['percorso', 'trova', 'sostituisci']
  ),
  tool('cancella_file', 'Cancella un file della repo.', { percorso: text('Il file, relativo alla repo.') }, [
    'percorso'
  ]),
  tool(
    'esegui_comando',
    'Lancia un comando nella cartella della repo (test, build, git…). L’utente lo vede intero e decide. Non chiede niente in input: usa opzioni non interattive.',
    { comando: text('La riga di comando intera.') },
    ['comando']
  )
]

/** Every name of the Coding tools. */
export const CODING_TOOL_NAMES = new Set([...READ_TOOLS, ...WRITE_TOOLS].map((item) => item.function.name))
