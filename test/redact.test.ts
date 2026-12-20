import assert from 'node:assert/strict'
import test from 'node:test'
import { createRedactor } from '../src/shared/redact'

test('IBAN, tax code, e-mail and telephone numbers are hidden, the same value with the same placeholder', () => {
  const r = createRedactor()
  const text =
    'Bonifico a IT60 X054 2811 1010 0000 0123 456, CF RSSMRA85T10A562S, scrivi a anna.rossi@esempio.it o chiama +39 347 123 4567 oppure 06 1234567. Ancora anna.rossi@esempio.it.'
  const hidden = r.redact(text)
  assert.equal(
    hidden,
    'Bonifico a [IBAN_1], CF [CF_1], scrivi a [EMAIL_1] o chiama [TEL_1] oppure [TEL_2]. Ancora [EMAIL_1].'
  )
  assert.equal(r.count(), 5)
  assert.equal(r.restore(hidden), text)
})

test('ordinary numbers, amounts, years and dates are left alone', () => {
  const r = createRedactor()
  const text = 'Pago 1.250,50 euro il 12/03/2026, fattura 20260312, 3 cose, anno 2026, pagina 123456.'
  assert.equal(r.redact(text), text)
  assert.equal(r.count(), 0)
})

test('an unknown placeholder stays, and tool call arguments get their values back', () => {
  const r = createRedactor()
  r.redact('mail: luca@x.it')
  assert.equal(r.restore('Scrivo a [EMAIL_1] e [EMAIL_9]'), 'Scrivo a luca@x.it e [EMAIL_9]')
  assert.deepEqual(r.restoreDeep({ a: ['[EMAIL_1]'], b: { c: 3 } }), { a: ['luca@x.it'], b: { c: 3 } })
})

test('a placeholder split between two pieces of a stream is restored whole', () => {
  const r = createRedactor()
  r.redact('IBAN IT60X0542811101000000123456')
  const stream = r.streamer()
  const out = ['Il tuo [IB', 'AN_1', '] è giusto, ', 'vedi [nota', '] fine [x'].map((piece) => stream.push(piece))
  assert.equal(out.join('') + stream.flush(), 'Il tuo IT60X0542811101000000123456 è giusto, vedi [nota] fine [x')
  // Nothing is shown halfway.
  assert.equal(out[0], 'Il tuo ')
})

test('e-mails that differ by a dot are two values, and a plain amount is not a phone number', () => {
  const r = createRedactor()
  assert.equal(r.redact('a.b@x.it e ab@x.it'), '[EMAIL_1] e [EMAIL_2]')
  assert.equal(r.redact('Totale 300.000.000 euro'), 'Totale 300.000.000 euro')
  assert.deepEqual(r.redactDeep({ to: ['a.b@x.it'] }), { to: ['[EMAIL_1]'] })
})
