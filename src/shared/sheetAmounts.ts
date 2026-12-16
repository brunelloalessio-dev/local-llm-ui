/**
 * In a spreadsheet the sums are bare numbers: the header of the column says they are money.
 * Marks them with «€», so the month-end closing reads them as sums.
 */

/** Headers of a column that holds money. */
const MONEY_HEADER = /\b(importo|importi|totale|premio|canone|rata|costo|prezzo|euro|amount|total|price|cost|fee)\b|€/i

/** A date, as Excel cells are written out or typed by hand. */
const DATE = /^(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4})/

/** A cell as Excel stores a number. */
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/

/**
 * Writes «€» before the numbers of the money columns of a workbook's text.
 *
 * @param text - the text of a file, as `officeText` writes it
 * @returns the same text for anything but a workbook
 * @example markSheetAmounts('Foglio «A»\nVoce\tImporto\nLuce\t84.3') // '…\nLuce\t€ 84.30'
 */
export function markSheetAmounts(text: string): string {
  if (!text.startsWith('Foglio ')) return text
  let money: number[] = []
  return text
    .split('\n')
    .map((line) => {
      if (line.startsWith('Foglio ')) money = []
      const cells = line.split('\t')
      // A header: more than one cell, no number or date, at least one that speaks of money.
      if (
        cells.length > 1 &&
        !cells.some((cell) => PLAIN_NUMBER.test(cell) || DATE.test(cell)) &&
        cells.some((c) => MONEY_HEADER.test(c))
      ) {
        money = cells.flatMap((cell, index) => (MONEY_HEADER.test(cell) ? [index] : []))
        return line
      }
      for (const index of money)
        if (PLAIN_NUMBER.test(cells[index] ?? '')) cells[index] = `€ ${Number(cells[index]).toFixed(2)}`
      return cells.join('\t')
    })
    .join('\n')
}
