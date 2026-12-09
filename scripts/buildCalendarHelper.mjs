// Builds the small program that reads the Mac's Calendar (native/calendar-helper.swift).
// Needs macOS 14 or newer (EventKit full access). Mac only: `swiftc` comes with the Command Line Tools, Xcode is not needed.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'darwin') {
  console.log('Il programma del Calendario si costruisce solo su Mac: salto.')
  process.exit(0)
}

const root = fileURLToPath(new URL('..', import.meta.url))
mkdirSync(`${root}build/native`, { recursive: true })
execFileSync(
  'swiftc',
  [
    '-O',
    '-target',
    `${process.arch === 'arm64' ? 'arm64' : 'x86_64'}-apple-macos14.0`,
    `${root}native/calendar-helper.swift`,
    '-o',
    `${root}build/native/calendar-helper`
  ],
  { stdio: 'inherit' }
)
console.log('Programma del Calendario pronto: build/native/calendar-helper')
