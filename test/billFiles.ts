// Made-up bills of two firms that lay them out in two ways, as text pages. The third one of the light has a settlement
// of the months before. Not a test file.
export const BILLS: { name: string; pages: string[][] }[] = [
  {
    name: 'luce-gennaio.pdf',
    pages: [
      [
        'Energia Chiara S.p.A. - Bolletta per la fornitura di energia elettrica',
        'Fattura n. 1180 emessa il 10/03/2026',
        'Periodo di fatturazione: dal 01/01/2026 al 28/02/2026',
        'Totale da pagare entro il 30/03/2026: 98,00 €',
        'Il tuo consumo annuo: 2.150 kWh'
      ],
      [
        'Dettaglio',
        'Consumo fatturato: 300 kWh',
        'Quota consumi: 75,00 €',
        'Quota fissa: 2 mesi x 10,00 €/mese 20,00 €'
      ]
    ]
  },
  {
    name: 'luce-marzo.pdf',
    pages: [
      [
        'Energia Chiara S.p.A. - Bolletta per la fornitura di energia elettrica',
        'Fattura n. 2214 emessa il 11/05/2026',
        'Periodo di fatturazione: dal 01/03/2026 al 30/04/2026',
        'Totale da pagare entro il 30/05/2026: 121,70 €',
        'Il tuo consumo annuo: 2.160 kWh'
      ],
      [
        'Dettaglio',
        'Consumo fatturato: 290 kWh',
        'Quota consumi: 98,70 €',
        'Quota fissa: 2 mesi x 11,50 €/mese 23,00 €'
      ]
    ]
  },
  {
    name: 'luce-conguaglio.pdf',
    pages: [
      [
        'Energia Chiara S.p.A. - Bolletta per la fornitura di energia elettrica',
        'Periodo di fatturazione: dal 01/05/2026 al 30/06/2026',
        'Totale da pagare entro il 30/07/2026: 310,40 €'
      ],
      ['Consumo fatturato: 280 kWh', 'Quota fissa: 23,00 €', 'Conguaglio dei periodi precedenti: 190,00 €']
    ]
  },
  {
    name: 'gas_inverno.pdf',
    pages: [
      [
        'GasNord Srl',
        'SERVIZIO GAS NATURALE',
        'IMPORTO DA PAGARE € 1.204,50',
        'Fornitura di dicembre 2025 - gennaio 2026',
        'Smc consumati 1.050,5 Smc'
      ]
    ]
  }
]

/** The text Fioca reads of a bill: one line a page, as pdf.js gives it. @param pages - its lines, by page */
export const billText = (pages: string[][]): string =>
  pages.map((lines, index) => `[pagina ${index + 1}]\n${lines.join('   ')}`).join('\n\n')
