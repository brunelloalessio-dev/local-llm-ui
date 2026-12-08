/**
 * The model's calculator: only numbers and operations, no code is ever executed.
 * On ambiguous writing (commas, percentages) it stops with an error: better to have
 * the sum rewritten than to give a wrong result without saying so.
 */

const LENGTH_MAX = 2000
const DEPTH_MAX = 100

/** Either the result, possibly with a note, or what to fix. The model reads both. */
export type Calculation = { risultato: string; nota?: string } | { errore: string }

/** A mistake in the expression, as opposed to a bug of ours. */
class InvalidCalculation extends Error {}

const SYMBOLS: Record<string, string> = { '×': '*', '·': '*', '÷': '/', '−': '-', '–': '-' }

/**
 * Splits an expression into numbers and signs.
 *
 * @param expression The text written by the model.
 * @returns Numbers as numbers, operators and brackets as strings.
 * @throws InvalidCalculation On commas, percent signs or any other character.
 */
function tokenize(expression: string): (number | string)[] {
  const source = expression.replace(/[×·÷−–]/g, (symbol) => SYMBOLS[symbol]).replace(/\*\*/g, '^')
  if (source.includes(',')) {
    throw new InvalidCalculation(
      'Usa il punto per i decimali e nessun separatore delle migliaia: 1.847,30 si scrive 1847.30.'
    )
  }
  if (source.includes('%')) {
    throw new InvalidCalculation(
      'Scrivi le percentuali come moltiplicazioni: il 22% di 50 è 50*0.22, uno sconto del 15% è *0.85.'
    )
  }
  const out: (number | string)[] = []
  const pattern = /\s*(?:((?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?)|([-+*/^()]))/y
  let end = 0
  while (end < source.trimEnd().length) {
    pattern.lastIndex = end
    const token = pattern.exec(source)
    if (!token) throw new InvalidCalculation('Sono ammessi solo numeri, + - * / ^ e parentesi.')
    out.push(token[1] === undefined ? token[2] : Number(token[1]))
    end = pattern.lastIndex
  }
  return out
}

/**
 * Computes a split expression, one inner function per level of precedence.
 *
 * @param tokens Output of `tokenize`.
 * @returns The numeric result.
 * @throws InvalidCalculation If the expression is incomplete, divides by zero or nests too deep.
 */
function evaluate(tokens: (number | string)[]): number {
  let position = 0
  let depth = 0
  /** The piece to be read next, without consuming it. */
  const peek = () => tokens[position]

  /** Additions and subtractions. */
  const sum = (): number => {
    let total = product()
    while (peek() === '+' || peek() === '-') {
      const symbol = tokens[position++]
      const operand = product()
      total = symbol === '+' ? total + operand : total - operand
    }
    return total
  }
  /** Multiplications and divisions. */
  const product = (): number => {
    let total = factor()
    while (peek() === '*' || peek() === '/') {
      const symbol = tokens[position++]
      const operand = factor()
      if (symbol === '/' && operand === 0) throw new InvalidCalculation('Divisione per zero.')
      total = symbol === '*' ? total * operand : total / operand
    }
    return total
  }
  /** Leading signs and powers. A leading minus binds less than a power: -2^2 is -4, as at school. */
  const factor = (): number => {
    if (++depth > DEPTH_MAX) throw new InvalidCalculation('Troppe parentesi una dentro l’altra.')
    let value: number
    if (peek() === '-' || peek() === '+') {
      const symbol = tokens[position++]
      value = symbol === '-' ? -factor() : factor()
    } else {
      value = atom()
      if (peek() === '^') {
        position += 1
        value = value ** factor()
      }
    }
    depth -= 1
    return value
  }
  /** A number or a bracketed expression. */
  const atom = (): number => {
    const token = tokens[position++]
    if (typeof token === 'number') return token
    if (token === '(') {
      const inner = sum()
      if (tokens[position++] !== ')') throw new InvalidCalculation('Manca una parentesi chiusa.')
      return inner
    }
    throw new InvalidCalculation('L’espressione non è completa.')
  }

  const result = sum()
  if (position < tokens.length)
    throw new InvalidCalculation('Manca un’operazione tra due numeri, o c’è una parentesi in più.')
  return result
}

/**
 * Entry point of the calculator.
 *
 * @param expression What the model passed to the tool; may not even be a string.
 * @returns The result or the error, never an exception for bad input.
 * @example calculate('50*0.22') // { risultato: '11' }
 */
export function calculate(expression: unknown): Calculation {
  const source = typeof expression === 'string' ? expression.trim() : ''
  if (!source) return { errore: 'Manca l’espressione da calcolare.' }
  if (source.length > LENGTH_MAX) return { errore: 'Espressione troppo lunga: dividila in più conti.' }
  try {
    const number = evaluate(tokenize(source))
    if (!Number.isFinite(number)) return { errore: 'Il risultato non è un numero: troppo grande o non definito.' }
    // Floating point leaves tails (0.1+0.2): 14 digits are kept.
    const rounded = Number.isSafeInteger(number) ? number : Number(number.toPrecision(14))
    const result = String(rounded === 0 ? 0 : rounded)
    return Math.abs(rounded) >= 1e15
      ? { risultato: result, nota: 'Numero molto grande: le ultime cifre sono arrotondate.' }
      : { risultato: result }
  } catch (error) {
    if (error instanceof InvalidCalculation) return { errore: error.message }
    throw error
  }
}

/**
 * A model (or server) without tools rejects the whole request. If the calculator was
 * the only tool, the request is sent again without it, so that with the web off there
 * is still an answer.
 *
 * @param tools Tools sent with the request.
 * @param refusal The error text from the server.
 * @returns True if it is worth retrying without tools.
 */
export function refusesCalculator(tools: { function: { name: string } }[] | null, refusal: string): boolean {
  return Boolean(tools?.every((tool) => tool.function.name === 'calcola')) && /tool/i.test(refusal)
}
