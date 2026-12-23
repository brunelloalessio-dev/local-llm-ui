/** The reading of voice notes and meetings on Windows. */
export const whisper = {
  name: 'Vocali e riunioni in testo',
  note: 'Su Windows serve un programma in più, whisper.cpp, con il suo modello: 200 MB, una volta sola. Poi legge i vocali, anche di WhatsApp, e le riunioni senza internet.',
  install: 'Scarica',
  /** @param percent How much arrived. */
  installing: (percent: number) => `Scarico… ${percent}%`,
  ready: 'Pronto: i vocali e le riunioni diventano testo su questo computer.',
  remove: 'Togli',
  busy: 'Sta leggendo una registrazione: riprova quando ha finito.',
  wontStart:
    'Scaricato, ma su questo computer non parte. Di solito manca «Microsoft Visual C++ Redistributable» (x64): si scarica dal sito di Microsoft.',
  failed: 'Non sono riuscita a scaricarlo, o il file arrivato non è quello giusto. Controlla la connessione e riprova.'
}
