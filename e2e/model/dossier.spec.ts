// The dossier of a car with the real model: five invented papers read with the button, and what the page must answer.
import { expect, test } from '../app'
import { realSettings } from './real'

const now = new Date()
const year = now.getFullYear()
const pad = (value: number) => String(value).padStart(2, '0')
/** A day some days from today: as a paper writes it. */
const on = (shift: number) => {
  const date = new Date(year, now.getMonth(), now.getDate() + shift)
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}
const PAPERS = [
  {
    name: 'polizza.pdf',
    text: `[pagina 1]\nSICURA AUTO S.p.A.\nPolizza RC auto n. 88120 · targa AB123CD\nContraente Marco Neri\nEmessa il ${on(-20)}\n\n[pagina 2]\nLa copertura scade il ${on(80)} alle ore 24.\nPremio annuo di 610,00 euro, pagato il ${on(0)}.\nMassimale 7.290.000,00 euro. Franchigia 250,00 euro.\nPer i sinistri: numero verde 800 555 010.`
  },
  {
    name: 'tagliando.pdf',
    text: `OFFICINA ROSSI\nRicevuta del ${on(0)}\nTagliando Panda: olio 80,00, filtri 60,00, manodopera 180,00\nTotale 320,00 euro. Pagato con carta.\nTel. 011 555 0199`
  },
  {
    name: 'bollo.pdf',
    text: `Regione Finta · Tassa automobilistica\nTarga AB123CD\nImporto da pagare 186,40 euro entro il ${on(39)}.`
  },
  { name: 'gomme.txt', text: `Gommista Bianchi\nFattura pagata il ${on(0)}\n4 gomme invernali\nTotale 310,00 euro` },
  { name: 'note libretto.txt', text: 'Pressione gomme 2,2 davanti e 2,0 dietro. Olio 5W30.' }
]

test.use({
  extra: {
    settings: {
      ...realSettings(),
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'auto', nome: 'Auto', nota: '' }
      ]
    },
    projectDocuments: PAPERS.map((paper) => ({ ...paper, project: 'auto' }))
  }
})

test('92: until when, how much and what is next, from five papers', async ({ fioca }) => {
  test.setTimeout(600_000)
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Azioni del progetto Auto' }).click()
  await window.getByRole('menuitem', { name: 'Fascicolo' }).click()
  const sheet = window.getByRole('dialog', { name: 'Fascicolo: Auto' })
  await sheet.getByRole('button', { name: 'Leggi 5 documenti nuovi' }).click()
  await expect(sheet.getByRole('button', { name: /^(Leggi|Ferma)/ })).toHaveCount(0, { timeout: 500_000 })
  console.log(
    await window.evaluate(async () => JSON.stringify(await (globalThis as any).lume.dossier.read('auto'), null, 1))
  )
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/dossier-real.png` })
  await expect(sheet.getByText('Assicurazione fino al')).toBeVisible()
  // 610 + 320 + 310: the road tax is still to pay, and no ceiling or part of a total counts.
  await expect(sheet.getByText('1.240,00 €')).toBeVisible()
  await expect(sheet.getByText('Prossima scadenza')).toBeVisible()
})
