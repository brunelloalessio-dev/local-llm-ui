// The dossier of a project: facts are looked for in the document, and the page is put together by the program.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { factsFrom, type DocumentFacts } from '../src/shared/documentFacts'
import { factsRead, joinedFacts } from '../src/shared/documentFactsRead'
import { dossierOf, type DossierData } from '../src/shared/dossier'
import { documentInfos, readProjectDocuments } from '../src/shared/projectDocuments'
import type { Conversation } from '../src/shared/types'

const NOW = new Date(2026, 11, 23)
const POLICY =
  '[pagina 1]\nPolizza auto n. 4471. Assicurato Marco Neri. Agenzia Lodi, tel. 02 555 0101.\n' +
  'La copertura termina il 3 marzo 2027.\n\n[pagina 2]\nPremio annuo pagato il 03/03/2026: euro 610. Massimale 7.290.000,00 €.'
const facts = (more: Partial<DocumentFacts>): DocumentFacts => ({
  kind: 'other',
  days: [],
  sums: [],
  people: [],
  ...more
})
const data = (more: Partial<DossierData>): DossierData => ({ documents: [], deadlines: [], ...more })

test('only what is written in the document is kept, with its page', () => {
  const read = factsRead(
    JSON.stringify({
      tipo: 'polizza',
      date: [
        { cosa: 'Assicurazione', giorno: '2027-03-03', parole: 'La copertura termina il 3 marzo 2027' },
        { cosa: 'Revisione', giorno: '2027-05-01', parole: 'revisione entro maggio' }
      ],
      spese: [
        { cosa: 'Premio', importo: '610', giorno: '2026-03-03', parole: 'Premio annuo pagato il 03/03/2026' },
        { cosa: 'Bollo', importo: '180,00', giorno: '', parole: 'bollo' }
      ],
      contatti: [
        { nome: 'Agenzia Lodi', telefono: '02 5550101', email: 'lodi@assicura.example' },
        { nome: 'Carro attrezzi', telefono: '800 123456', email: '' }
      ]
    }),
    POLICY
  )
  assert.deepEqual(read, {
    kind: 'policy',
    days: [{ what: 'Assicurazione', day: '2027-03-03', page: 1 }],
    sums: [{ what: 'Premio', cents: 61000, day: '2026-03-03', page: 2 }],
    people: [{ name: 'Agenzia Lodi', phone: '02 5550101', email: '', page: null }]
  })
  assert.equal(factsRead('non so', POLICY), null)
  assert.equal(factsRead('{"tipo":"toString"}', POLICY)?.kind, 'other')
})

test('a receipt with one day only is of that day, when the model forgets it', () => {
  const said = JSON.stringify({
    tipo: 'ricevuta',
    date: [],
    spese: [{ cosa: 'Tagliando', importo: '320,00', giorno: '', parole: 'Totale 320,00 euro' }],
    contatti: []
  })
  const day = (text: string) => factsRead(said, text, NOW)?.sums[0].day
  assert.equal(day('Officina Rossi, ricevuta del 12/09/2026. Totale 320,00 euro.'), '2026-09-12')
  // Two days: which one is not known, and the page says that the sum has no date.
  assert.equal(day('Ricevuta del 12/09/2026, consegna 15/09/2026. Totale 320,00 euro.'), '')
})

test('the parts of a long document become one', () => {
  const day = { what: 'Assicurazione', day: '2027-03-03', page: 1 }
  const joined = joinedFacts([facts({ days: [day] }), facts({ kind: 'policy', days: [{ ...day, page: 4 }] })])
  assert.equal(joined.kind, 'policy')
  assert.deepEqual(joined.days, [day])
})

test('the facts stay beside the document, are checked, and never go in the list for the phone', () => {
  const saved = { id: 'a', name: 'polizza.pdf', text: 'x', addedAt: 1, facts: facts({ kind: 'policy' }) }
  const [read] = readProjectDocuments({ documents: [saved] })
  assert.deepEqual(read, saved)
  assert.ok(!('facts' in documentInfos([read])[0]))
  assert.equal(factsFrom({ kind: 'x' }), undefined)
  assert.deepEqual(factsFrom({ kind: 'bill', sums: [{ what: 'a', cents: -4 }], days: [{ what: '', day: 'ieri' }] }), {
    ...facts({ kind: 'bill' })
  })
})

