export const palette = {
  titolo: 'Salta a una chat o a un comando',
  cerca: 'Cerca una chat o un comando',
  chat: 'Chat',
  comandi: 'Comandi',
  nessunRisultato: 'Niente con queste parole.',
  senzaTitolo: 'Senza titolo',
  segnalibri: 'Segnalibri',
  scorciatoie: {
    titolo: 'Scorciatoie da tastiera',
    chiudi: 'Chiudi',
    // `Mod` becomes ⌘ on the Mac and Ctrl elsewhere.
    righe: [
      { tasti: 'Mod K', testo: 'Salta a una chat, un comando o un segnalibro' },
      { tasti: 'Mod F', testo: 'Cerca dentro la chat aperta' },
      { tasti: 'Invio', testo: 'Manda il messaggio' },
      { tasti: 'Maiusc Invio', testo: 'Va a capo' },
      { tasti: '↑ / ↓', testo: 'Nel campo vuoto: riprende i messaggi già mandati' },
      { tasti: '/', testo: 'All’inizio del messaggio: le procedure e i comandi' },
      { tasti: 'Esc', testo: 'Chiude la finestra o la ricerca aperta' },
      { tasti: '?', testo: 'Mostra questo elenco' }
    ]
  },
  tasti: '↑↓ per scegliere · Invio per aprire · Esc per chiudere'
}
