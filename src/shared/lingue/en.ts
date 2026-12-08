import type { Testi } from './it'
import { impostazioni } from './en/settings'
import { chiEntra, telefono, qr } from './en/phone'
import { barra } from './en/sidebar'
import { casella, allegati, dettatura } from './en/composer'

export const en: Testi = {
  nome: 'English',
  chiEntra,
  primeScelte: {
    passo: (numero: number, totale: number) => `${numero} of ${totale}`,
    chiPuoEntrare: 'Who can get in?',
    entraConLink: 'Only people who open the link you give them get in.',
    quantoRestano: 'How long are chats kept?',
    sempre: { titolo: 'Forever', testo: 'They stay until you delete them.' },
    mese: {
      titolo: '30 days',
      testo: 'Chats untouched for more than 30 days are deleted when Fioca reopens, except the two you can pin to the top.'
    },
    cambiaIdea: 'You can change your mind in Settings.',
    avanti: 'Next'
  },
  lavoro: {
    pensa: 'Thinking…',
    ragionamento: 'Reasoning',
    ragionato: (secondi: number) => `Thought for ${secondi} s`
  },
  impostazioni,
  telefono,
  qr,
  lingua: {
    automatica: 'Automatic',
    spiegazione: 'Automatic follows the device. In English so far: first run, sidebar, message box and Settings.'
  },
  barra,
  casella,
  allegati,
  dettatura
}
