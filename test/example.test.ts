// The example chat shown before there is a model: its blocks must be ones Fioca really draws.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseChart } from '../src/shared/chart'
import { TESTI } from '../src/shared/lingue/index'
import { parseQrBlock } from '../src/shared/qrBlock'
import { cellResult } from '../src/shared/sheetFormula'

for (const language of ['it', 'en'] as const) {
  const { scenes } = TESTI[language].example
  /** The inside of a fenced block. */
  const inside = (block: string) => block.split('\n').slice(1, -1).join('\n')

  test(`${language}: the chart and the code are read by the same parsers as an answer`, () => {
    const chart = parseChart(inside(scenes[0].block))
    assert.equal(chart?.points.length, 6)
    // The total said in words is the one of the bars.
    const total = chart?.points.reduce((sum, point) => sum + point.value, 0)
    assert.match(scenes[0].answer.replace(/[.,](?=\d{3})/g, ''), new RegExp(String(total)))
    assert.equal(parseQrBlock(inside(scenes[3].block))?.wifi, true)
  })

  test(`${language}: the formula suggested for the table works on it`, () => {
    const rows = scenes[1].block
      .split('\n')
      .filter((_, index) => index !== 1)
      .map((line) =>
        line
          .split('|')
          .slice(1, -1)
          .map((cell) => cell.trim())
      )
    const formula = /=[A-Z]+\([^)]*\)/.exec(scenes[1].tip)?.[0] ?? ''
    assert.deepEqual(cellResult([...rows, ['', formula, '']], rows.length, 1), { number: 132.9 })
  })
}
