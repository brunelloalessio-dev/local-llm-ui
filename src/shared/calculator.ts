/**
 * The model's calculator: only numbers and operations, no code is ever executed.
 * Besides the four operations and powers it knows `sqrt`, `ln`, `log`, `abs`, `round`… and `pi`.
 * On ambiguous writing (commas, percentages) it stops with an error: better to have
 * the sum rewritten than to give a wrong result without saying so.
 */
import { TESTI, type Testi } from './lingue/index'

const LENGTH_MAX = 2000
const DEPTH_MAX = 100

/** Either the result, possibly with a note, or what to fix. The model reads both. */
export type Calculation = { risultato: string; nota?: string } | { errore: string }

/** A mistake in the expression, as opposed to a bug of ours. */
class InvalidCalculation extends Error {}

/** Functions of one number the model may write: `sqrt(16)`. Angles are in radians. */
const FUNCTIONS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  ln: Math.log,
  log: Math.log10,
  log2: Math.log2,
  exp: Math.exp,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan
}

/** Names that stand for a number. */
const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E }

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
    throw new InvalidCalculation('comma')
  }
  if (source.includes('%')) {
    throw new InvalidCalculation('percent')
  }
  const out: (number | string)[] = []
  const pattern = /\s*(?:((?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?)|([-+*/^()])|([a-zA-Z][a-zA-Z0-9]*))/y
  let end = 0
  while (end < source.trimEnd().length) {
    pattern.lastIndex = end
    const token = pattern.exec(source)
    if (!token) throw new InvalidCalculation('characters')
    out.push(token[1] !== undefined ? Number(token[1]) : (token[2] ?? token[3].toLowerCase()))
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
      if (symbol === '/' && operand === 0) throw new InvalidCalculation('divisionByZero')
      total = symbol === '*' ? total * operand : total / operand
    }
    return total
  }
  /** Leading signs and powers. A leading minus binds less than a power: -2^2 is -4, as at school. */
  const factor = (): number => {
    if (++depth > DEPTH_MAX) throw new InvalidCalculation('tooDeep')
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
      if (tokens[position++] !== ')') throw new InvalidCalculation('unclosed')
      return inner
    }
    if (typeof token === 'string' && /^[a-z]/.test(token)) {
      if (Object.hasOwn(CONSTANTS, token) && peek() !== '(') return CONSTANTS[token]
      const apply = Object.hasOwn(FUNCTIONS, token) ? FUNCTIONS[token] : undefined
      if (!apply || tokens[position++] !== '(') throw new InvalidCalculation('unknownName')
      const inner = sum()
      if (tokens[position++] !== ')') throw new InvalidCalculation('unclosed')
      return apply(inner)
    }
    throw new InvalidCalculation('incomplete')
  }

  const result = sum()
  if (position < tokens.length) throw new InvalidCalculation('missingOperator')
  return result
}

/**
 * Entry point of the calculator.
 *
 * @param expression What the model passed to the tool; may not even be a string.
 * @param texts Words of the language of errors and notes.
 * @returns The result or the error, never an exception for bad input.
 * @example calculate('50*0.22') // { risultato: '11' }
 */
export function calculate(expression: unknown, texts: Testi['errors'] = TESTI.it.errors): Calculation {
  const source = typeof expression === 'string' ? expression.trim() : ''
  if (!source) return { errore: texts.sum.empty }
  if (source.length > LENGTH_MAX) return { errore: texts.sum.tooLong }
  try {
    const number = evaluate(tokenize(source))
    if (!Number.isFinite(number)) return { errore: texts.sum.notANumber }
    // Floating point leaves tails (0.1+0.2): 14 digits are kept.
    const rounded = Number.isSafeInteger(number) ? number : Number(number.toPrecision(14))
    const result = String(rounded === 0 ? 0 : rounded)
    return Math.abs(rounded) >= 1e15 ? { risultato: result, nota: texts.sum.rounded } : { risultato: result }
  } catch (error) {
    if (error instanceof InvalidCalculation) return { errore: texts.sum[error.message as keyof Testi['errors']['sum']] }
    throw error
  }
}

/**
 * A model (or server) without tools rejects the whole request. If the calculator was
 * (with the proposal of an automation, the plan and the timer, which do not need the web either) the only tool, the request is sent again without it, so that with the web off there
 * is still an answer.
 *
 * @param tools Tools sent with the request.
 * @param refusal The error text from the server.
 * @returns True if it is worth retrying without tools.
 */
export function refusesCalculator(tools: { function: { name: string } }[] | null, refusal: string): boolean {
  return (
    Boolean(
      tools?.every(
        (tool) =>
          tool.function.name === 'calcola' ||
          tool.function.name === 'converti' ||
          tool.function.name === 'calcola_data' ||
          tool.function.name === 'controlla_formato' ||
          tool.function.name === 'proponi_automazione' ||
          tool.function.name === 'scrivi_piano' ||
          tool.function.name === 'passo_fatto' ||
          tool.function.name === 'imposta_timer' ||
          tool.function.name === 'leggi_calendario' ||
          tool.function.name === 'leggi_promemoria' ||
          tool.function.name === 'delega' ||
          tool.function.name === 'segui_procedura' ||
          tool.function.name === 'cerca_ricordi' ||
          tool.function.name === 'cerca_documenti' ||
          tool.function.name === 'somma_colonne' ||
          tool.function.name === 'proponi_memoria'
      )
    ) && /tool/i.test(refusal)
  )
}
