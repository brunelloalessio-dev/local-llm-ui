// Three made-up quotes for the same bathroom, as text pages: the VAT is outside in one, inside in another, and not
// said in the third. The second one adds up wrong. Not a test file.
export const QUOTES: { name: string; pages: string[][] }[] = [
  {
    name: 'preventivo-rossi.pdf',
    pages: [
      [
        'Edil Rossi - Preventivo n. 41 per rifacimento bagno',
        'Demolizione vecchio bagno: euro 800,00',
        'Fornitura e posa piastrelle: euro 1.400,00',
        'Smaltimento macerie: euro 250,00',
        'Impianto idraulico: euro 1.150,00',
        'Totale imponibile: euro 3.600,00 - IVA 10% esclusa',
        'Totale con IVA: euro 3.960,00'
      ]
    ]
  },
  {
    name: 'preventivo-verdi.pdf',
    pages: [
      [
        'Verdi Ristrutturazioni - Offerta per il bagno',
        'Impianto idraulico: euro 1.265,00',
        'Rimozione sanitari e demolizioni: euro 1.045,00',
        'Piastrelle, fornitura e posa: euro 1.375,00',
        'Totale: euro 3.585,00, IVA 10% inclusa'
      ]
    ]
  },
  {
    name: 'preventivo-neri.pdf',
    pages: [
      [
        'Neri Impianti - Preventivo bagno',
        'Demolizioni: euro 700,00',
        'Posa e fornitura piastrelle: euro 1.500,00',
        'Smaltimento: euro 200,00',
        'Idraulica: euro 980,00',
        'Box doccia: euro 420,00',
        'Totale: euro 3.800,00'
      ]
    ]
  }
]
/** What a careful model writes from them. */
export const QUOTES_BLOCK = {
  titolo: 'Bagno',
  ditte: [
    { nome: 'Edil Rossi', iva: 'esclusa', aliquota: 10, totale: '3.960,00' },
    { nome: 'Verdi', iva: 'inclusa', aliquota: 10, totale: 3585 },
    { nome: 'Neri', iva: 'non detta', totale: 3800 }
  ],
  voci: [
    { voce: 'Demolizione', importi: [800, 1045, 700] },
    { voce: 'Piastrelle', importi: [1400, 1375, 1500] },
    { voce: 'Smaltimento', importi: [250, null, 200] },
    { voce: 'Impianto idraulico', importi: [1150, 1265, 980] },
    { voce: 'Box doccia', importi: [null, null, 420] }
  ]
}
/** The text of a quote as Fioca reads it from its PDF. */
export const quoteText = (pages: string[][]): string =>
  pages.map((lines, index) => `[pagina ${index + 1}]\n${lines.join(' ')}`).join('\n\n')
