import test from 'node:test'
import assert from 'node:assert/strict'
import { parseScanOutput } from '../src/main/iphoneScan'

test('parseScanOutput takes the files of the last JSON line', () => {
  assert.deepEqual(parseScanOutput('noise\n{"files":["/a/0-scan.png","/a/1-scan.pdf"]}\n'), [
    '/a/0-scan.png',
    '/a/1-scan.pdf'
  ])
})

test('parseScanOutput gives nothing for a missing or damaged line', () => {
  assert.deepEqual(parseScanOutput(''), [])
  assert.deepEqual(parseScanOutput('{"files":"x"}'), [])
  assert.deepEqual(parseScanOutput('{"files":[1,"/a/b.png"]}'), ['/a/b.png'])
})
