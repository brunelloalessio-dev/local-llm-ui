import type { Birthday } from '../../birthdays'

/** The birthdays of the Mac's Contacts. */
export const birthdays = {
  title: 'Mostra i compleanni',
  text: 'Fioca legge dai Contatti del Mac solo nomi e compleanni, e li mostra in «Questa settimana» e in «Stamattina». Non li tiene, non vanno al telefono e non cambia niente. La prima volta il Mac chiede il permesso.',
  source: 'Contatti',
  /** A line of the day. */
  line: ({ name, age, leap }: Pick<Birthday, 'name' | 'age' | 'leap'>) =>
    `Compie gli anni ${name}${age ? `, ${age}` : ''}${leap ? ' (è del 29 febbraio)' : ''}`,
  cut: 'Nei Contatti ci sono moltissimi compleanni: qualcuno può mancare.',
  write: 'Scrivi gli auguri',
  /** @param name Who they are for. */
  writeTo: (name: string) => `Scrivi gli auguri a ${name}`,
  draft: 'La bozza degli auguri',
  another: 'Un’altra',
  copy: 'Copia',
  copied: 'Copiata',
  close: 'Chiudi',
  note: 'Fioca non manda niente: copiala dove vuoi.',
  /** The drafts, from the simplest. @param name The first name. @param age How old they are, when it is known. */
  wishes: (name: string, age?: number): string[] => [
    `Tanti auguri, ${name}! Ti auguro una bellissima giornata.`,
    `Buon compleanno, ${name}! Spero che oggi tu riesca a festeggiare come piace a te. Un abbraccio.`,
    age
      ? `${name}, ${age} anni! Tanti auguri: che sia un anno pieno di cose belle.`
      : `Tanti auguri, ${name}! Che sia un anno pieno di cose belle.`,
    `Auguri ${name}! Ci sentiamo presto, magari per un caffè. Buon compleanno!`
  ]
}
