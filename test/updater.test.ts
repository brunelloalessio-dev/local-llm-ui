// Checks the app update (`main/updater.ts`): the script that swaps the old copy for the new one,
// and the sha256 check of the downloaded file.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { verifyDigest, swapScript } from '../src/main/updater'

/**
 * Builds a fake installed app and a fake mounted disk, then runs the swap script on them.
 *
 * @param withNew Whether the disk holds the new version.
 * @param name Name of the app on the disk.
 * @returns The path of the installed app.
 * @example scene(false) // the copy fails: the old version must stay
 */
function scene(withNew: boolean, name = 'Lume.app') {
  const root = mkdtempSync(join(tmpdir(), 'lume-aggiorna-'))
  const bin = join(root, 'bin')
  const volume = join(root, 'volume')
  const destination = join(root, 'Applicazioni', 'Lume.app')
  mkdirSync(bin, { recursive: true })
  mkdirSync(destination, { recursive: true })
  mkdirSync(volume, { recursive: true })
  writeFileSync(join(destination, 'versione'), 'vecchia')
  if (withNew) {
    mkdirSync(join(volume, name))
    writeFileSync(join(volume, name, 'versione'), 'nuova')
  }
  // ! Fake macOS commands: the script must not open or unmount anything.
  for (const name of ['open', 'xattr', 'hdiutil']) {
    writeFileSync(join(bin, name), '#!/bin/sh\nexit 0\n')
    chmodSync(join(bin, name), 0o755)
  }
  const script = swapScript({ pid: 999_999_999, volume, dmg: join(root, 'x.dmg'), destinazione: destination })
  execFileSync('bash', ['-c', script], { env: { PATH: `${bin}:/bin:/usr/bin` }, stdio: 'ignore' })
  return destination
}

// The swap script is for the Mac: on Windows the installer does it all.
const notOnWindows = { skip: process.platform === 'win32' }

test('the update puts the new version in', notOnWindows, () => {
  const destination = scene(true)
  assert.equal(readFileSync(join(destination, 'versione'), 'utf8'), 'nuova')
  assert.equal(existsSync(`${destination}.vecchia`), false)
})

test('if the app on the disk has the new name, it takes the place of the old one', notOnWindows, () => {
  const destination = scene(true, 'Fioca.app')
  assert.equal(readFileSync(join(dirname(destination), 'Fioca.app', 'versione'), 'utf8'), 'nuova')
  assert.equal(existsSync(destination), false)
  assert.equal(existsSync(`${destination}.vecchia`), false)
})

test('if the copy fails, the earlier version stays', notOnWindows, () => {
  const destination = scene(false)
  assert.equal(readFileSync(join(destination, 'versione'), 'utf8'), 'vecchia')
})

test('a file that does not match the sha256 is refused', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'lume-impronta-')), 'x')
  writeFileSync(file, 'abc')
  await verifyDigest(file, 'sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  await verifyDigest(file, undefined)
  await assert.rejects(() => verifyDigest(file, `sha256:${'0'.repeat(64)}`))
})
