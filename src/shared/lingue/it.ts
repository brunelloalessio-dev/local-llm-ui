// I testi in italiano. Sono il modello: ogni altra lingua deve avere le stesse voci.
export const it = {
  nome: 'Italiano',
  chiEntra: {
    aperta: { titolo: 'Chiunque sulla mia Wi-Fi', testo: 'Apre Fioca senza chiedere niente, chat comprese.' },
    codice: { titolo: 'Solo con il mio link', testo: 'Meglio se la rete non è solo tua.' },
    nessuno: { titolo: 'Nessuno', testo: 'Fioca si usa solo da questo computer.' }
  },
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
  impostazioni: { generali: 'Generali', modello: 'Modello', memoria: 'Memoria', telefono: 'Telefono', dati: 'Dati' },
  lingua: {
    automatica: 'Automatica',
    spiegazione: 'Automatica segue il dispositivo. Per ora in inglese ci sono solo le domande del primo avvio.'
  }
}

export type Testi = typeof it
