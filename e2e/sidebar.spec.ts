// The sidebar: search, rename, pin, projects and the buttons at the bottom.
import { expect, openEntry, SEEDED_TITLE, test } from './app'

const OTHER_TITLE = 'Il bagno'

test.use({
  extra: { chats: [{ id: 'bagno', title: OTHER_TITLE, question: 'Quando viene l’idraulico?', daysAgo: 1 }] }
})

test('the search looks in titles and messages, and opens the chat on the words', async ({ fioca }) => {
  const { window } = fioca
  const list = window.getByRole('navigation', { name: 'Conversazioni' })
  const search = window.getByRole('textbox', { name: 'Cerca titolo e messaggi' })

  await search.fill('idraulico')
  await expect(list.getByText(SEEDED_TITLE)).toBeHidden()
  await expect(list.getByText('Quando viene l’idraulico?')).toBeVisible()
  await expect(list.getByText('Progetti')).toBeHidden()

  await list.getByRole('button', { name: OTHER_TITLE }).click()
  await expect(window.getByRole('textbox', { name: 'Cerca in questa chat' })).toHaveValue('idraulico')

  await search.fill('mongolfiera')
  await expect(list.getByText('Nessuna chat con questo nome.')).toBeVisible()
  await search.fill('')
  await expect(list.getByText(SEEDED_TITLE)).toBeVisible()
})

test('a chat is renamed from its menu and with a double click', async ({ fioca }) => {
  const { window } = fioca
  const list = window.getByRole('navigation', { name: 'Conversazioni' })
  const field = list.getByRole('textbox', { name: 'Nuovo titolo' })

  await list.getByRole('button', { name: 'Azioni conversazione' }).first().click()
  await window.getByRole('menuitem', { name: 'Rinomina' }).click()
  await expect(field).toHaveValue(SEEDED_TITLE)
  await field.fill('La lanterna')
  await field.press('Enter')
  await expect(list.getByRole('button', { name: 'La lanterna' })).toBeVisible()

  await list.getByRole('button', { name: OTHER_TITLE }).dblclick()
  await expect(field).toHaveValue(OTHER_TITLE)
  await field.fill('La doccia')
  // Leaving the field saves too.
  await field.blur()
  await expect(list.getByRole('button', { name: 'La doccia' })).toBeVisible()
  await expect(field).toBeHidden()
})

test('a pinned chat goes on top and comes back down', async ({ fioca }) => {
  const { window } = fioca
  const list = window.getByRole('navigation', { name: 'Conversazioni' })
  const rows = list.getByRole('listitem')

  await expect(rows.first()).toContainText(SEEDED_TITLE)
  await list.getByRole('button', { name: 'Azioni conversazione' }).nth(1).click()
  await window.getByRole('menuitem', { name: 'Fissa in cima' }).click()

  await expect(list.getByText('Fissate')).toBeVisible()
  await expect(rows.first()).toContainText(OTHER_TITLE)

  await list.getByRole('button', { name: `${OTHER_TITLE}, fissata` }).hover()
  await list.getByRole('button', { name: 'Azioni conversazione' }).first().click()
  await window.getByRole('menuitem', { name: 'Togli dalla cima' }).click()
  await expect(list.getByText('Fissate')).toBeHidden()
  await expect(rows.first()).toContainText(SEEDED_TITLE)
})

