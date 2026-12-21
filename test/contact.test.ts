// The «contatto» block and its .vcf file (`shared/contact.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contactFile, contactFileName, parseContact, wellWritten } from '../src/shared/contact'

/** The lines of a file, those folded put back together. */
const lines = (file: string) => file.replace(/\r\n[ ]/g, '').split('\r\n')

test('a contact is read from what the model wrote, and needs at least a name or a way to reach it', () => {
  assert.deepEqual(
    parseContact('{"nome":"Anna Verdi","telefono":["333 1234567","02 123456"],"email":"a@b.it","altro":3}'),
    {
      name: 'Anna Verdi',
      company: '',
      role: '',
      phones: ['333 1234567', '02 123456'],
      email: 'a@b.it',
      address: '',
      site: ''
    }
  )
  assert.deepEqual(parseContact('{"azienda":"Tende Srl","telefono":"02 1234 / 333 5555"}')?.phones, [
    '02 1234',
    '333 5555'
  ])
  // A slash between prefix and number does not make two numbers.
  assert.deepEqual(parseContact('{"nome":"A","telefono":"02/1234567"}')?.phones, ['02/1234567'])
  assert.deepEqual(parseContact('{"nome":"A","telefono":"021234567/3335555555"}')?.phones, ['021234567', '3335555555'])
  assert.equal(parseContact('{"ruolo":"Architetto"}'), null)
  assert.equal(parseContact('{"nome":'), null)
  assert.equal(parseContact('[]'), null)
})

test('the file has surname and name apart, and every special sign escaped', () => {
  const file = contactFile({
    name: 'Maria Grazia De Luca',
    company: 'Verdi, Bianchi; Figli',
    role: 'Titolare',
    phones: ['+39 333 123 4567', ''],
    email: 'maria@esempio.it',
    address: 'Via Roma 1\n20100 Milano',
    site: 'esempio.it'
  })
  assert.deepEqual(lines(file), [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:De Luca;Maria Grazia;;;',
    'FN:Maria Grazia De Luca',
    'ORG:Verdi\\, Bianchi\\; Figli',
    'TITLE:Titolare',
    'TEL;TYPE=CELL:+39 333 123 4567',
    'EMAIL;TYPE=INTERNET:maria@esempio.it',
    'ADR;TYPE=WORK:;;Via Roma 1\\n20100 Milano;;;;',
    'URL:https://esempio.it',
    'END:VCARD',
    ''
  ])
})

test('a company without a person is a company, and a long line is folded without breaking a letter', () => {
  const file = contactFile({
    ...parseContact('{"azienda":"Tende Srl","telefono":"02 1234"}')!,
    address: 'è'.repeat(100)
  })
  assert.ok(lines(file).includes('FN:Tende Srl'))
  assert.ok(lines(file).includes('X-ABSHOWAS:COMPANY'))
  assert.ok(lines(file).includes(`ADR;TYPE=WORK:;;${'è'.repeat(100)};;;;`))
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line)
  assert.equal(contactFileName({ name: 'Anna/Verdi: "x"', company: '' }), 'Anna Verdi x.vcf')
  assert.equal(contactFileName({ name: '', company: '' }), 'contatto.vcf')
})

test('an address that cannot be one is noticed', () => {
  assert.equal(wellWritten('email', 'a@b.it'), true)
  assert.equal(wellWritten('email', 'a@b'), false)
  assert.equal(wellWritten('email', 'a b@c.it'), false)
  assert.equal(wellWritten('email', ''), true)
})
