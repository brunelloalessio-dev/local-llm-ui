// The chart Fioca draws from a spreadsheet, and the rows behind each value.
export const sheetChart = {
  /** The language of the months. */
  locale: 'it-IT',
  title: (column: string, by: string) => `${column} per ${by}`,
  from: (column: string, file: string, sheet: string, rows: number) =>
    `Dalla colonna «${column}» di «${file}»${sheet ? `, foglio «${sheet}»` : ''}, ${rows === 1 ? 'una riga' : `${rows} righe`}.`,
  skipped: (count: number) => `Lasciate fuori senza numero: ${count}.`,
  left: (count: number) => `Valori non disegnati: ${count}.`,
  cut: 'Il file è stato tagliato: vale per la parte letta.',
  rows: (name: string, count: number, total: string) =>
    `${name} · ${count === 1 ? 'una riga' : `${count} righe`} · ${total}`,
  more: (count: number) => `Altre righe non mostrate: ${count}.`,
  notKept: 'Le righe di un documento del progetto non si tengono nella chat.',
  close: 'Chiudi le righe'
}
