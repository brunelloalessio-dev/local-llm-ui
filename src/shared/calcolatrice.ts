/**
 * The model's calculator: only numbers and operations, no code is ever executed.
 * On ambiguous writing (commas, percentages) it stops with an error: better to have
 * the sum rewritten than to give a wrong result without saying so.
 */

const LUNGHEZZA_MAX = 2000
const PROFONDITA_MAX = 100

/** Either the result, possibly with a note, or what to fix. The model reads both. */
export type Conto = { risultato: string; nota?: string } | { errore: string }

/** A mistake in the expression, as opposed to a bug of ours. */
class ContoNonValido extends Error {}

const SEGNI: Record<string, string> = { '×': '*', '·': '*', '÷': '/', '−': '-', '–': '-' }

/**
 * Splits an expression into numbers and signs.
 *
 * @param espressione The text written by the model.
 * @returns Numbers as numbers, operators and brackets as strings.
 * @throws ContoNonValido On commas, percent signs or any other character.
 */
function pezzi(espressione: string): (number | string)[] {
  const testo = espressione.replace(/[×·÷−–]/g, (segno) => SEGNI[segno]).replace(/\*\*/g, '^')
  if (testo.includes(',')) {
    throw new ContoNonValido('Usa il punto per i decimali e nessun separatore delle migliaia: 1.847,30 si scrive 1847.30.')
  }
  if (testo.includes('%')) {
    throw new ContoNonValido('Scrivi le percentuali come moltiplicazioni: il 22% di 50 è 50*0.22, uno sconto del 15% è *0.85.')
  }
  const out: (number | string)[] = []
  const trova = /\s*(?:((?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?)|([-+*/^()]))/y
  let fine = 0
  while (fine < testo.trimEnd().length) {
    trova.lastIndex = fine
    const pezzo = trova.exec(testo)
    if (!pezzo) throw new ContoNonValido('Sono ammessi solo numeri, + - * / ^ e parentesi.')
    out.push(pezzo[1] === undefined ? pezzo[2] : Number(pezzo[1]))
    fine = trova.lastIndex
  }
  return out
}

/**
 * Computes a split expression, one inner function per level of precedence.
 *
 * @param elenco Output of `pezzi`.
 * @returns The numeric result.
 * @throws ContoNonValido If the expression is incomplete, divides by zero or nests too deep.
 */
function valuta(elenco: (number | string)[]): number {
  let posto = 0
  let profondita = 0
  /** The piece to be read next, without consuming it. */
  const prossimo = () => elenco[posto]

  /** Additions and subtractions. */
  const somma = (): number => {
    let totale = prodotto()
    while (prossimo() === '+' || prossimo() === '-') {
      const segno = elenco[posto++]
      const altro = prodotto()
      totale = segno === '+' ? totale + altro : totale - altro
    }
    return totale
  }
  /** Multiplications and divisions. */
  const prodotto = (): number => {
    let totale = fattore()
    while (prossimo() === '*' || prossimo() === '/') {
      const segno = elenco[posto++]
      const altro = fattore()
      if (segno === '/' && altro === 0) throw new ContoNonValido('Divisione per zero.')
      totale = segno === '*' ? totale * altro : totale / altro
    }
    return totale
  }
  /** Leading signs and powers. A leading minus binds less than a power: -2^2 is -4, as at school. */
  const fattore = (): number => {
    if (++profondita > PROFONDITA_MAX) throw new ContoNonValido('Troppe parentesi una dentro l’altra.')
    let valore: number
    if (prossimo() === '-' || prossimo() === '+') {
      const segno = elenco[posto++]
      valore = segno === '-' ? -fattore() : fattore()
    } else {
      valore = base()
      if (prossimo() === '^') {
        posto += 1
        valore = valore ** fattore()
      }
    }
    profondita -= 1
    return valore
  }
  /** A number or a bracketed expression. */
  const base = (): number => {
    const pezzo = elenco[posto++]
    if (typeof pezzo === 'number') return pezzo
    if (pezzo === '(') {
      const dentro = somma()
      if (elenco[posto++] !== ')') throw new ContoNonValido('Manca una parentesi chiusa.')
      return dentro
    }
    throw new ContoNonValido('L’espressione non è completa.')
  }

  const risultato = somma()
  if (posto < elenco.length) throw new ContoNonValido('Manca un’operazione tra due numeri, o c’è una parentesi in più.')
  return risultato
}

/**
 * Entry point of the calculator.
 *
 * @param espressione What the model passed to the tool; may not even be a string.
 * @returns The result or the error, never an exception for bad input.
 * @example calcola('50*0.22') // { risultato: '11' }
 */
export function calcola(espressione: unknown): Conto {
  const testo = typeof espressione === 'string' ? espressione.trim() : ''
  if (!testo) return { errore: 'Manca l’espressione da calcolare.' }
  if (testo.length > LUNGHEZZA_MAX) return { errore: 'Espressione troppo lunga: dividila in più conti.' }
  try {
    const numero = valuta(pezzi(testo))
    if (!Number.isFinite(numero)) return { errore: 'Il risultato non è un numero: troppo grande o non definito.' }
    // Floating point leaves tails (0.1+0.2): 14 digits are kept.
    const pulito = Number.isSafeInteger(numero) ? numero : Number(numero.toPrecision(14))
    const risultato = String(pulito === 0 ? 0 : pulito)
    return Math.abs(pulito) >= 1e15 ? { risultato, nota: 'Numero molto grande: le ultime cifre sono arrotondate.' } : { risultato }
  } catch (error) {
    if (error instanceof ContoNonValido) return { errore: error.message }
    throw error
  }
}

/**
 * A model (or server) without tools rejects the whole request. If the calculator was
 * the only tool, the request is sent again without it, so that with the web off there
 * is still an answer.
 *
 * @param strumenti Tools sent with the request.
 * @param rifiuto The error text from the server.
 * @returns True if it is worth retrying without tools.
 */
export function rifiutaLaCalcolatrice(strumenti: { function: { name: string } }[] | null, rifiuto: string): boolean {
  return Boolean(strumenti?.every((strumento) => strumento.function.name === 'calcola')) && /tool/i.test(rifiuto)
}