test('on top: until when, how much this year, what is next', () => {
  const page = dossierOf(
    data({
      documents: [
        {
          name: 'polizza.pdf',
          addedAt: 1,
          facts: facts({
            kind: 'policy',
            days: [{ what: 'Assicurazione', day: '2027-03-03', page: 1 }],
            sums: [{ what: 'Premio', cents: 61000, day: '2026-03-03', page: 2 }]
          })
        },
        {
          name: 'officina.pdf',
          addedAt: 2,
          facts: facts({ kind: 'receipt', sums: [{ what: 'Tagliando', cents: 32000, day: '2026-09-12', page: null }] })
        },
        // The same receipt, photographed too.
        {
          name: 'foto.jpg',
          addedAt: 3,
          facts: facts({ kind: 'receipt', sums: [{ what: 'tagliando', cents: 32000, day: '2026-09-12', page: null }] })
        },
        {
          name: 'bollo.pdf',
          addedAt: 4,
          facts: facts({
            kind: 'bill',
            days: [{ what: 'Bollo', day: '2027-01-31', page: null }],
            sums: [
              { what: 'Bollo', cents: 18000, day: '2027-01-31', page: null },
              { what: 'Bollo vecchio', cents: 17000, day: '2025-01-31', page: null }
            ]
          })
        },
        { name: 'nuovo.pdf', addedAt: 5 }
      ],
      deadlines: [
        { day: '2027-03-03', kind: 'expiry', what: 'polizza', document: 'polizza.pdf', page: 1 },
        { day: '2027-01-02', kind: 'cancel', what: 'polizza', document: 'polizza.pdf', page: 2 }
      ]
    }),
    [],
    NOW
  )
  assert.equal(page.cover?.day, '2027-03-03')
  assert.equal(page.cover?.of, 'policy')
  assert.deepEqual([page.next?.day, page.next?.kind], ['2027-01-02', 'cancel'])
  // The bill of January is still to pay, and the receipt counts once.
  assert.deepEqual(page.spent, { year: 2026, cents: 93000, documents: ['officina.pdf', 'polizza.pdf'], undated: 0 })
  assert.deepEqual(page.before, { year: 2025, cents: 17000 })
  assert.equal(page.days.length, 3)
  assert.deepEqual(page.unread, ['nuovo.pdf'])
  assert.deepEqual(
    page.documents.map(({ kind }) => kind),
    ['policy', 'bill', 'receipt', 'unread']
  )
})

test('a policy that ran out is said, and the past comes after what is to come', () => {
  const page = dossierOf(
    data({
      documents: [
        {
          name: 'vecchia.pdf',
          addedAt: 1,
          facts: facts({
            kind: 'policy',
            days: [
              { what: 'Assicurazione', day: '2026-03-03', page: null },
              { what: 'Assicurazione', day: '2025-03-03', page: null }
            ]
          })
        }
      ]
    }),
    [],
    NOW
  )
  assert.equal(page.cover?.day, '2026-03-03')
  assert.equal(page.next, null)
  assert.deepEqual(
    page.days.map(({ day }) => day),
    ['2026-03-03', '2025-03-03']
  )
})

test('an instalment after the end is not how long a policy is good', () => {
  const days = [
    { what: 'Fine copertura', day: '2027-03-03', page: null },
    { what: 'Seconda rata', day: '2027-09-03', page: null },
    { what: 'Revisione', day: '2027-10-01', page: null }
  ]
  const page = dossierOf(
    data({ documents: [{ name: 'p.pdf', addedAt: 1, facts: facts({ kind: 'policy', days }) }] }),
    [],
    NOW
  )
  assert.equal(page.cover?.day, '2027-03-03')
})

test('two equal sums of one day with different names both count', () => {
  const sum = (what: string) => ({ what, cents: 3000, day: '2026-05-02', page: null })
  const page = dossierOf(
    data({
      documents: [
        { name: 'a.pdf', addedAt: 1, facts: facts({ kind: 'receipt', sums: [sum('Pedaggio')] }) },
        { name: 'b.pdf', addedAt: 2, facts: facts({ kind: 'receipt', sums: [sum('Lavaggio')] }) }
      ]
    }),
    [],
    NOW
  )
  assert.equal(page.spent.cents, 6000)
})

test('letters and contacts come from the chats of the project', () => {
  const chat = {
    id: 'c1',
    title: 'Disdetta',
    updatedAt: 5,
    messages: [
      { id: 'q', role: 'user', content: '```contatto\n{"nome":"Mio","telefono":"333"}\n```' },
      {
        id: 'a',
        role: 'assistant',
        content:
          'Ecco.\n```contatto\n{"nome":"Officina Rossi","telefono":"333 1234567"}\n```\n\n```lettera\n{"mittente":"Marco","destinatario":"Assicura S.p.A.","oggetto":"Disdetta polizza","testo":"Disdico.","chiusura":"Saluti"}\n```'
      }
    ]
  } as unknown as Conversation
  const page = dossierOf(data({}), [chat], NOW)
  assert.deepEqual(
    page.people.map(({ name, chatId }) => [name, chatId]),
    [['Officina Rossi', 'c1']]
  )
  assert.deepEqual(page.letters, [{ chatId: 'c1', subject: 'Disdetta polizza', to: 'Assicura S.p.A.' }])
  assert.deepEqual(page.chats, [{ id: 'c1', title: 'Disdetta' }])
})

test('a word that names nothing gives way to the name of the document', () => {
  const day = { what: 'Scadenza', day: '2027-01-31', page: null }
  const sums = [
    { what: 'Totale', cents: 1, day: '2026-01-31', page: null },
    { what: 'Tagliando', cents: 2, day: '2026-01-30', page: null }
  ]
  const page = dossierOf(
    data({ documents: [{ name: 'bollo_auto.pdf', addedAt: 1, facts: facts({ days: [day], sums }) }] }),
    [],
    NOW
  )
  assert.equal(page.next?.what, 'Bollo auto')
  assert.deepEqual(
    page.sums.map(({ what }) => what),
    ['Bollo auto', 'Tagliando']
  )
})
