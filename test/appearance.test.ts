import test from 'node:test'
import assert from 'node:assert/strict'
import { barColour, DEFAULT_APPEARANCE, isLight, parseAppearance } from '../src/shared/appearance'

test('a missing or broken choice gives the defaults', () => {
  assert.deepEqual(parseAppearance(null), DEFAULT_APPEARANCE)
  assert.deepEqual(parseAppearance('{broken'), DEFAULT_APPEARANCE)
  assert.deepEqual(parseAppearance('[1]'), DEFAULT_APPEARANCE)
})

test('only allowed values are kept', () => {
  const got = parseAppearance('{"text":"large","theme":"neon","motion":"less","font":"easy"}')
  assert.deepEqual(got, { text: 'large', theme: 'dark', motion: 'less', font: 'easy', sound: 'off' })
  assert.equal(parseAppearance('{"font":"comic"}').font, 'normal')
})

test('auto follows the system, the others do not', () => {
  assert.equal(isLight('auto', true), true)
  assert.equal(isLight('auto', false), false)
  assert.equal(isLight('dark', true), false)
  assert.equal(isLight('light', false), true)
  assert.equal(isLight('paper', false), true)
  assert.equal(isLight('contrast', true), false)
})

test('the browser bar takes the colour of the theme', () => {
  assert.equal(barColour('paper', true), '#f2e8d5')
  assert.equal(barColour('contrast', false), '#000000')
  assert.equal(barColour('auto', true), '#fbf9f4')
})
