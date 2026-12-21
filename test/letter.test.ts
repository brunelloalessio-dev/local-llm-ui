// The letter of an answer: what the model made up is taken away, and the paper and the Word file say the rest.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cancelDeadline } from '../src/shared/cancelBy'
import { checkLetter, isCancellation, letterRequest, parseLetter, placeOf } from '../src/shared/letter'
import { letterHtml } from '../src/shared/letterPrint'
import { letterDocx } from '../src/shared/office/letterDocx'
import { officeText } from '../src/shared/office/officeText'
import { openZip } from '../src/shared/office/zip'

const block = (data: Record<string, unknown>) => JSON.stringify(data)
const letter = {
  sender: 'Mario Rossi\nVia Garibaldi 8\n20121 Milano (MI)',
  recipient: 'Palestra Corpo Libero\nCorso Italia 3\n20122 Milano',
  place: 'Milano',
  date: '22 dicembre 2026',
  subject: 'Disdetta <abbonamento>',
  body: 'Gentili Signori,\n\ncomunico la disdetta.\nGrazie.',
  closing: 'Cordiali saluti'
}

test('reads the block, and takes the closing and the name out of the text', () => {
  const read = parseLetter(
    block({
      mittente: ['Mario Rossi', 'Via Garibaldi 8'],
      destinatario: 'Palestra Corpo Libero',
      oggetto: 'Disdetta',
      testo: 'Gentili Signori,\ncomunico la disdetta.\n\nCordiali saluti\nMario Rossi',
      chiusura: 'Cordiali saluti\nMario Rossi'
    })
  )
  assert.equal(read?.sender, 'Mario Rossi\nVia Garibaldi 8')
  assert.equal(read?.body, 'Gentili Signori,\ncomunico la disdetta.')
  assert.equal(read?.closing, 'Cordiali saluti')
  for (const bad of ['{', '[]', '{"testo":" "}', '{"oggetto":"x"}']) assert.equal(parseLetter(bad), null)
})

test('a letter written as text and not as JSON is read too', () => {
  const read = parseLetter(
    'mittente: Mario Rossi, Via Garibaldi 8, 20121 Milano\ndestinatario: Palestra Corpo Libero\noggetto: Disdetta\n\n' +
      'Spett.le Direzione,\n\nrecedo dal contratto.\nOggetto: non è una parte.\n\nCordiali saluti,\nMario Rossi'
  )
  assert.equal(read?.sender, 'Mario Rossi\nVia Garibaldi 8\n20121 Milano')
  assert.equal(read?.recipient, 'Palestra Corpo Libero')
  assert.equal(read?.subject, 'Disdetta')
  assert.equal(read?.body, 'Spett.le Direzione,\n\nrecedo dal contratto.\nOggetto: non è una parte.')
  assert.equal(
    parseLetter('mittente: A\ndestinatario:\nPalestra\nCorso Italia 3\ntesto: Buongiorno,\n\nrecedo.')?.recipient,
    'Palestra\nCorso Italia 3'
  )
  assert.equal(parseLetter('Gentili Signori, buongiorno'), null)
})

test('an address on one line, as gemma4 writes it, gets its lines, and the greeting is said once', () => {
  const read = parseLetter(
    block({
      mittente: 'Mario Rossi, Via Garibaldi, 8, 20121 Milano',
      destinatario: 'Linea Chiara S.p.A., Via dei Mille 40, 10123 Torino',
      testo: 'Spett.le Linea Chiara,\n\nrecedo dal contratto.\n\nCordiali saluti,\n\nMario Rossi',
      chiusura: 'In attesa di un vostro riscontro, cordiali saluti.'
    })
  )
  assert.equal(read?.sender, 'Mario Rossi\nVia Garibaldi, 8\n20121 Milano')
  assert.equal(read?.recipient, 'Linea Chiara S.p.A.\nVia dei Mille 40\n10123 Torino')
  assert.equal(read?.body, 'Spett.le Linea Chiara,\n\nrecedo dal contratto.')
  assert.equal(read?.closing, 'In attesa di un vostro riscontro, cordiali saluti.')
})

test('addresses and numbers nobody wrote are taken away, and it says so', () => {
  const made = {
    ...letter,
    body: 'Disdico l’abbonamento n. AB-12345 dal 31/12/2026, costo 1.200 euro. Tessera [numero tessera].'
  }
  const { letter: clean, missing } = checkLetter(
    made,
    'Scrivi la disdetta della palestra Corpo Libero. Sono Mario Rossi',
    false
  )
  assert.equal(clean.sender, 'Mario Rossi')
  assert.equal(clean.recipient, 'Palestra Corpo Libero')
  assert.equal(clean.body, 'Disdico l’abbonamento n. ________ dal 31/12/2026, costo 1.200 euro. Tessera ________.')
  assert.deepEqual(missing, { sender: true, recipient: true, number: true, unsure: false })
})

test('a made-up code in the subject, in groups or far from its street is seen, plain figures stay', () => {
  const made = {
    ...letter,
    sender: 'Mario Rossi\nVia Roma 30\n20121 Milano',
    subject: 'Disdetta contratto n. 4587213',
    body: 'Rimborso su IT60 X054 2811 1010 0000 0123 456, tel. 02 1234 5678. Entro il 31/12, ore 14.30, 49.90 euro.'
  }
  const { letter: clean, missing } = checkLetter(
    made,
    'Mario Rossi, abito in via Roma. Il contratto è di molti anni fa e la disdetta va data 30 giorni prima',
    false
  )
  assert.equal(clean.sender, 'Mario Rossi')
  assert.equal(clean.subject, 'Disdetta contratto n. ________')
  assert.equal(clean.body, 'Rimborso su ________, tel. ________. Entro il 31/12, ore 14.30, 49.90 euro.')
  assert.equal(missing.number, true)
  // The same ones, said by the person.
  const said = 'IBAN IT60X0542811101000000123456, tel 0212345678, contratto 4587213'
  assert.equal(checkLetter(made, said, false).letter.body, made.body)
  assert.equal(checkLetter(made, said, false).letter.subject, made.subject)
})

