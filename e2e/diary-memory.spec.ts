// «Un mese fa»: the page of the same day, above the pages of the diary.
import { expect, openEntry, test } from './app'

const now = new Date()
const before = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
// A day the month before does not have finds nothing: the test is for the others.
test.skip(before.getDate() !== now.getDate(), 'no such day last month')
const day = before.toLocaleDateString('sv')

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'diario', nome: 'Diario', nota: '' }
      ]
    },
    projectDocuments: [
      { project: 'diario', name: `Diario ${before.getFullYear()}`, text: `[${day}, lunedì] Cena da Marta.` }
    ]
  }
})

test('the page of a month ago stands above the pages', async ({ fioca }) => {
  const { window } = fioca
  await openEntry(window, 'Diario')
  const sheet = window.getByRole('dialog', { name: 'Diario' })
  await expect(sheet.getByRole('region', { name: 'Un mese fa' })).toContainText('Cena da Marta.')
})
