/** The card that keeps a receipt and its warranty. */
export const warranty = {
  title: 'Scontrino e garanzia',
  what: 'Cosa hai comprato',
  day: 'Data di acquisto',
  noDay: 'Non leggo la data: quando l’hai comprata?',
  amount: 'Importo in euro',
  length: 'Garanzia',
  /** @param months A multiple of 12, or 6. */
  months: (months: number) => (months % 12 ? `${months} mesi` : months === 12 ? '1 anno' : `${months / 12} anni`),
  project: 'Progetto',
  keep: 'Metti nel progetto',
  no: 'No',
  /** @param day The last day, in words. */
  until: (day: string) => `La garanzia finisce il ${day}.`,
  over: 'La garanzia è già finita.',
  /** @param document Name of the document. @param project Name of the project. */
  kept: (document: string, project: string) => `«${document}» è nel progetto ${project}. La trovi in Questa settimana.`,
  dropped: 'Lasciata stare.',
  legal: 'Due anni è la garanzia di legge. Fioca tiene il testo dello scontrino, non la foto.',
  check: 'Controlla data, importo e progetto.',
  /** @param what What was bought. */
  document: (what: string) => `Scontrino ${what}`
}
