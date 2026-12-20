// Charts in answers drawn by Recharts: the value shows on hover, the same block the model always wrote.
import { expect, test } from './app'

test('a bar chart shows the value of a bar on hover, and a line and a ring are drawn', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(
    'Ecco:\n\n```grafico\n{"tipo":"barre","titolo":"Spese","dati":[{"nome":"Gasolio","valore":412},{"nome":"Farmacia","valore":118},{"nome":"Libri","valore":74}]}\n```\n\n' +
      '```grafico\n{"tipo":"linee","titolo":"Mesi","dati":[{"nome":"Gen","valore":10},{"nome":"Feb","valore":30},{"nome":"Mar","valore":20}]}\n```\n\n' +
      '```grafico\n{"tipo":"torta","titolo":"Quote","dati":[{"nome":"A","valore":3},{"nome":"B","valore":1}]}\n```'
  )
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Un grafico')
  await window.getByRole('button', { name: 'Invia' }).click()
  const bars = window.getByRole('figure', { name: 'Spese' })
  await expect(bars.locator('.recharts-bar-rectangle')).toHaveCount(3)
  await expect(bars.getByText('412')).toBeVisible()
  await bars.locator('.recharts-bar-rectangle').nth(1).hover()
  await expect(bars.locator('.chart-tip')).toContainText('Farmacia')
  await expect(bars.locator('.chart-tip')).toContainText('118')
  const line = window.getByRole('figure', { name: 'Mesi' })
  await expect(line.locator('.recharts-line-curve')).toHaveCount(1)
  await expect(line.getByText('Feb')).toBeVisible()
  const ring = window.getByRole('figure', { name: 'Quote' })
  await expect(ring.locator('.recharts-pie-sector')).toHaveCount(2)
  // The total stands in the middle of the ring, and each slice has its row.
  await expect(ring.getByText('4', { exact: true })).toBeVisible()
  await expect(ring.getByText('75%')).toBeVisible()
})
