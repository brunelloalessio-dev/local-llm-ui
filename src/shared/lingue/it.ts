// I testi in italiano. Sono il modello: ogni altra lingua deve avere le stesse voci.
import { impostazioni } from './it/settings'
import { chiEntra, telefono, qr } from './it/phone'
import { barra } from './it/sidebar'
import { casella, allegati, dettatura } from './it/composer'

export const it = {
  nome: 'Italiano',
  chiEntra,
  primeScelte: {
    passo: (numero: number, totale: number) => `${numero} di ${totale}`,
    chiPuoEntrare: 'Chi può entrare?',
    entraConLink: 'Entra solo chi apre il link che dai tu.',
    quantoRestano: 'Quanto restano le chat?',
    sempre: { titolo: 'Per sempre', testo: 'Restano finché non le elimini tu.' },
    mese: {
      titolo: '30 giorni',
      testo: 'Quelle ferme da più di 30 giorni si cancellano quando Fioca si riapre, tranne le due che puoi fissare in cima.'
    },
    cambiaIdea: 'Puoi cambiare idea nelle Impostazioni.',
    avanti: 'Avanti'
  },
  lavoro: {
    pensa: 'Ci penso…',
    ragionamento: 'Ragionamento',
    ragionato: (secondi: number) => `Ragionato ${secondi} s`
  },
  impostazioni,
  telefono,
  qr,
  lingua: {
    automatica: 'Automatica',
    spiegazione: 'Automatica segue il dispositivo. In inglese per ora: primo avvio, barra a lato, casella e Impostazioni.'
  },
  barra,
  casella,
  allegati,
  dettatura
}

export type Testi = typeof it
