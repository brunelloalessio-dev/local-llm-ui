import type { Testi } from '../it'

export const chiEntra: Testi['chiEntra'] = {
  aperta: { titolo: 'Anyone on my Wi-Fi', testo: 'Opens Fioca without asking anything, chats included.' },
  codice: { titolo: 'Only with my link', testo: 'Better if the network is not only yours.' },
  nessuno: { titolo: 'Nobody', testo: 'Fioca is used on this computer only.' }
}

export const telefono: Testi['telefono'] = {
  giaInHome: 'Fioca is already on this device’s home screen.',
  chiPuoEntrare: 'Who can get in',
  stessaWifi: 'Connect your phone to the same Wi-Fi as the computer.',
  safariLink: 'In Safari open the link you copied.',
  safari: (indirizzo: string) => `In Safari open ${indirizzo}`,
  condividi: 'Tap Share, then “Add to Home Screen”.',
  apriIcona: 'Open Fioca from its icon.',
  chromeLink: 'In Chrome open the link you copied.',
  chrome: (indirizzo: string) => `In Chrome open ${indirizzo}`,
  dalMenu: 'From the menu choose “Add to Home screen”.',
  premiInstalla: 'Tap “Install the app”, or from the menu “Add to Home screen”.',
  reteLocale: 'Allow access to the local network.',
  scegliVoce: 'To connect your phone, choose one of the first two options.',
  copiaLink: 'Copy the link',
  linkCopiato: 'Link copied',
  altroIndirizzo: (indirizzo: string) => `If it doesn’t open, try ${indirizzo}.`,
  soloIndirizzo: 'On iPhone, open the computer’s address: Safari can’t reach it from the public page.',
  collegato: 'A device has connected.',
  quale: 'Which phone you have'
}

export const qr: Testi['qr'] = {
  mostra: 'Show the QR code',
  nascondi: 'Hide the QR code',
  conLink: 'QR code with your access link',
  portaA: (indirizzo: string) => `QR code leading to ${indirizzo}`,
  conDentro: (indirizzo: string) => `Leads to ${indirizzo}, with the code inside.`,
  chiave: 'It is the key to your house: whoever scans it gets in.'
}
