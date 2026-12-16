// Checks the summaries of `npm run stato` (`scripts/stato.mjs`): the parts that need no network.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { auditLine, releaseLine, runLines } from '../scripts/stato.mjs'

test('the release line gives the tag and the day, and says so when gh did not answer', () => {
  assert.equal(
    releaseLine('{"tagName":"v2.19.1","publishedAt":"2026-12-17T07:04:24Z","isDraft":false}'),
    'Ultima release: v2.19.1, 2026-12-17'
  )
  assert.match(releaseLine('{"tagName":"v3","publishedAt":"2026-12-17T07:04:24Z","isDraft":true}'), /bozza/)
  assert.match(releaseLine(null), /non letta/)
})

test('the run lines count the failures and one broken answer does not stop the rest', () => {
  const json = JSON.stringify([
    {
      status: 'completed',
      conclusion: 'success',
      name: 'Controlli',
      headBranch: 'main',
      createdAt: '2026-12-17T06:59:36Z'
    },
    {
      status: 'completed',
      conclusion: 'failure',
      name: 'Installer',
      headBranch: 'v1',
      createdAt: '2026-12-17T06:48:19Z'
    },
    { status: 'in_progress', conclusion: '', name: 'Controlli', headBranch: 'main', createdAt: '2026-12-17T08:00:00Z' }
  ])
  const lines = runLines(json)
  assert.equal(lines[0], 'Ultimi 3 giri su GitHub: 1 falliti')
  assert.equal(lines.length, 4)
  assert.match(lines[3], /in_progress/)
  assert.match(runLines('not json')[0], /non letti/)
})

test('the audit line lists the levels found, worst first', () => {
  assert.equal(
    auditLine('{"metadata":{"vulnerabilities":{"moderate":12,"high":1,"low":0,"total":13}}}'),
    'npm audit: 1 high, 12 moderate'
  )
  assert.equal(auditLine('{"metadata":{"vulnerabilities":{"moderate":0,"total":0}}}'), 'npm audit: niente')
  assert.match(auditLine(null), /non letto/)
})
