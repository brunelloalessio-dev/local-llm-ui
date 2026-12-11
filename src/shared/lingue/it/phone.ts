export const chiEntra = {
  aperta: { titolo: 'Chiunque sulla mia Wi-Fi', testo: 'Apre Fioca senza chiedere niente, chat comprese.' },
  codice: { titolo: 'Solo con il mio link', testo: 'Meglio se la rete non è solo tua.' },
  nessuno: { titolo: 'Nessuno', testo: 'Fioca si usa solo da questo computer.' }
}

export const telefono = {
  httpsTitolo: 'C’è la versione sicura (https) di Fioca',
  httpsTesto:
    'Con quella funzionano microfono e notifiche. Aprila in Safari, poi Condividi › «Aggiungi a Home»: l’icona nuova sostituisce questa.',
  httpsApri: 'Apri la versione https',
  httpsDopo: 'Non ora',
  giaInHome: 'Fioca è già sulla schermata Home di questo dispositivo.',
  chiPuoEntrare: 'Chi può entrare',
  stessaWifi: 'Collega il telefono alla stessa Wi-Fi del computer.',
  safariLink: 'In Safari apri il link che hai copiato.',
  /**
   * iPhone step.
   * @param indirizzo Address to open.
   */
  safari: (indirizzo: string) => `In Safari apri ${indirizzo}`,
  condividi: 'Premi Condividi, poi «Aggiungi a Home».',
  apriIcona: 'Apri Fioca dall’icona.',
  chromeLink: 'In Chrome apri il link che hai copiato.',
  /**
   * Android step.
   * @param indirizzo Address to open.
   */
  chrome: (indirizzo: string) => `In Chrome apri ${indirizzo}`,
  dalMenu: 'Dal menu scegli «Aggiungi a schermata Home».',
  premiInstalla: 'Premi «Installa l’app», o dal menu «Aggiungi a schermata Home».',
  reteLocale: 'Consenti l’accesso alla rete locale.',
  scegliVoce: 'Per collegare il telefono scegli una delle prime due voci.',
  copiaLink: 'Copia il link',
  linkCopiato: 'Link copiato',
  /**
   * Fallback when the first address fails.
   * @param indirizzo The other address.
   */
  altroIndirizzo: (indirizzo: string) => `Se non si apre, prova ${indirizzo}.`,
  soloIndirizzo: 'Su iPhone va aperto l’indirizzo del computer: dalla pagina pubblica Safari non lo raggiunge.',
  collegato: 'Un dispositivo si è collegato.',
  quale: 'Che telefono hai'
}

export const qr = {
  mostra: 'Mostra il QR',
  nascondi: 'Nascondi il QR',
  conLink: 'Codice QR con il tuo link di accesso',
  /**
   * Description of the QR code.
   * @param indirizzo Where it leads.
   */
  portaA: (indirizzo: string) => `Codice QR che porta a ${indirizzo}`,
  /**
   * Note under a QR carrying the access code.
   * @param indirizzo Where it leads, shown without the code.
   */
  conDentro: (indirizzo: string) => `Porta a ${indirizzo}, con il codice dentro.`,
  chiave: 'È la chiave di casa: chi lo inquadra entra.'
}
