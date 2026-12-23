// The download of whisper.cpp (`main/whisperInstall.ts`), from a made-up server: only the file expected is kept, only what
// is needed is written, and removing it leaves alone what the person put there.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { downloadChecked, removeWhisper, whisperState } from '../src/main/whisperInstall'
import { whisperFolder } from '../src/main/whisperText'
import { keptEntry, WHISPER_LIST, WHISPER_MODEL, WHISPER_PROGRAM } from '../src/shared/whisperInstall'

const folder = mkdtempSync(join(tmpdir(), 'fioca-whisper-'))
const words = Buffer.from('the program '.repeat(20_000))
const server = createServer((request, answer) => {
  if (request.url === '/cut') {
    answer.writeHead(200, { 'Content-Length': words.length })
    answer.write(words.subarray(0, 1000))
    return void setTimeout(() => answer.destroy(), 20)
  }
  if (request.url === '/gone') return void answer.writeHead(404).end()
  answer.end(request.url === '/long' ? Buffer.concat([words, words]) : words)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
after(() => {
  server.close()
  rmSync(folder, { recursive: true, force: true })
})
const file = (path: string, sha256 = createHash('sha256').update(words).digest('hex')) => ({
  url: address + path,
  bytes: words.length,
  sha256
})

test('a file is kept only when it is whole and has the fingerprint expected', async () => {
  const to = join(folder, 'program')
  await downloadChecked(file('/good'), to)
  assert.ok(readFileSync(to).equals(words))
  rmSync(to)
  for (const bad of [file('/good', '0'.repeat(64)), file('/long'), file('/cut'), file('/gone')])
    await assert.rejects(downloadChecked(bad, to), bad.url)
  assert.deepEqual(readdirSync(folder), [])
})

test('of the zip only the program and its libraries are written, by their plain name', () => {
  assert.equal(keptEntry('Release/whisper-cli.exe'), 'whisper-cli.exe')
  assert.equal(keptEntry('Release/ggml-cpu-haswell.dll'), 'ggml-cpu-haswell.dll')
  for (const left of [
    'Release/whisper-server.exe',
    'Release/SDL2.dll',
    'Release/test-vad.exe',
    '../x',
    'Release/',
    'whisper.dll.exe'
  ])
    assert.equal(keptEntry(left), null, left)
})

test('the addresses are fixed: a build, a commit, and a fingerprint each', () => {
  for (const { url, sha256 } of [WHISPER_PROGRAM, WHISPER_MODEL]) {
    assert.match(url, /^https:\/\/(?:github\.com|huggingface\.co)\//)
    assert.doesNotMatch(url, /latest|\/main\//)
    assert.match(sha256, /^[0-9a-f]{64}$/)
  }
})

test('removing it takes away only what the button put there, and a list made up elsewhere cannot reach out', () => {
  const place = whisperFolder()
  mkdirSync(place, { recursive: true })
  const outside = join(place, '..', 'dati-finti.txt')
  try {
    writeFileSync(outside, 'x')
    for (const name of ['whisper-cli.exe', 'ggml-small-q5_1.bin', 'ggml-mio.bin']) writeFileSync(join(place, name), '')
    writeFileSync(
      join(place, WHISPER_LIST),
      JSON.stringify(['whisper-cli.exe', 'ggml-small-q5_1.bin', '../dati-finti.txt', 4])
    )
    assert.deepEqual([whisperState().installed, whisperState().removable], [true, true])
    assert.equal(removeWhisper().installed, false)
    assert.deepEqual(readdirSync(place), ['ggml-mio.bin'])
    assert.equal(existsSync(outside), true)
  } finally {
    rmSync(place, { recursive: true, force: true })
    rmSync(outside, { force: true })
  }
})

test('set up by hand, there is nothing for the button to take away', () => {
  const place = whisperFolder()
  mkdirSync(place, { recursive: true })
  try {
    for (const name of ['whisper-cli.exe', 'ggml-small-q5_1.bin']) writeFileSync(join(place, name), 'mio')
    assert.equal(whisperState().removable, false)
    removeWhisper()
    assert.deepEqual(readdirSync(place).sort(), ['ggml-small-q5_1.bin', 'whisper-cli.exe'])
  } finally {
    rmSync(place, { recursive: true, force: true })
  }
})

test(
  'a file that cannot be written ends the download with an error, instead of waiting for ever',
  { timeout: 10_000 },
  async () => {
    await assert.rejects(downloadChecked(file('/good'), join(folder, 'not-there', 'program')))
  }
)
