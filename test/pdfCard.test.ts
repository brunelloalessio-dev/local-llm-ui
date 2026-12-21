// The logic of the PDF card (`shared/pdfCard.ts`): what the model may ask, the pages it draws, what the card sends back.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { editedPdf, keepsForm, pageList, pdfCard, pdfRequest, pickSources, type PdfOpened } from '../src/shared/pdfCard'

/** An attached PDF, already opened. */
const file = (name: string, pages: number, more: Partial<PdfOpened> = {}): PdfOpened => ({
  source: { name, messageId: 'm1', index: 0, pages },
  fields: [],
  ...more
})
const contract = file('contratto.pdf', 3)
const annex = file('allegato.pdf', 4)
/** The pages of a card as `source:page/turn/part`, short to compare. */
const shape = (card: ReturnType<typeof pdfCard>) =>
  'error' in card ? card.error : card.pages.map((page) => `${page.source}:${page.page}/${page.turn}/${page.part}`)
/** Reads the arguments and draws the card, as a call of the model does. */
const draw = (args: Record<string, unknown>, files: PdfOpened[]) => {
  const request = pdfRequest(args)
  return 'error' in request ? request : pdfCard(request, files)
}

test('pages written as people write them become numbers, in the order asked', () => {
  assert.deepEqual(pageList('1-3, 5', 10), [1, 2, 3, 5])
  assert.deepEqual(pageList('da 2 a 4 e 7', 10), [2, 3, 4, 7])
  assert.deepEqual(pageList('5-3', 10), [5, 4, 3])
  assert.deepEqual(pageList('8-', 10), [8, 9, 10])
  assert.deepEqual(pageList('ultima', 10), [10])
  assert.deepEqual(pageList('', 3), [1, 2, 3])
  assert.deepEqual(pageList('tutte', 3), [1, 2, 3])
})

test('a page that is not there says how many there are', () => {
  assert.match(String(pageList('2, 99', 10)), /99.*10 pagine/)
  assert.match(String(pageList('0', 10)), /10 pagine/)
  assert.match(String(pageList('la prima metà', 10)), /1-3, 5/)
})

test('joining keeps every page of every file, in the order of the files', () => {
  assert.deepEqual(shape(draw({ operazione: 'unisci' }, [contract, annex])), [
    '0:1/0/0',
    '0:2/0/0',
    '0:3/0/0',
    '1:1/0/0',
    '1:2/0/0',
    '1:3/0/0',
    '1:4/0/0'
  ])
  assert.match(String(shape(draw({ operazione: 'unisci' }, [contract]))), /almeno due/)
})

test('taking pages out keeps only those; turning keeps them all', () => {
  assert.deepEqual(shape(draw({ operazione: 'estrai', pagine: '2, 4' }, [annex])), ['0:2/0/0', '0:4/0/0'])
  assert.match(String(shape(draw({ operazione: 'estrai' }, [annex]))), /pagine/)
  assert.deepEqual(shape(draw({ operazione: 'ruota', pagine: '2', gradi: 90 }, [contract])), [
    '0:1/0/0',
    '0:2/90/0',
    '0:3/0/0'
  ])
  // Turning left is said with a minus; without degrees it turns right.
  assert.deepEqual(shape(draw({ operazione: 'ruota', pagine: '1', gradi: -90 }, [contract]))[0], '0:1/270/0')
  assert.deepEqual(shape(draw({ operazione: 'ruota' }, [contract]))[2], '0:3/90/0')
  assert.match(String(shape(draw({ operazione: 'ruota', gradi: 45 }, [contract]))), /90, 180 o 270/)
})

test('dividing makes one part for each group of pages, or one for each page', () => {
  assert.deepEqual(shape(draw({ operazione: 'dividi', pagine: '1; 2-4' }, [annex])), [
    '0:1/0/0',
    '0:2/0/1',
    '0:3/0/1',
    '0:4/0/1'
  ])
  assert.deepEqual(shape(draw({ operazione: 'dividi' }, [contract])), ['0:1/0/0', '0:2/0/1', '0:3/0/2'])
  assert.match(String(shape(draw({ operazione: 'dividi', pagine: '1-3' }, [contract]))), /più parti/)
})

