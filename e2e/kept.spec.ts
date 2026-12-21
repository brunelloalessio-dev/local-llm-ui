// The collection: a sheet, a table and a chart kept from an answer, found again and changed.
import { expect, test } from './app'

const ANSWER = `Ecco le bollette.

| Mese | Euro |
| --- | ---: |
| Gennaio | 40,00 € |
| Febbraio | 35,00 € |

\`\`\`grafico
{"tipo":"barre","titolo":"Bollette 2026","dati":[{"nome":"Gen","valore":40},{"nome":"Feb","valore":35}]}
\`\`\`
`

test('a sheet, a table and a chart are kept and found again in the collection', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(ANSWER)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Le bollette?')
  await window.getByRole('button', { name: 'Invia' }).click()
  const table = window.locator('.table-frame').last()
  await table.getByRole('button', { name: 'Tieni' }).click()
  await expect(table.getByRole('button', { name: 'Tenuta' })).toBeDisabled()
  await window.getByRole('button', { name: 'Tieni il grafico' }).click()
  await expect(window.getByRole('button', { name: 'Tenuto nella Raccolta' })).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/kept-answer.png` })

  // The sheet: kept, then changed. The change is saved by itself, even closing at once.
  await table.getByRole('button', { name: 'Foglio' }).click()
  const sheet = window.getByRole('dialog', { name: 'Foglio' })
  await sheet.getByRole('button', { name: 'Tieni' }).click()
  await expect(sheet.getByText('Tenuto: le modifiche si salvano da sole').last()).toBeVisible()
  const total = sheet.getByRole('row').nth(4).getByRole('gridcell').nth(2)
  await total.dblclick()
  await window.keyboard.type('=SOMMA(B2:B3)')
  await window.keyboard.press('Enter')
  await expect(total).toHaveText('75')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/kept-sheet.png` })
  await sheet.getByRole('button', { name: 'Chiudi' }).click()

  await window.getByRole('button', { name: 'Raccolta', exact: true }).click()
  const collection = window.getByRole('dialog', { name: 'Raccolta' })
  await expect(collection.getByRole('listitem')).toHaveCount(3)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/kept-list.png` })
  await collection.getByRole('button', { name: 'Fogli 1' }).click()
  await expect(collection.getByRole('listitem')).toHaveCount(1)
  await collection.getByRole('listitem').getByRole('button').first().click()
  await expect(sheet.getByRole('row').nth(4).getByRole('gridcell').nth(2)).toHaveText('75')
  await sheet.getByRole('button', { name: 'Chiudi' }).click()

  // The chart opens on its own, then it is renamed and taken away.
  await collection.getByRole('button', { name: 'Grafici 1' }).click()
  await collection.getByRole('button', { name: /^Bollette 2026/ }).click()
  await expect(window.getByRole('dialog', { name: 'Bollette 2026' }).getByRole('figure')).toBeVisible()
  await window.keyboard.press('Escape')
  await collection.getByRole('button', { name: 'Azioni per Bollette 2026' }).click()
  await window.getByRole('menuitem', { name: 'Rinomina' }).click()
  await collection.getByRole('textbox', { name: 'Nuovo nome' }).fill('Luce')
  await window.keyboard.press('Enter')
  await expect(collection.getByRole('button', { name: /^Luce/ })).toBeVisible()
  await window.evaluate(() => Object.assign(globalThis, { confirm: () => true }))
  await collection.getByRole('button', { name: 'Azioni per Luce' }).click()
  await window.getByRole('menuitem', { name: 'Togli dalla Raccolta' }).click()
  // The chip of the charts is gone with the last of them: everything is shown again.
  await expect(collection.getByRole('listitem')).toHaveCount(2)

  // The table opens as it was, and as a sheet from there.
  await collection.getByRole('button', { name: 'Tabelle 1' }).click()
  await collection.getByRole('listitem').getByRole('button').first().click()
  const kept = window.locator('.table-frame').last()
  await expect(kept.locator('tbody tr')).toHaveCount(2)
  await expect(kept.getByRole('button', { name: 'Tieni' })).toHaveCount(0)
  await kept.getByRole('button', { name: 'Foglio' }).click()
  await expect(sheet.getByRole('grid')).toBeVisible()
})
