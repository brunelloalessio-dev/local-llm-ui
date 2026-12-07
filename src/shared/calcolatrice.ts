/**
 * La calcolatrice del modello: solo numeri e operazioni, nessun codice eseguito.
 * Davanti a una scrittura ambigua (virgole, percentuali) si ferma con un errore:
 * meglio far riscrivere il conto che dare un risultato sbagliato senza dirlo.
 */

const LUNGHEZZA_MAX = 2000
const PROFONDITA_MAX = 100

export type Conto = { risultato: string; nota?: string } | { errore: string }

class ContoNonValido extends Error {}

const SEGNI: Record<string, string> = { '×': '*', '·': '*', '÷': '/', '−': '-', '–': '-' }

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

function valuta(elenco: (number | string)[]): number {
  let posto = 0
  let profondita = 0
  const prossimo = () => elenco[posto]

  const somma = (): number => {
    let totale = prodotto()
    while (prossimo() === '+' || prossimo() === '-') {
      const segno = elenco[posto++]
      const altro = prodotto()
      totale = segno === '+' ? totale + altro : totale - altro
    }
    return totale
  }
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
  // Il meno davanti vale meno della potenza: -2^2 fa -4, come a scuola.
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

export function calcola(espressione: unknown): Conto {
  const testo = typeof espressione === 'string' ? espressione.trim() : ''
  if (!testo) return { errore: 'Manca l’espressione da calcolare.' }
  if (testo.length > LUNGHEZZA_MAX) return { errore: 'Espressione troppo lunga: dividila in più conti.' }
  try {
    const numero = valuta(pezzi(testo))
    if (!Number.isFinite(numero)) return { errore: 'Il risultato non è un numero: troppo grande o non definito.' }
    // I decimali del computer lasciano code (0.1+0.2): si tengono 14 cifre.
    const pulito = Number.isSafeInteger(numero) ? numero : Number(numero.toPrecision(14))
    const risultato = String(pulito === 0 ? 0 : pulito)
    return Math.abs(pulito) >= 1e15 ? { risultato, nota: 'Numero molto grande: le ultime cifre sono arrotondate.' } : { risultato }
  } catch (error) {
    if (error instanceof ContoNonValido) return { errore: error.message }
    throw error
  }
}

/**
 * Un modello (o un server) senza strumenti rifiuta la richiesta intera. Se c'era
 * solo la calcolatrice si rimanda senza, così a web spento si risponde lo stesso.
 */
export function rifiutaLaCalcolatrice(strumenti: { function: { name: string } }[] | null, rifiuto: string): boolean {
  return Boolean(strumenti?.every((strumento) => strumento.function.name === 'calcola')) && /tool/i.test(rifiuto)
}
