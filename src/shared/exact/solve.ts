/**
 * «risolvi»: equations, linear systems, derivatives, simplifying and definite integrals for the model, with mathjs,
 * whose parser never runs code. Before mathjs reads anything the text is checked twice: only digits, letters,
 * operators and brackets, then only numbers, one-letter unknowns and a closed list of functions in the tree.
 */
import { all, create, type MathNode } from 'mathjs'
import { SOLVE_NODES_MAX, SOLVE_ROOTS_MAX, SOLVE_TEXT_MAX } from '../limits'
import { cutText, oneLine } from '../validate'

const math = create(all, {})

/** What the tool hands back. The model reads it as JSON. */
export type SolveAnswer = Record<string, unknown>

/** Thrown with what to fix, and turned into `errore`. */
class Refused extends Error {}

/** Functions an expression may call; anything else is refused. */
const FUNCTIONS = new Set([
  'sqrt',
  'cbrt',
  'abs',
  'exp',
  'log',
  'log10',
  'log2',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan'
])
const CONSTANTS = new Set(['pi', 'e'])
const NODE_TYPES = new Set(['OperatorNode', 'ParenthesisNode', 'ConstantNode', 'SymbolNode', 'FunctionNode'])

/** Where numeric solving looks for roots, and how finely. */
const SEARCH = { from: -1000, to: 1000, step: 0.25 }

/**
 * Reads one expression, refusing all but plain mathematics.
 *
 * @param text - one side of an equation, or a whole expression
 * @returns the tree
 */
function checked(text: string): MathNode {
  if (!/^[0-9a-zA-Z_+\-*/^().,\s]+$/.test(text))
    throw new Refused('Solo numeri, lettere, + - * / ^, virgole e parentesi.')
  const node = math.parse(text)
  node.traverse((part, _path, parent) => {
    if (!NODE_TYPES.has(part.type)) throw new Refused('Solo espressioni con numeri, incognite e funzioni.')
    if (part.type === 'ConstantNode' && typeof (part as unknown as { value: unknown }).value !== 'number')
      throw new Refused('Solo numeri.')
    if (part.type === 'FunctionNode' && !FUNCTIONS.has((part as unknown as { fn: { name: string } }).fn.name))
      throw new Refused(`Funzioni ammesse: ${[...FUNCTIONS].join(', ')}.`)
    const name = (part as unknown as { name?: string }).name
    const isCalled = parent?.type === 'FunctionNode' && (parent as unknown as { fn: MathNode }).fn === part
    if (part.type === 'SymbolNode' && !isCalled && !CONSTANTS.has(name ?? '') && !/^[a-zA-Z]$/.test(name ?? ''))
      throw new Refused('Le incognite sono lettere singole, come x o y.')
    // ! For mathjs «i» is the imaginary unit: as an unknown it would give complex numbers.
    if (part.type === 'SymbolNode' && !isCalled && name === 'i')
      throw new Refused('Usa un’altra lettera al posto di i.')
  })
  return node
}

/**
 * The unknowns of an expression.
 *
 * @param node - the tree
 * @returns their names, sorted
 */
function unknownsOf(node: MathNode): string[] {
  const names = new Set<string>()
  node.traverse((part, _path, parent) => {
    const isCalled = parent?.type === 'FunctionNode' && (parent as unknown as { fn: MathNode }).fn === part
    const name = (part as unknown as { name?: string }).name
    if (part.type === 'SymbolNode' && !isCalled && name && !CONSTANTS.has(name)) names.add(name)
  })
  return [...names].sort()
}

/**
 * An equation as one expression equal to zero: left side minus right side.
 *
 * @param text - «2x+3=7»
 * @returns the tree of «(2x+3)-(7)»
 */
function asZero(text: string): MathNode {
  const sides = text.split('=')
  if (sides.length !== 2 || !sides[0].trim() || !sides[1].trim())
    throw new Refused('Un’equazione ha un solo «=», con qualcosa da tutti e due i lati.')
  checked(sides[0])
  checked(sides[1])
  return math.parse(`(${sides[0]}) - (${sides[1]})`)
}

/** A number as the model should read it: no binary leftovers, no exponent for ordinary sizes. */
const plain = (value: number): string => {
  if (!Number.isFinite(value))
    throw new Refused('La funzione non è definita in tutto l’intervallo, o il risultato è infinito.')
  return String(Number(value.toPrecision(12)) || 0)
}

/**
 * The real roots of a function of one unknown, found by looking for changes of sign and halving.
 *
 * @param at - the function
 * @returns the roots, sorted, without repeats
 */