test('laws and years are not contract numbers, and a number glued to its «n.» is seen', () => {
  const made = {
    ...letter,
    body: 'Ai sensi del D.Lgs. 206/2005 e della legge n. 40/2007 disdico il contratto n.998877 per il 2026/2027.'
  }
  assert.equal(
    checkLetter(made, 'disdetta', false).letter.body,
    'Ai sensi del D.Lgs. 206/2005 e della legge n. 40/2007 disdico il contratto n.________ per il 2026/2027.'
  )
})

test('what the person or a document says stays, however it is laid out', () => {
  const known =
    'Mario Rossi, via Garibaldi 8 - 20121 MILANO (MI). Contratto n. AB 12345 con Palestra Corpo Libero, Corso Italia, 3 – 20122 Milano'
  const made = { ...letter, body: 'Disdico il contratto n. AB-12345.' }
  const { letter: clean, missing } = checkLetter(made, known, false)
  assert.equal(clean.recipient, letter.recipient)
  assert.equal(clean.sender, letter.sender)
  assert.equal(clean.body, made.body)
  assert.deepEqual(missing, { sender: false, recipient: false, number: false, unsure: false })
})

test('when the model read something the card cannot see, it stays with a warning', () => {
  const { letter: clean, missing } = checkLetter(letter, 'Scrivi la disdetta', true)
  assert.equal(clean.recipient, letter.recipient)
  assert.equal(missing.unsure, true)
})

test('empty placeholders never reach the paper', () => {
  const made = {
    ...letter,
    sender: '[Nome e cognome]\n[Indirizzo]',
    recipient: 'Palestra Corpo Libero\n[indirizzo da completare]'
  }
  const { letter: clean, missing } = checkLetter(made, 'palestra corpo libero', false)
  assert.equal(clean.sender, '')
  assert.equal(clean.recipient, 'Palestra Corpo Libero')
  assert.equal(missing.sender && missing.recipient, true)
})

test('the place is the town of the sender, and a cancellation is known by its words', () => {
  assert.equal(placeOf(letter.sender), 'Milano')
  assert.equal(placeOf('Mario Rossi\nVia Roma 1, 38122 Reggio nell’Emilia (RE)'), 'Reggio nell’Emilia')
  assert.equal(placeOf('Mario Rossi\n20121 Milano MI'), 'Milano')
  assert.equal(placeOf('Mario Rossi'), '')
  assert.equal(isCancellation(letter), true)
  assert.equal(isCancellation({ ...letter, subject: 'Reclamo', body: 'La lavatrice è rotta.' }), false)
})

test('the last day is worked out from the contract, also when it is past or far', () => {
  const found = cancelDeadline('Scadenza 01/03/2027. Disdetta con preavviso di 60 giorni.')
  assert.equal(found?.by.toDateString(), new Date(2026, 11, 31).toDateString())
  assert.equal(found?.notice, '60 giorni')
  assert.equal(cancelDeadline('Scadenza 01/03/2020. Preavviso di 60 giorni.')?.by.getFullYear(), 2020)
  assert.equal(cancelDeadline('Scadenza 01/03/2027. Rinnovo 01/03/2028. Preavviso di 60 giorni.'), null)
})

test('only a whole letter of a sane size is printed', () => {
  assert.deepEqual(letterRequest(letter), letter)
  assert.equal(letterRequest({ ...letter, body: 'x'.repeat(30_000) }), null)
  assert.equal(letterRequest({ ...letter, place: 3 }), null)
  assert.equal(letterRequest(null), null)
})

test('the page is A4, says every part once, and nothing of the letter runs', () => {
  const html = letterHtml(letter, 'Oggetto')
  assert.match(html, /size: A4/)
  assert.match(html, /Oggetto: Disdetta &lt;abbonamento&gt;/)
  assert.doesNotMatch(html, /<abbonamento>|<img/)
  assert.match(html, /Milano, 22 dicembre 2026/)
  // The name under the closing is the first line of the sender.
  assert.equal(html.split('Mario Rossi').length, 3)
  assert.match(letterHtml(letter, 'Oggetto', 'data:image/png;base64,AAAA'), /<img[^>]+data:image\/png;base64,AAAA/)
})

test('the Word file reads back whole, with the signature in it', async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'
  const file = letterDocx(letter, 'Oggetto', { src: png, shape: 0.4 })
  const text = await officeText(file, 'docx')
  for (const part of [
    'Corso Italia 3',
    'Milano, 22 dicembre 2026',
    'Disdetta <abbonamento>',
    'Grazie.',
    'Cordiali saluti'
  ])
    assert.ok(text.includes(part), part)
  // The zip keeps its files as they are, so the picture can be looked for in it.
  assert.ok(Buffer.from(file).includes(Buffer.from(png.split(',')[1], 'base64')))
  assert.ok(openZip(file).names.includes('word/media/image1.png'))
  assert.ok(!openZip(letterDocx(letter, 'Oggetto')).names.includes('word/media/image1.png'))
})
