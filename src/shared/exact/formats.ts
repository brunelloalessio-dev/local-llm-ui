/**
 * Checks of JSON, CSV and Markdown tables for the model. It cannot see a missing comma
 * by eye; the program parses the text and says where it breaks.
 */
import { EXACT_JSON_ECHO_MAX, EXACT_TEXT_MAX } from '../limits'
import { checkPhone } from './phone'
import { checkIban, checkTaxCode, checkVatNumber } from './identifiers'
import { countText, numberInWords } from './words'

/** What the tool hands back. The model reads it as JSON. */
export type FormatAnswer = Record<string, unknown>

/** Line and column (from 1) of a character position in a text. */
function lineAt(text: string, position: number): { riga: number; colonna: number } {
  const before = text.slice(0, Math.max(0, position))
  const lines = before.split('\n')
  return { riga: lines.length, colonna: lines[lines.length - 1].length + 1 }
}

/** JSON: valid or not, where it breaks, and the text laid out if it is valid. */
function checkJson(text: string): FormatAnswer {
  try {
    const value: unknown = JSON.parse(text)
    const pretty = JSON.stringify(value, null, 2)
    return {
      valido: true,
      radice: Array.isArray(value)
        ? `lista di ${value.length}`
        : value === null
          ? 'null'
          : typeof value === 'object'
            ? `oggetto con ${Object.keys(value).length} chiavi`
            : typeof value,
      formattato: pretty.length > EXACT_JSON_ECHO_MAX ? `${pretty.slice(0, EXACT_JSON_ECHO_MAX)}…` : pretty
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const position = /position (\d+)/.exec(message)
    const where = position ? lineAt(text, Number(position[1])) : /line (\d+) column (\d+)/.exec(message)
    return {
      valido: false,
      errore: message,
      ...(where && 'riga' in where ? where : where ? { riga: Number(where[1]), colonna: Number(where[2]) } : {}),
      suggerimento: 'Controlla virgole mancanti o di troppo, virgolette doppie sulle chiavi e parentesi chiuse.'
    }
  }
}

/** Splits CSV text into rows of cells, with quotes and doubled quotes. */
export function parseCsv(text: string, delimiter: string): { rows: string[][]; open: boolean } {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"' && cell === '') quoted = true
    else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += char
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return { rows: rows.filter((cells) => cells.length > 1 || cells[0] !== ''), open: quoted }
}

/** CSV: delimiter, rows, and the rows whose number of cells differs from the header. */
function checkCsv(text: string): FormatAnswer {
  const first = text.split(/\r?\n/, 1)[0]
  const delimiter = [',', ';', '\t'].map((d) => ({ d, n: first.split(d).length })).sort((a, b) => b.n - a.n)[0].d
  const { rows, open } = parseCsv(text, delimiter)
  if (!rows.length) return { valido: false, errore: 'Nessuna riga.' }
  const width = rows[0].length
  const odd = rows.flatMap((cells, index) => (cells.length === width ? [] : [{ riga: index + 1, celle: cells.length }]))
  return {
    valido: !open && odd.length === 0,
    separatore: delimiter === '\t' ? 'tabulazione' : delimiter,
    righe: rows.length,
    colonne: width,
    intestazione: rows[0].slice(0, 30),
    ...(open ? { errore: 'Una virgoletta aperta non si chiude.' } : {}),
    ...(odd.length
      ? { righe_con_celle_diverse: odd.slice(0, 10), nota: `Tutte le righe dovrebbero avere ${width} celle.` }
      : {})
  }
}

/** Markdown table: header, separator line and the same number of cells on every row. */
function checkMarkdownTable(text: string): FormatAnswer {
  const lines = text.split(/\r?\n/).filter((line) => line.trim())
  /** The cells of a table row. */
  const cells = (line: string) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split(/(?<!\\)\|/).length
  if (lines.length < 2) return { valido: false, errore: 'Servono almeno l’intestazione e la riga di separazione.' }
  if (!/^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(lines[1])) {
    return { valido: false, errore: 'La seconda riga deve essere il separatore, per esempio | --- | --- |.' }
  }
  const width = cells(lines[0])
  const odd = lines.flatMap((line, index) => (cells(line) === width ? [] : [{ riga: index + 1, celle: cells(line) }]))
  return {
    valido: odd.length === 0,
    colonne: width,
    righe_dati: lines.length - 2,
    ...(odd.length
      ? { righe_con_celle_diverse: odd.slice(0, 10), nota: `Ogni riga dovrebbe avere ${width} celle.` }
      : {})
  }
}

/** What else the model may pass to the format tool. */
export type FormatOptions = {
  /** `it` or `en`, for a number written in letters. */
  lingua?: unknown
  /** True to write the number as a euro amount. */
  euro?: unknown
  /** The day «today» means, for what depends on it (the age of a tax code's owner). */
  today?: Date
}

/**
 * The entry point of the format check, which also counts a text and writes a number in letters.
 *
 * @param type `json`, `csv`, `tabella_markdown`, `iban`, `partita_iva`, `codice_fiscale`, `telefono`, `conta_testo` or `numero_in_lettere`.
 * @param text The text to check, the text to count, or the number.
 * @param options Language and money for `numero_in_lettere`; the day for `codice_fiscale`.
 * @returns What was found, or an `errore` for a bad request; never an exception.
 * @example checkFormat('json', '{"a": 1,}') // { valido: false, riga: 1, colonna: 9, … }
 */
export function checkFormat(type: unknown, text: unknown, options: FormatOptions = {}): FormatAnswer {
  if (type === 'numero_in_lettere') return numberInWords(text, options.lingua, options.euro)
  if (typeof text !== 'string' || !text.trim()) return { errore: 'Manca il testo da controllare.' }
  if (text.length > EXACT_TEXT_MAX) return { errore: 'Testo troppo lungo da controllare in una volta.' }
  if (type === 'json') return checkJson(text)
  if (type === 'csv') return checkCsv(text)
  if (type === 'tabella_markdown') return checkMarkdownTable(text)
  if (type === 'iban') return checkIban(text)
  if (type === 'partita_iva') return checkVatNumber(text)
  if (type === 'codice_fiscale') return checkTaxCode(text, options.today)
  if (type === 'conta_testo') return countText(text)
  if (type === 'telefono') return checkPhone(text)
  return {
    errore:
      '«tipo» deve essere json, csv, tabella_markdown, iban, partita_iva, codice_fiscale, telefono, conta_testo o numero_in_lettere.'
  }
}
