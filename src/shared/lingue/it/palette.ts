export const palette = {
  titolo: 'Salta a una chat o a un comando',
  cerca: 'Cerca in tutta Fioca',
  chat: 'Chat',
  /** Lists, documents, meetings, instructions and kept things. */
  cose: 'Le tue cose',
  dentro: 'Dentro i documenti',
  comandi: 'Comandi',
  nessunRisultato: 'Niente con queste parole.',
  senzaTitolo: 'Senza titolo',
  segnalibri: 'Segnalibri',
  scorciatoie: {
    titolo: 'Scorciatoie da tastiera',
    chiudi: 'Chiudi',
    // `Mod` becomes ⌘ on the Mac and Ctrl elsewhere. `windowOnly` rows are left out of the page in a browser.
    righe: [
      { tasti: 'Mod K', testo: 'Cerca in tutta Fioca: chat, segnalibri, liste, documenti, comandi' },
      { tasti: 'Mod F', testo: 'Cerca dentro la chat aperta' },
      { tasti: 'Mod N', testo: 'Nuova chat', windowOnly: true },
      { tasti: 'Mod Maiusc R', testo: 'Rifà l’ultima risposta', windowOnly: true },
      { tasti: 'Mod Maiusc C', testo: 'Copia l’ultima risposta', windowOnly: true },
      { tasti: 'Mod Maiusc W', testo: 'Accende o spegne Web', windowOnly: true },
      { tasti: 'Mod B', testo: 'Mostra o nasconde la barra a sinistra', windowOnly: true },
      { tasti: 'Mod ,', testo: 'Apre le Impostazioni', windowOnly: true },
      { tasti: 'Mod click', testo: 'Su una chat dell’elenco: la apre a lato', windowOnly: true },
      { tasti: 'Invio', testo: 'Manda il messaggio' },
      { tasti: 'Maiusc Invio', testo: 'Va a capo' },
      { tasti: '↑ / ↓', testo: 'Nel campo vuoto: riprende i messaggi già mandati' },
      { tasti: '/', testo: 'All’inizio del messaggio: le procedure e i comandi' },
      { tasti: 'Esc', testo: 'Ferma la risposta, oppure chiude la finestra o la ricerca aperta' },
      { tasti: '?', testo: 'Mostra questo elenco' }
    ]
  },
  tasti: '↑↓ per scegliere · Invio per aprire · Esc per chiudere'
}