test('a form is filled by the names of its fields; a wrong name answers with the right ones', () => {
  const form = file('modulo.pdf', 1, {
    fields: [
      { name: 'Nome', kind: 'text', value: '' },
      { name: 'Residente', kind: 'check', value: '' },
      { name: 'Provincia', kind: 'choice', value: '', options: ['Milano', 'Roma'] }
    ]
  })
  const card = draw({ operazione: 'compila', campi: { nome: 'Ada', residente: true, provincia: 'roma' } }, [form])
  assert.ok(!('error' in card))
  assert.deepEqual(
    card.fields?.map((field) => [field.name, field.value, field.proposed]),
    [
      ['Nome', 'Ada', true],
      ['Residente', 'on', true],
      ['Provincia', 'Roma', true]
    ]
  )
  assert.match(String(shape(draw({ operazione: 'compila', campi: { Cognome: 'Lovelace' } }, [form]))), /Cognome.*Nome/s)
  assert.match(String(shape(draw({ operazione: 'compila', campi: { Provincia: 'Lodi' } }, [form]))), /Milano, Roma/)
  // With nothing to write, the names of the fields come back: that is how the model learns them.
  assert.match(String(shape(draw({ operazione: 'compila' }, [form]))), /Nome.*Residente.*Provincia/s)
  assert.match(String(shape(draw({ operazione: 'compila', campi: { a: 'b' } }, [contract]))), /non ha campi/)
})

test('an unknown operation, or too many pages, is refused', () => {
  assert.match(String(shape(draw({ operazione: 'cifra' }, [contract]))), /operazione/)
  assert.match(String(shape(draw({ operazione: 'unisci' }, [file('a.pdf', 400), file('b.pdf', 400)]))), /al massimo/)
})

test('files are found by name, without the extension or the capitals; with none named, the latest', () => {
  const names = ['Contratto affitto.pdf', 'allegato.pdf', 'Allegato B.pdf'].map((name) => ({ name }))
  assert.deepEqual(pickSources(names, ['allegato'], 'estrai'), [1])
  assert.deepEqual(pickSources(names, ['contratto', 'Allegato B.pdf'], 'unisci'), [0, 2])
  assert.deepEqual(pickSources(names, [], 'estrai'), [2])
  assert.deepEqual(pickSources(names, [], 'unisci'), [0, 1, 2])
  assert.match(String(pickSources(names, ['fattura'], 'estrai')), /fattura.*Contratto affitto\.pdf/s)
  assert.match(String(pickSources([], [], 'estrai')), /nessun PDF/)
})

test('photos of the latest message join the PDFs, and an older photo only when it is named', () => {
  const photo = (number: number, when: 'latest' | 'earlier') => ({ name: `foto ${number}`, photo: when })
  const mixed = [photo(1, 'earlier'), { name: 'contratto.pdf' }, photo(2, 'latest'), photo(3, 'latest')]
  assert.deepEqual(pickSources(mixed, [], 'unisci'), [1, 2, 3])
  assert.deepEqual(pickSources(mixed, ['Foto 1', 'contratto'], 'unisci'), [0, 1])
  // Signing without a name means the PDF, or the photo when there is no PDF.
  assert.deepEqual(pickSources(mixed, [], 'firma'), [1])
  assert.deepEqual(pickSources([photo(1, 'latest')], [], 'firma'), [0])
  // «foto 1» is not «foto 12».
  assert.deepEqual(pickSources([photo(1, 'latest'), photo(12, 'latest')], ['foto 1'], 'unisci'), [0])
})

test('signing and numbering keep every page as it is; one photo alone can become a PDF', () => {
  assert.deepEqual(shape(draw({ operazione: 'firma' }, [contract])), ['0:1/0/0', '0:2/0/0', '0:3/0/0'])
  assert.deepEqual(shape(draw({ operazione: 'numera' }, [contract])), ['0:1/0/0', '0:2/0/0', '0:3/0/0'])
  const photo = file('foto 1', 1, { source: { name: 'foto 1', messageId: 'm1', index: 0, pages: 1, photo: 1 } })
  assert.deepEqual(shape(draw({ operazione: 'unisci' }, [photo])), ['0:1/0/0'])
  assert.match(String(shape(draw({ operazione: 'unisci' }, [contract]))), /almeno due/)
})

