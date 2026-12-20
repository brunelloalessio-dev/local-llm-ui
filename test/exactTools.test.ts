// Checks the exact tools (`shared/exact/`), the calculator's functions and how a tool call runs them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculate } from '../src/shared/calculator'
import { convertUnit } from '../src/shared/exact/units'
import { dateTool, easter } from '../src/shared/exact/dates'
import { checkFormat } from '../src/shared/exact/formats'
import { runExactTool } from '../src/main/reply/exactTools'

const today = new Date(2026, 11, 13)

test('the calculator knows functions and constants, and refuses other words', () => {
  assert.deepEqual(calculate('sqrt(16) + 2'), { risultato: '6' })
  assert.deepEqual(calculate('round(pi*100)/100'), { risultato: '3.14' })
  assert.deepEqual(calculate('log(1000)'), { risultato: '3' })
  assert.deepEqual(calculate('2*e^0'), { risultato: '2' })
  assert.ok('errore' in calculate('system(1)'))
  assert.ok('errore' in calculate('sqrt(-1)'))
  assert.ok('errore' in calculate('sqrt 4'))
})

test('names from the prototype chain are not functions, and odd inputs are refused', () => {
  for (const name of ['valueOf', 'hasOwnProperty', 'constructor', 'toString'])
    assert.ok('errore' in calculate(`${name}(1)`), name)
  assert.ok('errore' in convertUnit('', 'kg', 'g'))
  assert.ok('errore' in convertUnit('0x10', 'kg', 'g'))
  assert.ok('errore' in dateTool({ operazione: 'aggiungi', data: '2026-01-01', anni: 9000 }, today))
  assert.ok('errore' in dateTool({ operazione: 'differenza', da: '1583-01-01', a: '9999-12-31' }, today))
})

test('converts units exactly, in Italian or English, and refuses what it cannot', () => {
  assert.deepEqual(convertUnit(5, 'miglia', 'km'), { risultato: '8.04672', da: '5 mi', a: 'km' })
  assert.equal((convertUnit('100', '°F', '°C') as { risultato: string }).risultato, '37.7777777778')
  assert.equal((convertUnit(0, 'celsius', 'kelvin') as { risultato: string }).risultato, '273.15')
  assert.equal((convertUnit(1, 'GiB', 'MB') as { risultato: string }).risultato, '1073.741824')
  assert.equal((convertUnit(1, 'kWh', 'kcal') as { risultato: string }).risultato, '860.420650096')
  assert.ok('errore' in convertUnit(1, 'kg', 'km'))
  assert.ok('errore' in convertUnit(1, 'euro', 'dollari'))
  assert.ok('errore' in convertUnit('1,5', 'kg', 'g'))
  assert.ok('nota' in convertUnit(-300, 'C', 'F'))
})

test('a bare «gradi», or a temperature without a target, is answered in every reading', () => {
  const bare = convertUnit(30, 'gradi', '') as { conversioni: { da: string; a: string; risultato: string }[] }
  const pick = (da: string, a: string) => bare.conversioni.find((c) => c.da === da && c.a === a)?.risultato
  assert.equal(pick('30 °C', '°F'), '86')
  assert.equal(pick('30 °C', 'K'), '303.15')
  assert.equal(pick('30 °F', '°C'), '-1.11111111111')
  assert.equal(bare.conversioni.length, 4)
  // A target given: only the readings that end there.
  const toF = convertUnit(30, 'degrees', '°F') as { conversioni: unknown[] }
  assert.equal(toF.conversioni.length, 1)
  const open = convertUnit(100, '°C', undefined) as { conversioni: { a: string; risultato: string }[] }
  assert.deepEqual(
    open.conversioni.map((c) => c.a),
    ['°F', 'K']
  )
  assert.equal(open.conversioni[0].risultato, '212')
  assert.ok('errore' in convertUnit(30, 'kg', ''))
})

test('Easter and the Italian holidays', () => {
  assert.equal(easter(2026).toISOString().slice(0, 10), '2026-04-05')
  assert.equal(easter(2027).toISOString().slice(0, 10), '2027-03-28')
  const list = dateTool({ operazione: 'festivita', anno: 2026 }, today).festivita as { data: string; nome: string }[]
  assert.equal(list.length, 12)
  assert.ok(list.some((day) => day.data === '2026-04-06' && /Pasquetta/.test(day.nome)))
})

test('working days count the Italian holidays of each year, Easter Monday included', () => {
  const between = (da: string, a: string) => dateTool({ operazione: 'differenza', da, a }, today).giorni_lavorativi
  // 25 and 26 December, 1 and 6 January are holidays: 12 working days from Fri 18 Dec 2026 to Fri 8 Jan 2027.
  assert.equal(between('2026-12-18', '2027-01-08'), 12)
  // Easter 2027 is 28 March, so Monday 29 March is a holiday.
  assert.equal(between('2027-03-26', '2027-03-31'), 2)
  // Easter 2026 is 5 April: Monday 6 April is a holiday and 25 April (Saturday) costs nothing.
  assert.equal(between('2026-04-03', '2026-04-08'), 2)
  assert.equal(dateTool({ operazione: 'aggiungi', data: '2027-03-26', giorni_lavorativi: 1 }, today).data, '2027-03-30')
})

