import assert from 'node:assert/strict'
import { test } from 'node:test'
import { textOfAddedFile } from '../src/main/projectDocumentText'

/** A reader that fails the test if a PDF that already has text is sent to it. */
function scan(text: string | null): (file: string) => Promise<string | null> {
  return async () => text
}

test('a PDF that already has text keeps it and is not read from the pictures', async () => {
  let called = false
  const readScan = async () => {
    called = true
    return 'testo della scansione'
  }
  const kept = await textOfAddedFile('Polizza.pdf', '[pagina 1]\nPremio 480', readScan, '/tmp/polizza.pdf')
  assert.equal(kept, '[pagina 1]\nPremio 480')
  assert.equal(called, false)
})

test('a long scan whose only line is the unread-pages note is read from the pictures', async () => {
  const note = 'Il documento continua oltre le prime 120 pagine, che non sono state lette.'
  const kept = await textOfAddedFile('scan.pdf', note, scan('[pagina 1]\nQuercia 480'), '/tmp/scan.pdf')
  assert.equal(kept, '[pagina 1]\nQuercia 480')
})

test('a PDF with no text keeps what the pictures say', async () => {
  const kept = await textOfAddedFile('Scan.PDF', '  ', scan('[pagina 1]\nQuercia 480'), '/tmp/scan.pdf')
  assert.equal(kept, '[pagina 1]\nQuercia 480')
})

test('a scan that cannot be read stays empty, and so does Windows', async () => {
  assert.equal(await textOfAddedFile('scan.pdf', '', scan(null), '/tmp/scan.pdf'), '')
  assert.equal(await textOfAddedFile('scan.pdf', '', scan('   '), '/tmp/scan.pdf'), '')
  assert.equal(await textOfAddedFile('scan.pdf', '', null, '/tmp/scan.pdf'), '')
  const broken = async () => {
    throw new Error('helper')
  }
  assert.equal(await textOfAddedFile('scan.pdf', '', broken, '/tmp/scan.pdf'), '')
})

test('a file that is not a PDF is not read from pictures, and an error stays an error', async () => {
  let called = false
  const readScan = async () => {
    called = true
    return 'no'
  }
  assert.equal(await textOfAddedFile('nota.txt', '', readScan, '/tmp/nota.txt'), '')
  assert.equal(called, false)
  assert.equal(await textOfAddedFile('rotto.pdf', 'error', readScan, '/tmp/rotto.pdf'), 'error')
  assert.equal(called, false)
})
