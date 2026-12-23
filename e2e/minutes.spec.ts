// «Dal verbale ai compiti»: the card of a meeting, whose tasks go in the list or in the Reminders with a click.
import { devices, webkit } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { fakeCalendar } from './model/fakeCalendar'

const now = new Date()
const pad = (value: number) => String(value).padStart(2, '0')
/** A day some days from today, as it is written. */
const day = (shift: number) => {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift)
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}
const TEXT =
  `Verbale della riunione di condominio. Si decide di partire con il preventivo di Rossi. Marta manda il preventivo ` +
  `firmato entro il ${day(20)}. Qualcuno deve chiamare il Comune per il permesso.`

test('the tasks said in the meeting go in the list and in the Reminders, and the others are not shown', async ({
  fioca
}) => {
  const { app, window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const calendar = process.platform === 'darwin' ? await fakeCalendar(app, window) : null
  await window.getByRole('button', { name: 'Allega', exact: true }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles({ name: 'riunione.txt', mimeType: 'text/plain', buffer: Buffer.from(TEXT) })
  ollama.chores.push(
    JSON.stringify({
      riassunto: 'Si è parlato del preventivo e del permesso.',
      decisioni: [{ cosa: 'Si parte con il preventivo di Rossi', parole: 'partire con il preventivo di Rossi' }],
      compiti: [
        {
          cosa: 'Mandare il preventivo firmato',
          chi: 'Marta',
          quando: `entro il ${day(20)}`,
          parole: 'Marta manda il preventivo firmato'
        },
        { cosa: 'Chiamare il Comune', chi: '', quando: '', parole: 'deve chiamare il Comune per il permesso' },
        { cosa: 'Prenotare la sala', chi: 'Luca', quando: '', parole: 'Luca prenota la sala per gennaio' }
      ]
    })
  )
  await window.getByRole('button', { name: 'Decisioni e compiti' }).click()
  await expect(window.getByText('Si è parlato del preventivo e del permesso.')).toBeVisible()
  const card = window.getByRole('region', { name: 'Dalla riunione' })
  await expect(card.getByText('1 decisione, 2 compiti')).toBeVisible()
  // ! Nobody said it: it is not on the card.
  await expect(card.getByText('Prenotare la sala')).toHaveCount(0)
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/minutes.png` })

  if (calendar) {
    await card.getByRole('button', { name: 'Ricordamelo (1)' }).click()
    await expect(card.getByText(/«Mandare il preventivo firmato», il /)).toBeVisible()
    expect(calendar.added()).toEqual([])
    await card.getByRole('button', { name: 'Aggiungi' }).click()
    await expect(card.getByText(/promemoria il /)).toBeVisible()
    expect(calendar.added()).toHaveLength(1)
    await expect(card.getByRole('button', { name: /^Ricordamelo/ })).toHaveCount(0)
  }

  // Only the ticked one goes in the list, from the phone too.
  await card.getByRole('checkbox', { name: /Mandare il preventivo/ }).uncheck()
  await card.getByRole('button', { name: 'Metti in lista (1)' }).click()
  await expect(card.getByText('in lista')).toBeVisible()
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('region', { name: 'Dalla riunione' })
    await there.getByRole('button', { name: 'Metti in lista (1)' }).tap()
    await expect(there.getByRole('button', { name: /^Metti in lista/ })).toHaveCount(0)
    await there.scrollIntoViewIfNeeded()
    if (process.env.SHOT) await there.screenshot({ path: `${process.env.SHOT}/minutes-phone.png` })
  } finally {
    await browser.close()
  }
  await window.getByRole('button', { name: 'Liste', exact: true }).click()
  await expect(window.getByRole('checkbox', { name: 'Chiamare il Comune' })).toBeVisible()
  await expect(window.getByRole('checkbox', { name: /Mandare il preventivo firmato \(Marta/ })).toBeVisible()
})
