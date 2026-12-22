/**
 * The model's calculator: only numbers and operations, no code is ever executed.
 * Besides the four operations and powers it knows `sqrt`, `ln`, `log`, `abs`, `round`… and `pi`, and for
 * loans `rata(capital; yearly rate in percent; years)` and `montante(…)`, with arguments split by `;`.
 * On ambiguous writing (commas, percentages) it stops with an error: better to have
 * the sum rewritten than to give a wrong result without saying so.
 */
import { mean, median, quantile, sampleStandardDeviation } from 'simple-statistics'
import { EXACT_FINANCE_YEARS_MAX, EXACT_RATE_MAX } from './limits'
import { TESTI, type Testi } from './lingue/index'

const LENGTH_MAX = 2000
const DEPTH_MAX = 100

/** Either the result, possibly with a note, or what to fix. The model reads both. */
export type Calculation = { risultato: string; nota?: string } | { errore: string }

/** A mistake in the expression, as opposed to a bug of ours. */
class InvalidCalculation extends Error {}

/** A function the model may write: how many numbers it takes between the brackets, split by `;`, and what it does. */
type Fn = { args: number | 'list'; apply: (...x: number[]) => number }

/** A function of one number. */
const one = (apply: (x: number) => number): Fn => ({ args: 1, apply })

/**
 * A function over a list of values, as many as the model writes.
 *
 * @param least - the fewest values it accepts
 * @param apply - what it computes from the list
 * @returns the function for the calculator
 */
const list = (least: number, apply: (values: number[]) => number): Fn => ({
  args: 'list',
  apply: (...values: number[]) => {
    if (values.length < least) throw new InvalidCalculation('arguments')
    return apply(values)
  }
})

/**
 * The most frequent values of a list, from the smallest: more than one when they come up as often.
 *
 * @param values - at least one number
 * @returns the values, each once
 * @example modes([3, 1, 3, 1, 2]) // [1, 3]
 */
function modes(values: number[]): number[] {
  const counts = new Map<number, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  const most = Math.max(...counts.values())
  return [...counts].flatMap(([value, count]) => (count === most ? [value] : [])).sort((a, b) => a - b)
}

/** Money rounded to the cent, as a bank does. */
const cents = (value: number): number => Math.round(value * 100) / 100

/**
 * The monthly payment of a loan at a fixed rate (French amortisation), rounded to the cent.
 *
 * @param capital The sum borrowed.
 * @param rate Yearly rate in percent (3 is 3%).
 * @param years Length in years: it must make a whole number of months.
 * @returns The payment of each month.
 * @throws InvalidCalculation On a negative capital, a rate outside 0 to 100, or years outside 0 to 100.
 * @example payment(150000, 3, 25) // 711.32
 */
function payment(capital: number, rate: number, years: number): number {
  const months = years * 12
  if (!(capital >= 0) || !(rate >= 0 && rate <= EXACT_RATE_MAX) || !(years > 0 && years <= EXACT_FINANCE_YEARS_MAX))
    throw new InvalidCalculation('loan')
  if (Math.abs(months - Math.round(months)) > 1e-9) throw new InvalidCalculation('loan')
  const monthly = rate / 100 / 12
  return cents(monthly === 0 ? capital / months : (capital * monthly) / (1 - (1 + monthly) ** -months))
}

/**
 * What a sum grows to with yearly compound interest, rounded to the cent.
 *
 * @param capital The sum put in.
 * @param rate Yearly rate in percent.
 * @param years Years, fractions allowed.
 * @returns The sum at the end, interest included.
 * @throws InvalidCalculation On a negative capital, a rate outside 0 to 100, or years outside 0 to 100.
 * @example compound(1000, 2, 10) // 1218.99
 */
function compound(capital: number, rate: number, years: number): number {
  if (!(capital >= 0) || !(rate >= 0 && rate <= EXACT_RATE_MAX) || !(years >= 0 && years <= EXACT_FINANCE_YEARS_MAX))
    throw new InvalidCalculation('loan')
  return cents(capital * (1 + rate / 100) ** years)
}

/** Functions the model may write: `sqrt(16)`, `rata(150000; 3; 25)`. Angles are in radians. */
const FUNCTIONS: Record<string, Fn> = {
  sqrt: one(Math.sqrt),
  abs: one(Math.abs),
  ln: one(Math.log),
  log: one(Math.log10),
  log2: one(Math.log2),
  exp: one(Math.exp),
  round: one(Math.round),
  floor: one(Math.floor),
  ceil: one(Math.ceil),
  sin: one(Math.sin),
  cos: one(Math.cos),
  tan: one(Math.tan),
  rata: { args: 3, apply: payment },
  montante: { args: 3, apply: compound },
  // Statistics over a list split by «;», from simple-statistics: the model never adds up a list by memory.
  media: list(1, mean),
  mediana: list(1, median),
  devst: list(2, sampleStandardDeviation),
  moda: list(1, (values) => modes(values)[0]),
  somma: list(1, (values) => values.reduce((total, value) => total + value, 0)),
  min: list(1, (values) => Math.min(...values)),
  max: list(1, (values) => Math.max(...values)),
  percentile: list(2, ([share, ...values]) => {
    if (!(share >= 0 && share <= 100)) throw new InvalidCalculation('arguments')
    return quantile(values, share / 100)
  })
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
  const pattern = /\s*(?:((?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?)|([-+*/^();])|([a-zA-Z][a-zA-Z0-9]*))/y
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
 * @param tie Told when a mode is shared: the values as frequent, and whether each comes up only once.
 * @returns The numeric result.
 * @throws InvalidCalculation If the expression is incomplete, divides by zero or nests too deep.
 */
function evaluate(tokens: (number | string)[], tie: (values: number[], once: boolean) => void): number {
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
      const inner = [sum()]
      while (peek() === ';') {
        position += 1
        inner.push(sum())
      }
      if (tokens[position++] !== ')') throw new InvalidCalculation('unclosed')
      if (apply.args !== 'list' && inner.length !== apply.args) throw new InvalidCalculation('arguments')
      if (token === 'moda') {
        const shared = modes(inner)
        if (shared.length > 1) tie(shared, shared.length === inner.length)
      }
      return apply.apply(...inner)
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
    // A mode is one number for the sum around it, but the answer must not hide the others.
    const notes: string[] = []
    const number = evaluate(tokenize(source), (values, once) =>
      notes.push(once ? texts.sum.noMode : texts.sum.sharedMode(values.join('; ')))
    )
    if (!Number.isFinite(number)) return { errore: texts.sum.notANumber }
    // Floating point leaves tails (0.1+0.2): 14 digits are kept.
    const rounded = Number.isSafeInteger(number) ? number : Number(number.toPrecision(14))
    const result = String(rounded === 0 ? 0 : rounded)
    if (Math.abs(rounded) >= 1e15) notes.push(texts.sum.rounded)
    return notes.length ? { risultato: result, nota: notes.join(' ') } : { risultato: result }
  } catch (error) {
    if (error instanceof InvalidCalculation)
      return { errore: texts.sum[error.message as Exclude<keyof Testi['errors']['sum'], 'sharedMode'>] }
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
          tool.function.name === 'risolvi' ||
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
          tool.function.name === 'confronta_fogli' ||
          tool.function.name === 'confronta_testi' ||
          tool.function.name === 'proponi_memoria' ||
          tool.function.name === 'chiedi_scelta' ||
          tool.function.name === 'proponi_lista'
      )
    ) && /tool/i.test(refusal)
  )
}
