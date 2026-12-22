// The sheets of an attached Excel or CSV, ready to open as an editable sheet.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { attachedSheets } from '../src/shared/sheetOpen'
import { cellResult } from '../src/shared/sheetFormula'

const WORKBOOK =
  'Foglio «Spese»\nVoce\tImporto\tQuota\nGasolio\t62.4\t12.5%\nAffitto\t1.125\t2026-12-01\n\nFoglio «Casa»\nA\tB\n1\t2\n\nFoglio nascosto «Segreto»\nx'

test('each visible sheet of a workbook has its name, and the stored numbers keep their value', () => {
  const sheets = attachedSheets({ nome: 'Conti 2026.xlsx', testo: WORKBOOK })
  assert.deepEqual(
    sheets.map((sheet) => sheet.name),
    ['Spese', 'Casa']
  )
  // «1.125» in an Excel cell is one and a bit, not a thousand: written with the comma it stays so.
  assert.deepEqual(sheets[0].rows[2], ['Affitto', '1,125', '2026-12-01'])
  assert.deepEqual(sheets[0].rows[1], ['Gasolio', '62,4', '12,5%'])
  assert.deepEqual(cellResult([...sheets[0].rows, ['', '=SOMMA(B2:B3)']], 3, 1), { number: 63.525 })
})

test('a CSV is one sheet named after the file, its cells as written', () => {
  const [sheet, ...others] = attachedSheets({ nome: 'banca.csv', testo: 'Data;Importo\n1/12/26;1.200,50\n' })
  assert.equal(others.length, 0)
  assert.equal(sheet.name, 'banca')
  assert.deepEqual(sheet.rows[1], ['1/12/26', '1.200,50'])
})

test('a file that is not a spreadsheet, or is empty, has none', () => {
  assert.deepEqual(attachedSheets({ nome: 'lettera.docx', testo: 'Ciao;tutti' }), [])
  assert.deepEqual(attachedSheets({ nome: 'vuoto.csv', testo: '' }), [])
})

test('a text with a dot typed in Excel is left alone: a stored number never ends in a zero', () => {
  const [sheet] = attachedSheets({ nome: 'a.xlsx', testo: 'Foglio «Uno»\nVersione\tImporto\n3.10\t1.500\n2.5\t0.75' })
  assert.deepEqual(sheet.rows[1], ['3.10', '1.500'])
  assert.deepEqual(sheet.rows[2], ['2,5', '0,75'])
})
