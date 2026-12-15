// An update from an old version: the window opens on the data file that version left, and it works.
// The same files are read without a window in test/oldData.test.ts.
import { expect, test } from './app'

test.describe('data of the first version', () => {
  test.use({ extra: { oldData: 'first-version.json' } })

  test('the old chats open with their messages and take a new one', async ({ fioca }) => {
    const { window, ollama } = fioca
    await expect(window.getByText('Una lente di Fresnel raccoglie la luce')).toBeVisible()
    await expect(window.getByRole('button', { name: 'Digest del mattino' }).first()).toBeVisible()
    ollama.replies.push('Di giorno si riconosce dai colori.')
    const box = window.locator('#messaggio')
    await box.fill('E di giorno?')
    await box.press('Enter')
    await expect(window.getByText('Di giorno si riconosce dai colori.')).toBeVisible()
    // The model reads the old chat too, not only the new message.
    expect(ollama.contexts.at(-1)).toContain('Come funziona un faro?')
  })
})

test.describe('data of the digest versions', () => {
  test.use({ extra: { oldData: 'digest-era.json' } })

  test('the open chat named in the file is gone, and the window still opens on the others', async ({ fioca }) => {
    const { window } = fioca
    await window.getByRole('button', { name: 'Pane in cassetta' }).first().click()
    await expect(window.getByText('Circa 300 g, cioè il 60%.')).toBeVisible()
  })
})
