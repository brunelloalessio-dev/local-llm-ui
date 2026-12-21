// Three made-up bank statements, each in a shape banks really use. Not a test file.

/** Income and spending in two columns, Italian dates, lines of the bank above the heading. */
export const TWO_COLUMNS = [
  'Banca Inventata S.p.A.;;;;',
  'Conto n. 000123;;;;',
  'Data contabile;Data valuta;Descrizione;Dare;Avere',
  ...['07', '08', '09', '10', '11', '12'].flatMap((month, index) => [
    `01/${month}/2026;01/${month}/2026;ADDEBITO SDD PALESTRA CORPO LIBERO MANDATO ${48210 + index};39,00;`,
    `05/${month}/2026;06/${month}/2026;PAGAMENTO POS CARTA *1234 SUPERMERCATO BELLO ${index};${40 + index * 7},20;`,
    `14/${month}/2026;14/${month}/2026;PAGAMENTO POS CARTA *1234 SUPERMERCATO BELLO ${index + 9};${61 - index * 5},75;`,
    `27/${month}/2026;27/${month}/2026;STIPENDIO DITTA ROSSI;;1.850,00`
  ]),
  '03/07/2026;03/07/2026;ADDEBITO SDD ENERGIA CHIARA FATT. 1021;108,10;',
  '04/09/2026;04/09/2026;ADDEBITO SDD ENERGIA CHIARA FATT. 1187;121,40;',
  '04/11/2026;04/11/2026;ADDEBITO SDD ENERGIA CHIARA FATT. 1302;139,90;',
  '19/09/2026;19/09/2026;PRELIEVO BANCOMAT;200,00;'
].join('\n')

/** One amount with its sign, as an Excel file Fioca has read. A subscription that went up, a yearly one, one ended. */
export const SIGNED = [
  'Foglio «Movimenti»',
  'Data\tOperazione\tImporto\tSaldo',
  ...Array.from({ length: 14 }, (_, index) => {
    const date = new Date(Date.UTC(2025, 10 + index, 12)).toISOString().slice(0, 10)
    return `${date}\tCineCasa.example abbonamento\t${index < 8 ? '-9.99' : '-12.99'}\t1000`
  }),
  '2025-11-20\tAssicurazione Sicura polizza auto\t-398\t900',
  '2026-11-19\tAssicurazione Sicura polizza auto\t-412\t900',
  '2025-11-03\tRivista Mensile\t-4.5\t900',
  '2025-12-03\tRivista Mensile\t-4.5\t900',
  '2026-01-03\tRivista Mensile\t-4.5\t900',
  '2026-02-02\tRivista Mensile\t-4.5\t900',
  '2026-05-09\tBonifico da Anna\t250\t900',
  '2026-12-20\tLibreria\t-18.3\t900'
].join('\n')

/** Commas between the columns, English words, day first with two figures of the year, amounts in quotes. */
export const ENGLISH = [
  'Date,Description,Amount (EUR)',
  ...['03/10/26', '03/11/26', '03/12/26'].map((date) => `${date},Cloud Storage Ltd,"-2,99"`),
  '10/10/26,Corner Shop,"-1.204,50"',
  '28/10/26,Corner Shop,"-12,00"',
  '01/11/26,Refund,"30,00"'
].join('\n')