test('a project is made, filled, changed and deleted', async ({ fioca }) => {
  const { window } = fioca
  const list = window.getByRole('navigation', { name: 'Conversazioni' })
  await expect(list.getByText('Una cartella di chat con le sue istruzioni.')).toBeVisible()

  await list.getByRole('button', { name: 'Nuovo progetto' }).click()
  const sheet = window.getByRole('dialog', { name: 'Nuovo progetto' })
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Casa')
  await sheet.getByRole('button', { name: 'Crea' }).click()
  await expect(sheet).toBeHidden()

  // An empty folder starts open, to show how to begin.
  const folder = list.getByRole('button', { name: 'Casa', exact: true })
  await expect(folder).toHaveAttribute('aria-expanded', 'true')
  await expect(list.getByText('Premi + per iniziare.')).toBeVisible()

  // Moving the open chat inside, then closing and opening the folder.
  await list.getByRole('button', { name: 'Azioni conversazione' }).first().click()
  await window.getByRole('menuitem', { name: 'Sposta in' }).click()
  await window.getByRole('menuitem', { name: 'Casa' }).click()
  const inside = folder.locator('xpath=ancestor::li[1]')
  await expect(inside.getByRole('button', { name: SEEDED_TITLE })).toBeVisible()
  await folder.click()
  await expect(list.getByRole('button', { name: SEEDED_TITLE })).toBeHidden()
  await folder.click()

  await inside.getByRole('button', { name: 'Azioni conversazione' }).click()
  await window.getByRole('menuitem', { name: 'Sposta in' }).click()
  await window.getByRole('menuitem', { name: 'Fuori dai progetti' }).click()
  await expect(list.getByText('Premi + per iniziare.')).toBeVisible()
  await expect(list.getByRole('button', { name: SEEDED_TITLE })).toBeVisible()

  // A new chat born inside the project.
  await list.getByRole('button', { name: 'Nuova chat in Casa' }).click()
  await expect(window.getByText('Progetto Casa')).toBeVisible()

  await list.getByRole('button', { name: 'Azioni del progetto Casa' }).click()
  await window.getByRole('menuitem', { name: 'Istruzioni' }).click()
  const edit = window.getByRole('dialog', { name: 'Istruzioni del progetto' })
  await edit.getByRole('textbox', { name: 'Nome' }).fill('Cantina')
  await edit.getByRole('button', { name: 'Salva' }).click()
  await expect(list.getByRole('button', { name: 'Cantina', exact: true })).toBeVisible()

  await list.getByRole('button', { name: 'Azioni del progetto Cantina' }).click()
  await window.getByRole('menuitem', { name: 'Istruzioni' }).click()
  window.once('dialog', (dialog) => void dialog.accept())
  await edit.getByRole('button', { name: 'Elimina progetto' }).click()
  await expect(list.getByRole('button', { name: 'Cantina', exact: true })).toBeHidden()
  await expect(list.getByText('Una cartella di chat con le sue istruzioni.')).toBeVisible()
})

test('the bottom of the sidebar says how the model is and opens its sheets', async ({ fioca }) => {
  const { window } = fioca
  // The phone's row holds the same words, hidden on a computer.
  await expect(window.getByText('Ollama attivo').filter({ visible: true })).toBeVisible()
  await expect(window.getByRole('button', { name: 'Libera la memoria' })).toBeEnabled()

  await window.getByRole('button', { name: 'Prime prove' }).click()
  const tries = window.getByRole('dialog', { name: 'Prime prove' })
  await expect(tries).toBeVisible()
  await tries.getByRole('button', { name: 'Chiudi' }).click()

  await openEntry(window, 'Automazioni')
  const automations = window.getByRole('dialog', { name: 'Automazioni' })
  await expect(automations).toBeVisible()
  await automations.getByRole('button', { name: 'Chiudi' }).click()

  await window.getByRole('button', { name: 'Impostazioni' }).click()
  await expect(window.getByRole('heading', { name: 'Impostazioni' })).toBeVisible()
})

test('the entries in sight are chosen in the menu, and stay chosen', async ({ fioca }) => {
  const { window } = fioca
  const bar = window.locator('aside').first()
  await expect(bar.getByRole('button', { name: 'Stamattina' })).toBeVisible()
  await expect(bar.getByRole('button', { name: 'Raccolta' })).toHaveCount(0)
  await bar.getByRole('button', { name: 'Altro' }).click()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/more.png` })
  await window.getByRole('menuitem', { name: 'Scegli le voci in alto' }).click()
  // The menu stays open and in its place: two choices in a row.
  const place = await window.getByRole('menu').boundingBox()
  await window.getByRole('menuitemcheckbox', { name: 'Raccolta' }).click()
  await expect(window.getByRole('menuitemcheckbox', { name: 'Raccolta' })).toHaveAttribute('aria-checked', 'true')
  expect(await window.getByRole('menu').boundingBox()).toEqual(place)
  await window.getByRole('menuitemcheckbox', { name: 'Stamattina' }).click()
  await expect(window.getByRole('menuitemcheckbox', { name: 'Stamattina' })).toHaveAttribute('aria-checked', 'false')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/more-choice.png` })
  await window.keyboard.press('Escape')
  await expect(bar.getByRole('button', { name: 'Raccolta' })).toBeVisible()
  await window.reload()
  await expect(bar.getByRole('button', { name: 'Stamattina' })).toHaveCount(0)
  await bar.getByRole('button', { name: 'Raccolta' }).click()
  await expect(window.getByRole('dialog', { name: 'Raccolta' })).toBeVisible()
  await window.keyboard.press('Escape')
  await openEntry(window, 'Stamattina')
  // Its title is the date.
  await expect(window.getByRole('dialog')).toContainText('Ogni mattina a un’ora scelta')
  // Closed, the sheet gives the focus back to the row of the menu.
  await window.keyboard.press('Escape')
  await expect(bar.getByRole('button', { name: 'Altro' })).toBeFocused()
})
