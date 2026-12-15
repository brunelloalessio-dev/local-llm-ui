// The model of a project: chosen in its sheet, shown next to the folder, used by its new chats.
import { expect, test } from './app'

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'codice', nome: 'Codice', nota: '' }
      ]
    }
  }
})

test('a project with its own model starts its new chats with it, and says so in the list', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Azioni del progetto Codice' }).click()
  await window.getByRole('menuitem', { name: 'Istruzioni' }).click()
  const sheet = window.getByRole('dialog')
  await sheet.getByRole('button', { name: /^Modello: Quello di sempre/ }).click()
  await window.getByRole('menuitemradio', { name: 'altro:2b' }).click()
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet).toBeHidden()

  await expect(window.getByRole('button', { name: /^Codice\s*Altro/ })).toBeVisible()
  await window.getByRole('button', { name: 'Nuova chat in Codice' }).click()
  await expect(window.getByRole('button', { name: 'Modello' })).toHaveText(/Altro/)
})
