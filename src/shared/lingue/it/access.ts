// Texts of the screens shown before the page reaches the computer, or after losing it.
export const access = {
  opening: 'Apro Fioca…',
  // One entry for each phase of the search. `off` and `away` are the two ways of finding nothing.
  cerco: { title: 'Cerco Fioca su questa rete…', text: 'Controllo questo computer e gli altri sulla stessa rete.' },
  safari: {
    title: 'Safari non chiede il permesso',
    text: 'Da questa pagina iPhone e Safari non vedono il tuo computer. Sulla stessa Wi-Fi apri l’indirizzo di casa e, da Condividi, scegli «Aggiungi a Home».'
  },
  chiedi: {
    title: 'Serve un permesso',
    text: 'Il browser deve poter vedere i computer di casa. Si chiede una volta sola.'
  },
  negato: {
    title: 'Il browser non vede la rete',
    text: 'Nelle impostazioni del sito consenti la rete locale, poi cerca di nuovo.'
  },
  codice: {
    title: 'Serve il link dal computer',
    text: 'Sul computer, in Impostazioni, copia il link e aprilo qui. Senza quel link la chat non si apre.'
  },
  off: {
    title: 'Fioca non si raggiunge',
    text: 'Il computer è spento o Fioca è chiusa. Si ricollega da sola, sulla stessa Wi-Fi.'
  },
  away: {
    title: 'Fioca non è su questa rete',
    text: 'Apri Fioca sul computer, resta sulla stessa rete Wi-Fi, poi riprova. Da fuori casa non si collega.'
  },
  open: 'Apri Fioca',
  allow: 'Consenti e collega',
  retry: 'Riprova',
  searchAgain: 'Cerca di nuovo',
  looking: 'Cerco il computer…',
  messageWaits:
    'Il messaggio resta qui e parte da solo appena il computer risponde. Fioca deve essere aperta, sulla stessa Wi-Fi.'
}
