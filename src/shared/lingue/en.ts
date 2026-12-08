import type { Testi } from './it'

export const en: Testi = {
  nome: 'English',
  chiEntra: {
    aperta: { titolo: 'Anyone on my Wi-Fi', testo: 'Opens Fioca without asking anything, chats included.' },
    codice: { titolo: 'Only with my link', testo: 'Better if the network is not only yours.' },
    nessuno: { titolo: 'Nobody', testo: 'Fioca is used on this computer only.' }
  },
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
  impostazioni: { generali: 'General', modello: 'Model', memoria: 'Memory', telefono: 'Phone', dati: 'Data' },
  lingua: {
    automatica: 'Automatic',
    spiegazione: 'Automatic follows the device. For now only the first-run questions are in English.'
  }
}