test('date arithmetic keeps to the calendar', () => {
  assert.equal(dateTool({ operazione: 'aggiungi', data: '2026-01-31', mesi: 1 }, today).data, '2026-02-28')
  assert.equal(dateTool({ operazione: 'aggiungi', data: '2026-12-13', giorni: 30 }, today).data, '2027-01-12')
  assert.equal(dateTool({ operazione: 'aggiungi', data: 'oggi', anni: 1 }, today).data, '2027-12-13')
  // From Thursday 24 December: 25 and 26 are holidays, 27 is Sunday, so three working days end on Tuesday 29.
  assert.equal(dateTool({ operazione: 'aggiungi', data: '2026-12-23', giorni_lavorativi: 3 }, today).data, '2026-12-29')
  const diff = dateTool({ operazione: 'differenza', da: '2026-01-01', a: '25/12/2026' }, today)
  assert.equal(diff.giorni, 358)
  assert.deepEqual(diff.calendario, { anni: 0, mesi: 11, giorni: 24 })
  assert.equal(dateTool({ operazione: 'differenza', da: '2026-03-01', a: '2026-02-01' }, today).giorni, -28)
  assert.equal(dateTool({ operazione: 'giorno', data: 'oggi' }, today).giorno_settimana, 'domenica')
  assert.equal(dateTool({ operazione: 'prossimo', giorno_settimana: 'lunedi', data: 'oggi' }, today).data, '2026-12-14')
  assert.equal(
    dateTool({ operazione: 'prossimo', giorno_settimana: 'domenica', data: 'oggi' }, today).data,
    '2026-12-20'
  )
  assert.ok('errore' in dateTool({ operazione: 'giorno', data: '2026-02-30' }, today))
  assert.ok('errore' in dateTool({ operazione: 'aggiungi', giorni: 1e9 }, today))
  assert.ok('errore' in dateTool({ operazione: 'boh' }, today))
})

test('checks JSON, CSV and Markdown tables and says where they break', () => {
  assert.equal(checkFormat('json', '{"a": [1, 2]}').valido, true)
  const broken = checkFormat('json', '{\n  "a": 1,\n}')
  assert.equal(broken.valido, false)
  assert.equal(broken.riga, 3)
  const csv = checkFormat('csv', 'nome;età\nAnna;30\nLuca')
  assert.equal(csv.valido, false)
  assert.deepEqual(csv.righe_con_celle_diverse, [{ riga: 3, celle: 1 }])
  assert.equal(checkFormat('csv', 'a,b\n"x, y",2\n').valido, true)
  assert.equal(checkFormat('tabella_markdown', '| a | b |\n| --- | --- |\n| 1 | 2 |').valido, true)
  assert.equal(checkFormat('tabella_markdown', '| a | b |\n| --- | --- |\n| 1 |').valido, false)
  assert.ok('errore' in checkFormat('xml', '<a/>'))
  assert.ok('errore' in checkFormat('json', ''))
})

test('a tool call gives the model JSON and the screen a labelled step', () => {
  const run = runExactTool('converti', { valore: 10, da: 'km', a: 'mi' }, today)
  assert.equal(JSON.parse(run.risposta).risultato, '6.21371192237')
  assert.equal(run.trace.name, 'converti')
  assert.match(run.trace.label, /10 km → mi/)
  assert.equal(runExactTool('controlla_formato', { tipo: 'json', testo: '{' }, today).trace.failed, true)
})

test('IBAN, VAT number and tax code: valid ones pass, one changed character fails', () => {
  assert.equal(checkFormat('iban', 'IT60 X054 2811 1010 0000 0123 456').valido, true)
  assert.equal(checkFormat('iban', 'it60x0542811101000000123456').valido, true)
  assert.equal(checkFormat('iban', 'DE89 3704 0044 0532 0130 00').valido, true)
  assert.equal(checkFormat('iban', 'IT60 X054 2811 1010 0000 0123 457').valido, false)
  assert.match(String(checkFormat('iban', 'IT60 X054 2811').errore), /27 caratteri/)
  assert.equal(checkFormat('partita_iva', 'IT00743110157').valido, true)
  assert.equal(checkFormat('partita_iva', '00743110158').valido, false)
  assert.match(String(checkFormat('partita_iva', '1234').errore), /11 cifre/)
  assert.equal(checkFormat('codice_fiscale', 'RSSMRA85T10A562S').valido, true)
  assert.equal(checkFormat('codice_fiscale', 'rssmra85t10a562s').valido, true)
  assert.equal(checkFormat('codice_fiscale', 'RSSMRA85T10A562T').valido, false)
  assert.match(String(checkFormat('codice_fiscale', 'RSSMRA85T10A562T').errore), /dovrebbe essere S/)
  assert.equal(checkFormat('codice_fiscale', 'RSSMRA85T10A562S').sesso, 'M')
})
