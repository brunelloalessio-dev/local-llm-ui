// «Dov'è la carta» on a document of a project: written in the list, seen there and in the dossier, found by the search.
import { expect, test } from './app'

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'auto', nome: 'Auto', nota: '' }
      ]
    },
    projectDocuments: [{ project: 'auto', name: 'polizza.txt', text: 'Polizza auto, premio 610 euro.' }]
  }
})

test('the place of the paper is written, found, and shown in the dossier', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Azioni del progetto Auto' }).click()
  await window.getByRole('menuitem', { name: /^Documenti/ }).click()
  const list = window.getByRole('dialog', { name: /Auto/ })
  await list.getByRole('button', { name: 'Dov’è la carta di «polizza.txt»' }).click()
  // Escape closes the field, not the sheet around it.
  await list.getByRole('textbox', { name: 'Dov’è la carta' }).press('Escape')
  await expect(list.getByRole('textbox', { name: 'Dov’è la carta' })).toHaveCount(0)
  await expect(list).toBeVisible()
  await list.getByRole('button', { name: 'Dov’è la carta di «polizza.txt»' }).click()
  await list.getByRole('textbox', { name: 'Dov’è la carta' }).fill('faldone blu, 12')
  await list.getByRole('textbox', { name: 'Dov’è la carta' }).press('Enter')
  await expect(list.getByText('La carta: faldone blu, 12')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/place.png` })
  await list.getByRole('textbox', { name: 'Cerca nei documenti' }).fill('faldone')
  await list.getByRole('textbox', { name: 'Cerca nei documenti' }).press('Enter')
  await expect(list.getByText('La carta: faldone blu, 12')).toHaveCount(2)
  await list.getByRole('button', { name: 'Chiudi' }).click()
  await window.getByRole('button', { name: 'Azioni del progetto Auto' }).click()
  await window.getByRole('menuitem', { name: 'Fascicolo' }).click()
  await expect(window.getByRole('dialog', { name: 'Fascicolo: Auto' }).getByText('faldone blu, 12')).toBeVisible()
})
