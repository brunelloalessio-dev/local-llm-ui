// Builds the small programs that talk to macOS: the Calendar reader (native/calendar-helper.swift), the
// birthdays in the Contacts (native/contacts-helper.swift), the text reader of pictures (native/vision-helper.swift) and the dictation (native/dictation-helper.swift).
// Needs macOS 14 or newer (EventKit full access). Mac only: `swiftc` comes with the Command Line Tools, Xcode is not needed.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'darwin') {
  console.log('I programmi del Mac si costruiscono solo su Mac: salto.')
  process.exit(0)
}

const root = fileURLToPath(new URL('..', import.meta.url))
mkdirSync(`${root}build/native`, { recursive: true })
for (const name of ['calendar-helper', 'contacts-helper', 'vision-helper', 'dictation-helper', 'scan-helper']) {
  execFileSync(
    'swiftc',
    [
      '-O',
      '-target',
      `${process.arch === 'arm64' ? 'arm64' : 'x86_64'}-apple-macos14.0`,
      `${root}native/${name}.swift`,
      '-o',
      `${root}build/native/${name}`
    ],
    { stdio: 'inherit' }
  )
  console.log(`Programma pronto: build/native/${name}`)
}
