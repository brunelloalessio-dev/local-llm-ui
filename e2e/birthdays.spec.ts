// The birthdays of the Contacts, made up here, in the sheets of the week and of the morning; nothing of them on a phone.
import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { devices, webkit } from '@playwright/test'
import { expect, openEntry, skipNews, test } from './app'

test.skip(process.platform !== 'darwin', 'only a Mac has the Contacts')

test('today’s birthday is in both sheets, with wishes to copy, and never on the phone', async ({ fioca }) => {
  const { app, window, address, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-birthdays-'))
  const browser = await webkit.launch()
  try {
    const now = new Date()
    const people = [{ name: 'Marta Neri', month: now.getMonth() + 1, day: now.getDate(), year: now.getFullYear() - 40 }]
    const helper = join(folder, 'contacts')
    writeFileSync(
      helper,
      `#!/bin/sh\necho x >> '${join(folder, 'opened')}'\ncat <<'END'\n${JSON.stringify({ people, cut: false })}\nEND\n`
    )
    chmodSync(helper, 0o755)
    await app.evaluate((_electron, path) => void (process.env.LUME_CONTATTI = path), helper)
    await expect(window.locator('#messaggio')).toBeEnabled()

    // Off, nobody is there.
    await openEntry(window, 'Questa settimana')
    const week = window.getByRole('dialog', { name: 'Questa settimana' })
    await expect(week).not.toContainText('Marta')
    await window.keyboard.press('Escape')
    await window.evaluate(() =>
      (globalThis as unknown as { lume: { saveSettings: (part: object) => Promise<unknown> } }).lume.saveSettings({
        birthdaysOn: true
      })
    )
    // ! A new chat reads the week too, for today's lines: it must not open the Contacts.
    await window.getByRole('button', { name: 'Nuova chat', exact: true }).first().click()
    await window.waitForTimeout(500)
    expect(existsSync(join(folder, 'opened'))).toBe(false)
    await openEntry(window, 'Questa settimana')
    await expect(week.getByText('Compie gli anni Marta Neri, 40')).toBeVisible()
    await week.getByRole('button', { name: 'Scrivi gli auguri a Marta Neri' }).click()
    const draft = week.getByRole('textbox', { name: 'La bozza degli auguri' })
    await expect(draft).toHaveValue(/^Tanti auguri, Marta!/)
    await week.getByRole('button', { name: 'Un’altra' }).click()
    await expect(draft).toHaveValue(/^Buon compleanno, Marta!/)
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/birthdays.png` })
    // ! The clipboard of the computer is not touched by a test.
    await window.evaluate(() => {
      navigator.clipboard.writeText = async (text) => void Object.assign(globalThis, { copied: text })
    })
    await week.getByRole('button', { name: 'Copia', exact: true }).click()
    await expect(week.getByRole('button', { name: 'Copiata' })).toBeVisible()
    expect(await window.evaluate(() => (globalThis as unknown as { copied: string }).copied)).toContain('Marta')
    await window.keyboard.press('Escape')

    await window.getByRole('button', { name: 'Stamattina' }).click()
    const today = window.getByRole('dialog').first().getByRole('region', { name: 'Oggi' })
    await expect(today.getByText('Compie gli anni Marta Neri, 40')).toBeVisible()
    await expect(today.getByText('Contatti')).toBeVisible()
    await window.keyboard.press('Escape')
    expect(ollama.questions).toHaveLength(0)

    // The phone gets no name, whatever it asks, and cannot turn the switch.
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const seen = await phone.evaluate(async () => {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ birthdaysOn: false })
      })
      return (await fetch('/api/state')).text()
    })
    expect(seen).not.toContain('Marta')
    expect(seen).toContain('"birthdaysOn":true')
  } finally {
    await browser.close()
    rmSync(folder, { recursive: true, force: true })
  }
})