function numericRoots(at: (x: number) => number): number[] | 'identity' {
  const roots: number[] = []
  let zeros = 0
  const add = (x: number) => {
    if (!roots.some((root) => Math.abs(root - x) < 1e-7)) roots.push(x)
  }
  let previous = at(SEARCH.from)
  for (let x = SEARCH.from + SEARCH.step; x <= SEARCH.to && roots.length < SOLVE_ROOTS_MAX; x += SEARCH.step) {
    const value = at(x)
    // Zero almost everywhere: true for every value, not a list of roots.
    if (value === 0 && ++zeros > 50) return 'identity'
    if (value === 0) add(x)
    else if (
      Number.isFinite(value) &&
      Number.isFinite(previous) &&
      previous !== 0 &&
      Math.sign(value) !== Math.sign(previous)
    ) {
      let low = x - SEARCH.step
      let high = x
      for (let step = 0; step < 100; step++) {
        const middle = (low + high) / 2
        if (Math.sign(at(middle)) === Math.sign(at(low))) low = middle
        else high = middle
      }
      // A jump across zero (1/x) is not a root: the value there must be small.
      if (Math.abs(at((low + high) / 2)) < 1e-6) add((low + high) / 2)
    }
    previous = value
  }
  return roots.sort((a, b) => a - b)
}

/**
 * Solves one equation in one unknown: exactly up to the second degree, by numbers otherwise.
 *
 * @param text - the equation
 * @param wanted - the unknown, when the model named it
 * @returns the solutions and how they were found
 */
function equation(text: string, wanted: string): SolveAnswer {
  const zero = asZero(text)
  const unknowns = unknownsOf(zero)
  if (unknowns.length > 1) throw new Refused('Con più incognite usa «sistema».')
  const name = unknowns[0]
  if (!name) throw new Refused('Manca l’incognita.')
  if (wanted && wanted !== name) throw new Refused(`L’incognita dell’equazione è ${name}, non ${wanted}.`)
  let coefficients: number[] | null = null
  try {
    const detailed = math.rationalize(zero, {}, true) as unknown as { coefficients?: unknown[] }
    if (Array.isArray(detailed.coefficients) && detailed.coefficients.every((c) => typeof c === 'number'))
      coefficients = detailed.coefficients as number[]
  } catch {
    coefficients = null
  }
  // The highest terms that cancel out (x - x) do not count for the degree.
  while (coefficients && coefficients.length > 1 && coefficients.at(-1) === 0) coefficients.pop()
  const write = (roots: number[]) => roots.map((root) => `${name} = ${plain(root)}`)
  if (coefficients && coefficients.length <= 1) {
    // No unknown is left once simplified: true for every value, or for none.
    return (coefficients[0] ?? 0) === 0
      ? { soluzioni: [], nota: `Vale per ogni valore di ${name}: è un’identità.` }
      : { soluzioni: [], nota: 'Non vale per nessun valore: è impossibile.' }
  }
  if (coefficients && coefficients.length === 2)
    return { soluzioni: write([-coefficients[0] / coefficients[1]]), metodo: 'primo grado' }
  if (coefficients && coefficients.length === 3) {
    const [c, b, a] = coefficients
    // Rounded: with decimals a double root can come out as ±1e-17.
    const delta = Number((b * b - 4 * a * c).toPrecision(12))
    if (delta < 0) return { soluzioni: [], metodo: 'secondo grado', nota: 'Delta negativo: nessuna soluzione reale.' }
    const roots = [(-b - Math.sqrt(delta)) / (2 * a), (-b + Math.sqrt(delta)) / (2 * a)].sort((p, q) => p - q)
    return { soluzioni: write(delta === 0 ? [roots[0]] : roots), metodo: 'secondo grado', delta: plain(delta) }
  }
  const compiled = zero.compile()
  const roots = numericRoots((x) => Number(compiled.evaluate({ [name]: x })))
  if (roots === 'identity') return { soluzioni: [], nota: `Vale per ogni valore di ${name}: è un’identità.` }
  return {
    soluzioni: write(roots),
    metodo: 'numerico, tra -1000 e 1000',
    approssimato: true,
    ...(roots.length >= SOLVE_ROOTS_MAX ? { nota: `Le prime ${SOLVE_ROOTS_MAX}: ce ne sono altre.` } : {}),
    ...(roots.length
      ? {}
      : { nota: 'Nessuna soluzione trovata tra -1000 e 1000 (una radice doppia, che non cambia segno, può sfuggire).' })
  }
}

/**
 * Solves a linear system: one equation per unknown, split by «;».
 *
 * @param text - «x+y=10; x-y=2»
 * @returns the value of each unknown
 */
