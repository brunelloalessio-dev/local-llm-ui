// The colours of the chats: a name for each, and the dots under the search that show only one.
import { devices, webkit } from '@playwright/test'
import { expect, SEEDED_TITLE, skipNews, test } from './app'

test.use({
  extra: {
    chats: [
      { id: 'bagno', title: 'Il bagno', question: 'Quando viene l’idraulico?', daysAgo: 1, fields: { tag: 'red' } },
      { id: 'orto', title: 'L’orto', question: 'Cosa semino?', daysAgo: 2, fields: { tag: 'green' } }
    ]
  }
})

test('a colour gets a name, and its dot shows only its chats, here and on the phone', async ({ fioca }) => {
  const { window, address } = fioca
  const list = window.getByRole('navigation', { name: 'Conversazioni' })
  const dots = window.getByRole('group', { name: 'Mostra solo un colore' })
  await expect(dots.getByRole('button')).toHaveCount(2)

  await list.getByRole('button', { name: 'Azioni conversazione' }).nth(1).click()
  await window.getByRole('menuitem', { name: 'Dai un nome ai colori…' }).click()
  const sheet = window.getByRole('dialog', { name: 'Nomi dei colori' })
  await sheet.getByRole('textbox', { name: 'Rosso' }).fill('Casa')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/tag-names.png` })
  await sheet.getByRole('button', { name: 'Salva' }).click()
  await expect(sheet).toBeHidden()
  // The focus is back on the dots of the chat.
  await expect(list.getByRole('button', { name: 'Azioni conversazione' }).nth(1)).toBeFocused()

  await dots.getByRole('button', { name: 'Casa' }).click()
  await expect(list.getByText('Il bagno')).toBeVisible()
  await expect(list.getByText('L’orto')).toHaveCount(0)
  await expect(list.getByText(SEEDED_TITLE)).toHaveCount(0)
  await expect(dots.getByText('Casa')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/tag-filter.png` })

  // Its last chat loses the colour: the dot goes, and the list is whole again.
  await list.getByRole('button', { name: 'Azioni conversazione' }).first().click()
  await window.getByRole('menuitem', { name: 'Casa' }).click()
  await expect(dots.getByRole('button')).toHaveCount(1)
  await expect(list.getByText('L’orto')).toBeVisible()
  await expect(list.getByText(SEEDED_TITLE)).toBeVisible()
  // Another chat gets that colour: the filter of before does not come back by itself.
  await list.getByRole('button', { name: 'Azioni conversazione' }).nth(1).click()
  await window.getByRole('menuitem', { name: 'Casa' }).click()
  await expect(dots.getByRole('button')).toHaveCount(2)
  await expect(list.getByText('L’orto')).toBeVisible()
  await expect(list.getByText(SEEDED_TITLE)).toBeVisible()

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    const there = phone.getByRole('group', { name: 'Mostra solo un colore' })
    await there.getByRole('button', { name: 'Verde' }).tap()
    await expect(phone.getByRole('navigation', { name: 'Conversazioni' }).getByText('Il bagno')).toHaveCount(0)
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/tag-phone.png` })
    await there.getByRole('button', { name: 'Verde' }).tap()
    await expect(phone.getByRole('navigation', { name: 'Conversazioni' }).getByText('Il bagno')).toBeVisible()
  } finally {
    await browser.close()
  }
})