test('what the card sends back is checked: only pages of its files, only values its fields take', () => {
  const card = draw({ operazione: 'unisci' }, [contract, annex])
  assert.ok(!('error' in card))
  const kept = editedPdf(card, { pages: [{ source: 1, page: 2, turn: 180, part: 0 }] })
  assert.deepEqual(kept?.pages, [{ source: 1, page: 2, turn: 180, part: 0 }])
  assert.equal(editedPdf(card, { pages: [{ source: 1, page: 9, turn: 0, part: 0 }] }), null)
  assert.equal(editedPdf(card, { pages: [{ source: 5, page: 1, turn: 0, part: 0 }] }), null)
  assert.equal(editedPdf(card, { pages: [{ source: 0, page: 1, turn: 45, part: 0 }] }), null)
  assert.equal(editedPdf(card, { pages: [] }), null)
  assert.equal(editedPdf(card, 'x'), null)
  const form = file('modulo.pdf', 1, { fields: [{ name: 'Nome', kind: 'text', value: '' }] })
  const filled = draw({ operazione: 'compila', campi: { Nome: 'Ada' } }, [form])
  assert.ok(!('error' in filled))
  assert.equal(editedPdf(filled, { fields: [{ name: 'Nome', value: 'Ada L.' }] })?.fields?.[0].value, 'Ada L.')
  assert.equal(editedPdf(filled, { fields: [{ name: 'Nome', value: '' }] })?.fields?.[0].value, '')
  assert.equal(editedPdf(filled, { fields: [{ name: 'Nome', value: 'x'.repeat(501) }] }), null)
})

test('a value already in the form is kept as it is, even one that could not be written now', () => {
  const long = 'x'.repeat(900)
  const form = file('modulo.pdf', 1, {
    fields: [
      { name: 'Nome', kind: 'text', value: '' },
      { name: 'Note', kind: 'text', value: long },
      { name: 'Città', kind: 'choice', value: 'Lodi', options: ['Milano', 'Roma'] }
    ]
  })
  const card = draw({ operazione: 'compila', campi: { Nome: 'Ada' } }, [form])
  assert.ok(!('error' in card))
  const kept = editedPdf(card, { fields: card.fields })
  assert.deepEqual(
    kept?.fields?.map((field) => field.value),
    ['Ada', long, 'Lodi']
  )
})

test('only a whole file in its order keeps its form', () => {
  const page = (number: number, source = 0, part = 0) => ({ source, page: number, turn: 90 as const, part })
  assert.equal(keepsForm([page(1), page(2)], [2]), true)
  assert.equal(keepsForm([page(1)], [2]), false)
  assert.equal(keepsForm([page(2), page(1)], [2]), false)
  assert.equal(keepsForm([page(1), page(2, 0, 1)], [2]), false)
  assert.equal(keepsForm([page(1), page(1, 1)], [1, 1]), false)
})

test('the fields come as text too, one per line: names with a space break the calls of some models', () => {
  const form = file('modulo.pdf', 1, {
    fields: [
      { name: 'Nome', kind: 'text', value: '' },
      { name: 'Residente', kind: 'check', value: '' },
      { name: 'Provincia', kind: 'choice', value: '', options: ['Milano', 'Roma'] }
    ]
  })
  const same = draw({ operazione: 'compila', campi: { nome: 'Ada', residente: true, provincia: 'roma' } }, [form])
  assert.deepEqual(draw({ operazione: 'compila', campi: 'Nome = Ada\nResidente = sì\nProvincia = Roma' }, [form]), same)
  assert.deepEqual(draw({ operazione: 'compila', campi: 'Nome=Ada; Residente=sì; Provincia=Roma' }, [form]), same)
  assert.deepEqual(draw({ operazione: 'compila', campi: 'Nome: Ada\nResidente: sì\nProvincia: Roma' }, [form]), same)
  // Only the first sign splits: a value may hold others.
  const link = pdfRequest({ operazione: 'compila', campi: 'Sito = https://a.it/?b=c' })
  assert.deepEqual('fields' in link && link.fields, [['Sito', 'https://a.it/?b=c']])
})
