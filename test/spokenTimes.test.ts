// The seconds of a transcription (`shared/spokenTimes.ts`), and how the recognition gives them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseAudioOutput } from '../src/main/audioText'
import { requestDocuments } from '../src/main/reply/request'
import { clock, readTimes, spokenPieces } from '../src/shared/spokenTimes'

const TEXT = 'Buongiorno. Parliamo del bilancio.'

test('the times come with the words, and are dropped when one is out of place', () => {
  const line = (times: unknown) => parseAudioOutput(JSON.stringify({ text: TEXT, times }))
  assert.deepEqual(
    line([
      [0, 0.1],
      [12, 3.1]
    ]),
    {
      text: TEXT,
      times: [
        [0, 0.1],
        [12, 3.1]
      ]
    }
  )
  for (const wrong of [
    undefined,
    [],
    [
      [12, 3],
      [0, 4]
    ],
    [
      [0, 5],
      [12, 3]
    ],
    [
      [0, 0],
      [999, 3]
    ],
    [[0, 'x']],
    [['0', 1]]
  ])
    assert.deepEqual(line(wrong), { text: TEXT }, JSON.stringify(wrong))
})

test('the pieces give the text back', () => {
  assert.deepEqual(spokenPieces(TEXT, [[12, 3.1]]), [
    { text: 'Buongiorno. ', second: null },
    { text: 'Parliamo del bilancio.', second: 3.1 }
  ])
  assert.equal(clock(754.6), '12:34')
  assert.equal(readTimes([[0, 1]], 0), undefined)
})

test('a message keeps the times only while its text is the same', () => {
  const sent = (testo: string) =>
    requestDocuments({
      documenti: [
        {
          nome: 'Riunione 2026-12-22 15.04.wav',
          testo,
          times: [
            [0, 1],
            [12, 3]
          ]
        }
      ]
    } as never)
  assert.deepEqual(sent(TEXT)[0].times, [
    [0, 1],
    [12, 3]
  ])
  // Trimmed, every place would be one off.
  assert.equal(sent(` ${TEXT}`)[0].times, undefined)
})
