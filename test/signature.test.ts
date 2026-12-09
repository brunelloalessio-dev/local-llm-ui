// Recognising the ad-hoc signature of the public .dmg from what `codesign` prints.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isAdHoc } from '../src/main/signature'

test('Signature=adhoc is the public .dmg; a named certificate is not', () => {
  assert.equal(
    isAdHoc('Identifier=app.lume.desktop\nCodeDirectory v=20400\nSignature=adhoc\nTeamIdentifier=not set'),
    true
  )
  assert.equal(isAdHoc('Identifier=app.lume.desktop\nSignature size=1640\nAuthority=Fioca firma locale'), false)
  assert.equal(isAdHoc(''), false)
})
