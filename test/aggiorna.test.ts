// Checks the app update (`main/aggiorna.ts`): the script that swaps the old copy for the new one,
// and the sha256 check of the downloaded file.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { controllaImpronta, scriptSostituzione } from '../src/main/aggiorna'

/**
 * Builds a fake installed app and a fake mounted disk, then runs the swap script on them.
 *
 * @param conNuova Whether the disk holds the new version.
 * @param nome Name of the app on the disk.
 * @returns The path of the installed app.
 * @example scena(false) // the copy fails: the old version must stay
 */
function scena(conNuova: boolean, nome = 'Lume.app') {
  const radice = mkdtempSync(join(tmpdir(), 'lume-aggiorna-'))
  const bin = join(radice, 'bin')
  const volume = join(radice, 'volume')
  const destinazione = join(radice, 'Applicazioni', 'Lume.app')
  mkdirSync(bin, { recursive: true })
  mkdirSync(destinazione, { recursive: true })
  mkdirSync(volume, { recursive: true })
  writeFileSync(join(destinazione, 'versione'), 'vecchia')
  if (conNuova) {
    mkdirSync(join(volume, nome))
    writeFileSync(join(volume, nome, 'versione'), 'nuova')
  }
  // ! Fake macOS commands: the script must not open or unmount anything.
  for (const nome of ['open', 'xattr', 'hdiutil']) {
    writeFileSync(join(bin, nome), '#!/bin/sh\nexit 0\n')
    chmodSync(join(bin, nome), 0o755)
  }
  const script = scriptSostituzione({ pid: 999_999_999, volume, dmg: join(radice, 'x.dmg'), destinazione })
  execFileSync('bash', ['-c', script], { env: { PATH: `${bin}:/bin:/usr/bin` }, stdio: 'ignore' })
  return destinazione
}

// The swap script is for the Mac: on Windows the installer does it all.
const nonSuWindows = { skip: process.platform === 'win32' }

test('l’aggiornamento mette la versione nuova', nonSuWindows, () => {
  const destinazione = scena(true)
  assert.equal(readFileSync(join(destinazione, 'versione'), 'utf8'), 'nuova')
  assert.equal(existsSync(`${destinazione}.vecchia`), false)
})

test('se sul disco l’app ha il nome nuovo, prende il posto di quella vecchia', nonSuWindows, () => {
  const destinazione = scena(true, 'Fioca.app')
  assert.equal(readFileSync(join(dirname(destinazione), 'Fioca.app', 'versione'), 'utf8'), 'nuova')
  assert.equal(existsSync(destinazione), false)
  assert.equal(existsSync(`${destinazione}.vecchia`), false)
})

test('se la copia fallisce, resta la versione di prima', nonSuWindows, () => {
  const destinazione = scena(false)
  assert.equal(readFileSync(join(destinazione, 'versione'), 'utf8'), 'vecchia')
})

test('un file che non corrisponde allo sha256 viene rifiutato', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'lume-impronta-')), 'x')
  writeFileSync(file, 'abc')
  await controllaImpronta(file, 'sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  await controllaImpronta(file, undefined)
  await assert.rejects(() => controllaImpronta(file, `sha256:${'0'.repeat(64)}`))
})
