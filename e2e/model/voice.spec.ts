// Voice notes with the real speech recognition of the Mac and the real model. The voices are those of the system.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { oggFromCaf } from '../../test/oggFile'
import { expect, test } from '../app'
import { attach, finished, newChat, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })
test.skip(process.platform !== 'darwin', 'say, afconvert and the recognition are of the Mac')

/**
 * Says something out loud into a file in the format of WhatsApp.
 *
 * @param folder where to write
 * @param name the name WhatsApp would give
 * @param words what is said
 * @returns the path of the file
 */
function spoken(folder: string, name: string, words: string): string {
  const [sound, caf, note] = ['voice.aiff', 'voice.caf', name].map((file) => join(folder, file))
  execFileSync('say', ['-v', 'Alice', '-o', sound, words])
  execFileSync('afconvert', ['-f', 'caff', '-d', 'opus@48000', '-c', '1', '-b', '24000', sound, caf])
  writeFileSync(note, oggFromCaf(readFileSync(caf)))
  return note
}

test('voice notes are written down in order, then summed up', async ({ fioca }) => {
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-voice-'))
  await newChat(window)
  await attach(window, 'Documento', [
    spoken(
      folder,
      'WhatsApp Audio 2026-12-22 at 10.15.30.opus',
      'Ho cambiato idea, vediamoci giovedì alle nove davanti alla palestra, non mercoledì. Porta il contratto.'
    ),
    spoken(
      folder,
      'WhatsApp Audio 2026-12-21 at 18.00.00.opus',
      'Ciao, sono Marta. Ci vediamo mercoledì alle otto per firmare?'
    )
  ])
  await window.getByRole('button', { name: 'Leggi 2 vocali' }).click({ timeout: 60_000 })
  const text = await window.getByRole('dialog').innerText()
  console.log(text)
  expect(text).toMatch(/Marta[\s\S]*mercoledì[\s\S]*palestra[\s\S]*contratto/i)
  await window.keyboard.press('Escape')
  if (process.env.ONLY_SPEECH) return
  await window.getByRole('button', { name: 'Riassumi', exact: true }).click()
  const { content } = await finished(window, 'Riassumi')
  expect(content).toMatch(/giovedì/i)
  expect(content).toMatch(/contratto/i)
})

test('a voice note is answered with a short message, without promises nobody made', async ({ fioca }) => {
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-voice-'))
  await newChat(window)
  const words = 'Ciao, sono Marta. Ci vediamo giovedì alle nove davanti alla palestra? Porta il contratto.'
  await attach(window, 'Documento', [spoken(folder, 'WhatsApp Audio 2026-12-22 at 10.15.30.opus', words)])
  await window.getByRole('button', { name: 'Rispondi', exact: true }).click({ timeout: 60_000 })
  const { content } = await finished(window, 'Rispondi')
  expect(content).toMatch(/Marta|giovedì/i)
  expect(content.length).toBeLessThan(400)
  expect(content).not.toMatch(/```|^#|^[-*] /m)
  await expect(window.getByRole('group', { name: 'Messaggio da incollare' })).toBeVisible()
  await window.getByRole('button', { name: 'Più corto' }).click()
  await expect
    .poll(async () => (await finished(window, 'Più corto')).content.length, { timeout: 90_000 })
    .toBeLessThan(content.length)
})