function system(text: string): SolveAnswer {
  const zeros = text
    .split(/[;\n]/)
    .filter((part) => part.trim())
    .map(asZero)
  const unknowns = [...new Set(zeros.flatMap(unknownsOf))].sort()
  if (zeros.length < 2 || zeros.length > 6 || unknowns.length !== zeros.length)
    throw new Refused('Un sistema ha da 2 a 6 equazioni, tante quante le incognite.')
  const origin = Object.fromEntries(unknowns.map((name) => [name, 0]))
  const rows = zeros.map((zero) =>
    unknowns.map((name) => {
      const slope = math.derivative(zero, name)
      if (unknownsOf(slope).length)
        throw new Refused('Il sistema deve essere lineare: niente incognite moltiplicate tra loro o al quadrato.')
      return Number(slope.evaluate({}))
    })
  )
  const constants = zeros.map((zero) => [-Number(zero.evaluate(origin))])
  let values: number[]
  try {
    values = (math.lusolve(rows, constants) as number[][]).map((row) => row[0])
  } catch {
    return { soluzioni: [], nota: 'Il sistema non ha una soluzione sola: nessuna o infinite.' }
  }
  return { soluzioni: unknowns.map((name, index) => `${name} = ${plain(values[index])}`), metodo: 'sistema lineare' }
}

/**
 * The area under a function between two numbers, with Simpson's rule.
 *
 * @param node - the function
 * @param name - its unknown
 * @param from - start
 * @param to - end
 * @returns the area
 */
function area(node: MathNode, name: string, from: number, to: number): number {
  const compiled = node.compile()
  const at = (x: number) => Number(compiled.evaluate({ [name]: x }))
  const parts = 2000
  const width = (to - from) / parts
  let total = at(from) + at(to)
  for (let index = 1; index < parts; index++) total += at(from + index * width) * (index % 2 ? 4 : 2)
  return (total * width) / 3
}

/**
 * The entry point of `risolvi`.
 *
 * @param args - what the model passed: `operazione` (equazione, sistema, derivata, semplifica, integrale), `espressione`,
 *   and `variabile`, `da`, `a` where they apply
 * @returns the answer, or an `errore` that says what to fix; never an exception for bad input
 * @example solveTool({ operazione: 'equazione', espressione: 'x^2-5x+6=0' }) // soluzioni: ['x = 2', 'x = 3']
 */
export function solveTool(args: Record<string, unknown>): SolveAnswer {
  // One character more than allowed is kept, so a text too long is told apart from one just right.
  const text = cutText(args.espressione, SOLVE_TEXT_MAX + 1).trim()
  const wanted = oneLine(args.variabile, 1)
  try {
    if (!text) throw new Refused('Manca «espressione».')
    if (text.length > SOLVE_TEXT_MAX) throw new Refused(`Al massimo ${SOLVE_TEXT_MAX} caratteri.`)
    switch (args.operazione) {
      case 'equazione':
        return equation(text, wanted)
      case 'sistema':
        return system(text)
      case 'derivata':
      case 'semplifica':
      case 'integrale': {
        if (text.includes('=')) throw new Refused('Qui va un’espressione senza «=».')
        const node = checked(text)
        let size = 0
        node.traverse(() => size++)
        // ! simplify has no time limit of its own: a big tree is refused before it.
        if (size > SOLVE_NODES_MAX) throw new Refused('Espressione troppo lunga da trattare: dividila.')
        const unknowns = unknownsOf(node)
        if (!wanted && unknowns.length > 1 && args.operazione !== 'semplifica')
          throw new Refused(`Ci sono più incognite (${unknowns.join(', ')}): indica «variabile».`)
        const name = wanted || unknowns[0] || 'x'
        if (args.operazione === 'semplifica') return { risultato: math.simplify(node).toString() }
        if (args.operazione === 'derivata')
          return { risultato: math.derivative(node, name).toString(), variabile: name }
        const from = Number(args.da)
        const to = Number(args.a)
        if (!Number.isFinite(from) || !Number.isFinite(to))
          throw new Refused('Per integrale servono i numeri «da» e «a».')
        return { risultato: plain(area(node, name, from, to)), metodo: 'numerico (Simpson)', approssimato: true }
      }
      default:
        throw new Refused('«operazione» deve essere equazione, sistema, derivata, semplifica o integrale.')
    }
  } catch (error) {
    if (error instanceof Refused) return { errore: error.message }
    // A mathjs error on text that passed the checks: what it says is about the expression.
    if (error instanceof Error)
      return { errore: 'Non riesco a calcolarla: controlla l’espressione (moltiplicazioni con *, potenze con ^).' }
    throw error
  }
}
