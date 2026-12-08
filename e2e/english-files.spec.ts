// The files of the computer, once allowed, are described in English.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('a folder is listed and an unreadable file is explained in English', async ({ fioca }) => {
  const { app, window } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-files-'))
  writeFileSync(join(folder, 'binary.dat'), Buffer.alloc(16))
  // Nobody is there to answer the dialog: it answers «Allow» by itself.
  await app.evaluate(({ dialog }) => {
    dialog.showMessageBox = (async () => ({ response: 0, checkboxChecked: false })) as typeof dialog.showMessageBox
  })
  /** Asks the computer to look at what is written in a message. */
  const look = (text: string) =>
    window.evaluate((typed) => (globalThis as any).lume.guardaPercorsi(typed, { documenti: [], foto: false }), text)

  const listed = await look(`"${folder}"`)
  expect(listed.elementi[0].nome).toMatch(/^List of .*\.txt$/)
  const refused = await look(`"${join(folder, 'binary.dat')}"`)
  expect(refused.errore).toContain('I cannot read “binary.dat”')
  rmSync(folder, { recursive: true, force: true })
})
