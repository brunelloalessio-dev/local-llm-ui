// The colours of the chats: the names the person gives them, and which ones the sidebar shows.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clampSettings } from '../src/main/storage/settings'
import { tagNamesFrom, tagsInUse } from '../src/shared/chatTag'
import { TAG_NAME_MAX } from '../src/shared/limits'

test('names are read one line each, and what is not a colour or a name is dropped', () => {
  assert.deepEqual(tagNamesFrom({ red: ' Lavoro\n', pink: 'x', blue: '  ', green: 3 }), { red: 'Lavoro' })
  assert.equal(tagNamesFrom({ red: 'a'.repeat(200) }).red?.length, TAG_NAME_MAX)
  for (const wrong of [null, undefined, 'red', ['Lavoro']]) assert.deepEqual(tagNamesFrom(wrong), {})
})

test('the settings of before have no names, and the names stay when another setting changes', () => {
  assert.deepEqual(clampSettings({}).tagNames, {})
  assert.deepEqual(clampSettings({ ...clampSettings({ tagNames: { red: 'Casa' } }), think: true }).tagNames, {
    red: 'Casa'
  })
})

test('the dots are the colours in use, once each and in the order of the menu', () => {
  assert.deepEqual(tagsInUse([{ tag: 'blue' }, {}, { tag: 'red' }, { tag: 'blue' }]), ['red', 'blue'])
  assert.deepEqual(tagsInUse([{}]), [])
})
