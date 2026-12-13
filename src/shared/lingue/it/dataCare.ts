// «Free space» and «Rebuild the search index»: the two small rows of Settings › Data.
export const dataCare = {
  spaceTitle: 'Libera spazio',
  spaceNote:
    'Toglie i file che Fioca ha lasciato nella cartella temporanea del computer: programmi provati, scansioni, installer scaricati.',
  /**
   * @param size The size, already written.
   * @param files How many leftovers.
   */
  spaceFound: (size: string, files: number) =>
    files === 1 ? `1 file da togliere, ${size}` : `${files} file da togliere, ${size}`,
  spaceNothing: 'Non c’è niente da togliere.',
  /** @param size The space freed, already written. */
  spaceDone: (size: string) => `Liberati ${size}.`,
  spaceButton: 'Libera',
  indexTitle: 'Rifai l’indice di ricerca',
  indexNote:
    'Fa dimenticare i numeri della ricerca per significato: alla prossima ricerca si rifanno per tutte le chat, anche per i documenti allegati a quelle vecchie. La prima volta è lenta.',
  indexButton: 'Rifai',
  indexDone: 'Fatto: si rifà alla prossima ricerca.',
  indexBusy: 'L’indice si sta facendo proprio ora: riprova tra poco.'
}
