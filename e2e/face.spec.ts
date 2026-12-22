// The translator for two: each half in its own language, nothing in the chats.
import { FAKE_MODEL } from './fakeOllama'
import { expect, test } from './app'

test.use({ extra: { settings: { defaultModel: FAKE_MODEL } } })

test('two people write in their own language, and nothing is kept', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.keyboard.press('ControlOrMeta+k')
  await window.getByRole('combobox', { name: 'Cerca in tutta Fioca' }).fill('traduttore')
  await window.keyboard.press('Enter')
  const screen = window.getByRole('dialog', { name: 'Traduttore a due' })
  const near = screen.getByRole('region', { name: 'Metà in Italiano' })
  const far = screen.getByRole('region', { name: 'Metà in English' })
  ollama.chores.push('Where is the station?')
  await near.getByRole('textbox').fill('Dov’è la stazione?')
  await near.getByRole('textbox').press('Enter')
  await expect(far.getByText('Where is the station?')).toBeVisible()
  await expect(near.getByText('Dov’è la stazione?')).toBeVisible()
  ollama.chores.push('Sempre dritto.')
  await far.getByRole('textbox').fill('Straight on.')
  await far.getByRole('button', { name: 'Translate' }).click()
  await expect(near.getByText('Sempre dritto.')).toBeVisible()
  await screen.getByRole('button', { name: 'Gira la metà di fronte' }).click()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/face.png` })
  // The same language on both sides makes them swap.
  await near.getByRole('button', { name: /^Lingua/ }).click()
  await window.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(screen.getByRole('region').last()).toHaveAccessibleName('Metà in English')
  await expect(screen.getByText('Sempre dritto.')).toHaveCount(0)
  await window.keyboard.press('Escape')
  await expect(screen).toHaveCount(0)
  const kept = await window.evaluate(async () =>
    JSON.stringify(await (globalThis as any).lume.getState()).includes('stazione')
  )
  expect(kept).toBe(false)
})
