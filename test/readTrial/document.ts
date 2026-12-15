// Not a test file: a long invented contract with facts hidden in it, for `run.ts` to look for.

/** A fact planted in the document: the section it sits in, the sentence, and the words that prove it was found. */
export type Needle = { section: number; sentence: string; proof: string[] }

/** The facts to find. `proof` holds the pieces of text (without spaces and dots) that the notes must contain. */
export const NEEDLES: Needle[] = [
  { section: 7, sentence: 'Il canone annuo di manutenzione è fissato in 18.450 euro, IVA esclusa.', proof: ['18450'] },
  {
    section: 12,
    sentence: 'Per ogni giorno di ritardo si applica una penale dello 0,35% del canone annuo.',
    proof: ['0,35']
  },
  {
    section: 19,
    sentence: 'Il referente del fornitore per il contratto è l’ing. Marta Cattaneo.',
    proof: ['cattaneo']
  },
  { section: 24, sentence: 'Il contratto scade il 31 ottobre 2029 e non si rinnova da solo.', proof: ['2029'] },
  { section: 31, sentence: 'Il recesso richiede un preavviso scritto di 120 giorni.', proof: ['120'] },
  {
    section: 37,
    sentence: 'Per ogni controversia è competente in via esclusiva il Tribunale di Bergamo.',
    proof: ['bergamo']
  },
  { section: 42, sentence: 'Alla firma il cliente versa un deposito cauzionale di 5.200 euro.', proof: ['5200'] },
  {
    section: 49,
    sentence: 'Gli interventi urgenti vanno eseguiti entro 6 ore dalla chiamata.',
    proof: ['6ore', '6 ore']
  }
]

/** The request used to read it: it asks for exactly the planted facts. */
export const REQUEST =
  'Elenca canone annuo, penale di ritardo, referente del fornitore, scadenza, preavviso di recesso, tribunale competente, deposito cauzionale e tempo per gli interventi urgenti, ognuno con il suo articolo.'

const SUBJECTS = [
  'Il fornitore',
  'Il cliente',
  'La direzione dei lavori',
  'L’ufficio tecnico',
  'Il responsabile della sede'
]
const VERBS = ['comunica', 'registra', 'verifica', 'conserva', 'trasmette', 'approva', 'richiede', 'concorda']
const OBJECTS = [
  'il programma delle visite ordinarie',
  'l’elenco degli impianti coperti dal servizio',
  'i rapporti di intervento firmati',
  'le variazioni dell’orario di accesso ai locali',
  'la documentazione tecnica aggiornata',
  'il registro dei guasti segnalati',
  'le note sulla sicurezza del cantiere',
  'l’inventario dei ricambi in magazzino'
]
const TAILS = [
  'entro i termini previsti dal presente articolo',
  'secondo le modalità già concordate tra le parti',
  'senza che ciò comporti costi aggiuntivi',
  'salvo diverso accordo scritto',
  'nel rispetto delle norme vigenti',
  'in forma scritta e con firma dei referenti'
]

/** A small deterministic generator, so every run reads the same document. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

/**
 * The contract: 56 sections of plain clauses, with the planted facts in their sections.
 *
 * @returns the text, about 100,000 characters
 */
export function longContract(): string {
  const random = seeded(7)
  const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)]
  const sections: string[] = []
  for (let number = 1; number <= 56; number += 1) {
    const sentences: string[] = []
    for (let at = 0; at < 20; at += 1)
      sentences.push(`${pick(SUBJECTS)} ${pick(VERBS)} ${pick(OBJECTS)} ${pick(TAILS)}.`)
    const planted = NEEDLES.find((needle) => needle.section === number)
    if (planted) sentences.splice(9, 0, planted.sentence)
    // A look-alike number in other sections, so a reader that grabs any number is wrong.
    if (number % 9 === 5)
      sentences.splice(
        3,
        0,
        `Il compenso di ${1000 + number * 37} euro resta a carico del cliente per le sole opere extra.`
      )
    sections.push(`Articolo ${number}\n${sentences.join(' ')}`)
  }
  return sections.join('\n\n')
}
