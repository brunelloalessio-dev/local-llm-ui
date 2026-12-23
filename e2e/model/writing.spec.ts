// «Write with Fioca» with the real model: it must propose in the open text, change what was asked and leave the rest.
import type { Page } from '@playwright/test'
import { expect, test } from '../app'
import { ask as send, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

/** Asks for something and waits until the changes are in the text; then takes them all. */
async function ask(window: Page, text: string): Promise<{ changes: number; text: string }> {
  // Once the answer is over there is nothing more to wait for.
  await send(window, text)
  const waiting = window.getByText(/modific(a|he) da decidere/)
  await expect(waiting).toBeVisible({ timeout: 5_000 })
  const changes = Number.parseInt((await waiting.textContent()) ?? '', 10)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/model-writing-${changes}.png` })
  await window.getByRole('button', { name: 'Accetta tutte' }).click()
  await expect(waiting).toHaveCount(0)
  return { changes, text: await window.getByRole('textbox', { name: 'Il testo', exact: true }).innerText() }
}

test('a letter is begun, softened and carried on in the open text', async ({ fioca }) => {
  const { window } = fioca
  await window.setViewportSize({ width: 1280, height: 800 })
  await window.getByRole('button', { name: 'Nuova chat' }).first().click()
  await window.getByRole('button', { name: 'Allega' }).click()
  await window.getByRole('menuitem', { name: 'Scrivi con Fioca' }).click()
  await expect(window.getByRole('textbox', { name: 'Il testo', exact: true })).toBeVisible()

  const first = await ask(
    window,
    'Scrivi una lettera breve al condominio sui rumori in cortile dopo le 22, con un titolo e tre proposte in elenco.'
  )
  expect(first.text).toContain('22')
  expect(await window.locator('.writing-paper h1, .writing-paper h2').count()).toBeGreaterThan(0)
  expect(await window.locator('.writing-paper li').count()).toBeGreaterThanOrEqual(3)

  const second = await ask(window, 'Rendi più gentile solo la prima frase, il resto lascialo com’è.')
  const items = first.text.split('\n').filter((line) => line.trim())
  const same = items.filter((line) => second.text.includes(line.trim())).length
  console.log(`changes ${first.changes} then ${second.changes}; lines left as they were ${same} of ${items.length}`)
  expect(items.length - same).toBeLessThanOrEqual(2)

  const third = await ask(window, 'Aggiungi in fondo una frase di ringraziamento.')
  expect(third.changes).toBeLessThanOrEqual(3)
  expect(third.text).toMatch(/grazi/i)
})
