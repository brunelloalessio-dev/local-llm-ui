// Twenty invented papers for the trial of «Cosa mi è arrivato?»: names, numbers and addresses are made up.
import type { PaperKind } from '../../src/shared/paper'

/** A paper: its lines (the first is its heading), what it is, and the day and the sum the card must show. */
export type TrialPaper = { kind: PaperKind; lines: string[]; day?: string; cents?: number }

export const PAPERS: TrialPaper[] = [
  {
    kind: 'letter',
    day: '2027-01-15',
    lines: [
      'CONDOMINIO VIA VERDI 8',
      'Raccomandata A/R · Torino, 18 dicembre 2026',
      'Oggetto: convocazione assemblea ordinaria',
      'Gentile condomino, è convocata l’assemblea ordinaria per discutere',
      'dei lavori al tetto e del bilancio 2026. Chi non può partecipare',
      'deve consegnare la delega firmata entro il 15 gennaio 2027',
      'all’amministratore, geom. Pietro Lodi.'
    ]
  },
  {
    kind: 'letter',
    day: '2027-02-10',
    cents: 4200,
    lines: [
      'COMUNE DI BORGOFINTO',
      'Polizia locale · Verbale n. 4471/2026',
      'Violazione accertata il 02/12/2026 in via Mazzini:',
      'sosta in zona vietata, art. 7 del Codice della Strada.',
      'Sanzione amministrativa: euro 42,00',
      'Il pagamento va fatto entro il 10/02/2027.'
    ]
  },
  {
    kind: 'letter',
    lines: [
      'AGENZIA DELLE ENTRATE DI PROVA',
      'Comunicazione di irregolarità · anno 2024',
      'Dai controlli risulta un credito non spettante.',
      'Può chiedere il riesame o fornire chiarimenti entro 30 giorni',
      'dal ricevimento di questa comunicazione.'
    ]
  },
  {
    kind: 'letter',
    day: '2027-01-31',
    lines: [
      'ISTITUTO COMPRENSIVO G. RODARI',
      'Circolare n. 88 del 14/12/2026',
      'Ai genitori delle classi terze',
      'Le iscrizioni alla scuola secondaria si chiudono il 31 gennaio 2027.',
      'La domanda si presenta in segreteria con un documento.'
    ]
  },
  {
    kind: 'letter',
    day: '2027-03-01',
    lines: [
      'BANCA FINTA S.p.A.',
      'Proposta di modifica unilaterale del contratto',
      'Gentile cliente, il canone del conto passerà da 4 a 6 euro al mese.',
      'Se non è d’accordo può recedere senza spese entro il 01/03/2027.',
      'In mancanza la modifica si intende accettata.'
    ]
  },
  {
    kind: 'letter',
    day: '2027-01-20',
    lines: [
      'ASL CITTÀ FINTA · Centro screening',
      'Gentile signora, la invitiamo a un esame gratuito di prevenzione.',
      'Appuntamento: 20 gennaio 2027 ore 9:40, via Salute 3.',
      'Se non può venire chiami il numero 800 000 111.'
    ]
  },
  {
    kind: 'letter',
    day: '2027-06-30',
    lines: [
      'Marta Ferri',
      'Via Lunga 12, 20100 Milano',
      'Oggetto: disdetta contratto di locazione',
      'Egregio signor Conti, con la presente le comunico la disdetta del',
      'contratto. L’appartamento va riconsegnato entro il 30 giugno 2027.',
      'Distinti saluti, Marta Ferri'
    ]
  },
  {
    kind: 'bill',
    day: '2027-01-08',
    cents: 8742,
    lines: [
      'LUCE VIVA S.p.A.',
      'Bolletta energia elettrica · ottobre - novembre 2026',
      'Codice cliente 100233 · POD IT001E12345678',
      'Consumo fatturato 312 kWh',
      'Quota fissa e potenza 18,40 €',
      'Totale da pagare 87,42 €',
      'Scadenza 08/01/2027'
    ]
  },
  {
    kind: 'bill',
    day: '2027-01-22',
    cents: 14310,
    lines: [
      'GAS SERENO S.r.l.',
      'Fornitura gas naturale · periodo 01/10/2026 - 30/11/2026',
      'Consumo fatturato 121 Smc',
      'TOTALE BOLLETTA 143,10 €',
      'Da pagare entro il 22 gennaio 2027'
    ]
  },
  {
    kind: 'bill',
    day: '2027-02-15',
    cents: 5635,
    lines: [
      'ACQUEDOTTO DI VALFINTA',
      'Servizio idrico integrato · fattura 2026/8841',
      'Consumo 34 mc · fognatura e depurazione comprese',
      'Totale fattura euro 56,35',
      'Pagare entro il 15/02/2027'
    ]
  },
  {
    kind: 'bill',
    day: '2027-01-05',
    cents: 2990,
    lines: [
      'TELEFINTA',
      'Conto telefonico n. 7/2026 · fibra e chiamate',
      'Canone dicembre 2026 29,90 €',
      'Importo da pagare 29,90 €',
      'Entro il 05/01/2027'
    ]
  },
  {
    kind: 'bill',
    day: '2027-03-16',
    cents: 19800,
    lines: [
      'COMUNE DI BORGOFINTO · Ufficio tributi',
      'TARI 2027 tassa sui rifiuti · avviso di pagamento',
      'Superficie 84 mq · occupanti 3',
      'Importo da pagare 198,00 €',
      'Rata unica entro il 16/03/2027'
    ]
  },
  {
    kind: 'receipt',
    day: '2026-12-12',
    cents: 49900,
    lines: [
      'ELETTRO CASA SRL',
      'DOCUMENTO COMMERCIALE di vendita',
      'Lavatrice 8kg 499,00',
      'TOTALE COMPLESSIVO 499,00',
      'di cui IVA 89,98',
      '12-12-2026 18:42'
    ]
  },
  {
    kind: 'receipt',
    day: '2026-12-19',
    cents: 3785,
    lines: [
      'SUPERMERCATO BUONGUSTO',
      'DOCUMENTO COMMERCIALE',
      'Pane 2,40 · Latte 1,65 · Pasta 0,95 · Olio 12,90',
      'Formaggio 8,75 · Frutta 11,20',
      'TOTALE EURO 37,85',
      'Pagamento elettronico 37,85',
      '19/12/2026 11:07'
    ]
  },
  {
    kind: 'receipt',
    day: '2026-11-30',
    cents: 1260,
    lines: [
      'FARMACIA SAN FINTO',
      'Documento commerciale',
      'Antidolorifico 7,80 · Cerotti 4,80',
      'Totale 12,60',
      'CF RSSMRA80A01F205X',
      '30/11/2026 09:15'
    ]
  },
  {
    kind: 'receipt',
    day: '2026-12-03',
    cents: 32000,
    lines: [
      'OFFICINA MECCANICA ROSSI',
      'Ricevuta fiscale n. 210 del 03/12/2026',
      'Tagliando Panda: olio, filtri, manodopera',
      'Totale 320,00 €',
      'PAGATO con carta'
    ]
  },
  {
    kind: 'contact',
    lines: ['Anna Bianchi', 'Architetto', 'Studio Bianchi Associati', 'Tel. 333 1234567', 'anna@studiobianchi.example']
  },
  {
    kind: 'contact',
    lines: ['IDRAULICA VERDI', 'di Luca Verdi · Pronto intervento', 'Cell. 347 7654321', 'Via dei Mille 4, Novara']
  },
  {
    kind: 'other',
    lines: ['TRATTORIA DA GINO', 'Menù del giorno', 'Risotto ai funghi 11', 'Brasato con polenta 16', 'Panna cotta 6']
  },
  {
    kind: 'other',
    lines: ['Pesto della nonna', '50 g di basilico', '30 g di pinoli', 'olio, parmigiano, aglio', 'pestare piano piano']
  }
]
